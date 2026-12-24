"""
Tekst testowy dla MiniGPT.

Prawdziwe LLM uczą się na bilionach tokenów z internetu. MiniGPT ma ~30 tys. wag,
więc dostaje mały, powtarzalny świat: kilka osób, zwierząt, miejsc i czynności.
Po kilku minutach treningu widać, że model łapie gramatykę i wzorce.

Najciekawszy wzorzec to pytanie o miejsce:

    Ola ma psa. Pies śpi na łące. Gdzie jest pies? Pies jest na łące.

Żeby dobrze dokończyć "Pies jest ...", model musi znaleźć w tekście wcześniejsze
"na łące" i je skopiować. To robi atencja i to widać w wizualizacji.

Własny tekst: python train.py --tekst moj_tekst.txt
"""
import random
from pathlib import Path

OSOBY = ["Ala", "Ola", "Ela", "Zosia", "Tomek", "Kuba", "Janek", "Bartek"]
# zwierzę: (mianownik, biernik) - "kot śpi", ale "Ala ma kota"
ZWIERZETA = [("kot", "kota"), ("pies", "psa"), ("koń", "konia"),
             ("lis", "lisa"), ("jeż", "jeża"), ("ptak", "ptaka")]
MIEJSCA = ["w kuchni", "w ogrodzie", "na łące", "w lesie",
           "na dachu", "pod stołem", "przy oknie", "w domu"]
CZYNNOSCI = ["śpi", "je", "siedzi", "leży", "czeka", "bawi się"]
ZAJECIA = ["czyta książkę", "pije mleko", "je jabłko",
           "rysuje dom", "śpiewa piosenkę", "pisze list"]
CELE = ["do szkoły", "do sklepu", "do lasu", "do parku", "nad rzekę"]
POGODA = ["Dziś jest ciepło.", "Pada deszcz.", "Świeci słońce.",
          "Wieje wiatr.", "Jest zimno."]


def historia(r: random.Random) -> str:
    """Jedna krótka historia: kto, jakie zwierzę, gdzie ono jest, pytania i odpowiedzi."""
    o = r.choice(OSOBY)
    o2 = r.choice([x for x in OSOBY if x != o])
    zw, zw_b = r.choice(ZWIERZETA)
    miejsce = r.choice(MIEJSCA)
    zajecie = r.choice(ZAJECIA)

    zdania = []
    if r.random() < 0.4:
        zdania.append(r.choice(POGODA))
    zdania.append(f"{o} ma {zw_b}.")
    zdania.append(f"{zw.capitalize()} {r.choice(CZYNNOSCI)} {miejsce}.")
    robi = r.random() < 0.6
    if robi:
        zdania.append(f"{o} {zajecie}.")
    if r.random() < 0.4:
        zdania.append(f"{o} i {o2} idą {r.choice(CELE)}.")
    # Pytania: odpowiedź trzeba skopiować z wcześniejszej części historii.
    zdania.append(f"Gdzie jest {zw}? {zw.capitalize()} jest {miejsce}.")
    if robi and r.random() < 0.7:
        zdania.append(f"Co robi {o}? {o} {zajecie}.")
    return " ".join(zdania)


def korpus(n_historii: int = 4000, seed: int = 7) -> str:
    r = random.Random(seed)
    return "\n".join(historia(r) for _ in range(n_historii)) + "\n"


def wczytaj_tekst(sciezka: str | None = None) -> str:
    """Tekst z pliku albo wygenerowany korpus testowy."""
    if sciezka:
        return Path(sciezka).read_text(encoding="utf-8")
    return korpus()


if __name__ == "__main__":
    t = korpus()
    print(t[:600])
    print(f"... razem {len(t):,} znaków, {len(set(t))} różnych znaków")
