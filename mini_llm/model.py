"""
MiniGPT - mały model językowy, ten sam co w części 19 kursu „Sieci neuronowe linia po linii”.

Kurs zapisuje go jako jeden płaski program. Tu te same działania są podzielone na klasy PyTorcha,
tak jak w kodzie dużych modeli, i dochodzi pamięć KV, która przyspiesza generację.

Budowa jest taka jak w nowszych modelach (Llama, Qwen), inna jest tylko skala:

                        MiniGPT     Llama 2 7B
    bloki (warstwy)           2             32
    głowy atencji             2             32
    wymiar wektora (C)       32          4 096
    neurony MLP              64         11 008
    kontekst (tokeny)        64          4 096
    słownik (tokeny)        160         32 000
    wagi                 30 880          7 mld

Przepływ danych (B = ile tekstów naraz, T = ile tokenów, C = n_embd, V = słownik):

    id tokenów                                  [B, T]
    -> embedding: wiersz z tabeli               [B, T, C]
    -> blok 0: x + Atencja(norma(x)), x + MLP(norma(x))
    -> blok 1: to samo                          [B, T, C]
    -> norma -> lm_head                         [B, T, V]   <- LOGITY
    -> softmax                                  prawdopodobieństwo następnego tokenu

Nazwy z kursu:  E = tok_emb,  Wq Wk Wv Wo = wagi atencji,  W1 W3 W2 = wagi MLP,
                g = wagi normalizacji,  W = lm_head,  z = logity,  e = x
"""
import math
from dataclasses import dataclass

import torch
import torch.nn as nn
import torch.nn.functional as F


@dataclass
class Config:
    vocab_size: int = 160   # ile różnych tokenów zna model (ustala tokenizer)
    block_size: int = 64    # kontekst: najdłuższy tekst w treningu i rozmiar pamięci KV
    n_layer: int = 2        # ile bloków transformera, jeden na drugim
    n_head: int = 2         # ile głów atencji w każdym bloku
    n_embd: int = 32        # wymiar wektora, którym model opisuje każdy token
    n_hidden: int = 64      # ile neuronów ma MLP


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


class RMSNorm(nn.Module):
    """Sprowadza każdy wektor do tej samej skali, potem mnoży każdą liczbę przez jej wagę g."""

    def __init__(self, n):
        super().__init__()
        self.g = nn.Parameter(torch.ones(n))

    def forward(self, x):
        return x / (x.pow(2).mean(dim=-1, keepdim=True) + 1e-5) ** 0.5 * self.g


