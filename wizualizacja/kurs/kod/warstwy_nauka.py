import torch

slownik = [".", "mały", "kot", "pije", "mleko",
           "duży", "wodę", "pies"]

zdania = ["mały kot pije mleko .", "duży kot pije wodę .",
          "mały pies pije wodę .", "duży pies pije mleko ."]

torch.set_default_dtype(torch.float64)
torch.manual_seed(9487)
E, P = torch.randn(8, 2), torch.randn(5, 2)
Wq, Wk = torch.randn(2, 2, 2), torch.randn(2, 2, 2)
Wv = torch.randn(2, 2, 2)
W1, W2 = torch.randn(2, 4, 2) / 2, torch.randn(2, 2, 4) / 2
b1 = torch.zeros(2, 4)
W, b = torch.zeros(8, 2), torch.zeros(8)
maska = torch.tril(torch.ones(5, 5))

for runda in range(3000):
    for zdanie in zdania:
        numery = [0] + [slownik.index(s) for s in zdanie.split()]
        tokeny, cele = numery[:-1], numery[1:]
        e, slad = E[tokeny] + P, []
        for n in range(2):
            e0 = e
            Q, K, V = e0 @ Wq[n].T, e0 @ Wk[n].T, e0 @ Wv[n].T
            O = (Q @ K.T / 2 ** 0.5).masked_fill(maska == 0, float("-inf"))
            A = torch.softmax(O, dim=1)
            e1 = e0 + A @ V
            H = torch.relu(e1 @ W1[n].T + b1[n])
            e = e1 + H @ W2[n].T
            slad.append((e0, Q, K, V, A, e1, H))
        p = torch.softmax(e @ W.T + b, dim=1)

        dz = p - torch.eye(8)[cele]
        de = dz @ W
        W -= 0.005 * dz.T @ e
        b -= 0.005 * dz.sum(dim=0)
        for n in (1, 0):
            e0, Q, K, V, A, e1, H = slad[n]
            dH = de @ W2[n] * (H > 0)
            W2[n] -= 0.005 * de.T @ H
            de = de + dH @ W1[n]
            W1[n] -= 0.005 * dH.T @ e1
            b1[n] -= 0.005 * dH.sum(dim=0)
            dA = de @ V.T
            dO = A * (dA - (A * dA).sum(dim=1, keepdim=True)) / 2 ** 0.5
            dQ, dK, dV = dO @ K, dO.T @ Q, A.T @ de
            de = de + dQ @ Wq[n] + dK @ Wk[n] + dV @ Wv[n]
            Wq[n] -= 0.005 * dQ.T @ e0
            Wk[n] -= 0.005 * dK.T @ e0
            Wv[n] -= 0.005 * dV.T @ e0

        P -= 0.005 * de
        E[tokeny] -= 0.005 * de

print((E * 10).round() / 10)
print((P * 10).round() / 10)
print((Wq * 10).round() / 10)
print((Wk * 10).round() / 10)
print((Wv * 10).round() / 10)
print((W1 * 10).round() / 10)
print((b1 * 10).round() / 10)
print((W2 * 10).round() / 10)
print((W * 10).round() / 10)
print((b * 10).round() / 10)
