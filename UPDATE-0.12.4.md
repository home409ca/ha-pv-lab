# Aktualizacja 0.12.4 z 0.12.3

Wgraj zmienione pliki z zachowaniem struktury folderów, zaktualizuj aplikację i integrację do 0.12.4, następnie uruchom je ponownie. Niczego nie usuwaj.

W Pogoda na początku strony wybierz dzień i wersję: Dwa dni wcześniej / Dzień wcześniej / Aktualna w tym dniu. Starsze wersje zachowują ostatni odczyt do 20:00 właściwego dnia. Po pierwszym uruchomieniu w tle uzupełnią się pomiary i istniejące prognozy z ostatnich 7 dni. Potem odczyt pomiarów działa co godzinę dla ostatnich 2 dni.

Jeśli nadal brakuje pomiarów, użyj „Uzupełnij pomiary z HA” i sprawdź czas odczytu, liczbę wartości oraz komunikat o brakach. Możesz wybrać do 92 dni. Niebieskie punkty są średnimi godzinowymi HA lub średnią z poprawnie pokrytej historii Recordera, a nie chwilowym odczytem. Nie wszystkie godziny są od razu dostępne w statystykach HA.

Instrukcja: rozdział 32. Nowe rankingi nie zmieniają automatycznie źródła pogody, prognozy PV i Auto.

Profile pralki: wybierz Pralka → „Odczytaj ostatnie 24 godziny”. Karta „Dzisiejszy zapis mocy urządzenia” pokaże dane i powód ewentualnego pominięcia. Jeżeli zakończony program nie jest rozpoznany, można wskazać jego pełny zakres na wykresie i zapisać cykl ręcznie. Nie zmieniamy automatycznie 20-minutowego potwierdzenia końca programu. Szczegóły w rozdziale 33.
