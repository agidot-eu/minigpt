import torch

slownik = [".", "kot", "pies", "pije", "je",
           "mleko", "wodę", "rybę", "kość"]

zdania = ["kot pije mleko .", "kot je rybę .",
          "pies pije wodę .", "pies je kość ."]

torch.set_default_dtype(torch.float64)
torch.manual_seed(243)
E, P = torch.randn(9, 2), torch.randn(4, 2)
Wq, Wk = torch.randn(2, 2, 2), torch.randn(2, 2, 2)
Wv = torch.randn(2, 2, 2)
W, b = torch.zeros(9, 4), torch.zeros(9)

for runda in range(2000):
    for zdanie in zdania:
        numery = [0] + [slownik.index(s) for s in zdanie.split()]
        for i in range(1, len(numery)):
            tokeny, cel = numery[:i], numery[i]
            e = E[tokeny] + P[:i]
            glowy = []
            for g in range(2):
                q = Wq[g] @ e[-1]
                K, V = e @ Wk[g].T, e @ Wv[g].T
                a = torch.softmax(K @ q / 2 ** 0.5, dim=0)
                glowy.append((q, K, V, a))
            x = torch.cat([a @ V for q, K, V, a in glowy])
            p = torch.softmax(W @ x + b, dim=0)

            dz = p - torch.eye(9)[cel]
            dx = dz @ W
            W, b = W - 0.02 * torch.outer(dz, x), b - 0.02 * dz
            de = torch.zeros(i, 2)
            for g in range(2):
                q, K, V, a = glowy[g]
                dg = dx[2 * g:2 * g + 2]
                da = V @ dg
                do = a * (da - a @ da) / 2 ** 0.5
                dq = do @ K
                de += torch.outer(a, dg @ Wv[g]) + torch.outer(do, q @ Wk[g])
                de[-1] += dq @ Wq[g]
                Wq[g] -= 0.02 * torch.outer(dq, e[-1])
                Wk[g] -= 0.02 * torch.outer(q, do @ e)
                Wv[g] -= 0.02 * torch.outer(dg, a @ e)

            P[:i] -= 0.02 * de
            for j, t in enumerate(tokeny):
                E[t] = E[t] - 0.02 * de[j]

print((E * 10).round() / 10)
print((P * 10).round() / 10)
print((Wq * 10).round() / 10)
print((Wk * 10).round() / 10)
print((Wv * 10).round() / 10)
print((W * 10).round() / 10)
print((b * 10).round() / 10)
