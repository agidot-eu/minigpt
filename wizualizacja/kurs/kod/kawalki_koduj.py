tekst = "kot i kotek piją mleko. kotka i kotki piją wodę. mały kotek ma małą kotkę."
tokeny = list(tekst)
slownik = sorted(set(tekst))
sklejenia = []

for krok in range(15):
    pary = dict()
    for p in zip(tokeny, tokeny[1:]):
        pary[p] = pary.get(p, 0) + 1
    para = max(pary, key=pary.get)
    slownik.append(para[0] + para[1])
    sklejenia.append(para)

    nowe, i = [], 0
    while i < len(tokeny):
        if tuple(tokeny[i:i + 2]) == para:
            nowe.append(para[0] + para[1])
            i += 2
        else:
            nowe.append(tokeny[i])
            i += 1
    tokeny = nowe

numery = [slownik.index(t) for t in tokeny]
print(numery)
print("".join(slownik[n] for n in numery))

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

def koduj(tekst):
    tokeny = list(tekst)
    for para in sklejenia:
        tokeny = sklej(tokeny, para)
    return [slownik.index(t) for t in tokeny]

print(koduj("mała kotka pije mleko."))
