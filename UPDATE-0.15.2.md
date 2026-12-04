# Aktualizacja 0.15.2 z 0.15.1

Wgraj zawartość ZIP z zachowaniem katalogów do istniejącego repozytorium. Paczka zawiera wyłącznie nowe i zmienione pliki względem 0.15.1. Zaktualizuj aplikację oraz integrację HACS do 0.15.2, uruchom je ponownie i odśwież dashboard. Historia i ustawienia pozostają zachowane; niczego ręcznie nie usuwaj.

Przy pierwszym starcie aplikacja bezstratnie spakuje duże stany i dzienniki. Potrzebuje chwilowo miejsca na pojedynczy plik tymczasowy. Zamknięte dni są przepakowywane bez pominięcia rekordów. Pliki i retencja → Przeglądarka plików pokaże wynik operacji i poprawne pobieranie JSON/JSONL/GZIP. Istniejące okresy retencji pozostają takie same.

Kopie JSON i GZIP są teraz strumieniowe także dla dużych zagnieżdżonych archiwów pogody. Ich format logiczny pozostaje version 2. Rozmiar kopii GZIP może być podobny — oszczędność dotyczy głównie plików roboczych.

Brak Zapas PV na karcie: zaktualizuj też integrację, nie tylko aplikację. Po restarcie HA odśwież cały dashboard (Ctrl+F5 na komputerze). Domyślne show_pv_surplus: true pokazuje także Zapas PV 0 kWh. W ? zobaczysz numer 0.15.2. Jeśli masz ręcznie dodany starszy zasób /local/..., sprawdź jego duplikację z zasobem rejestrowanym przez integrację. Nowy adres: /pv_lab_frontend/0.15.2/pv-lab-plan-card.js?v=0.15.2. Aplikacja nie przeładowuje samoczynnie dashboardu.

Pełna instrukcja: rozdział 41. Powrót do starszej aplikacji wymaga rozpakowania nowych plików GZIP lub odtworzenia kopii HA sprzed zmiany; starsza wersja nie zna tego sposobu zapisu. Pozostałe prace: kwalifikacja do uczenia i rankingi, następnie czytelniejsze podsumowanie dni.
