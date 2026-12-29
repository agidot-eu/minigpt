"""
Generacja tekstu: PREFILL + DECODE z KV cache.

    python generate.py --prompt "Ala ma "
    python generate.py --prompt "Ola ma psa. Pies śpi na łące. Gdzie jest pies? Pies jest" --temperatura 0
    python generate.py --pokaz            # kandydaci i prawdopodobieństwa w każdym kroku
    python generate.py --porownaj         # z KV cache i bez: te same logity, inny koszt

Dwie fazy, jak w każdym LLM (ChatGPT, vLLM, llama.cpp):

  PREFILL  cały prompt przechodzi przez model RAZ, wszystkie tokeny równolegle.
           Wynik: KV cache wypełniony promptem i logity następnego tokenu.
  DECODE   pętla: wybieramy 1 token, podajemy do modelu TYLKO jego, a K i V
           poprzednich tokenów model bierze z pamięci. Jeden token na krok.
"""
import argparse
import time
from pathlib import Path

import torch
import torch.nn.functional as F

from model import Config, MiniGPT
from tokenizer import Tokenizer

KATALOG = Path(__file__).parent / "wyniki"


def sample(logits, temperature=1.0, top_k=None, generator=None):
    """Z logitów [V] wybiera id następnego tokenu."""
    if temperature == 0:
        return int(torch.argmax(logits))                     # zawsze najbardziej prawdopodobny
    logits = logits.float().cpu() / temperature              # <1 wyostrza rozkład, >1 spłaszcza
    if top_k is not None:
        v, _ = torch.topk(logits, min(top_k, logits.size(-1)))
        logits[logits < v[-1]] = float("-inf")               # zostaw tylko k najlepszych
    probs = F.softmax(logits, dim=-1)                        # logity -> prawdopodobieństwa (suma 1)
    return int(torch.multinomial(probs, 1, generator=generator))   # losowanie wg prawdopodobieństw


@torch.no_grad()
def generate(model, tok, prompt, max_new_tokens=40, temperature=0.8, top_k=None,
             seed=None, na_krok=None):
    """
    Zwraca (ids promptu, ids nowych tokenów).
    na_krok(faza, logity) - opcjonalnie: wołane po każdym przejściu przez model.
    """
    model.eval()
    device = next(model.parameters()).device
    gen = torch.Generator().manual_seed(seed) if seed is not None else None
    block = model.cfg.block_size
    ids = tok.encode(prompt)[-block:]          # prompt dłuższy niż kontekst: zostaw koniec

    # ---------------- PREFILL: cały prompt naraz ----------------
    caches = model.new_caches(batch_size=1, device=device)
    x = torch.tensor([ids], device=device)                     # [1, T_prompt]
    logits, _ = model(x, caches=caches, start_pos=0)           # [1, T_prompt, V], pamięć pełna promptu
    next_logits = logits[0, -1]                                # następny token zależy od ostatniej pozycji
    pos = len(ids)
    if na_krok:
        na_krok("prefill", next_logits)

    # ---------------- DECODE: po jednym tokenie ----------------
    out = []
    for krok in range(max_new_tokens):
        next_id = sample(next_logits, temperature, top_k, gen)
        out.append(next_id)
        if krok == max_new_tokens - 1:
            break
        if pos == block:
            # Pamięć pełna, a dłuższych tekstów model nie widział w treningu. Przesuwamy okno:
            # zostawiamy połowę ostatnich tokenów i robimy dla nich prefill od nowa.
            ctx = (ids + out)[-block // 2:]
            caches = model.new_caches(batch_size=1, device=device)
            logits, _ = model(torch.tensor([ctx], device=device), caches=caches, start_pos=0)
            pos = len(ctx)
        else:
            x = torch.tensor([[next_id]], device=device)          # [1, 1] - tylko nowy token
            logits, _ = model(x, caches=caches, start_pos=pos)   # [1, 1, V]
            pos += 1
        next_logits = logits[0, -1]
        if na_krok:
            na_krok(f"decode {krok}", next_logits)
    return ids, out


@torch.no_grad()
def generate_bez_cache(model, ids, max_new_tokens):
    """Generacja zachłanna BEZ pamięci: w każdym kroku cały tekst od nowa. Do porównania."""
    model.eval()
    device = next(model.parameters()).device
    ids, wszystkie_logity = list(ids), []
    for _ in range(max_new_tokens):
        x = torch.tensor([ids[-model.cfg.block_size:]], device=device)
        logits, _ = model(x)                                   # [1, T, V] - T rośnie z każdym krokiem
        wszystkie_logity.append(logits[0, -1])
        ids.append(int(torch.argmax(logits[0, -1])))
    return ids, wszystkie_logity


def wczytaj(device="cpu"):
    ck = torch.load(KATALOG / "model.pt", map_location=device)
    model = MiniGPT(Config(**ck["config"])).to(device)
    model.load_state_dict(ck["model"])
    return model, Tokenizer.load(KATALOG / "tokenizer.json")


def porownaj(model, tok, prompt, n):
    """Ten sam tekst z KV cache i bez: logity muszą się zgadzać, koszt jest inny."""
    ids = tok.encode(prompt)
    z_cache = []
    t0 = time.perf_counter()
    _, out = generate(model, tok, prompt, n, temperature=0,
                      na_krok=lambda faza, lg: z_cache.append(lg.clone()))
    t1 = time.perf_counter()
    ids_bez, bez_cache = generate_bez_cache(model, ids, n)
    t2 = time.perf_counter()
    roznica = max((a - b).abs().max().item() for a, b in zip(z_cache, bez_cache))
    T = len(ids)
    print(f"z KV cache:  {t1 - t0:.3f} s, przeliczonych pozycji: {T + n - 1}")
    print(f"bez cache:   {t2 - t1:.3f} s, przeliczonych pozycji: {sum(T + i for i in range(n))}")
    print(f"te same tokeny: {ids + out == ids_bez}, największa różnica logitów: {roznica:.2e}")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--prompt", default="Ola ma psa. Pies śpi na łące. Gdzie jest pies? Pies jest")
    p.add_argument("--tokeny", type=int, default=40)
    p.add_argument("--temperatura", type=float, default=0.8)
    p.add_argument("--top_k", type=int, default=None)
    p.add_argument("--seed", type=int, default=None)
    p.add_argument("--pokaz", action="store_true", help="pokaż 5 najlepszych kandydatów w każdym kroku")
    p.add_argument("--porownaj", action="store_true", help="z KV cache i bez")
    args = p.parse_args()

    model, tok = wczytaj()
    if args.porownaj:
        porownaj(model, tok, args.prompt, args.tokeny)
        return

    def pokaz_krok(faza, logits):
        probs = F.softmax(logits.float() / max(args.temperatura, 1e-6), dim=-1)
        top = torch.topk(probs, 5)
        kandydaci = "  ".join(f"{tok.vocab[i]!r} {p:.0%}" for p, i in zip(top.values.tolist(), top.indices.tolist()))
        print(f"[{faza:>10}] {kandydaci}")

    ids, out = generate(model, tok, args.prompt, args.tokeny, args.temperatura, args.top_k,
                        args.seed, na_krok=pokaz_krok if args.pokaz else None)
    print("tokeny promptu:", " | ".join(tok.vocab[i] for i in ids))
    print("nowe tokeny:   ", " | ".join(tok.vocab[i] for i in out))
    print()
    print(tok.decode(ids) + tok.decode(out))


if __name__ == "__main__":
    main()
