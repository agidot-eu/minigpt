import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

E = torch.tensor([[-0.9, -1.5],  # .
                  [-3.5,  0.7],  # kot
                  [ 5.7,  1.2],  # lubi
                  [ 5.1, -4.2],  # mleko
                  [-3.0,  5.3],  # pies
                  [ 6.4, -6.1],  # kość
                  [ 1.8,  1.0]])  # bardzo

W = torch.tensor([[ 9.1, -5.5],  # .
                  [-2.2, -4.8],  # kot
                  [-4.6,  3.8],  # lubi
                  [ 3.2,  0.0],  # mleko
                  [-2.2, -4.9],  # pies
                  [ 4.6,  7.3],  # kość
                  [-7.9,  4.1]])  # bardzo
b = torch.tensor([-1.2, -0.8, 3.0, 5.7, -0.8, -2.2, -3.8])

tekst = [0]

for krok in range(10):
    T = len(tekst)
    A = torch.tril(torch.ones(T, T))
    A = A / A.sum(dim=1, keepdim=True)
    X = A @ E[tekst]
    Z = X @ W.T + b
    p = torch.softmax(Z[-1], dim=0)
    nowy = int(torch.multinomial(p, 1))
    tekst.append(nowy)
    if nowy == 0:
        break

print(" ".join(slownik[t] for t in tekst[1:]))
