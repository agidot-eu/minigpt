import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

N = 3
zdania = ["kot lubi mleko .", "pies lubi kość .",
          "kot bardzo lubi mleko .", "pies bardzo lubi kość ."]

torch.manual_seed(205)
E = torch.randn(7, 2)
W = torch.zeros(7, 2 * N)
b = torch.zeros(7)

for runda in range(1000):
    for zdanie in zdania:
        numery = [0] * N + [slownik.index(s) for s in zdanie.split()]
        for i in range(N, len(numery)):
            okno, cel = numery[i - N:i], numery[i]
            x = torch.cat([E[t] for t in okno])
            p = torch.softmax(W @ x + b, dim=0)
            dz = p - torch.eye(7)[cel]
            dx = dz @ W
            W = W - 0.05 * torch.outer(dz, x)
            b = b - 0.05 * dz
            for q, t in enumerate(okno):
                E[t] = E[t] - 0.05 * dx[2 * q:2 * q + 2]

print((E * 10).round() / 10)
print((W * 10).round() / 10)
print((b * 10).round() / 10)
