import torch
from torch.nn.functional import silu
from model_tokeny import slownik, zakoduj

wagi = torch.load("model.pt")["wagi"]
E, Wq, Wk, Wv, Wo, W1, W3, W2, g, W = [M.float() for M in wagi]
tekst = zakoduj("Ola ma psa. Pies śpi na łące. Gdzie jest pies?")
TEMP = 0.5

def obroc(M):
    kat = torch.arange(M.shape[1])[:, None] * 100 ** (-torch.arange(8) / 8)
    c, s = torch.cos(kat), torch.sin(kat)
    x, y = M[..., 0::2], M[..., 1::2]
    return torch.stack([x * c - y * s, x * s + y * c], dim=-1).flatten(-2)

def norma(e, g):
    return e / (e.pow(2).mean(dim=1, keepdim=True) + 1e-5) ** 0.5 * g

def glowy(M):
    return M.reshape(-1, 2, 16).transpose(0, 1)

for krok in range(60):
    e = E[tekst]
    maska = torch.tril(torch.ones(len(tekst), len(tekst))) == 0
    for n in range(2):
        x = norma(e, g[2 * n])
        Q = obroc(glowy(x @ Wq[n].T))
        K = obroc(glowy(x @ Wk[n].T))
        V = glowy(x @ Wv[n].T)
        O = Q @ K.mT / 16 ** 0.5
        A = torch.softmax(O.masked_fill(maska, float("-inf")), dim=2)
        X = (A @ V).transpose(0, 1).reshape(-1, 32)
        e = e + X @ Wo[n].T
        x = norma(e, g[2 * n + 1])
        e = e + (silu(x @ W1[n].T) * (x @ W3[n].T)) @ W2[n].T
    z = W @ norma(e, g[4])[-1]
    p = torch.softmax(z / TEMP, dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == slownik.index("\n"):
        break

print("".join(slownik[t] for t in tekst))
