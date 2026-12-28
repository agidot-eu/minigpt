import torch

X = torch.tensor([[2.0, 0.2], [-1.0, 0.3], [1.0, -0.4], [-2.0, -0.1]])
T = torch.tensor([2.6, -2.1, 2.3, -2.8])
w = torch.tensor([-1.0, 1.0], requires_grad=True)
opt = torch.optim.Adam([w], lr=0.1)

for k in range(1, 101):
    blad = ((X @ w - T) ** 2).mean()
    blad.backward()
    opt.step()
    opt.zero_grad()

print(w)
