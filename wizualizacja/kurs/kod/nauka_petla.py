import torch

X = torch.tensor([[1.0, 0.5],
                  [1.0, -1.0],
                  [-1.0, 0.5],
                  [0.0, -1.0]])
T = torch.tensor([1.45, 3.4, 0.0, 1.2])
w = torch.tensor([0.5, 0.5])
b = torch.tensor(0.2)
lr = 0.1

for runda in range(100):
    for x, t in zip(X, T):
        z = w @ x + b
        y = torch.relu(z)
        dz = 2 * (y - t) * (z > 0)
        w = w - lr * dz * x
        b = b - lr * dz

print(w, b)
