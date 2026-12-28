"""Tokenizer z części 15 ze słownikiem, którego uczył się model z części 19."""
import re
import torch

plik = torch.load("model.pt")
slownik, sklejenia = plik["slownik"], plik["sklejenia"]

def sklej(tokeny, para):
    nowe, i = [], 0
    while i < len(tokeny):
        if tuple(tokeny[i:i + 2]) == para:
            nowe.append(para[0] + para[1])
            i += 2
        else:
            nowe.append(tokeny[i])
            i += 1
    return nowe

def zakoduj(tekst):
    numery = []
    for wyraz in re.findall(r" ?[^\W\d_]+| ?[^\s\w]+|\s+", tekst):
        tokeny = list(wyraz)
        for para in sklejenia:
            tokeny = sklej(tokeny, para)
        numery += [slownik.index(t) for t in tokeny]
    return numery
