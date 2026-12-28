import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

E = torch.tensor([[-1.0, -1.0],  # .
                  [-0.8,  1.9],  # kot
                  [ 3.2, -1.6],  # lubi
                  [ 5.9,  0.2],  # mleko
                  [-0.9,  1.3],  # pies
                  [ 5.9,  0.2],  # kość
                  [-5.3, -0.5]])  # bardzo

Wq = torch.tensor([[ 1.1,  1.6],
                   [-0.7, -0.9]])
Wk = torch.tensor([[ 1.1,  1.4],
                   [-1.2, -1.4]])

W = torch.tensor([[ 5.8,  0.8],  # .
                  [-1.5, -4.8],  # kot
                  [-5.4,  4.1],  # lubi
                  [ 3.4,  3.7],  # mleko
                  [-1.5, -4.8],  # pies
                  [ 3.6, -3.1],  # kość
                  [-4.3,  4.2]])  # bardzo
b = torch.tensor([-4.3, 0.6, -1.1, 2.1, 0.6, 2.1, 0.0])

tekst = [0]

for krok in range(10):
    e = E[tekst]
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
