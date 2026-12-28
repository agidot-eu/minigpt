import torch

slownik = [".", "mały", "kot", "pije", "mleko",
           "duży", "wodę", "pies"]

E = torch.tensor([[-0.1, -0.5],  # .
                  [ 1.2,  0.3],  # mały
                  [ 0.3,  0.5],  # kot
                  [-0.5,  0.2],  # pije
                  [-1.0,  1.6],  # mleko
                  [ 1.1, -0.9],  # duży
                  [-0.2,  0.5],  # wodę
                  [ 1.5, -0.4]])  # pies

P = torch.tensor([[-0.9, -0.2],  # miejsce 0
                  [ 1.2,  0.6],  # miejsce 1
                  [-1.1, -1.0],  # miejsce 2
                  [ 0.5,  1.8],  # miejsce 3
                  [-1.5, -1.4]])  # miejsce 4

Wq = torch.tensor([[[ 1.4,  0.8], [ 0.3,  0.8]],  # warstwa 0
                   [[ 0.1, -0.2], [-0.7,  1.4]]])  # warstwa 1
Wk = torch.tensor([[[-2.5,  0.8], [-1.9, -0.8]],  # warstwa 0
                   [[ 1.4, -0.4], [ 0.4, -1.3]]])  # warstwa 1
Wv = torch.tensor([[[-0.9,  0.4], [-1.3, -1.7]],  # warstwa 0
                   [[ 2.0, -1.9], [-2.0, -0.9]]])  # warstwa 1

W1 = torch.tensor([[[ 0.5,  0.0], [-1.2, -0.1],
                    [ 0.7,  0.1], [ 0.2,  0.6]],  # warstwa 0
                   [[ 2.3, -0.5], [ 0.6,  0.2],
                    [ 1.3,  0.6], [-0.8, -0.3]]])  # warstwa 1
b1 = torch.tensor([[-0.1, 0.1,  0.1, 0.0],  # warstwa 0
                   [-0.1, 0.0, -0.1, 0.0]])  # warstwa 1
W2 = torch.tensor([[[ 0.3, -1.0,  0.8,  0.0],
                    [-0.2, -1.1,  0.6,  1.2]],  # warstwa 0
                   [[-0.4, -0.3,  0.9,  0.4],
                    [ 1.8, -0.7, -1.0, -0.3]]])  # warstwa 1

W = torch.tensor([[-0.5, -1.0],  # .
                  [-1.5, -0.1],  # mały
                  [-0.1,  1.7],  # kot
                  [ 1.0, -1.4],  # pije
                  [ 1.4, -1.1],  # mleko
                  [-1.5, -0.1],  # duży
                  [ 1.2,  0.4],  # wodę
                  [-0.1,  1.7]])  # pies
b = torch.tensor([-0.5, 0.0, 0.2, 0.3, 0.0, 0.1, -0.4, 0.2])

tekst = [0]

for krok in range(5):
    slowa = E[tekst]
    miejsca = P[:len(tekst)]
    e = slowa + miejsca
    maska = torch.tril(torch.ones(len(tekst), len(tekst)))
    for n in range(2):
        Q = e @ Wq[n].T
        K = e @ Wk[n].T
        V = e @ Wv[n].T
        O = Q @ K.T / 2 ** 0.5
        O = O.masked_fill(maska == 0, float("-inf"))
        A = torch.softmax(O, dim=1)
        e = e + A @ V
        H = torch.relu(e @ W1[n].T + b1[n])
        e = e + H @ W2[n].T
    z = W @ e[-1] + b
    p = torch.softmax(z, dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst[1:]))
