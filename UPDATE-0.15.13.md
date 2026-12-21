# 0.15.13

- Elastyczne cykle: rozpoznanie samodzielnego startu rozlicza następne uruchomienie tego sprzętu w aktywnym zakresie. Trwające cykle są zapamiętywane oddzielnie od przyszłych, również poza planem.
- Program bieżący można zmienić w rozwijanej sekcji karty. Jego zamrożony profil zasila przewidywany pozostały pobór i czas zajętości. Historia pierwotnego planu i zmian programu pozostaje zachowana.
- Zmień plan: przyszłe polecenia wycofywane najpierw lokalnie w HA, potem w aplikacji. Można zmniejszyć liczbę cykli, wybrać inne programy i ponownie zasymulować plan, zachowując obserwację trwających urządzeń.
- Przy pojedynczym przyszłym cyklu dostępne Teraz i Usuń. Start teraz wymaga potwierdzonej bezczynności i respektuje zakres, okno zakończenia i kolizje; nie wyłącza urządzeń. Błąd połączenia podczas zmiany pozostawia lokalne polecenie wstrzymane.
- Auto respektuje wskazaną liczbę cykli (np. 2 pralki i 2 zmywarki), zamiast zawsze tworzyć po jednym. Bez wskazanej liczby działa dotychczasowe wykrywanie wyłączonych switchy. Auto ciągłe zachowuje wybrany zestaw na kolejne przygotowania.
- Dodatkowa kontrola świeżej mocy w HA zapobiega ponownemu włączeniu już pracującego sprzętu. Cykl nadal trwający w terminie kolejnego uruchomienia blokuje przyszłe polecenie do ponownego planowania.
- Zwarta karta: czytelna lista przyszłych godzin, usuwanie wiersza jednym kliknięciem, zwijane faktyczne programy i ukryty nieaktywny formularz. Po zmianie przebiegu nie pokazujemy starego harmonogramu jako aktualnej wyceny. Nowe przełączniki widoczności dostępne w edytorze UI oraz YAML.
- Częściowo wykonane plany: rozliczenie obejmuje wykonane cykle, a anulowane pozostają w oryginalnym zapisie. Nie porównujemy ich kosztu z prognozą innego zestawu. Historia uruchomień widoczna również w PV Lab. Bez usuwania historii i ustawień, bez zmiany końcowej prognozy PV i taryfy.

## Aktualizacja z 0.15.12

Wgraj zawartość ZIP z zachowaniem katalogów, zaktualizuj aplikację PV Lab i integrację HACS, zrestartuj HA i odśwież dashboard. Historia i ustawienia pozostają. Nowe opcje są dostępne w edytorze karty, bez obowiązkowych zmian YAML.

Przykład: zaplanuj 2 pralki i 2 zmywarki; po starcie pierwszych cykli karta pokaże ich pracę i pozostanie po jednym uruchomieniu. Rozwiń Program bieżący, jeżeli zmieniłeś program na sprzęcie. Zmień plan pozwala wycofać przyszłe terminy, ustawić np. tylko 1 pralkę i ponownie zaplanować ją po zakończeniu bieżącej pracy. W rozwijanej liście godzin są też Teraz i Usuń dla pojedynczego cyklu.
