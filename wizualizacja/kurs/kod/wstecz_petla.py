import torch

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

X = [[a / 2, b / 2] for a in range(-5, 6) for b in range(-5, 6)]
X = torch.tensor([X[k * 37 % 121] for k in range(121)])
w_kolku = X.norm(dim=1) < 1.2
T = torch.stack([~w_kolku, w_kolku], dim=1).float()

for runda in range(60):
    for x, t in zip(X, T):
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

Z = torch.relu(torch.relu(X @ W1.T + b1) @ W2.T + b2) @ W3.T + b3
print(((Z[:, 1] > Z[:, 0]) == w_kolku).sum(), 'z 121')
