import torch
from torch.nn.functional import cross_entropy

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "nie"]
zdania = [[0, 1, 2, 3, 0], [0, 4, 2, 5, 0], [0, 6, 1, 4, 2, 5, 0], [0, 6, 4, 1, 2, 3, 0]]
KAT = 0.5

torch.manual_seed(1176)
E = torch.randn(7, 2)
Wq, Wk, Wv = torch.randn(2, 2), torch.randn(2, 2), torch.randn(2, 2)
W, b = torch.zeros(7, 2), torch.zeros(7)
wagi = [E, Wq, Wk, Wv, W, b]
for M in wagi:
    M.requires_grad_()

def obroc(M):
    kat = torch.arange(len(M)) * KAT
    c, s = torch.cos(kat), torch.sin(kat)
    x, y = M[:, 0], M[:, 1]
    return torch.stack([x * c - y * s, x * s + y * c], dim=1)

def model(tokeny):
    e = E[tokeny]
    Q = obroc(e @ Wq.T)
    K = obroc(e @ Wk.T)
    V = e @ Wv.T
    O = Q @ K.T / 2 ** 0.5
    maska = torch.tril(torch.ones(len(tokeny), len(tokeny)))
    O = O.masked_fill(maska == 0, float("-inf"))
    A = torch.softmax(O, dim=1)
    X = A @ V
    return X @ W.T + b

for runda in range(4000):
    for zdanie in zdania:
        tokeny, cele = zdanie[:-1], torch.tensor(zdanie[1:])
        blad = cross_entropy(model(tokeny), cele, reduction="sum")
        blad.backward()
        with torch.no_grad():
            for M in wagi:
                M -= 0.01 * M.grad
                M.grad = None

for M in wagi:
    print((M * 10).round() / 10)
