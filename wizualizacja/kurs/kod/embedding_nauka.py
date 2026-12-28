import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

napis = "kot lubi mleko . pies lubi kość ." \
        " kot bardzo lubi mleko . pies bardzo lubi kość ."
numery = [slownik.index(s) for s in (". " + napis).split()]

torch.manual_seed(224)
E = torch.randn(7, 2)
W = torch.zeros(7, 2)
b = torch.zeros(7)

for runda in range(600):
    for token, cel in zip(numery, numery[1:]):
        e = E[token]
        p = torch.softmax(W @ e + b, dim=0)
        dz = p - torch.eye(7)[cel]
        de = dz @ W
        W = W - 0.05 * torch.outer(dz, e)
        b = b - 0.05 * dz
        E[token] = e - 0.05 * de

D = torch.cdist(E, E)

print((E * 10).round() / 10)
print((W * 10).round() / 10)
print((b * 10).round() / 10)
print(torch.softmax(E @ W.T + b, dim=1))
print(D)
