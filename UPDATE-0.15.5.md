# Aktualizacja 0.15.5 z 0.15.4

Wgraj zawartość ZIP z zachowaniem katalogów do istniejącego repozytorium. To wyłącznie nowe i zmienione pliki względem 0.15.4. Zaktualizuj aplikację i integrację HACS do 0.15.5, uruchom je ponownie i odśwież widok. Historia, ustawienia, modele, profile i retencja pozostają zachowane. Niczego ręcznie nie usuwaj.

PV Strings jest osobnym eksperymentem AC. Prognozy → Laboratorium prognozy → Ustawienia eksperymentu i zapisu: osobny przełącznik oraz encje prognozy AC na dziś i jutro. Puste pola uruchamiają bezpieczne wykrywanie według atrybutów, nie nazwy. Wiele instalacji, stary lub inny format wymagają ręcznego wskazania i diagnostyki. Zwykła prognoza DC nie jest przyjmowana jako AC.

Wykres, tabele godzinowe oraz raporty pokazują PV Strings i osobny wspólny okres z dostawcami. Pełna historia i okres ML pozostają osobne. Wpływ na końcową prognozę, uczenie głównego modelu, Energię, plany i Auto: 0%, bez możliwości automatycznej promocji. Dane zaczynają się od momentu faktycznego odczytu krzywej, bez odtwarzania prognoz minionych dni.

W HA wejdź w Narzędzia deweloperskie → Szablony i wklej PVSTRINGS-DIAGNOSTICS.jinja. Prześlij wynik oraz wersję PV Strings z HACS. To potwierdzi encje AC całej instalacji i format danych. Nie wysyłaj tokenów ani bazy SQLite. Pełny opis: instrukcja, rozdział 44.
