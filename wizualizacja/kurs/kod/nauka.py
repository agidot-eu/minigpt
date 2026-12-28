import torch

x = torch.tensor([1.0, 0.5])
t = torch.tensor(1.45)
w = torch.tensor([0.5, 0.5])
b = torch.tensor(0.2)
lr = 0.1

# w przód: odpowiedź i błąd
z = w @ x + b
y = torch.relu(z)
blad = (y - t) ** 2

# wstecz: gradient, czyli kto ile zawinił
dy = 2 * (y - t)
dz = dy * (z > 0)
dw = dz * x
db = dz

# poprawka
w = w - lr * dw
b = b - lr * db

print(blad, w, b)
