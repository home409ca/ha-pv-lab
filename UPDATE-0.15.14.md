# 0.15.14

- Karta: zwykłe przyciski Dziś / Jutro / Zaplanuj / Auto pozostają domyślne. Opcjonalny układ Kiedy / Uruchom jest dostępny w edytorze UI i YAML.
- Pusta karta pokazuje same urządzenia. Ukryte domyślnie: działania bez wyboru, stara historia, komunikat o zmianie i przycisk Zmień plan. Bez pustej sekcji Zaplanowane 0. Anulowanie resetuje wybór i gasi oba tryby Auto.
- Nowe Auto wymaga wybrania urządzeń. Zmiana liczby, programu, dni lub końca prania w aktywnym Auto aktualizuje pozostały plan. Usunięcie ostatniego wybranego urządzenia anuluje Auto. Nie restartuje dziesięciominutowego przygotowania.
- Osobny program każdego przyszłego cyklu: podział paska na 1–3 części pod urządzeniem; w podzielonym pasku same nazwy, bez kWh i czasu. Główny kafelek nie pokazuje programu przed planowaniem.
- Zakończenie prania: szybkie godziny 14:00–16:00 co pół godziny. Okno maksymalnego leżenia dotyczy ostatniego prania; wcześniejsze kończą się przed nim, bez niepotrzebnego dolnego ograniczenia. Kolejność różnych programów tego samego sprzętu jest zachowana.
- Zmiana przyszłego planu najpierw wstrzymuje lokalne polecenia HA, a potem zastępuje plan. Błąd pozostawia polecenia wstrzymane. Trwające cykle, ustawienia, historia i rozliczenia pozostają zachowane; brak zmiany końcowej prognozy PV i cen taryfy.

## Aktualizacja z 0.15.13

Wgraj zawartość ZIP z zachowaniem katalogów, zaktualizuj aplikację PV Lab oraz integrację HACS, zrestartuj Home Assistant i odśwież dashboard. Historia i ustawienia pozostają. Nie kasuj katalogu /data ani konfiguracji integracji.

W edytorze karty → Podstawowe → Przyciski działania wybierz zwykłe Dziś / Jutro / Zaplanuj / Auto (domyślnie). Układ Kiedy / Uruchom jest opcjonalny: action_layout: steps. Pozostałe nowe opcje widoczności są w edytorze UI; pełna przykładowa konfiguracja jest w CARD-CONFIG-0.15.14.yaml.

Sprawdź: pusta karta → wybierz pralkę dwa razy → ustaw osobne programy → Auto → zmień koniec na 15:30 → Anuluj. Karta powinna zgasnąć i wrócić do samych urządzeń (chyba że masz własne default_cycles). Anulowanie wycofuje przyszłe polecenia, nie wyłącza pracującego sprzętu.

Nowa funkcja zmiany aktywnego planu wymaga obu części 0.15.14. Błąd przeliczenia pokazuje powód; popraw wybór lub anuluj. Integracja przy błędzie nie przywraca automatycznie starych terminów.
