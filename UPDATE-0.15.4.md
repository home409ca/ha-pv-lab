# Aktualizacja 0.15.4 z 0.15.3

Wgraj zawartość ZIP z zachowaniem katalogów do istniejącego repozytorium. To wyłącznie nowe i zmienione pliki względem 0.15.3. Zaktualizuj aplikację i integrację HACS do 0.15.4, uruchom je ponownie i odśwież dashboard. Historia, ustawienia, model, profile i retencja pozostają zachowane. Niczego ręcznie nie usuwaj.

W Przeglądzie i Prognozach pojawi się Energia dzień po dniu. Dziś: od teraz do końca dnia, wraz z osobną produkcją już zmierzoną i przewidywaną sumą dnia. Kolejne dni: pełne doby. Na początku trzy karty, dalej Pozostałe dni. Zakres źródeł to rozbieżność kompletnych krzywych dostawców, a nie gwarancja ani dobowy P10/P90.

Minione dni: rzeczywista produkcja, cały dom i nadwyżka, jeśli pomiary są kompletne. Porównanie z prognozą korzysta tylko z tych samych zakończonych godzin. Do wyboru wersja z poprzedniego wieczoru lub aktualizowana przed każdą godziną. Przycisk na karcie wybiera dzień w istniejącym wykresie.

Nowe godzinowe statystyki całego domu korzystają z już wykonywanego odczytu ostatnich 48 godzin co 30 minut; nie dodajemy zapytań do HA. Dane oczyszczonej bazy nie są przedstawiane jako pomiar całego domu. Dopóki brakuje pełnych 24/23/25 godzin, zobaczysz kreskę i pokrycie. Dłuższą historię można uzupełnić dotychczasowym importem statystyk bazy. Stara historia pozostaje zachowana.

Pełna instrukcja: rozdział 43. Zakończono zaplanowaną serię porządkowania. Kolejny krok to ocena na nowych rzeczywistych dniach, a nie automatyczna zmiana modelu lub Auto.
