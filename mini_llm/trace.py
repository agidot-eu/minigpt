"""
Zrzut wnętrza wytrenowanego MiniGPT dla wizualizacji (../wizualizacja/slad.js).

    python trace.py

Zapisuje prawdziwe liczby:
  - wszystkie wagi (model jest mały, ~30 tys. liczb),
  - jeden krok TRENINGU na jednej historii: aktywacje, logity, strata, gradienty,
  - PREFILL promptu i każdy krok DECODE: aktywacje, Q, K, V, wagi atencji, logity,
  - tokenizer, historię treningu i kody źródłowe.

Przeglądarka liczy model sama (ten sam algorytm w JavaScript); liczby z PyTorcha
służą do sprawdzenia, że oba liczą to samo, a gradienty są tylko stąd.
"""
import json
from pathlib import Path

import torch
import torch.nn.functional as F

import model as M
from generate import generate, wczytaj

TU = Path(__file__).parent
CEL = TU.parent / "wizualizacja" / "slad.js"
PROMPT = "Ola ma psa. Pies śpi na łące. Gdzie jest pies? Pies jest"
PRZYKLAD_TRENINGU = "Ola ma psa. Pies śpi na łące. Gdzie jest pies? Pies jest na łące.\n"


def liczby(t: torch.Tensor, cyfry=4):
    """Tensor -> {s: kształt, d: płaska lista}; -inf (maska) zapisujemy jako null."""
    t = t.detach().float().cpu()
    if t.dim() > 1 and t.size(0) == 1:
        t = t[0]                                   # batch = 1, pomijamy ten wymiar
    d = [None if x == float("-inf") else float(f"{x:.{cyfry}g}") for x in t.flatten().tolist()]
    return {"s": list(t.shape), "d": d}


class Nagrywarka:
    """Zbiera tensory z hooków (wyjścia modułów) i z model.PODGLAD (wnętrze atencji)."""

    def __init__(self, model):
        self.biezace = {}
        self.uchwyty = []
        for nazwa, modul in model.named_modules():
            if nazwa and not isinstance(modul, (torch.nn.ModuleList, torch.nn.Dropout)):
                self.uchwyty.append(modul.register_forward_hook(self._hook(nazwa)))
        M.PODGLAD = lambda nazwa, t: self.biezace.__setitem__(nazwa, t.detach().clone())

    def _hook(self, nazwa):
        def hook(modul, wejscie, wyjscie):
            self.biezace[nazwa] = wyjscie.detach().clone()
        return hook

    def zabierz(self):
        d, self.biezace = self.biezace, {}
        return d

    def zamknij(self):
        for u in self.uchwyty:
            u.remove()
        M.PODGLAD = None


def krok_treningu(model, tok, nagr):
    ids = tok.encode(PRZYKLAD_TRENINGU)
    x = torch.tensor([ids[:-1]])
    y = torch.tensor([ids[1:]])
    model.train()
    model.zero_grad(set_to_none=True)
    logits, loss = model(x, y)
    logits.retain_grad()                          # chcemy zobaczyć dL/dlogity
    akt = nagr.zabierz()
    loss.backward()
    model.eval()

    probs = F.softmax(logits[0], dim=-1)
    p_cel = probs[torch.arange(len(ids) - 1), y[0]]
    return {
        "tekst": PRZYKLAD_TRENINGU, "x": ids[:-1], "y": ids[1:],
        "strata": round(loss.item(), 5),
        "strata_poz": [round(v, 4) for v in (-p_cel.log()).tolist()],
        "p_cel": [round(v, 4) for v in p_cel.tolist()],
        "akt": {k: liczby(v, 7 if k == "lm_head" else 4) for k, v in akt.items()},
        "grad_logity": liczby(logits.grad),
        "grad": {n: liczby(p.grad) for n, p in model.named_parameters()},
        "grad_norma": {n: round(p.grad.norm().item(), 6) for n, p in model.named_parameters()},
    }


def generacja(model, tok, nagr, n=12):
    kroki = []

    def na_krok(faza, logits):
        # przeglądarka liczy generację sama; zostawiamy logity i wagi atencji do sprawdzenia
        akt = nagr.zabierz()
        kroki.append({"faza": faza, "akt": {k: liczby(v, 7 if k == "lm_head" else 4) for k, v in akt.items()
                                             if k == "lm_head" or k.endswith("weights")}})

    ids, out = generate(model, tok, PROMPT, n, temperature=0, na_krok=na_krok)
    return {"prompt": PROMPT, "ids": ids, "nowe": out, "kroki": kroki}


def main():
    model, tok = wczytaj("cpu")
    nagr = Nagrywarka(model)
    trening = krok_treningu(model, tok, nagr)
    gen = generacja(model, tok, nagr)
    nagr.zamknij()

    wagi = {n: liczby(p, 6) for n, p in model.state_dict().items() if n != "lm_head.weight"}
    slad = {
        "config": model.cfg.__dict__,
        "parametry": model.num_params(),
        "tokenizer": {"vocab": tok.vocab, "merges": tok.merges, "n_chars": tok.n_chars},
        "historia": json.loads((TU / "wyniki" / "trening.json").read_text(encoding="utf-8")),
        "wagi": wagi,
        "trening": trening,
        "generacja": gen,
        "zrodla": {f: (TU / f).read_text(encoding="utf-8")
                   for f in ("model.py", "train.py", "generate.py", "tokenizer.py", "tekst.py")},
    }
    CEL.parent.mkdir(exist_ok=True)
    CEL.write_text("window.SLAD = " + json.dumps(slad, ensure_ascii=False, separators=(",", ":")) + ";\n",
                   encoding="utf-8")
    print(f"zapisano {CEL} ({CEL.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
