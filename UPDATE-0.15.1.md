# Aktualizacja 0.15.1 z 0.15.0

Wgraj zawartość ZIP z zachowaniem katalogów do istniejącego repozytorium. To wyłącznie zmienione i nowe pliki względem 0.15.0. Zaktualizuj aplikację PV Lab i integrację HACS do 0.15.1, uruchom je ponownie, a następnie odśwież dashboard i aplikację. Nie usuwaj danych ani ustawień. Żaden plan nie jest zatwierdzany przez sam update.

1. Planowanie zużycia → Zapisane plany i weryfikacja: przy zakończonym, potwierdzonym planie wybierz Porównaj z pomiarami HA. Automatyczne wykonania w ostatnich 14 dniach są ponawiane również samoczynnie. Ostatnia godzina musi się zakończyć i trafić do statystyk HA.
2. Zobacz koszt prognozowany, koszt z pomiarów, różnicę oraz energię. Jeżeli czegoś brak, rozwiń zapis: podajemy encję i godzinę, zamiast zerowego kosztu. Starsze brakujące przebiegi nie są odtwarzane z profilu programu.
3. Baza domu: odczyt ostatnich 48 zamkniętych godzin działa co 30 minut. Zachowuje dotychczasowe źródło i historię. Nowe zapisy laboratorium mogą uzupełniać rzeczywiste zużycie z tych danych w identycznej definicji pomiaru.
4. Na karcie HA zobaczysz Zapas PV w kWh pod paskiem energii. Opcjonalnie ukryj go przez show_pv_surplus: false. Nie jest wymagany nowy YAML, domyślnie jest widoczny. To margines energii, nie gwarancja chwilowej mocy.

Pełny opis metody, warunków oraz zachowywania danych: instrukcja, rozdział 40. Trzy wcześniejsze etapy są ukończone. Z wcześniejszego przeglądu nadal pozostają: bezstratne ograniczenie powtarzalnych zapisów/duże eksporty, spójność kwalifikacji do uczenia i rankingów oraz uproszczenie podsumowania dni. Ta paczka dotyczy rozliczeń, pomiarów i zapasu na karcie.
