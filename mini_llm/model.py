"""
MiniGPT - najmniejszy sensowny model językowy w stylu GPT.

Architektura jak w GPT-2/GPT-3 (dekoder transformera), inna jest tylko skala:

                        MiniGPT     GPT-3 (175B)
    bloki (warstwy)           2              96
    głowy atencji             2              96
    wymiar wektora (C)       32          12 288
    kontekst (tokeny)        64           2 048
    słownik (tokeny)        128          50 257
    wagi                ~30 tys.        175 mld

Przepływ danych (B = ile tekstów naraz, T = ile tokenów, C = n_embd, V = słownik):

    id tokenów                                  [B, T]
    -> embedding tokenu + embedding pozycji     [B, T, C]
    -> blok 0: x + Atencja(LN(x)), x + MLP(LN(x))
    -> blok 1: to samo                          [B, T, C]
    -> LayerNorm -> lm_head                     [B, T, V]   <- LOGITY
    -> softmax                                  prawdopodobieństwo następnego tokenu
"""
import math
from dataclasses import dataclass

import torch
import torch.nn as nn
import torch.nn.functional as F


@dataclass
class Config:
    vocab_size: int = 128   # ile różnych tokenów zna model (ustala tokenizer)
    block_size: int = 64    # kontekst: najdłuższy tekst, jaki model widzi naraz
    n_layer: int = 2        # ile bloków transformera, jeden na drugim
    n_head: int = 2         # ile głów atencji w każdym bloku
    n_embd: int = 32        # wymiar wektora, którym model opisuje każdy token
    dropout: float = 0.0    # losowe zerowanie w treningu (przy tak małym modelu zbędne)


# --- podgląd wnętrza (tylko dla wizualizacji) ----------------------------------
# trace.py podstawia tu funkcję, która zapisuje tensory. W treningu i w zwykłej
# generacji to None i nic nie kosztuje.
PODGLAD = None


def pokaz(nazwa: str, tensor: torch.Tensor) -> None:
    if PODGLAD is not None:
        PODGLAD(nazwa, tensor)


class KVCache:
    """
    Pamięć kluczy (K) i wartości (V) jednej warstwy atencji.

    Nowy token w atencji potrzebuje K i V wszystkich poprzednich tokenów.
    Te się nie zmieniają (token z przeszłości nie widzi przyszłości), więc
    zamiast liczyć je od nowa przy każdym kroku, trzymamy je tutaj.
    Prefill wpisuje cały prompt, każdy krok decode dopisuje jeden wiersz.
    """

    def __init__(self, batch_size, n_head, max_len, head_dim, device=None, dtype=None):
        shape = (batch_size, n_head, max_len, head_dim)
        self.k = torch.zeros(shape, device=device, dtype=dtype)
        self.v = torch.zeros(shape, device=device, dtype=dtype)
        self.len = 0    # ile pozycji jest już zapisanych

    def update(self, k, v):
        """Dopisuje nowe K, V [B, H, T_nowe, D] i zwraca całą historię [B, H, len, D]."""
        t = k.size(2)
        self.k[:, :, self.len:self.len + t] = k
        self.v[:, :, self.len:self.len + t] = v
        self.len += t
        return self.k[:, :, :self.len], self.v[:, :, :self.len]


def attention_by_hand(q, k, v, causal):
    """
    To samo co F.scaled_dot_product_attention, rozpisane krok po kroku.
    Używane tylko do podglądu (SDPA nie zwraca wag atencji) i w testach.
    """
    d = q.size(-1)
    scores = q @ k.transpose(-2, -1) / math.sqrt(d)          # [B, H, Tq, Tk]: dopasowanie zapytań do kluczy
    if causal:
        Tq, Tk = scores.shape[-2:]
        maska = torch.ones(Tq, Tk, dtype=torch.bool, device=q.device).tril()
        scores = scores.masked_fill(~maska, float("-inf"))   # przyszłość zakryta
    weights = scores.softmax(dim=-1)                          # każdy wiersz sumuje się do 1
    return weights @ v, scores, weights                       # średnia ważona wartości


