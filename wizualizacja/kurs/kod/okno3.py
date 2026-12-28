import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]
N = 3

E = torch.tensor([[-0.5, -0.6],  # .
                  [ 2.2, -0.4],  # kot
                  [-2.3,  0.6],  # lubi
                  [ 0.1, -0.5],  # mleko
                  [ 0.9,  1.9],  # pies
                  [ 0.9, -1.0],  # kość
                  [ 2.0,  2.0]])  # bardzo

W = torch.tensor([[ 2.0,  2.2, -1.4,  0.6,  0.5, -0.5],  # .
                  [-0.7, -0.9, -0.8, -1.5, -1.5, -2.0],  # kot
                  [-1.1, -1.4,  0.9,  0.7,  2.4,  2.0],  # lubi
                  [ 1.7, -1.0,  2.8, -0.3, -0.9,  0.3],  # mleko
                  [-0.7, -0.9, -0.8, -1.5, -1.4, -2.0],  # pies
                  [-1.4,  1.9,  0.1,  3.0, -1.5,  0.2],  # kość
                  [ 0.2,  0.1, -0.9, -1.1,  2.4,  2.0]])  # bardzo
b = torch.tensor([0.2, 0.1, 0.1, -0.3, 0.2, -0.1, -0.1])

tekst = [0] * N

for krok in range(10):
    okno = tekst[-N:]
    x = torch.cat([E[t] for t in okno])
    z = W @ x + b
    p = torch.softmax(z, dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst[N:]))
