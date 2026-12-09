# Aktualizacja 0.15.9 z 0.15.8

Wgraj zawartość ZIP z zachowaniem struktury, zaktualizuj aplikację i odśwież stronę. Poprawka naprawia zatrzymanie renderowania Przeglądu instalacji i ogranicza koszt formatowania próbek wykresu. Nie usuwa danych i nie zmienia ustawień, Auto ani obliczeń. Numer integracji i karty jest ujednolicony; ich logika nie zmienia się.

Sprawdź po aktualizacji pierwszy widok oraz przejście Prognozy → Przegląd. Jeżeli nadal czekasz długo przed pojawieniem się jakichkolwiek danych, potrzebny będzie pomiar czasu odpowiedzi API na Twojej instalacji — nie zakładamy, że ta poprawka usuwa wszystkie możliwe przyczyny opóźnienia.

- Wykres pogody pokazuje też oryginalne prognozy po lewej od „teraz”, obok pomiarów. Każda zakończona godzina korzysta z ostatniego zapisu sprzed jej początku, również dla weather.pv_lab. Brak archiwum pozostaje luką.
- Przy publikowanej pogodzie jest wyjaśnienie: pojedyncze źródło wybrane w ustawieniach, mieszanka z potwierdzoną przewagą albo źródło zastępcze do czasu uzyskania wystarczających danych.
- Pogoda PV: wybór minionych dni, zapisane prognozy modeli, rzeczywista produkcja AC oraz osobny pomiar niepełnej godziny na wykresie i w tabeli. Dawne prognozy nie są przeliczane obecnymi modelami.
- Raporty: własna prognoza Pogody PV ma osobne zestawienie wspólnego okresu i grupę błędów. PV Strings pokazuje status odczytu i liczbę wcześniejszych zapisów, zamkniętych godzin oraz wspólnych pomiarów, zamiast samego pustego rankingu.
