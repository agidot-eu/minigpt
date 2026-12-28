import torch

slownik = [".", "kot", "pies", "pije", "je",
           "mleko", "wodę", "rybę", "kość"]

E = torch.tensor([[ 0.0, -0.8],  # .
                  [ 0.7, -1.2],  # kot
                  [ 0.9,  1.2],  # pies
                  [-1.7,  1.3],  # pije
                  [ 1.2,  3.0],  # je
                  [ 0.3,  0.0],  # mleko
                  [-0.7,  1.7],  # wodę
                  [-0.3,  0.8],  # rybę
                  [-0.5,  1.9]])  # kość

P = torch.tensor([[-0.5, 0.2],  # miejsce 0
                  [ 1.2, 0.4],  # miejsce 1
                  [-2.9, 2.6],  # miejsce 2
                  [ 0.7, 1.6]])  # miejsce 3

Wq = torch.tensor([[[-0.3, 0.3], [ 1.5, 0.4]],  # głowa 0
                   [[ 0.7, 0.4], [-0.8, 0.1]]])  # głowa 1
Wk = torch.tensor([[[ 1.0, 0.3], [-1.6, 0.4]],  # głowa 0
                   [[-1.4, 1.1], [-0.9, 0.6]]])  # głowa 1
Wv = torch.tensor([[[-0.6,  2.3], [ 1.5, -1.6]],  # głowa 0
                   [[ 0.3, -1.5], [ 2.4,  1.3]]])  # głowa 1

W = torch.tensor([[ 1.9, -1.6, -0.4,  0.2],  # .
                  [-0.5,  0.0,  1.4, -2.2],  # kot
                  [-0.5,  0.0,  1.4, -2.3],  # pies
                  [-1.5,  0.5,  0.8,  2.1],  # pije
                  [-1.6,  0.5,  0.8,  2.1],  # je
                  [-0.3,  0.8, -0.8, -0.7],  # mleko
                  [ 1.4, -0.5, -0.9, -0.9],  # wodę
                  [-0.2,  0.8, -1.1,  0.8],  # rybę
                  [ 1.5, -0.4, -1.3,  0.9]])  # kość
b = torch.tensor([0.0, 0.2, 0.2, 1.1, 1.1, -1.0, -0.2, -1.2, -0.2])

tekst = [0]

for krok in range(4):
    slowa = E[tekst]
    miejsca = P[:len(tekst)]
    e = slowa + miejsca
    Q = e @ Wq.mT
    K = e @ Wk.mT
    V = e @ Wv.mT
    O = Q @ K.mT / 2 ** 0.5
    maska = torch.tril(torch.ones(len(tekst), len(tekst)))
    O = O.masked_fill(maska == 0, float("-inf"))
    A = torch.softmax(O, dim=2)
    G = A @ V
    X = torch.cat([G[0], G[1]], dim=1)
    Z = X @ W.T + b
    p = torch.softmax(Z[-1], dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst[1:]))
