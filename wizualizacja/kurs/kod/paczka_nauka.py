import torch
from torch.nn.functional import cross_entropy

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "nie"]
tekst = torch.tensor([0, 1, 2, 3, 0, 4, 2, 5, 0, 6, 1, 4, 2, 5, 0, 6, 4, 1, 2, 3, 0])
torch.manual_seed(27)
E = torch.randn(7, 2)
Wq, Wk, Wv = torch.randn(2, 2), torch.randn(2, 2), torch.randn(2, 2)
W, b = torch.zeros(7, 2), torch.zeros(7)
wagi = [E, Wq, Wk, Wv, W, b]
for M in wagi:
    M.requires_grad_()
T, B, KAT = 6, 4, 0.5

def obroc(M):
    kat = torch.arange(T) * KAT
    c, s = torch.cos(kat), torch.sin(kat)
    x, y = M[..., 0], M[..., 1]
    return torch.stack([x * c - y * s, x * s + y * c], dim=2)

def model(tokeny):
    e = E[tokeny]
    Q = obroc(e @ Wq.T)
    K = obroc(e @ Wk.T)
    V = e @ Wv.T
    O = Q @ K.mT / 2 ** 0.5
    maska = torch.tril(torch.ones(T, T))
    A = torch.softmax(O.masked_fill(maska == 0, float("-inf")), dim=2)
    X = A @ V
    z = X @ W.T + b
    return z

def paczka():
    start = torch.randint(len(tekst) - T, (B,))
    tokeny = torch.stack([tekst[i:i + T] for i in start])
    cele = torch.stack([tekst[i + 1:i + T + 1] for i in start])
    return tokeny, cele

opt = torch.optim.Adam(wagi, lr=0.02)
for krok in range(3000):
    tokeny, cele = paczka()
    z = model(tokeny)
    blad = cross_entropy(z.reshape(B * T, 7), cele.reshape(B * T))
    blad.backward()
    opt.step()
    opt.zero_grad()

print(blad)
