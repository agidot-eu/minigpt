import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "nie"]

zdania = ["kot lubi mleko .", "pies lubi kość .",
          "nie kot pies lubi kość .", "nie pies kot lubi mleko ."]

torch.set_default_dtype(torch.float64)
torch.manual_seed(4106)
E, P = torch.randn(7, 2), torch.randn(6, 2)
Wq, Wk = torch.randn(2, 2), torch.randn(2, 2)
W, b = torch.zeros(7, 2), torch.zeros(7)

for runda in range(3500):
    for zdanie in zdania:
        numery = [0] + [slownik.index(s) for s in zdanie.split()]
        for i in range(1, len(numery)):
            tokeny, cel = numery[:i], numery[i]
            e = E[tokeny] + P[:i]
            q, K = Wq @ e[-1], e @ Wk.T
            a = torch.softmax(K @ q, dim=0)
            x = a @ e
            p = torch.softmax(W @ x + b, dim=0)

            dz = p - torch.eye(7)[cel]
            dx = dz @ W
            da = e @ dx
            do = a * (da - a @ da)
            dq = do @ K
            de = torch.outer(a, dx) + torch.outer(do, q @ Wk)
            de[-1] += dq @ Wq

            W, b = W - 0.01 * torch.outer(dz, x), b - 0.01 * dz
            Wq = Wq - 0.01 * torch.outer(dq, e[-1])
            Wk = Wk - 0.01 * torch.outer(q, do @ e)
            P[:i] -= 0.01 * de
            for j, t in enumerate(tokeny):
                E[t] = E[t] - 0.01 * de[j]

print((E * 10).round() / 10)
print((P * 10).round() / 10)
print((Wq * 10).round() / 10)
print((Wk * 10).round() / 10)
print((W * 10).round() / 10)
print((b * 10).round() / 10)
