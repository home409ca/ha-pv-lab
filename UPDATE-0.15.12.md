# 0.15.12

- Naprawa karty zablokowanej po anulowaniu Auto: obserwacja wykonanego polecenia nie blokuje nowych analiz. Niewysłane przyszłe polecenia nadal wymagają anulowania przed zastąpieniem.
- Odzyskiwanie początku i końca wykonania z zapisanych minutowych pomiarów mocy, również po anulowaniu lub restarcie. Luki i niewystarczający pobór nie potwierdzają cyklu. Naprawione wykonanie trafia do istniejącego zapisu i automatycznego rozliczenia HA; nie wysyłamy ponownie switch.turn_on.
- Kolejny cykl można zaplanować podczas pracy urządzenia; początek uwzględnia jego zajętość. Zmiana profilu kolejnego cyklu nie skraca oszacowania już trwającej pracy. Obserwacja poprzednich wykonań jest zachowana.
- Faktyczna praca zaznaczona napisem i delikatną animacją ikony. Pola programu i zakończenia pracującego urządzenia ukryte. Informacje procesu zwijane, bez powtarzanych komunikatów anulowania pod przyciskami. Szybkie godziny 13:00–16:00 co pół godziny; pełna lista nadal dostępna.
- Zapisane plany: rzeczywisty początek i koniec, zgodność z oknem wyjęcia prania oraz historia ocen kosztu Auto. Początkowa prognoza zachowana. Dziennik decyzji po restarcie pokazuje najnowsze wpisy jako pierwsze.
- Bez kasowania historii, profili, komentarzy, ustawień i poprzednich rozliczeń. Brak zmian stawek i głównej prognozy PV. Rzeczywisty koszt nadal wymaga potwierdzonych pomiarów i zamkniętego okresu rozliczeniowego.

## Instalacja z 0.15.11

1. Wgraj zawartość ZIP, nadpisując tylko pliki z paczki. Zachowaj katalogi i pliki danych.
2. Zaktualizuj/rebuild aplikację PV Lab i integrację HACS. Zrestartuj Home Assistant, a następnie odśwież dashboard.
3. W szczegółach planu sprawdź wersję karty 0.15.12. Nie trzeba zmieniać YAML ani ponownie dodawać zasobu.
4. Po pierwszych odczytach otwórz Planowanie zużycia → Zapisane plany i weryfikacja. Odzyskany cykl powinien pokazać faktyczne godziny i zgodność z wymaganym oknem. Koszt wymaga pomiarów zamkniętych godzin; brak danych jest opisany, bez pozornego zera.

Paczka nie zawiera prywatnej kopii, plików ustawień użytkownika ani poleceń usuwania danych.