def rope(x, start_pos):
    """
    Miejsce w tekście jako obrót (RoPE). x: [B, H, T, D], start_pos: pozycja pierwszego tokenu.

    16 liczb głowy to 8 par. Para to punkt na płaszczyźnie, który obracamy o kąt
    pozycja * prędkość. Pierwsza para kręci się najszybciej, każda następna wolniej.
    """
    T, D = x.shape[-2:]
    pos = torch.arange(start_pos, start_pos + T, device=x.device)
    kat = pos[:, None] * 100 ** (-torch.arange(D // 2, device=x.device) / (D // 2))   # [T, D/2]
    c, s = torch.cos(kat), torch.sin(kat)
    a, b = x[..., 0::2], x[..., 1::2]                        # pierwsza i druga liczba z każdej pary
    return torch.stack([a * c - b * s, a * s + b * c], dim=-1).flatten(-2)


class CausalSelfAttention(nn.Module):
    def __init__(self, cfg: Config, layer: int):
        super().__init__()
        assert cfg.n_embd % cfg.n_head == 0
        self.layer = layer
        self.n_head = cfg.n_head
        self.head_dim = cfg.n_embd // cfg.n_head             # 32 / 2 = 16 liczb na głowę
        self.Wq = nn.Linear(cfg.n_embd, cfg.n_embd, bias=False)   # pytanie: czego szukam
        self.Wk = nn.Linear(cfg.n_embd, cfg.n_embd, bias=False)   # klucz: co mam
        self.Wv = nn.Linear(cfg.n_embd, cfg.n_embd, bias=False)   # wartość: co przekażę
        self.Wo = nn.Linear(cfg.n_embd, cfg.n_embd, bias=False)   # miesza wyniki głów

    def glowy(self, x):
        """Dzieli 32 liczby na 2 głowy po 16: [B, T, C] -> [B, T, H, D] -> [B, H, T, D]."""
        B, T, C = x.shape
        return x.view(B, T, self.n_head, self.head_dim).transpose(1, 2)

    def forward(self, x, start_pos=0, cache=None):
        B, T, C = x.shape
        q = rope(self.glowy(self.Wq(x)), start_pos)          # [B, H, T, D], obrócone o pozycję
        k = rope(self.glowy(self.Wk(x)), start_pos)          # tak samo klucze
        v = self.glowy(self.Wv(x))                           # wartości bez obrotu

        if cache is not None:
            k, v = cache.update(k, v)    # KV cache: dopisz nowe K, V i weź całą historię

        scores = q @ k.mT / math.sqrt(self.head_dim)         # [B, H, T, Tk]: dopasowanie pytań do kluczy
        # Trening i prefill: T pytań na T kluczy, przyszłość trzeba zakryć.
        # Decode: 1 pytanie (nowy token), a w pamięci jest tylko przeszłość, maska zbędna.
        if T > 1:
            assert k.size(2) == T, "prefill tylko na pustej pamięci"
            maska = torch.ones(T, T, dtype=torch.bool, device=x.device).tril()
            scores = scores.masked_fill(~maska, float("-inf"))   # przyszłość zakryta
        weights = scores.softmax(dim=-1)                     # każdy wiersz sumuje się do 1
        y = weights @ v                                      # średnia ważona wartości: [B, H, T, D]

        for nazwa, t in (("q", q), ("k", k), ("v", v), ("scores", scores), ("weights", weights), ("heads", y)):
            pokaz(f"blocks.{self.layer}.attn.{nazwa}", t)    # tylko dla wizualizacji

        y = y.transpose(1, 2).reshape(B, T, C)               # sklejamy głowy: [B, T, C]
        return self.Wo(y)


class MLP(nn.Module):
    """Zwykła sieć na każdym tokenie osobno (SwiGLU): 64 neurony, każdy ma cechę i bramkę."""

    def __init__(self, cfg: Config):
        super().__init__()
        self.W1 = nn.Linear(cfg.n_embd, cfg.n_hidden, bias=False)   # bramka: ile przepuścić
        self.W3 = nn.Linear(cfg.n_embd, cfg.n_hidden, bias=False)   # cecha: co przepuścić
        self.W2 = nn.Linear(cfg.n_hidden, cfg.n_embd, bias=False)   # powrót do 32 liczb

    def forward(self, x):
        return self.W2(F.silu(self.W1(x)) * self.W3(x))


class Block(nn.Module):
    """Blok transformera: tokeny wymieniają informacje (atencja), potem każdy ją przetwarza (MLP)."""

    def __init__(self, cfg: Config, layer: int):
        super().__init__()
        self.norm1 = RMSNorm(cfg.n_embd)
        self.attn = CausalSelfAttention(cfg, layer)
        self.norm2 = RMSNorm(cfg.n_embd)
        self.mlp = MLP(cfg)

    def forward(self, x, start_pos=0, cache=None):
        x = x + self.attn(self.norm1(x), start_pos, cache)    # residual: dodajemy, nie nadpisujemy
        x = x + self.mlp(self.norm2(x))
        return x


class MiniGPT(nn.Module):
    def __init__(self, cfg: Config):
        super().__init__()
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab_size, cfg.n_embd)   # tabela: id tokenu -> wektor
        self.blocks = nn.ModuleList(Block(cfg, i) for i in range(cfg.n_layer))
        self.norm_f = RMSNorm(cfg.n_embd)
        self.lm_head = nn.Linear(cfg.n_embd, cfg.vocab_size, bias=False)  # wektor -> logit każdego tokenu

    @torch.no_grad()
    def losuj_wagi(self):
        """
        Małe losowe liczby na start. Kolejność losowania jest taka jak w kursie,
        dlatego z tym samym ziarnem trening daje te same wagi.
        """
        skala = self.cfg.n_embd ** -0.5                      # 1/√32 ≈ 0,18
        wagi = [(self.tok_emb.weight, skala)]
        for nazwa, s in (("attn.Wq", skala), ("attn.Wk", skala), ("attn.Wv", skala), ("attn.Wo", 0.09),
                         ("mlp.W1", skala), ("mlp.W3", skala), ("mlp.W2", 0.09)):
            wagi += [(b.get_submodule(nazwa).weight, s) for b in self.blocks]
        wagi += [(self.lm_head.weight, 0.02)]                # małe logity: na początku szanse prawie równe
        for w, s in wagi:
            w.copy_(torch.randn(w.shape) * s)

    def forward(self, idx, targets=None, caches=None, start_pos=0):
        """
        idx:       [B, T] id tokenów
        targets:   [B, T] poprawne następne tokeny (tylko w treningu)
        caches:    lista KVCache, po jednej na blok (tylko w generacji)
        start_pos: pozycja pierwszego tokenu z idx (w decode: ile tokenów jest już w pamięci)
        """
        x = self.tok_emb(idx)                                              # [B, T, C]
        for i, block in enumerate(self.blocks):
            x = block(x, start_pos, caches[i] if caches is not None else None)
        x = self.norm_f(x)
        logits = self.lm_head(x)                                           # [B, T, V]

        loss = None
        if targets is not None:
            # entropia krzyżowa: średnie -log(prawdopodobieństwo poprawnego tokenu)
            loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), targets.reshape(-1))
        return logits, loss

    def new_caches(self, batch_size=1, device=None):
        """Pusta pamięć KV dla każdego bloku."""
        cfg, w = self.cfg, self.tok_emb.weight
        return [KVCache(batch_size, cfg.n_head, cfg.block_size, cfg.n_embd // cfg.n_head,
                        device or w.device, w.dtype) for _ in self.blocks]

    def num_params(self):
        return sum(p.numel() for p in self.parameters())
