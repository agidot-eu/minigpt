import torch

X = torch.tensor([[2.0, 0.2], [-1.0, 0.3], [1.0, -0.4], [-2.0, -0.1]])
T = torch.tensor([2.6, -2.1, 2.3, -2.8])
w = torch.tensor([-1.0, 1.0])

lr = 0.1
m = torch.zeros(2)
v = torch.zeros(2)

for k in range(1, 101):
    y = X @ w
    r = y - T
    g = 2 * X.T @ r / len(T)
    m = 0.9 * m + 0.1 * g
    v = 0.999 * v + 0.001 * g ** 2
    mk = m / (1 - 0.9 ** k)
    vk = v / (1 - 0.999 ** k)
    w = w - lr * mk / (vk ** 0.5 + 1e-8)

print(w)
