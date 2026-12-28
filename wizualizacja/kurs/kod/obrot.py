import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "nie"]
E = torch.tensor([[-0.9, -0.7], [-3.0, 3.1], [4.4, 1.4], [-0.5, 1.4], [-0.3, 1.5], [-0.6, 1.3], [1.3, -3.1]])
Wq = torch.tensor([[1.1, 1.1], [-1.5, -0.7]])
Wk = torch.tensor([[0.3, 0.3], [2.3, 1.1]])
Wv = torch.tensor([[-1.5, -3.5], [3.0, -3.4]])
W = torch.tensor([[-2.8, 1.9], [1.9, 1.6], [-0.2, -2.0], [-0.9, -2.4], [3.0, 1.5], [-3.8, -0.8], [2.8, 0.2]])
b = torch.tensor([-0.6, 2.3, 4.7, -2.7, -2.5, -0.1, -1.2])
KAT = 0.5
tekst = [0, 6, 1, 4, 2]

def obroc(M):
    kat = torch.arange(len(M)) * KAT
    c, s = torch.cos(kat), torch.sin(kat)
    x, y = M[:, 0], M[:, 1]
    return torch.stack([x * c - y * s, x * s + y * c], dim=1)

for krok in range(20):
    e = E[tekst]
    Q = obroc(e @ Wq.T)
    K = obroc(e @ Wk.T)
    V = e @ Wv.T
    O = Q @ K.T / 2 ** 0.5
    maska = torch.tril(torch.ones(len(tekst), len(tekst)))
    O = O.masked_fill(maska == 0, float("-inf"))
    A = torch.softmax(O, dim=1)
    X = A @ V
    z = W @ X[-1] + b
    p = torch.softmax(z, dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst))
