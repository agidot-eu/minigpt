import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

E = torch.tensor([[ 1.6, -1.6],  # .
                  [ 0.4,  0.6],  # kot
                  [-1.7,  1.7],  # lubi
                  [-1.3, -2.2],  # mleko
                  [ 0.4,  0.6],  # pies
                  [-1.2, -2.4],  # kość
                  [ 2.6,  2.5]])  # bardzo

W = torch.tensor([[-2.2, -3.2],  # .
                  [ 2.6, -2.6],  # kot
                  [ 1.7,  1.8],  # lubi
                  [-2.6,  3.0],  # mleko
                  [ 2.6, -2.6],  # pies
                  [-2.6,  3.0],  # kość
                  [ 0.5,  0.6]])  # bardzo
b = torch.tensor([0.0, -0.7, 1.9, -1.9, -0.6, -1.9, 3.1])

tekst = [slownik.index(".")]

for krok in range(20):
    token = tekst[-1]
    e = E[token]
    z = W @ e + b
    p = torch.softmax(z, dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)

print(" ".join(slownik[t] for t in tekst))
