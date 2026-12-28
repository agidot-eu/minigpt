"""Uczy małą sieć 2 -> 4 -> 3 -> 2: czy punkt (x1, x2) leży w kółku o promieniu 1,2.

Wagi po nauce są zaokrąglone do jednego miejsca po przecinku, żeby każdy rachunek dało się zrobić na kartce.
Uczy wiele sieci naraz (różne losowe starty) i wybiera najlepszą PO zaokrągleniu, w której żaden neuron nie jest bezużyteczny. Wynik wpisany jest w siec.js.
"""
import json
import torch

N = 400                                     # tyle sieci uczymy równolegle
torch.manual_seed(1)
gen = lambda n: (torch.rand(n, 2) * 5 - 2.5)
X = gen(700); T = (X.norm(dim=1) < 1.2).long()
rozm = [2, 4, 3, 2]
W = [(torch.randn(N, o, i) * (2 / i) ** 0.5).requires_grad_() for i, o in zip(rozm, rozm[1:])]
B = [torch.zeros(N, 1, o).requires_grad_() for o in rozm[1:]]


def siec(W, B, X):
    h = X.expand(W[0].shape[0], -1, -1)
    for k in range(3):
        h = h @ W[k].transpose(1, 2) + B[k]
        if k < 2:
            h = torch.relu(h)
    return h


opt = torch.optim.Adam(W + B, lr=0.03)
for krok in range(900):
    wyn = siec(W, B, X)
    strata = -(wyn.log_softmax(-1).gather(-1, T.expand(N, -1)[..., None])).mean(1).sum()
    strata = strata + 1e-4 * sum((w ** 2).sum() for w in W)       # małe wagi, żeby liczby były wygodne
    opt.zero_grad(); strata.backward(); opt.step()

with torch.no_grad():
    Wz, Bz = [(w * 10).round() / 10 for w in W], [(b * 10).round() / 10 for b in B]
    Xt = gen(20000); Tt = (Xt.norm(dim=1) < 1.2).long()           # nowe punkty, których nie było w nauce
    traf = torch.cat([(siec(Wz, Bz, c).argmax(-1) == t).float().sum(1, keepdim=True) for c, t in zip(Xt.split(4000), Tt.split(4000))], 1).sum(1) / 20000
    ile = 0
    for n in traf.argsort(descending=True).tolist():
        if ile == 8 or traf[n] < 0.97: break
        x = torch.tensor([0.6, 0.5])
        h1 = torch.relu(Wz[0][n] @ x + Bz[0][n, 0]); h2 = torch.relu(Wz[1][n] @ h1 + Bz[1][n, 0]); z = Wz[2][n] @ h2 + Bz[2][n, 0]
        w2 = Wz[1][n]                                             # do nauki: różne wagi, bez zer i bez wielkich liczb
        if (h1 > 0).sum() < 2 or (h2 > 0).sum() < 2 or w2.abs().min() < .1 or max(w[n].abs().max() for w in Wz + Bz) > 3.5: continue
        if min(torch.pdist(torch.nn.functional.normalize(w2, dim=1))) < .5: continue
        ile += 1
        print(f"siec {n}: trafność {traf[n]:.4f}  h1 {h1.tolist()} h2 {h2.tolist()} z {z.tolist()}")
        print(json.dumps([[[round(v, 1) for v in r] for r in Wz[k][n].tolist()] for k in range(3)] + [[round(v, 1) for v in Bz[k][n, 0].tolist()] for k in range(3)]))
    print("zawsze 'poza kółkiem':", (Tt == 0).float().mean().item())
