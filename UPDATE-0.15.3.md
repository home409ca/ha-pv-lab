# Aktualizacja 0.15.3 z 0.15.2

Wgraj zawartość ZIP z zachowaniem katalogów do istniejącego repozytorium. To wyłącznie nowe i zmienione pliki względem 0.15.2. Zaktualizuj aplikację oraz integrację HACS do 0.15.3, uruchom je ponownie i odśwież dashboard. Niczego ręcznie nie usuwaj. Historia, model, ustawienia, retencja i profile pozostają zachowane.

Źródła danych → Pomiary do uczenia pokazuje nowe liczniki kwalifikacji. Laboratorium a produkcja pokazuje szczegółowe powody pominięcia i liczbę starszych rekordów bez nowych oznaczeń. Nowe dane ze śniegiem, ograniczeniami, przestojem, clippingiem lub niepotwierdzoną historią nie uczą typowej korekty. Samo wysokie napięcie przy normalnej pracy jest ostrzeżeniem, nie wykluczeniem.

Ranking z ML wymaga wspólnych godzin i wspólnego momentu zapisu prognoz. Starsze porównania odzyskujemy z oryginalnych wersji dostawców dostępnych przed zapisem ML, jeśli są w archiwum i kontekst jest zgodny. Pozostałe niezgodne zapisy pozostają w laboratorium, ale nie są mieszane w rankingu. Dlatego liczba wspólnych godzin może początkowo spaść. Nowe zapisy zachowują jednocześnie wartości wszystkich źródeł. ML nadal ma 0% wpływu na prognozę i Auto.

Nie resetujemy istniejących wyuczonych korekt ani nie odtwarzamy dawnych prognoz nowym modelem. Pełna instrukcja: rozdział 42. Pozostało czytelniejsze podsumowanie dni: PV, dom, nadwyżka, niepewność i wynik rzeczywisty.
