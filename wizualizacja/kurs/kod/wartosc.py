import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "nie"]

E = torch.tensor([[-0.3,  0.6],  # .
                  [ 0.5, -3.7],  # kot
                  [ 4.8,  0.2],  # lubi
                  [-1.6,  1.5],  # mleko
                  [ 1.6,  1.1],  # pies
                  [-2.2,  1.1],  # kość
                  [ 0.1,  3.4]])  # nie

P = torch.tensor([[-1.1, -0.7],  # miejsce 0
                  [-0.1, -2.1],  # miejsce 1
                  [ 0.7,  4.5],  # miejsce 2
                  [-0.1, -2.1],  # miejsce 3
                  [ 1.1,  0.9],  # miejsce 4
                  [ 0.9,  0.1]])  # miejsce 5

Wq = torch.tensor([[-1.2,  1.0],
                   [-1.0, -0.8]])
Wk = torch.tensor([[ 0.7, 0.9],
                   [-1.0, 0.8]])
Wv = torch.tensor([[-1.6,  2.6],
                   [-1.0, -1.8]])

W = torch.tensor([[-2.3, -2.9],  # .
                  [ 4.1, -0.3],  # kot
                  [-1.6,  2.1],  # lubi
                  [-2.8,  1.8],  # mleko
                  [ 3.0, -0.7],  # pies
                  [-3.9, -0.9],  # kość
                  [ 3.5,  0.8]])  # nie
b = torch.tensor([-0.5, -0.9, 3.3, -2.9, 2.3, -1.0, -0.3])

tekst = [0]

for krok in range(6):
    slowa = E[tekst]
    miejsca = P[:len(tekst)]
    e = slowa + miejsca
    q = Wq @ e[-1]
    K = e @ Wk.T
    V = e @ Wv.T
    o = K @ q / 2 ** 0.5
    a = torch.softmax(o, dim=0)
    x = a @ V
    z = W @ x + b
    p = torch.softmax(z, dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst[1:]))
