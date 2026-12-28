import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

napis = "kot lubi mleko . pies lubi kość ." \
        " kot bardzo lubi mleko . pies bardzo lubi kość ."
numery = [slownik.index(s) for s in (". " + napis).split()]

W = torch.zeros(7, 7)
for runda in range(200):
    for token, cel in zip(numery, numery[1:]):
        p = torch.softmax(W[token], dim=0)
        t = torch.eye(7)[cel]
        W[token] = W[token] - 0.2 * (p - t)

ile = torch.zeros(7, 7)
for token, cel in zip(numery, numery[1:]):
    ile[token, cel] = ile[token, cel] + 1
P = ile / ile.sum(dim=1, keepdim=True)

print((W * 10).round() / 10)
print(torch.softmax(W, dim=1))
print(P)
