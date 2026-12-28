import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

zdania = ["kot lubi mleko .", "pies lubi kość .",
          "kot bardzo lubi mleko .", "pies bardzo lubi kość ."]

torch.manual_seed(205)
E = torch.randn(7, 2)
W = torch.zeros(7, 2)
b = torch.zeros(7)

for runda in range(3000):
    for zdanie in zdania:
        numery = [0] + [slownik.index(s) for s in zdanie.split()]
        for i in range(1, len(numery)):
            tokeny, cel = numery[:i], numery[i]
            x = E[tokeny].mean(dim=0)
            p = torch.softmax(W @ x + b, dim=0)
            dz = p - torch.eye(7)[cel]
            dx = dz @ W
            W = W - 0.05 * torch.outer(dz, x)
            b = b - 0.05 * dz
            for t in tokeny:
                E[t] = E[t] - 0.05 * dx / i

print((E * 10).round() / 10)
print((W * 10).round() / 10)
print((b * 10).round() / 10)
