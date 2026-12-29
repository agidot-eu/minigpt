# MiniGPT

Mały model językowy do nauki, ten sam, który powstaje w części 19 kursu
[Sieci neuronowe linia po linii](https://agidot-eu.github.io/minigpt/kurs/). Budowa jak w Llamie, tylko
maleńka: 2 bloki, 2 głowy atencji, wektor 32 liczb, 64 neurony w MLP, kontekst 64 tokeny, słownik 160 tokenów,
30 880 wag. Pozycje przez obrót (RoPE), RMSNorm, MLP z bramką (SwiGLU), bez biasów. Atencja jest rozpisana
ręcznie, bez `F.scaled_dot_product_attention`, żeby było widać każdy krok.

| plik | co robi |
|---|---|
| `tekst.py` | tekst testowy: mały świat osób, zwierząt i miejsc z pytaniami „Gdzie jest…?” |
| `tokenizer.py` | tokenizer BPE (jak w GPT-2, tylko na znakach zamiast bajtów) |
| `model.py` | model: embedding, bloki (RMSNorm, atencja z RoPE i KV cache, SwiGLU), lm_head |
| `train.py` | pętla treningu: forward, zero_grad, backward, step (AdamW) |
| `generate.py` | generacja: PREFILL i DECODE z KV cache, losowanie z temperaturą i top-k |
| `trace.py` | zrzut prawdziwych tensorów do `../wizualizacja/slad.js` |

## Instalacja

Python 3.10 lub nowszy. PyTorch z obsługą karty NVIDIA (sprawdź wersję CUDA na
https://pytorch.org/get-started/locally/, poniżej CUDA 12.4):

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install torch --index-url https://download.pytorch.org/whl/cu124
```

Bez karty NVIDIA (sam procesor): `pip install torch --index-url https://download.pytorch.org/whl/cpu`.

## Uruchomienie

```powershell
python train.py                 # trening; sam wybiera CUDA, MPS (Mac) albo CPU
python generate.py              # dokończenie promptu o psie na łące
python generate.py --pokaz      # 5 najlepszych kandydatów w każdym kroku
python generate.py --porownaj   # z KV cache i bez: te same logity, inny koszt
python trace.py                 # nowe liczby do wizualizacji
```

Trening domyślnie: 2000 kroków po 32 okna × 64 tokeny. Na zwykłym CPU trwa około 2 minut (strata na nowym
tekście 5,07 → 0,38). Model jest tak mały, że karta graficzna niewiele tu da.
Wyniki trafiają do `wyniki/` (model, tokenizer, historia treningu).

W repozytorium w `wyniki/` leżą wagi z kursu. Własny trening na CPU z tym samym ziarnem daje prawie te same liczby:
u nas 92% wag wyszło identycznych, a reszta różniła się najwyżej o 0,0005.

Inne opcje: `--kroki 4000`, `--tekst moj_tekst.txt` (własny tekst), `--urzadzenie cpu`,
`generate.py --prompt "..." --temperatura 0 --tokeny 30 --top_k 5 --seed 1`.

## Co sprawdzić po treningu

```powershell
python generate.py --prompt "Kuba ma lisa. Lis czeka pod stołem. Gdzie jest lis? Lis jest" --temperatura 0
```

Model musi skopiować miejsce z drugiego zdania („pod stołem”). Zmień miejsce i sprawdź znowu.
Tę umiejętność daje atencja; w wizualizacji widać, na które tokeny patrzy każda głowa.

## Wizualizacja

`../wizualizacja/index.html` liczy ten sam model w JavaScripcie na wagach z `slad.js`
(zgodność z PyTorchem do 0,0001 w logitach). Otwórz przez lokalny serwer:

```powershell
python -m http.server 8250 --directory ..\wizualizacja
```

i wejdź na http://localhost:8250. Po ponownym treningu uruchom `trace.py`, żeby wizualizacja
pokazywała nowe wagi.
