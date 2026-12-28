import torch

x = torch.tensor([1.0, 0.5])
w = torch.tensor([2.2, -1.3])
b = torch.tensor(-0.1)

z = w @ x + b
y = torch.relu(z)

print(y)