class CausalSelfAttention(nn.Module):
    def __init__(self, cfg: Config, layer: int):
        super().__init__()
        assert cfg.n_embd % cfg.n_head == 0
        self.layer = layer
        self.n_head = cfg.n_head
        self.head_dim = cfg.n_embd // cfg.n_head             # 32 / 2 = 16 liczb na głowę
        self.qkv = nn.Linear(cfg.n_embd, 3 * cfg.n_embd)     # Q, K i V jedną macierzą
        self.proj = nn.Linear(cfg.n_embd, cfg.n_embd)        # skleja wyniki głów
        self.dropout = cfg.dropout

    def forward(self, x, cache=None):
        B, T, C = x.shape
        q, k, v = self.qkv(x).split(C, dim=2)                # 3 x [B, T, C]
        # dzielimy C na głowy: [B, T, C] -> [B, T, H, D] -> [B, H, T, D]
        q = q.view(B, T, self.n_head, self.head_dim).transpose(1, 2)
        k = k.view(B, T, self.n_head, self.head_dim).transpose(1, 2)
        v = v.view(B, T, self.n_head, self.head_dim).transpose(1, 2)

        if cache is not None:
            k, v = cache.update(k, v)    # KV cache: dopisz nowe K, V i weź całą historię

        # Trening i prefill: T zapytań na T kluczy -> maska przyczynowa.
        # Decode: 1 zapytanie (nowy token) na klucze z pamięci -> maska zbędna,
        # bo wszystko w pamięci to przeszłość.
        causal = q.size(2) > 1
        assert not causal or k.size(2) == q.size(2), "prefill tylko na pustej pamięci"
        y = F.scaled_dot_product_attention(
            q, k, v, is_causal=causal,
            dropout_p=self.dropout if self.training else 0.0)   # [B, H, T, D]

        if PODGLAD is not None:          # tylko dla wizualizacji
            _, scores, weights = attention_by_hand(q, k, v, causal)
            for nazwa, t in (("q", q), ("k", k), ("v", v), ("scores", scores),
                             ("weights", weights), ("heads", y)):
                pokaz(f"blocks.{self.layer}.attn.{nazwa}", t)

        y = y.transpose(1, 2).contiguous().view(B, T, C)     # sklejamy głowy: [B, T, C]
        return self.proj(y)


class MLP(nn.Module):
    """Mała sieć neuronowa działająca na każdym tokenie osobno: C -> 4C -> C."""

    def __init__(self, cfg: Config):
        super().__init__()
        self.fc = nn.Linear(cfg.n_embd, 4 * cfg.n_embd)      # 32 -> 128 neuronów
        self.act = nn.GELU()                                  # nieliniowość
        self.proj = nn.Linear(4 * cfg.n_embd, cfg.n_embd)    # 128 -> 32
        self.drop = nn.Dropout(cfg.dropout)

    def forward(self, x):
        return self.drop(self.proj(self.act(self.fc(x))))


class Block(nn.Module):
    """Blok transformera: tokeny wymieniają informacje (atencja), potem każdy ją przetwarza (MLP)."""

    def __init__(self, cfg: Config, layer: int):
        super().__init__()
        self.ln1 = nn.LayerNorm(cfg.n_embd)
        self.attn = CausalSelfAttention(cfg, layer)
        self.ln2 = nn.LayerNorm(cfg.n_embd)
        self.mlp = MLP(cfg)

    def forward(self, x, cache=None):
        x = x + self.attn(self.ln1(x), cache)    # residual: dodajemy, nie nadpisujemy
        x = x + self.mlp(self.ln2(x))
        return x


class MiniGPT(nn.Module):
    def __init__(self, cfg: Config):
        super().__init__()
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab_size, cfg.n_embd)   # tabela: id tokenu -> wektor
        self.pos_emb = nn.Embedding(cfg.block_size, cfg.n_embd)   # tabela: pozycja -> wektor
        self.drop = nn.Dropout(cfg.dropout)
        self.blocks = nn.ModuleList(Block(cfg, i) for i in range(cfg.n_layer))
        self.ln_f = nn.LayerNorm(cfg.n_embd)
        self.lm_head = nn.Linear(cfg.n_embd, cfg.vocab_size, bias=False)  # wektor -> logit każdego tokenu
        self.lm_head.weight = self.tok_emb.weight    # ta sama macierz na wejściu i wyjściu (jak w GPT-2)
        self.apply(self._init_weights)

    @staticmethod
    def _init_weights(m):
        if isinstance(m, (nn.Linear, nn.Embedding)):
            nn.init.normal_(m.weight, mean=0.0, std=0.02)    # małe losowe liczby na start
        if isinstance(m, nn.Linear) and m.bias is not None:
            nn.init.zeros_(m.bias)

    def forward(self, idx, targets=None, caches=None, start_pos=0):
        """
        idx:       [B, T] id tokenów
        targets:   [B, T] poprawne następne tokeny (tylko w treningu)
        caches:    lista KVCache, po jednej na blok (tylko w generacji)
        start_pos: pozycja pierwszego tokenu z idx (w decode: ile tokenów jest już w pamięci)
        """
        B, T = idx.shape
        pos = torch.arange(start_pos, start_pos + T, device=idx.device)   # [T]
        x = self.tok_emb(idx) + self.pos_emb(pos)                          # [B, T, C]
        x = self.drop(x)
        for i, block in enumerate(self.blocks):
            x = block(x, caches[i] if caches is not None else None)
        x = self.ln_f(x)
        logits = self.lm_head(x)                                           # [B, T, V]

        loss = None
        if targets is not None:
            # entropia krzyżowa: średnie -log(prawdopodobieństwo poprawnego tokenu)
            loss = F.cross_entropy(logits.view(-1, logits.size(-1)), targets.view(-1))
        return logits, loss

    def new_caches(self, batch_size=1, device=None):
        """Pusta pamięć KV dla każdego bloku."""
        cfg, w = self.cfg, self.tok_emb.weight
        return [KVCache(batch_size, cfg.n_head, cfg.block_size, cfg.n_embd // cfg.n_head,
                        device or w.device, w.dtype) for _ in self.blocks]

    def num_params(self):
        return sum(p.numel() for p in self.parameters())
