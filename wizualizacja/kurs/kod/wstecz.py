import torch

x = torch.tensor([1.0, 0.5])
t = torch.tensor([0.0, 1.0])

W1 = torch.tensor([[-0.8, -0.4],
                   [-1.4,  1.4],
                   [ 0.8, -1.1],
                   [ 0.8,  1.0]])
b1 = torch.tensor([-0.1, 0.9, 0.6, 0.1])
W2 = torch.tensor([[ 1.3, -0.4, -0.1, -0.3],
                   [-0.6,  0.7,  0.9,  1.2],
                   [ 1.0, -0.3,  0.4,  1.5]])
b2 = torch.tensor([-0.4, -0.2, -0.4])
W3 = torch.tensor([[-0.6, 0.7,  0.1],
                   [ 0.1, 0.4, -0.3]])
b3 = torch.tensor([-0.7, -0.6])
lr = 0.1

# w przód: odpowiedź i błąd
s1 = W1 @ x + b1
h1 = torch.relu(s1)
s2 = W2 @ h1 + b2
h2 = torch.relu(s2)
z = W3 @ h2 + b3
p = torch.softmax(z, dim=0)
blad = -(t * torch.log(p)).sum()

# wstecz: gradient, od błędu do wag
dz = p - t
dW3 = torch.outer(dz, h2)
db3 = dz
dh2 = dz @ W3
ds2 = dh2 * (s2 > 0)
dW2 = torch.outer(ds2, h1)
db2 = ds2
dh1 = ds2 @ W2
ds1 = dh1 * (s1 > 0)
dW1 = torch.outer(ds1, x)
db1 = ds1

# poprawka
W3 = W3 - lr * dW3
b3 = b3 - lr * db3
W2 = W2 - lr * dW2
b2 = b2 - lr * db2
W1 = W1 - lr * dW1
b1 = b1 - lr * db1

print(blad)
print(W1)
