# Aktualizacja 0.13.0 z 0.12.6

Paczka zawiera wyłącznie zmienione i nowe pliki względem 0.12.6. Wgraj zawartość z zachowaniem katalogów, zaktualizuj aplikację i integrację do 0.13.0, uruchom je ponownie, a następnie odśwież PV Lab. Nie usuwaj danych ani ustawień.

W Przeglądzie i Prognozie znajdziesz Mapę dostępnej energii. Domyślnie pokazuje kWh pozostałe po zużyciu domu i zatwierdzonych cyklach. Przełącznik pozwala obejrzeć samą produkcję lub dom. Kliknij godzinę: zobaczysz składniki, zakres niepewności, jego pochodzenie oraz możliwość otwarcia tej części dnia w planerze. Otwarcie nie zapisuje ani nie uruchamia urządzeń.

Sprawdź:

1. Godzinę z produkcją — dostępne = max(PV − dom − zatwierdzone cykle, 0).
2. Trwającą godzinę — gwiazdka oznacza tylko pozostałą energię, od czasu obliczenia podglądu.
3. Wyjaśnienie niepewności — zakres wcześniejszych błędów, rozbieżność dostawców albo brak oceny; nie jest to gwarancja produkcji.
4. Zatwierdzony przyszły cykl — powinien rezerwować energię; pracujący jest już uwzględniony w domu.
5. Przejście do planera — zachowane urządzenia, profile i cykle, nowy zakres oczekuje na Twój zapis.

Brak kompletnej prognozy domu lub PV pozostaje kreską. Horyzont mapy wynosi siedem dni, ale nie wydłuża danych źródłowych. Przy starych odczytach widoczny jest komunikat o świeżości. Mapa i zakres niepewności nie zmieniają końcowej prognozy ani Auto i nie powielają zapisów historii.

Pełna instrukcja: rozdział 36. Pozostały etap 2 (mapa strat PV1/PV2, pamięć korekt i eksperymenty z modelami pogody) oraz etap 3 (karta kondycji instalacji).
