import torch

slownik = [".", "mały", "kot", "pije", "mleko",
           "duży", "wodę", "pies"]

zdania = ["mały kot pije mleko .", "duży kot pije wodę .",
          "mały pies pije wodę .", "duży pies pije mleko ."]

def norma(e):
    r = (e.pow(2).mean(dim=1, keepdim=True) + 1e-5) ** 0.5
    return e / r, r

def wstecz(d, x, r):
    return (d - x * (d * x).mean(dim=1, keepdim=True)) / r

torch.set_default_dtype(torch.float64)
torch.manual_seed(6640)
E, P = torch.randn(8, 4), torch.randn(5, 4)
Wq, Wk = torch.randn(2, 2, 2, 4), torch.randn(2, 2, 2, 4)
Wv = torch.randn(2, 2, 2, 4)
Wo = torch.randn(2, 4, 4) / 2
W1, W2 = torch.randn(2, 4, 4) / 2, torch.randn(2, 4, 4) / 2
b1 = torch.zeros(2, 4)
W, b = torch.zeros(8, 4), torch.zeros(8)
maska = torch.tril(torch.ones(5, 5))

for runda in range(1000):
    for zdanie in zdania:
        numery = [0] + [slownik.index(s) for s in zdanie.split()]
        tokeny, cele = numery[:-1], numery[1:]
        e, slad = E[tokeny] + P, []
        for n in range(2):
            x, r = norma(e)
            Q, K, V = x @ Wq[n].mT, x @ Wk[n].mT, x @ Wv[n].mT
            O = (Q @ K.mT / 2 ** 0.5).masked_fill(maska == 0, float("-inf"))
            A = torch.softmax(O, dim=2)
            G = (A @ V).transpose(0, 1).reshape(5, 4)
            e = e + G @ Wo[n].T
            x1, r1 = norma(e)
            H = torch.relu(x1 @ W1[n].T + b1[n])
            e = e + H @ W2[n].T
            slad.append((x, r, Q, K, V, A, G, x1, r1, H))
        x, r = norma(e)
        p = torch.softmax(x @ W.T + b, dim=1)

        dz = p - torch.eye(8)[cele]
        de = wstecz(dz @ W, x, r)
        W -= 0.02 * dz.T @ x
        b -= 0.02 * dz.sum(dim=0)
        for n in (1, 0):
            x, r, Q, K, V, A, G, x1, r1, H = slad[n]
            dH = de @ W2[n] * (H > 0)
            W2[n] -= 0.02 * de.T @ H
            de = de + wstecz(dH @ W1[n], x1, r1)
            W1[n] -= 0.02 * dH.T @ x1
            b1[n] -= 0.02 * dH.sum(dim=0)
            dG = (de @ Wo[n]).reshape(5, 2, 2).transpose(0, 1)
            Wo[n] -= 0.02 * de.T @ G
            dA = dG @ V.mT
            dO = A * (dA - (A * dA).sum(dim=2, keepdim=True)) / 2 ** 0.5
            dQ, dK, dV = dO @ K, dO.mT @ Q, A.mT @ dG
            dx = (dQ @ Wq[n] + dK @ Wk[n] + dV @ Wv[n]).sum(dim=0)
            de = de + wstecz(dx, x, r)
            Wq[n] -= 0.02 * dQ.mT @ x
            Wk[n] -= 0.02 * dK.mT @ x
            Wv[n] -= 0.02 * dV.mT @ x

        P -= 0.02 * de
        E[tokeny] -= 0.02 * de

print((E * 10).round() / 10)
print((P * 10).round() / 10)
print((Wq * 10).round() / 10)
print((Wk * 10).round() / 10)
print((Wv * 10).round() / 10)
print((Wo * 10).round() / 10)
print((W1 * 10).round() / 10)
print((b1 * 10).round() / 10)
print((W2 * 10).round() / 10)
print((W * 10).round() / 10)
print((b * 10).round() / 10)
