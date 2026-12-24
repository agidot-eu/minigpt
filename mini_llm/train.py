"""
Trening MiniGPT.

    python train.py                     # tekst testowy, urządzenie wybrane samo (CUDA, MPS albo CPU)
    python train.py --kroki 6000        # dłużej
    python train.py --tekst moj.txt     # własny tekst
    python train.py --urzadzenie cpu

Pętla treningu to zawsze te same 4 kroki:
    1. forward    model liczy logity i stratę dla porcji tekstu
    2. zero_grad  czyścimy gradienty z poprzedniego kroku
    3. backward   PyTorch liczy gradient straty po każdej wadze (reguła łańcuchowa)
    4. step       optymalizator przesuwa każdą wagę trochę "w dół" gradientu
"""
import argparse
import json
import math
import time
from dataclasses import asdict
from pathlib import Path

import torch

from generate import generate
from model import Config, MiniGPT
from tekst import wczytaj_tekst
from tokenizer import Tokenizer

KATALOG = Path(__file__).parent / "wyniki"


def wybierz_urzadzenie(nazwa: str) -> torch.device:
    if nazwa != "auto":
        return torch.device(nazwa)
    if torch.cuda.is_available():
        return torch.device("cuda")                  # karta NVIDIA
    if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
        return torch.device("mps")                   # Mac z Apple Silicon
    return torch.device("cpu")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--tekst", default=None, help="plik .txt; domyślnie tekst testowy z tekst.py")
    p.add_argument("--kroki", type=int, default=4000)
    p.add_argument("--batch", type=int, default=32)
    p.add_argument("--lr", type=float, default=3e-3)
    p.add_argument("--slownik", type=int, default=128, help="ile tokenów ma mieć tokenizer")
    p.add_argument("--urzadzenie", default="auto")
    p.add_argument("--seed", type=int, default=1337)
    args = p.parse_args()

    torch.manual_seed(args.seed)
    device = wybierz_urzadzenie(args.urzadzenie)
    KATALOG.mkdir(exist_ok=True)

    # --- tekst -> tokeny ----------------------------------------------------------
    text = wczytaj_tekst(args.tekst)
    tok = Tokenizer.train(text, args.slownik)
    tok.save(KATALOG / "tokenizer.json")
    data = torch.tensor(tok.encode(text), dtype=torch.long)    # cały tekst jako jedna długa lista id
    n = int(0.9 * len(data))
    train_data, val_data = data[:n], data[n:]                  # 90% do nauki, 10% do sprawdzania

    cfg = Config(vocab_size=len(tok.vocab))
    model = MiniGPT(cfg).to(device)
    print(f"urządzenie: {device}, wag: {model.num_params():,}, tokenów w tekście: {len(data):,}")

    def get_batch(split):
        d = train_data if split == "train" else val_data
        ix = torch.randint(len(d) - cfg.block_size - 1, (args.batch,))       # losowe początki okien
        x = torch.stack([d[i:i + cfg.block_size] for i in ix])               # wejście  [B, T]
        y = torch.stack([d[i + 1:i + 1 + cfg.block_size] for i in ix])       # cel: ten sam tekst o 1 token dalej
        return x.to(device), y.to(device)

    @torch.no_grad()
    def estimate_loss(iters=20):
        model.eval()
        wynik = {}
        for split in ("train", "val"):
            wynik[split] = sum(model(*get_batch(split))[1].item() for _ in range(iters)) / iters
        model.train()
        return wynik

    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, betas=(0.9, 0.99), weight_decay=0.01)

    def lr_at(step):
        """Rozgrzewka przez 100 kroków, potem łagodny spadek (cosinus) do 10%."""
        if step < 100:
            return args.lr * (step + 1) / 100
        postep = (step - 100) / max(1, args.kroki - 100)
        return args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * postep)))

    prompt = "Ola ma psa. Pies śpi na łące. Gdzie jest pies? Pies jest"
    historia, ewaluacje, probki = [], [], []
    t0 = time.perf_counter()
    model.train()
    for step in range(args.kroki + 1):
        if step % 250 == 0 or step == args.kroki:
            straty = estimate_loss()
            ids, out = generate(model, tok, prompt, 30, temperature=0, seed=0)
            model.train()
            probka = tok.decode(out)
            ewaluacje.append({"krok": step, **straty})
            probki.append({"krok": step, "tekst": probka})
            print(f"krok {step:5d}  strata train {straty['train']:.3f}  val {straty['val']:.3f}"
                  f"  ({time.perf_counter() - t0:.0f} s)  ...{prompt[-12:]}|{probka!r}")
        if step == args.kroki:
            break

        for g in opt.param_groups:
            g["lr"] = lr_at(step)
        x, y = get_batch("train")
        logits, loss = model(x, y)                   # 1. forward: [B, T, V] logitów i jedna liczba straty
        opt.zero_grad(set_to_none=True)              # 2. stare gradienty precz
        loss.backward()                              # 3. backward: .grad dla każdej wagi
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)   # przytnij zbyt duże gradienty
        opt.step()                                   # 4. aktualizacja wag
        if step % 10 == 0:
            historia.append([step, round(loss.item(), 4), lr_at(step)])

    torch.save({"config": asdict(cfg), "model": model.state_dict()}, KATALOG / "model.pt")
    (KATALOG / "trening.json").write_text(json.dumps({
        "urzadzenie": str(device), "kroki": args.kroki, "batch": args.batch, "lr": args.lr,
        "czas_s": round(time.perf_counter() - t0, 1), "tokenow": len(data),
        "historia": historia, "ewaluacje": ewaluacje, "probki": probki, "prompt": prompt,
    }, ensure_ascii=False), encoding="utf-8")
    print(f"zapisano {KATALOG / 'model.pt'}")


if __name__ == "__main__":
    main()
