import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "nie"]

E = torch.tensor([[-0.7, -2.1],  # .
                  [ 2.4,  1.9],  # kot
                  [ 0.4,  2.9],  # lubi
                  [ 2.8, -1.1],  # mleko
                  [-4.8,  1.9],  # pies
                  [ 2.7, -1.2],  # kość
                  [-0.7, -3.4]])  # nie

P = torch.tensor([[-0.5, -1.6],  # miejsce 0
                  [ 0.1,  3.4],  # miejsce 1
                  [-0.5, -2.9],  # miejsce 2
                  [ 1.2,  2.6],  # miejsce 3
                  [-0.5, -2.7],  # miejsce 4
                  [ 1.5,  1.3]])  # miejsce 5

Wq = torch.tensor([[0.8,  0.9],
                   [0.7, -1.2]])
Wk = torch.tensor([[1.1,  0.0],
                   [0.4, -0.7]])

W = torch.tensor([[ 4.7, -0.6],  # .
                  [-2.8, -2.2],  # kot
                  [ 0.1,  6.0],  # lubi
                  [ 1.5,  1.9],  # mleko
                  [ 0.2, -2.7],  # pies
                  [-2.4,  1.4],  # kość
                  [-1.3, -3.9]])  # nie
b = torch.tensor([-0.7, 1.4, -6.0, 2.8, 3.4, 1.4, -2.3])

tekst = [0]

for krok in range(6):
    slowa = E[tekst]
    miejsca = P[:len(tekst)]
    e = slowa + miejsca
    Q = e @ Wq.T
    K = e @ Wk.T
    O = Q @ K.T
    maska = torch.tril(torch.ones(len(tekst), len(tekst)))
    O = O.masked_fill(maska == 0, float("-inf"))
    A = torch.softmax(O, dim=1)
    X = A @ e
    Z = X @ W.T + b
    p = torch.softmax(Z[-1], dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst[1:]))
