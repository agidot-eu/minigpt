import math
import random
import re
import torch
from collections import Counter
from torch.nn.functional import cross_entropy, silu
from historie import korpus

# 1. tokenizer z części 15, tu na kawałkach zaczynających się od spacji
def potnij(tekst):
    return re.findall(r" ?[^\W\d_]+| ?[^\s\w]+|\s+", tekst)

def sklej(kawalek, para):
    nowe, i = [], 0
    while i < len(kawalek):
        if tuple(kawalek[i:i + 2]) == para:
            nowe.append(para[0] + para[1])
            i += 2
        else:
            nowe.append(kawalek[i])
            i += 1
    return nowe

tekst = korpus()
slownik, sklejenia = sorted(set(tekst)), []
ile = Counter(potnij(tekst))
kawalki = {k: list(k) for k in ile}
while len(slownik) < 160:
    pary = Counter()
    for k, n in ile.items():
        for p in zip(kawalki[k], kawalki[k][1:]):
            pary[p] += n
    para = max(pary, key=pary.get)
    slownik.append(para[0] + para[1])
    sklejenia.append(para)
    kawalki = {k: sklej(v, para) for k, v in kawalki.items()}

numer = {t: i for i, t in enumerate(slownik)}
dane = torch.tensor([numer[t] for k in potnij(tekst) for t in kawalki[k]])
granica = int(0.9 * len(dane))
do_nauki, do_proby = dane[:granica], dane[granica:]

# 2. liczby na start
torch.manual_seed(1)
def losowe(*ksztalt, skala=32 ** -0.5):
    return (torch.randn(*ksztalt) * skala).requires_grad_()

E = losowe(160, 32)
Wq, Wk, Wv = losowe(2, 32, 32), losowe(2, 32, 32), losowe(2, 32, 32)
Wo = losowe(2, 32, 32, skala=0.09)
W1, W3 = losowe(2, 64, 32), losowe(2, 64, 32)
W2 = losowe(2, 32, 64, skala=0.09)
g = torch.ones(5, 32, requires_grad=True)
W = losowe(160, 32, skala=0.02)
wagi = [E, Wq, Wk, Wv, Wo, W1, W3, W2, g, W]

# 3. model: te same linie co w generatorze, tylko z paczką z przodu
T, B = 64, 32
katy = torch.arange(T)[:, None] * 100 ** (-torch.arange(8) / 8)
c, s = torch.cos(katy), torch.sin(katy)

def obroc(M):
    x, y = M[..., 0::2], M[..., 1::2]
    return torch.stack([x * c - y * s, x * s + y * c], dim=-1).flatten(-2)

def norma(e, g):
    return e / (e.pow(2).mean(dim=-1, keepdim=True) + 1e-5) ** 0.5 * g

def glowy(M):
    return M.reshape(-1, T, 2, 16).transpose(1, 2)

maska = torch.tril(torch.ones(T, T)) == 0

def model(X):
    e = E[X]
    for n in range(2):
        x = norma(e, g[2 * n])
        Q, K, V = obroc(glowy(x @ Wq[n].T)), obroc(glowy(x @ Wk[n].T)), glowy(x @ Wv[n].T)
        A = torch.softmax((Q @ K.mT / 4).masked_fill(maska, -math.inf), dim=-1)
        e = e + (A @ V).transpose(1, 2).reshape(-1, T, 32) @ Wo[n].T
        x = norma(e, g[2 * n + 1])
        e = e + (silu(x @ W1[n].T) * (x @ W3[n].T)) @ W2[n].T
    return norma(e, g[4]) @ W.T

# 4. nauka: Adam z części 17, paczka z części 18
def paczka(dane):
    starty = torch.randint(len(dane) - T, (B,))
    return (torch.stack([dane[i:i + T] for i in starty]),
            torch.stack([dane[i + 1:i + T + 1] for i in starty]))

def blad(X, Y):
    return cross_entropy(model(X).reshape(-1, 160), Y.reshape(-1))

krok_nauki = torch.optim.AdamW(wagi, lr=0.003, betas=(0.9, 0.99), weight_decay=0.01)
for krok in range(2001):
    if krok % 100 == 0:
        with torch.no_grad():
            print(krok, sum(blad(*paczka(do_proby)).item() for _ in range(10)) / 10, flush=True)
    for grupa in krok_nauki.param_groups:
        rozgrzewka = min(1, (krok + 1) / 100)
        grupa["lr"] = 0.003 * rozgrzewka * (0.55 + 0.45 * math.cos(math.pi * krok / 2000))
    b = blad(*paczka(do_nauki))
    krok_nauki.zero_grad()
    b.backward()
    krok_nauki.step()

torch.save({"slownik": slownik, "sklejenia": sklejenia,
            "wagi": [M.detach().half() for M in wagi]}, "model.pt")
