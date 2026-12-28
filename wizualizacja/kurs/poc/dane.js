// Dwa rozmiary tego samego przykładu. "model" to prawdziwy tokenizer z repozytoria/inkubator/minigpt (mini_llm/wyniki/tokenizer.json).
const DANE = {
  maly: {
    V: 8, tekst: 'Ola ma psa. Ola śpi', ids: [1, 2, 3, 0, 1, 6],
    slownik: ['.', 'Ola', 'ma', 'psa', 'Ala', 'kota', 'śpi', 'Pies'],
  },
  model: {
    V: 128, tekst: 'Ola ma psa. Pies śpi', ids: [108, 62, 52, 34, 18, 2, 126, 123, 25],
    slownik: ['\n', ' ', '.', '?', 'A', 'B', 'C', 'D', 'E', 'G', 'J', 'K', 'L', 'O', 'P', 'T', 'W', 'Z', 'a', 'b', 'c', 'd', 'e', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'u', 'w', 'y', 'z', 'ą', 'ę', 'ł', 'ń', 'Ś', 'ś', 'ż', 'je', 'ie', ' je', 'st', ' jest', ' p', 'ek', 'dz', 'la', 'dzie', ' m', ' k', ' w', ' d', ' K', ' ma', ' G', ' Gdzie', 'ta', ' l', 'om', ' i', 'is', 'si', 'ro', ' ko', ' Ko', ' J', 'tak', ' P', 'ba', ' n', ' na', ' o', 'ch', 'ar', 'eż', 'ies', 'ni', 'cz', ' dom', 'an', 'anek', ' C', ' Co', ' ro', ' rob', ' robi', 'Zo', 'Zosi', 'Zosia', 'sie', 'Ela', 'Bar', 'Bart', 'Bartek', ' id', ' idą', 'uba', 'Tom', 'Tomek', 'Ola', 'Ala', ' Koń', ' Janek', ' cz', 'kę', ' Bartek', ' Zosia', ' pi', ' Ela', 'rz', ' Kuba', ' jeż', ' Jeż', ' ś', ' śp', ' ptak', ' Ptak', ' Pies', ' do'],
  },
};
