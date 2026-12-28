import torch

slownik = [".", "kot", "lubi", "mleko", "pies", "kość", "bardzo"]

W = torch.tensor([[-1.6,  3.9, -1.6, -1.6,  4.0, -1.6, -1.6],
                  [-1.4, -1.4,  3.4, -1.4, -1.4, -1.4,  3.5],
                  [-1.6, -1.6, -1.6,  3.9, -1.6,  4.0, -1.6],
                  [ 5.4, -0.9, -0.9, -0.9, -0.9, -0.9, -0.9],
                  [-1.4, -1.4,  3.4, -1.4, -1.4, -1.4,  3.5],
                  [ 5.4, -0.9, -0.9, -0.9, -0.9, -0.9, -0.9],
                  [-0.9, -0.9,  5.4, -0.9, -0.9, -0.9, -0.9]])

tekst = [slownik.index(".")]

for krok in range(20):
    token = tekst[-1]
    z = W[token]
    p = torch.softmax(z, dim=0)
    c = torch.cumsum(p, dim=0)
    los = torch.rand(())
    nowy = int((c < los).sum())
    tekst.append(nowy)

print(" ".join(slownik[t] for t in tekst))
