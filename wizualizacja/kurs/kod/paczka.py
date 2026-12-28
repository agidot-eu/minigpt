import torch
from torch.nn.functional import cross_entropy

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "nie"]
tekst = torch.tensor([0, 1, 2, 3, 0, 4, 2, 5, 0, 6, 1, 4, 2, 5, 0, 6, 4, 1, 2, 3, 0])
E = torch.tensor([[4.2, -0.6], [1.8, -0.2], [1.6, 2.1], [0.4, 4.8], [0.7, 0.1], [-0.1, 5.7], [3.0, -1.8]])
Wq = torch.tensor([[-5.0, 0.2], [0.6, 1.1]])
Wk = torch.tensor([[-0.7, 1.7], [3.3, 1.5]])
Wv = torch.tensor([[-2.5, 2.9], [-0.7, -5.8]])
W = torch.tensor([[3.6, -0.8], [-1.1, 2.1], [0.2, 0.6], [-0.3, -1.3], [-0.7, 1.8], [1.8, -1.3], [-1.3, 0.9]])
b = torch.tensor([-4.6, -3.7, 8.8, 0.6, 2.8, 0.0, -3.8])
for M in [E, Wq, Wk, Wv, W, b]:
    M.requires_grad_()
T, B, KAT = 6, 4, 0.5

def obroc(M):
    kat = torch.arange(T) * KAT
    c, s = torch.cos(kat), torch.sin(kat)
    x, y = M[..., 0], M[..., 1]
    return torch.stack([x * c - y * s, x * s + y * c], dim=2)

start = torch.randint(len(tekst) - T, (B,))
tokeny = torch.stack([tekst[i:i + T] for i in start])
cele = torch.stack([tekst[i + 1:i + T + 1] for i in start])

e = E[tokeny]
Q = obroc(e @ Wq.T)
K = obroc(e @ Wk.T)
V = e @ Wv.T
O = Q @ K.mT / 2 ** 0.5
maska = torch.tril(torch.ones(T, T))
A = torch.softmax(O.masked_fill(maska == 0, float("-inf")), dim=2)
X = A @ V
z = X @ W.T + b

blad = cross_entropy(z.reshape(B * T, 7), cele.reshape(B * T))
blad.backward()
print(blad)
