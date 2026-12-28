import torch

slownik = [".", "mały", "kot", "pije", "mleko",
           "duży", "wodę", "pies"]

E = torch.tensor([[ 0.7,  1.2,  1.3,  1.1],  # .
                  [-1.0, -1.5,  0.6,  1.4],  # mały
                  [-1.2,  0.1, -1.4, -0.7],  # kot
                  [ 0.4, -0.9, -0.6,  0.5],  # pije
                  [ 1.1,  0.3, -1.4, -1.4],  # mleko
                  [-1.0, -0.8,  1.8, -0.5],  # duży
                  [ 0.8,  0.0,  0.7,  0.6],  # wodę
                  [-0.4,  0.4, -1.2,  0.9]])  # pies

P = torch.tensor([[-0.2, -0.8, -0.3,  2.1],  # miejsce 0
                  [-1.2,  0.0, -0.3, -1.4],  # miejsce 1
                  [ 0.4,  0.0, -1.5,  2.0],  # miejsce 2
                  [ 0.5, -1.1, -0.2, -0.4],  # miejsce 3
                  [ 1.1, -0.6,  0.4,  0.2]])  # miejsce 4

Wq = torch.tensor([[[[-1.8,  0.3,  1.2,  0.5],  # warstwa 0, głowa 0
                     [-0.4, -2.7, -1.2,  0.2]],
                    [[ 0.5,  1.2, -2.3,  0.9],  # warstwa 0, głowa 1
                     [-1.3,  0.4,  0.1,  0.0]]],
                   [[[ 0.0, -1.5,  0.6,  2.2],  # warstwa 1, głowa 0
                     [-0.5,  0.9,  0.0, -0.9]],
                    [[-1.5, -0.4, -1.8, -1.1],  # warstwa 1, głowa 1
                     [ 1.8,  0.4,  1.4, -0.4]]]])
Wk = torch.tensor([[[[-0.4, -0.5,  1.3,  0.0],  # warstwa 0, głowa 0
                     [-1.3, -0.3, -0.8,  0.7]],
                    [[ 1.8,  1.1, -1.3, -1.2],  # warstwa 0, głowa 1
                     [ 0.5,  0.5, -1.5,  0.9]]],
                   [[[ 0.5, -0.8, -0.2,  0.4],  # warstwa 1, głowa 0
                     [ 0.2,  1.2,  0.2, -0.7]],
                    [[ 0.7, -1.2, -1.0,  1.5],  # warstwa 1, głowa 1
                     [ 0.9, -1.2, -1.6,  1.8]]]])
Wv = torch.tensor([[[[-0.3,  1.1,  1.6,  0.7],  # warstwa 0, głowa 0
                     [-0.6,  1.1,  0.2,  0.7]],
                    [[ 0.9, -1.2, -1.5, -0.5],  # warstwa 0, głowa 1
                     [-0.1,  1.5,  1.6,  0.3]]],
                   [[[ 0.1, -0.5, -0.9, -0.6],  # warstwa 1, głowa 0
                     [-0.6,  0.4,  0.0,  1.6]],
                    [[ 0.0,  1.6,  0.6,  0.7],  # warstwa 1, głowa 1
                     [-1.8, -1.6,  0.5,  0.1]]]])

Wo = torch.tensor([[[-0.1,  0.1, -0.2, -0.1],  # warstwa 0
                    [-0.4,  0.1,  0.3,  0.0],
                    [ 0.1,  0.1,  0.1, -0.1],
                    [ 0.8,  0.0, -0.2,  0.8]],
                   [[-0.6, -0.3,  0.1, -1.0],  # warstwa 1
                    [-0.5, -0.2, -0.4,  0.7],
                    [ 0.5, -0.2,  0.0,  0.7],
                    [ 1.0, -0.2,  0.6,  0.5]]])

W1 = torch.tensor([[[ 1.0,  0.4,  1.0,  0.2],  # warstwa 0
                    [ 0.8,  0.2, -1.5,  0.5],
                    [ 0.4, -0.3,  0.6,  0.4],
                    [-0.1,  0.1, -0.5,  0.5]],
                   [[ 0.1, -0.1, -0.4, -0.3],  # warstwa 1
                    [-0.1,  0.1,  0.0,  0.5],
                    [ 0.3,  0.2,  0.1,  0.8],
                    [-0.3,  0.3,  0.0,  0.6]]])
b1 = torch.tensor([[0.3, -0.2, 0.0, -0.1],  # warstwa 0
                   [0.1,  0.0, 0.1,  0.0]])  # warstwa 1
W2 = torch.tensor([[[-0.1,  0.0, -0.8, -0.2],  # warstwa 0
                    [ 1.2, -0.5, -0.1,  0.0],
                    [ 0.0, -0.2,  1.3,  0.1],
                    [ 0.3,  0.0, -0.8, -0.9]],
                   [[ 0.4,  0.2,  0.4,  1.5],  # warstwa 1
                    [ 0.2, -0.1,  0.4,  0.1],
                    [ 0.0,  0.1,  0.1, -1.1],
                    [-0.1, -0.6, -0.1, -0.4]]])

W = torch.tensor([[ 2.1,  2.3,  0.6, -2.2],  # .
                  [ 1.1,  0.6,  0.6,  2.2],  # mały
                  [-2.5,  0.4,  1.0, -0.1],  # kot
                  [-0.4,  1.2, -3.3,  0.3],  # pije
                  [-0.5, -3.4,  0.8,  0.2],  # mleko
                  [ 1.1,  0.6,  0.6,  2.2],  # duży
                  [ 1.7, -2.0, -1.2, -2.5],  # wodę
                  [-2.5,  0.4,  1.0, -0.1]])  # pies
b = torch.tensor([0.2, 0.0, -0.1, 0.0, 0.0, 0.0, 0.1, -0.1])

def norma(e):
    r = (e.pow(2).mean(dim=1, keepdim=True) + 1e-5) ** 0.5
    return e / r

def warstwa(e, n):
    maska = torch.tril(torch.ones(len(e), len(e)))
    x = norma(e)
    Q, K, V = x @ Wq[n].mT, x @ Wk[n].mT, x @ Wv[n].mT
    O = (Q @ K.mT / 2 ** 0.5).masked_fill(maska == 0, float("-inf"))
    G = torch.softmax(O, dim=2) @ V
    G = torch.cat([G[0], G[1]], dim=1)
    e = e + G @ Wo[n].T
    H = torch.relu(norma(e) @ W1[n].T + b1[n])
    return e + H @ W2[n].T

tekst = [0]

for krok in range(5):
    e = E[tekst] + P[:len(tekst)]
    e = warstwa(e, 0)
    e = warstwa(e, 1)
    z = W @ norma(e)[-1] + b
    p = torch.softmax(z, dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst[1:]))
