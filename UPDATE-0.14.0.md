# Aktualizacja 0.14.0 z 0.13.0

Wgraj zawartość paczki z zachowaniem katalogów. Są w niej wyłącznie zmienione i nowe pliki względem 0.13.0. Zaktualizuj aplikację i integrację, uruchom je ponownie i odśwież PV Lab. Nie usuwaj danych, konfiguracji ani ustawień.

## Co sprawdzić

1. Panele i zacienienie → Mapa strat i różnic PV1/PV2. Przełącz historię oraz nowsze DC, kliknij komórkę. Brak kwalifikowanej historii jest opisany, nie pokazany jako strata.
2. Prognozy → Pamięć korekt. Widać liczebność i wynik porównania; nowy wariant pozostaje obserwacyjny, bez wpływu na wynik i Auto.
3. Pogoda → Eksperymenty z modelami pogody. Pobieranie domyślnie jest wyłączone. Aby rozpocząć, zaznacz pobieranie, pozostaw trzy początkowe modele lub wybierz inne i zapisz. Lokalizacja instalacji zostanie przesłana do Open-Meteo; odczyt co 6 godzin.
4. Porównanie prognoz i produkcji → pod legendą rozwiń Eksperymentalne modele pogody i włącz wybrane linie. Ocena wcześniejszych zapisów pojawi się po zakończeniu godzin, bez tworzenia prognoz wstecz.
5. Mapa energii → szerszy zakres co najmniej 07–17, przewijanie poziome i Cała doba.
6. Pogoda: prognoza a pomiar → domyślnie Średnia obu czujników. Dom i paczkomat są osobnymi liniami oraz kolumnami. Brak jednego odczytu oznacza brak średniej. Błędy i ranking korzystają z wybranego odniesienia.
7. Laboratorium a produkcja → nowa kolumna wyjaśnia brak wspólnych godzin, wymagania danego modelu oraz sens MAE. Mała przewaga ML na krótkiej próbce nie jest automatycznie trwałą przewagą.

Cała nowa diagnostyka, pamięć i modele mają 0% wpływu na końcową prognozę, Energię, planowanie i Auto. Dotychczasowe aktywne korekty pozostają zachowane. Nowe krzywe trzeba najpierw ocenić na prawdziwych, późniejszych pomiarach. Archiwum jest trwałe, nowe odczyty modeli kompresowane bezstratnie. Pełny opis: instrukcja, rozdziały 37–38.

Etap 2 gotowy. Do wdrożenia pozostaje etap 3 — karta kondycji instalacji.
