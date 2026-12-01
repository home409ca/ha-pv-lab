# Aktualizacja 0.15.0 z 0.14.0

Wgraj zawartość ZIP z zachowaniem katalogów. Paczka zawiera wyłącznie zmienione i nowe pliki względem 0.14.0. Zaktualizuj aplikację i integrację do 0.15.0, uruchom je ponownie i odśwież PV Lab. Nie usuwaj historii ani ustawień.

W Przeglądzie, pod głównymi kafelkami energii, jest nowa Kondycja instalacji. Od razu widać podsumowanie, liczbę obszarów do sprawdzenia i niepełnych danych. Rozwiń Sprawdź obszary instalacji, żeby zobaczyć sześć ocen: połączenie, falownik, napięcie, panele, porównanie PV1/PV2 i źródła prognozy. Szczegóły i zalecenie pokazują dane oraz odnośnik do odpowiedniej zakładki.

Sprawdź po aktualizacji:

1. Noc powinna mieć neutralny opis. Zero W lub nocny status czuwania nie są awarią.
2. Brakujące encje mają opis braku danych, a nie zerową produkcję ani stratę. Liczba historycznych optymalizatorów 12/18 nie jest oceną sprawności 18 paneli.
3. Podwyższone napięcie powinno wskazywać próg i pomiary; komunikat nie orzeka, że doszło do przestoju.
4. Podejrzenie słabszego panelu wymaga powtarzalnej relacji w 30-minutowym oknie z poprawną jakością, a sygnał pogorszenia połaci — dostatecznej liczby świeżych porównywalnych dni.
5. Odnośniki powinny prowadzić do ustawień, napięć, paneli i źródeł. Nie wysyłają poleceń do switchy.

Karta niczego nie koryguje, nie zapisuje nowej historii i nie dodaje zapytań do HA. Zachowuje wszystkie ustawienia i dotychczasowe algorytmy. Nie zastępuje technicznego potwierdzenia stanu instalacji. Pełny opis: instrukcja, rozdział 39.

Etapy 1, 2 i 3 zostały wdrożone. Eksperymentalna pamięć i modele z etapu 2 nadal są oceniane w obserwacji, bez automatycznego wpływu na końcową prognozę i Auto.
