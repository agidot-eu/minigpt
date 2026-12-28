import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]
N = 2

E = torch.tensor([[-0.6, -0.9],  # .
                  [ 1.9, -0.2],  # kot
                  [-1.2,  0.7],  # lubi
                  [ 1.3, -1.8],  # mleko
                  [ 0.3,  1.9],  # pies
                  [ 1.5, -1.8],  # kość
                  [ 1.4,  1.3]])  # bardzo

W = torch.tensor([[-0.7,  2.3,  1.4, -2.2],  # .
                  [-0.6, -1.9, -1.7, -1.9],  # kot
                  [ 0.1,  0.0,  2.7,  2.8],  # lubi
                  [ 2.4,  0.2, -1.5,  0.4],  # mleko
                  [-0.6, -1.9, -1.7, -1.9],  # pies
                  [ 0.5,  2.5, -1.6,  0.3],  # kość
                  [-1.1, -1.2,  2.3,  2.5]])  # bardzo
b = torch.tensor([-0.6, -0.1, 1.1, -0.1, -0.1, -0.3, 0.1])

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
