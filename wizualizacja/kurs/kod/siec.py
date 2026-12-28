import torch

x = torch.tensor([1.0, 0.5])

# warstwa 1: 2 liczby na 4
W1 = torch.tensor([[ 2.2, -1.3],
                   [ 0.6,  1.5],
                   [-2.2, -0.9],
                   [ 0.3,  2.6]])
b1 = torch.tensor([-0.1, 3.3, -0.5, 0.8])
h1 = torch.relu(W1 @ x + b1)

# warstwa 2: 4 liczby na 3
W2 = torch.tensor([[ 2.1, -0.6,  1.3,  1.5],
                   [-0.2,  0.5, -0.4, -0.1],
                   [-1.1,  1.9, -1.6, -2.4]])
b2 = torch.tensor([-0.7, 0.5, 1.0])
h2 = torch.relu(W2 @ h1 + b2)

# warstwa 3: 3 liczby na 2
W3 = torch.tensor([[ 2.3, -0.3, -2.9],
                   [-1.7,  0.3,  3.0]])
b3 = torch.tensor([0.7, -0.7])
z  = W3 @ h2 + b3

p  = torch.softmax(z, dim=0)

print(p)
