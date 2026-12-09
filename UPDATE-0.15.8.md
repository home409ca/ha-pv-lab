# Aktualizacja 0.15.8 z 0.15.7

Paczka zawiera wyłącznie zmienione i nowe pliki względem 0.15.7. Wgraj z zachowaniem struktury do repozytorium i zaktualizuj aplikację. Numer integracji HACS i karty jest ujednolicony; ich logika sterowania nie zmienia się. Nie usuwaj danych ani ustawień. Odśwież stronę po aktualizacji.

- Pogoda: porównania temperatury, czytelne źródła, weather.pv_lab, bez automatycznego konfigurowania opadu. Ustawienia → Odniesienie temperatury do uczenia i publikacji; domyślnie średnia obu czujników. Ich jakość potwierdzasz osobno. Historia starych kontekstów pozostaje zachowana.
- Pogoda PV: dotychczasowe modele, promieniowanie i własna mediana ich krzywych AC, wyłącznie jako eksperyment. Wybór modeli pozostaje zachowany. Minimum dwa świeże modele; brak nie jest zerem. Nowa mediana pojawia się też w Prognozach.
- Naprawione wspólne porównania godzinowe ML/PV Strings. Eksperyment może wygrać ranking przy zgodnym archiwum sprzed godziny, nawet gdy główny raport miał inny moment zapisu.
- Poprawione automatyczne wykrywanie encji AC PV Strings: nie myli całej instalacji z wielodniową krzywą falownika. Przy pustych polach powinno znaleźć sensor.pv_strings_forecast_ac_today i sensor.pv_strings_forecast_ac_tomorrow. Wcześniej wskazanych encji nie nadpisujemy.
- Nowe zakładki w długich modułach, wspólne filtry raportu i pamięć ostatniej sekcji w przeglądarce.

Po instalacji sprawdź status PV Strings w Prognozy → Źródła i eksperymenty; dane powinny być dostępne po odczycie HA. Nie uzupełniamy prognoz sprzed naprawy późniejszą krzywą. Nowe oceny potrzebują kolejnych zakończonych godzin. weather.pv_lab jest archiwizowane do ocen od nowej wersji. Brak przewagi mieszanki i mała próba nie są awarią.

Nowe warianty pozostają z wpływem 0% na końcową prognozę i Auto. Do następnej oceny przyda się kopia po około 14 dniach i co najmniej 100 wspólnych godzinach; nie jest to gwarancja wystarczającej próby ani przewagi zimą. Instrukcja: rozdziały 47–48.
