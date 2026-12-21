# 0.15.14

- Karta: zwykłe przyciski Dziś / Jutro / Zaplanuj / Auto pozostają domyślne. Opcjonalny układ Kiedy / Uruchom jest dostępny w edytorze UI i YAML.
- Pusta karta pokazuje same urządzenia. Ukryte domyślnie: działania bez wyboru, stara historia, komunikat o zmianie i przycisk Zmień plan. Bez pustej sekcji Zaplanowane 0. Anulowanie resetuje wybór i gasi oba tryby Auto.
- Nowe Auto wymaga wybrania urządzeń. Zmiana liczby, programu, dni lub końca prania w aktywnym Auto aktualizuje pozostały plan. Usunięcie ostatniego wybranego urządzenia anuluje Auto. Nie restartuje dziesięciominutowego przygotowania.
- Osobny program każdego przyszłego cyklu: podział paska na 1–3 części pod urządzeniem; w podzielonym pasku same nazwy, bez kWh i czasu. Główny kafelek nie pokazuje programu przed planowaniem.
- Zakończenie prania: szybkie godziny 14:00–16:00 co pół godziny. Okno maksymalnego leżenia dotyczy ostatniego prania; wcześniejsze kończą się przed nim, bez niepotrzebnego dolnego ograniczenia. Kolejność różnych programów tego samego sprzętu jest zachowana.
- Zmiana przyszłego planu najpierw wstrzymuje lokalne polecenia HA, a potem zastępuje plan. Błąd pozostawia polecenia wstrzymane. Trwające cykle, ustawienia, historia i rozliczenia pozostają zachowane; brak zmiany końcowej prognozy PV i cen taryfy.

# 0.15.13

- Elastyczne cykle: rozpoznanie samodzielnego startu rozlicza następne uruchomienie tego sprzętu w aktywnym zakresie. Trwające cykle są zapamiętywane oddzielnie od przyszłych, również poza planem.
- Faktycznie uruchomiony program można zmienić w rozwijanej sekcji karty. Jego zamrożony profil zasila przewidywany pozostały pobór i czas zajętości. Historia pierwotnego planu i zmian programu pozostaje zachowana.
- Zmień pozostałe cykle: przyszłe polecenia wycofywane najpierw lokalnie w HA, potem w aplikacji. Można zmniejszyć liczbę cykli, wybrać inne programy i ponownie zasymulować plan, zachowując obserwację trwających urządzeń.
- Przy pojedynczym przyszłym cyklu dostępne Teraz i Usuń. Start teraz wymaga potwierdzonej bezczynności i respektuje zakres, okno zakończenia i kolizje; nie wyłącza urządzeń. Błąd połączenia podczas zmiany pozostawia lokalne polecenie wstrzymane.
- Auto respektuje wskazaną liczbę cykli (np. 2 pralki i 2 zmywarki), zamiast zawsze tworzyć po jednym. Bez wskazanej liczby działa dotychczasowe wykrywanie wyłączonych switchy. Auto ciągłe zachowuje wybrany zestaw na kolejne przygotowania.
- Dodatkowa kontrola świeżej mocy w HA zapobiega ponownemu włączeniu już pracującego sprzętu. Cykl nadal trwający w terminie kolejnego uruchomienia blokuje przyszłe polecenie do ponownego planowania.
- Zwarta karta: czytelna lista przyszłych godzin, usuwanie wiersza jednym kliknięciem, zwijane faktyczne programy i ukryty nieaktywny formularz. Po zmianie przebiegu nie pokazujemy starego harmonogramu jako aktualnej wyceny. Nowe przełączniki widoczności dostępne w edytorze UI oraz YAML.
- Częściowo wykonane plany: rozliczenie obejmuje wykonane cykle, a anulowane pozostają w oryginalnym zapisie. Nie porównujemy ich kosztu z prognozą innego zestawu. Historia uruchomień widoczna również w PV Lab. Bez usuwania historii i ustawień, bez zmiany końcowej prognozy PV i taryfy.

# 0.15.12

- Naprawa karty zablokowanej po anulowaniu Auto: obserwacja wykonanego polecenia nie blokuje nowych analiz. Niewysłane przyszłe polecenia nadal wymagają anulowania przed zastąpieniem.
- Odzyskiwanie początku i końca wykonania z zapisanych minutowych pomiarów mocy, również po anulowaniu lub restarcie. Luki i niewystarczający pobór nie potwierdzają cyklu. Naprawione wykonanie trafia do istniejącego zapisu i automatycznego rozliczenia HA; nie wysyłamy ponownie switch.turn_on.
- Kolejny cykl można zaplanować podczas pracy urządzenia; początek uwzględnia jego zajętość. Zmiana profilu kolejnego cyklu nie skraca oszacowania już trwającej pracy. Obserwacja poprzednich wykonań jest zachowana.
- Faktyczna praca zaznaczona napisem i delikatną animacją ikony. Pola programu i zakończenia pracującego urządzenia ukryte. Informacje procesu zwijane, bez powtarzanych komunikatów anulowania pod przyciskami. Szybkie godziny 13:00–16:00 co pół godziny; pełna lista nadal dostępna.
- Zapisane plany: rzeczywisty początek i koniec, zgodność z oknem wyjęcia prania oraz historia ocen kosztu Auto. Początkowa prognoza zachowana. Dziennik decyzji po restarcie pokazuje najnowsze wpisy jako pierwsze.
- Bez kasowania historii, profili, komentarzy, ustawień i poprzednich rozliczeń. Brak zmian stawek i głównej prognozy PV. Rzeczywisty koszt nadal wymaga potwierdzonych pomiarów i zamkniętego okresu rozliczeniowego.

# 0.15.11

- Edytor karty w Home Assistant: wszystkie opcje YAML dostępne w formularzu, w sześciu rozwijanych sekcjach. Zmiany wyglądu są widoczne w podglądzie; zapis odbywa się standardowym przyciskiem HA. Nie nadpisujemy pozostałych pól konfiguracji dashboardu.
- Pięć niezależnych sposobów wyboru godziny: szybkie godziny, mały przycisk, suwak, lista i wpisanie godziny. Cztery położenia: przy programie, pod urządzeniami, pod programami albo pod przyciskami dni. W każdym obowiązuje krok 30 minut i dotychczasowe trzygodzinne okno.
- Opcje zakończenia prania pojawiają się tylko przy wybranej pralce lub gdy obejmuje ją aktywny Auto/plan. Niewybrane programy są domyślnie ukryte. Zmiana wyglądu nie zeruje wybranego czasu ani nie usuwa ograniczenia z aktywnego planu.
- Nowe style planów, odstępy, zaokrąglenia, widoczność porównań Teraz/tania strefa/szczyt PV oraz opisów. Zatwierdzony plan i anulowanie aktywnego Auto pozostają dostępne również przy ukrywaniu elementów.
- Podgląd edytora blokuje zatwierdzanie, anulowanie, zmianę trybu i uzbrajanie Auto. Brak nowych zależności, zmian algorytmu planowania, historii, ustawień aplikacji i retencji.

# 0.15.10

- Zakończ do godziny przy programie pralki: prosty wybór co 30 minut w karcie HA i Planowaniu zużycia. 16:00 oznacza zakończenie między 13:00 a 16:00 — najwyżej 3 godziny oczekiwania na wyjęcie. Domyślnie Bez ograniczenia.
- Okno jest respektowane przez rekomendacje, warianty porównawcze, Auto jednorazowe i ciągłe oraz przeplanowanie przy obu odblokowanych kłódkach. Każdy wybrany dzień ma oddzielne okno, a nie jeden ciągły zakres przez noc. Istniejące terminy nadal obowiązują równocześnie.
- Zatwierdzony plan zachowuje okno po restarcie i dodatkowo sprawdza je przed przyjęciem przeplanowania. Brak dostępnego okna nie prowadzi do uruchomienia poza wybranym zakresem.
- Ustawienie z karty jest częścią konkretnego planu; ustawienia zapisane w aplikacji pozostają zachowane. Aktywne plany nie dostają nowego ograniczenia automatycznie. Bez zmian historii, taryf i prognozy produkcji.

# 0.15.9

- Naprawiony pierwszy widok Przegląd instalacji: karta eksperymentalnej prognozy otrzymuje prawidłowe funkcje prezentacji, zamiast odwoływać się do niezdefiniowanego h.
- Formatery dat i liczb są współdzielone między próbkami i odświeżeniami wykresu. Bufor obejmuje formatery, nie wartości pomiarów, i ma ograniczony rozmiar.
- Bez zmian prognozy, Auto, historii, ustawień i retencji. Aktualizacja tylko zmienionych plików z 0.15.8.
- Wykres pogody pokazuje też oryginalne prognozy po lewej od „teraz”, obok pomiarów. Każda zakończona godzina korzysta z ostatniego zapisu sprzed jej początku, również dla weather.pv_lab. Brak archiwum pozostaje luką.
- Przy publikowanej pogodzie jest wyjaśnienie: pojedyncze źródło wybrane w ustawieniach, mieszanka z potwierdzoną przewagą albo źródło zastępcze do czasu uzyskania wystarczających danych.
- Pogoda PV: wybór minionych dni, zapisane prognozy modeli, rzeczywista produkcja AC oraz osobny pomiar niepełnej godziny na wykresie i w tabeli. Dawne prognozy nie są przeliczane obecnymi modelami.
- Raporty: własna prognoza Pogody PV ma osobne zestawienie wspólnego okresu i grupę błędów. PV Strings pokazuje status odczytu i liczbę wcześniejszych zapisów, zamkniętych godzin oraz wspólnych pomiarów, zamiast samego pustego rankingu.


# 0.15.8

- ML i PV Strings w rankingu: tabela godzinowa i raport używają wspólnego zapisu dostawców i PV Lab, nawet gdy główny raport ma inny czas. Ranking nie dopuszcza prognoz odczytanych po godzinie produkcji. Widoczny czas porównania; pomiary i oryginalne raporty pozostają zachowane.
- Osobny moduł Pogoda PV: wybór dotychczasowych modeli, promieniowanie i eksperymentalna produkcja. Nowy wspólny wariant jest medianą co najmniej dwóch świeżych krzywych AC; min–maks modeli jest rozrzutem, nie przedziałem prawdopodobieństwa. Wariant jest widoczny także w Prognozach i archiwizowany do porównań z pomiarem. Wpływ na końcową prognozę i Auto: 0%.
- Pogoda: czytelne nazwy usług wraz z encjami, ukrywanie nieobecnych źródeł w bieżącym zasilaniu i ustawieniach, bez kasowania historii ani wyborów. Brak rozbudowy opadu i pustych rankingów opadu/promieniowania/zachmurzenia. Zachowano wszystkie wcześniej zapisane ustawienia opadu.
- Spójne odniesienie uczenia weather.pv_lab: domyślnie średnia obu godzinowych temperatur. Brak jednego pomiaru nie staje się średnią z drugiego. Osobne potwierdzenie jakości obu czujników, wybór odniesienia, niezmienione progi dopuszczenia mieszanki. Publikowana prognoza weather.pv_lab jest odtąd archiwizowana do porównania z pomiarem; nie jest własnym źródłem wejściowym.
- PV Strings: automatyczne wykrywanie jednodniowych encji AC całej instalacji nie myli ich z wielodniową krzywą falownika. Jawne przypisania użytkownika mają pierwszeństwo, niejednoznaczność i niepełne dane nadal są odrzucane.
- Zakładki wewnętrzne w długich modułach. Raport ma osobne sekcje oceny PV Lab, tabeli, laboratorium i wpływu historii oraz wspólne Szczegóły. Filtry raportu pozostają dostępne; przełączanie nie niszczy formularzy, a ostatnia sekcja jest zapamiętana lokalnie.
- Zachowano dane, historię, ustawienia, modele użytkownika i retencję. Integracja HACS i karta mają ujednolicony numer; ich logika sterowania pozostaje bez zmian.

# 0.15.7

- Stabilne potwierdzanie zmiany Auto: brak zerowania 30-minutowego oczekiwania przez maszynowe reszty kosztów lub nieistotną zmianę lidera. Dla tej samej energii cykli, pełnego zakupu z sieci i tych samych kosztów po zaokrągleniu do grosza wybieramy wcześniejszy start. Pozostałe porównania ignorują wyłącznie reszty poniżej 0,00000001 zł.
- Poprzedni kandydat jest ponownie przeliczany dla dokładnie zapamiętanych godzin, nawet jeśli heurystyka nie zwróciła go w nowej liście. Otrzymuje bieżącą prognozę, pomiary, ceny i ograniczenia — nie zachowujemy starej ceny jako dowodu opłacalności. Nadal musi spełniać wszystkie progi oszczędności i ryzyka.
- Dojrzałe potwierdzenie nadal korzystnego wariantu nie jest odrzucane dla nowego lidera. Przed upływem 30 minut tylko istotnie lepsza alternatywa, utrata opłacalności/wykonalności lub zbyt długa przerwa rozpoczyna odliczanie ponownie. Stałe godziny, ostatnie 15 minut, rozpoczęte cykle, zakres i terminy pozostają chronione.
- Historia decyzji pokazuje początek potwierdzania, przyczynę nowego odliczania, zachowanego kandydata i najlepszy obecnie dostępny wariant. Dane są w istniejącym eksporcie kopii. Zachowano historię, ustawienia, profile i zasady retencji.

# 0.15.6

- Kontrola produkcji przed startem elastycznego planu: ostatnie 60 minut rzeczywistej mocy AC porównujemy wyłącznie z oryginalnymi prognozami znanymi przed kwadransami. Minimum 57 minut dobrych pomiarów, świeży odczyt, słońce co najmniej 5° i co najmniej 0,2 kWh wcześniejszej prognozy. Braki nie stają się zerową produkcją.
- Przy wykonaniu najwyżej 35% wcześniejszej prognozy używamy ostrożnego limitu do ponownej oceny pozostałych dzisiejszych terminów. Przykład: wykonanie 10% → scenariusz maksymalnie 10% bazowej prognozy, bez ponownego mnożenia silniejszych ograniczeń. To scenariusz wykonania zatwierdzonego planu, nie rozpoznanie śniegu ani nowy model głównej prognozy.
- Integracja HA sprawdza elastyczny plan także 15–20 minut przed startem, niezależnie od rytmu 30 minut. Przy pełnej godzinie pomiarów i wykonaniu najwyżej 20% może pominąć drugie potwierdzenie po 30 minutach. Progi co najmniej 15 gr i 15%, poprawa kosztu z ryzykiem i ochrona gorszego scenariusza pozostają wymagane. Tania strefa jest oceniana obok innych terminów.
- Stałe godziny, ostatnie 15 minut, rozpoczęte cykle, pierwotny zakres oraz termin zakończenia pozostają chronione. Nie nadpisujemy nowszego anulowania, potwierdzenia wykonania lub zmiany trybu w trakcie odczytu HA.
- Historia decyzji i widok wykonania pokazują zmierzone i oczekiwane kWh, procent wykonania, pokrycie pomiarów i powód decyzji. Zachowano historię, ustawienia, profile i retencję. ML i PV Strings nadal mają 0% wpływu na prognozę i Auto.

# 0.15.5

- PV Strings jako eksperyment AC: odczyt godzinowych krzywych całej instalacji na dziś i jutro, bez wpływu na prognozę końcową, Energię, planowanie, uczenie głównego modelu i Auto. Oryginalny wynik AC nie jest ponownie kalibrowany, ograniczany ani korygowany przez śnieg PV Lab.
- Automatyczne rozpoznanie jednoznacznych encji AC oraz osobny wybór encji w ustawieniach Laboratorium prognozy. Sprawdzenie jednostek, podstawy AC, pełnej instalacji, świeżości, dat i zgodności limitu. Braki, potencjał DC i prognozy magazynu nie są zerami ani prognozą AC całego domu.
- Linia PV Strings i przełącznik widoczności na wykresie porównań, kolumna godzinowa i wiersz dostawcy. Osobne zestawienia wspólnego okresu PV Strings z PV Lab i dostawcami; pełna historia oraz zestawienie ML pozostają osobne. Każde źródło ma identyczne godziny i wersję dostępną w momencie zapisu eksperymentu. Mała próba nie jest dowodem przewagi.
- Trwałe kompaktowe zapisy prognoz przed początkiem godziny, osobno bieżące i na jutro według tej samej godziny zamrożenia co PV Lab. Brak uzupełniania prognoz po fakcie. Eksport obejmuje te dane. Dotychczasowa historia, ustawienia, model i retencja są zachowane.
- PVSTRINGS-DIAGNOSTICS.jinja: szablon odczytu encji i atrybutów do Narzędzi deweloperskich HA; nie zmienia konfiguracji ani urządzeń.

# 0.15.4

- Czytelne podsumowanie dni w Przeglądzie i Prognozach: PV, dom z zatwierdzonymi cyklami, nadwyżka oraz zakres źródeł. Dziś wartości dotyczą okresu od teraz; produkcja już zmierzona i przewidywana suma dnia są opisane osobno. Trzy karty na początku, pozostałe dni po rozwinięciu.
- Minione dni porównują oryginalną prognozę z pomiarem na tych samych zakończonych godzinach. Można wybrać wersję z poprzedniego wieczoru albo aktualizowaną przed każdą godziną. Brak lub niepełny pomiar pozostaje jawny.
- Z istniejącego zapytania o statystyki zachowujemy dodatkowo godzinową energię całego domu, PV, importu i eksportu. Nie przedstawiamy oczyszczonej bazy jako całego domu; brak pełnej doby nie staje się zerem. Nowe kolumny nie zmieniają historycznych oczyszczonych rekordów, modelu ani ustawień.
- Dom w podglądzie obejmuje również noc; korzysta z tego samego modelu co dotychczas. Astronomiczna noc może mieć jawne zero PV, lecz dzienne luki pozostają lukami. Nadwyżka jest sumą dodatnich bilansów godzinowych, nie różnicą całodziennych sum ani gwarancją mocy chwilowej.
- Zakres dzienny pokazuje rozbieżność kompletnych krzywych dostawców po wspólnych korektach PV Lab. Nie sumujemy godzinowych P10/P90 w dobową gwarancję. Historia, ustawienia, wyuczone korekty, retencja i działanie Auto pozostają zachowane.

# 0.15.3

- Spójne pomiary do uczenia: główna kalibracja i laboratorium stosują wspólną ocenę jakości mocy. Prawidłowa energia może służyć raportom mimo braku danych do uczenia. Śnieg, ograniczenie produkcji, przestój, clipping, niepotwierdzony import i niepełny pomiar mają jawne powody pominięcia. Samo wysokie napięcie przy normalnej pracy pozostaje ostrzeżeniem.
- Świeżość napięć, energii i prądów/napięć połaci jest odczytywana zbiorczo z rzeczywistego last_reported HA. Czas odświeżenia strony nie staje się czasem pomiaru. Przyszłe, ujemne i fizycznie niewiarygodne odczyty nie stają się poprawną energią.
- Laboratorium zapisuje prognozy dostawców i PV Lab razem z ML. Ranking z ML używa wspólnego momentu zapisu. Metadane starszych porównań można odzyskać z oryginalnych prognoz dostawców dostępnych przed zapisem ML, bez zmiany dawnych prognoz. Pozostałe niezgodne zapisy pozostają w laboratorium, lecz nie są mieszane w rankingu. ML nadal nie wpływa na prognozę końcową i Auto.
- Częściowy wybór godzin nie dziedziczy błędu pełnej doby; powtórzony rekord nie zwiększa liczby porównań. Niezależne godziny zmiany czasu pozostają osobne.
- Źródła danych pokazują kwalifikację pomiarów do uczenia; laboratorium pokazuje przyczyny pominięcia i starsze zapisy bez nowych oznaczeń. Dotychczasowy model, historia, ustawienia i retencja pozostają zachowane.

# 0.15.2

- Bezstratne zmniejszenie zapisów: kompresja dużych archiwów JSON, próbek oraz dzienników wykonań i zmian. Ustawienia i klucze zachowują dotychczasowy format.
- Zamknięte dni są przepakowywane z wielu dopisków GZIP do jednego strumienia; przed podmianą porównujemy rozpakowane bajty. Nie usuwamy rekordów, nie zaokrąglamy wartości i nie zmieniamy retencji.
- Pamięć wykonanych pakowań ogranicza ponowne przeliczanie niezmienionych plików. Pliki i retencja pokazuje ostatnią odzyskaną przestrzeń oraz poprawne pobieranie JSON/JSONL/GZIP.
- Zagnieżdżone dane kopii JSON i GZIP są eksportowane strumieniowo. Dzienniki pogody czytamy partiami dobowymi, bez składania wieloletniego archiwum w jeden tekst lub jedną tablicę.
- Karta HA ma wersjonowaną ścieżkę zasobu i zależności; zachowano starszy adres. W szczegółach ? widoczna jest wersja karty. Zapas PV pokazuje także 0 kWh, domyślnie przy włączonym pasku energii.
- Historia, ustawienia, profile i reguły obliczeń oraz Auto pozostają zachowane.

# 0.15.1

- Rozliczenie wykonanych planów: zamknięte godziny liczników energii sieci oraz zmierzony przebieg urządzeń. Brak lub opóźnienie starej encji domu nie unieważnia kosztu z poprawnych liczników.
- Rzeczywisty i prognozowany koszt, różnica, energia urządzeń i PV oraz konkretne brakujące encje/godziny w zapisanych planach. Niepełny pomiar PV lub porównanie innych godzin nie zastępują kosztu zerem.
- Czas zgłoszenia pomiarów HA odczytywany zbiorczo; świeży, niezmienny stan i świeżo potwierdzone wyłączenie switcha nie są traktowane jak luka.
- Pomiary wykonania zachowywane w historii planu. Oczyszczona baza domu uzupełniana co 30 minut z zamkniętych statystyk 48 godzin i używana do uczenia wyłącznie w zgodnej definicji, po ich faktycznym poznaniu.
- Karta HA pokazuje zapas PV w kWh obok procentów energii. Parametr show_pv_surplus (domyślnie true) pozwala go ukryć; zapas energii nie jest gwarancją chwilowej mocy.
- Historia, ustawienia, ceny zapisanych planów i dotychczasowe prognozy pozostają zachowane; reguły sterowania Auto i udział eksperymentów nie są zmieniane.

# 0.15.0

- Karta kondycji instalacji w Przeglądzie: proste podsumowanie, priorytety do sprawdzenia i sześć rozwijanych obszarów z danymi, wyjaśnieniem i odnośnikiem.
- Rozróżnienie nocy, braków, starych odczytów, błędów HA, statusu falownika, podwyższonego napięcia, ręcznego ograniczenia i istniejącego podejrzenia zasłonięcia.
- Powtarzalnie niższa moc panelu oceniana tylko na tej samej połaci, z 30-minutowym oknem i kontrolą jakości. Braki historii nie oznaczają uszkodzenia.
- Długoterminowy sygnał PV1/PV2 wymaga zgodnej konfiguracji i świeżych porównywalnych dni; eksperymentalne źródła nie są traktowane jako obowiązkowe dane instalacji.
- Podgląd bez nowych zapytań, zapisów historii, zmian algorytmów prognozy ani sterowania. Zaktualizowana instrukcja, rozdział 39; trzy uzgodnione etapy zakończone.

# 0.14.0

- Mapa strat i różnic PV1/PV2: miesiące i godziny słoneczne, kwalifikowana historia HA/InfluxDB oraz oddzielne nowsze pomiary DC; bez ponownej korekty prognozy.
- Pamięć resztowego błędu PV Lab: podobny sezon, pora i wyprzedzenie, malejąca waga starszych danych oraz zapis propozycji przed produkcją i późniejsza ocena. Wariant obserwacyjny.
- Opcjonalne bezpośrednie modele ECMWF IFS, NOAA GFS, DWD ICON, Météo-France, UK Met Office i ECMWF AIFS przez Open-Meteo; archiwum pogody i niezależne, eksperymentalne krzywe produkcji. Bez wpływu na publikowaną pogodę, prognozę końcową i Auto.
- Szersza mapa energii: co najmniej godziny 07–17, margines wokół produkcji, przewijanie i pełna doba.
- Średnia temperatury domu i paczkomatu jako domyślne odniesienie porównań; obydwa pomiary osobno na wykresach i w tabeli, pełne identyfikatory encji dostawców. Brak jednego pomiaru nie staje się średnią.
- Laboratorium a produkcja: przyczyny pustych wyników, wyjaśnienie MAE i wykresu oraz pomijanie nocnych zer na wspólnej próbce danej metody. Instrukcja uzupełniona o rozdziały 37–38.

# 0.13.0

- Mapa dostępnej energii: siedem dni, godziny w kWh, przełączanie PV / domu / energii po odjęciu domu i zatwierdzonych cykli; działanie na telefonie i obsługa zmiany czasu.
- Czytelna niepewność: zakres wcześniejszych błędów przy wystarczającej historii, w pozostałych przypadkach jawna rozbieżność dostawców albo brak oceny. Pokrycie oceniane na oryginalnych, wcześniej zapisanych granicach.
- Pozostała część trwającej godziny, osobne braki i zera, kontrola świeżości oraz brak podwójnego odejmowania pracującego sprzętu.
- Wybrana godzina otwiera zakres planera do edycji, zachowując urządzenia i ustawienia; bez automatycznego zapisu i uruchomienia.
- Etap 1 jest podglądem istniejących danych: bez zmiany prognozy PV, Auto, historii i retencji. Instrukcja uzupełniona o rozdział 36.

# 0.12.6

- Trzy odniesienia temperatury: czujnik przy domu, paczkomat oraz średnia obu czujników dla tej samej godziny.
- Rankingi dostawców obok siebie na identycznej próbce, z datami, liczbą godzin i jawnymi remisami; wybór odniesienia zmienia też wykres, błędy godzinowe i ocenę rano/popołudnie.
- Automatyczny import historii drugiego czujnika; brak jednego pomiaru nie jest zastępowany drugim ani zerem. Średnia liczona przy wyświetlaniu, bez powielania zapisów.
- Analiza pomocnicza bez zmiany podstawowego czujnika, publikowanej pogody, prognozy PV i Auto. Instrukcja uzupełniona o rozdział 35.

# 0.12.5

- Pogoda rano i po południu: zamrożone wersje do 08:00 i 14:00, wspólny wykres i uczciwe porównanie błędów na tych samych godzinach.
- Osobne rankingi pięciu wersji pogody; jednorazowe uzupełnienie nowych wersji z istniejących oryginalnych zapisów.
- Automatyczne wykrywanie nowych źródeł IMGW i Mielec; rozpoznanie jednostek regionalnych czujników opadu i sumy godzinowe z Recordera bez podwójnego liczenia deszczu i śniegu.
- ML w tabeli Prognozy dostawców; dwie jawne próbki oceny PV: pełna historia bez ML i wspólny okres z ML, z datami oraz liczebnością.
- Bez zmiany ustawień użytkownika, dawnych prognoz, wpływu ML na wynik i sterowania Auto. Instrukcja zaktualizowana.

# 0.12.4

- Profile urządzeń: szybki odczyt ostatnich 24 godzin, wykres dzisiejszego poboru, przyczyny pominięcia cyklu i ręczny wybór pełnego zakresu z historii.

- Uzupełnianie pomiarów pogody ze średnich godzinowych HA oraz szczegółowej historii Recordera; stała temperatura nie ginie między odczytami.
- Trzy wersje oceny: dwa dni wcześniej do 20:00, dzień wcześniej do 20:00 i bieżąca przed godziną.
- Osobne rankingi dostawców dla każdego wyprzedzenia; jawne czasy odczytu, pochodzenie pomiarów i braki.
- Automatyczne uzupełnianie w tle i ręczny zakres do 92 dni, bez usuwania archiwum ani wpływu na PV i Auto.

# 0.12.3

- Historia pogody: wykres oryginalnych prognoz dostawców i pomiarów dla minionych dni.
- Osobne wyprzedzenia 1–6, 6–24, 24–48 i 48+ godzin oraz konfiguracje archiwum.
- Tabela godzina po godzinie, podpisane błędy i MAE dostawców na wspólnych pomiarach.
- Jawne braki pomiarów, jakość i pochodzenie czujnika oraz czas odczytu i wydania prognozy; bez wpływu na PV i Auto.

# 0.12.2

- ML w tabeli godzinowej, ocenach „Czy PV Lab poprawia wynik?” i błędach na wspólnych godzinach; nadal 0% wpływu na wynik i Auto.
- Ranking dostawców pogody z odróżnieniem wyniku wstępnego od potwierdzonej przewagi; przełączniki widoczności linii.
- Wizualny podział cyklu: wybór granic przez słupki 5-minutowe, kolorowe części z czasem i energią przed zapisem, bez utraty pomiarów.

# 0.12.1

- Eksperymentalne modele laboratorium w porównaniu prognoz i produkcji oraz raporcie godzinowym; nadal 0% wpływu na wynik i Auto.
- Pogoda w osobnej zakładce lewego menu.
- Trwałe opisy cykli, wyszukiwanie programów oraz ręczny podział połączonych cykli bez zmiany sumy energii.

- Wariant „Teraz” w dodatkowych porównaniach planowania i na karcie HA: najbliższy dopuszczalny kwadrans, z istniejącym buforem zatwierdzenia i wszystkimi ograniczeniami sprzętu.
- Przy porównywalnym koszcie i pokryciu całego planu także w ostrożnym scenariuszu wybieramy wcześniejszy start. Większy zapas później nie opóźnia już dostatecznie pokrytego cyklu.
- Zapas mocy sprawdzany w aktywnych odcinkach pięciominutowych, łącznie dla domu i urządzeń. Sam godzinowy bilans energii nie wystarcza. Minimalny zapas w W dostępny w szczegółach karty.
- Wspólna reguła aplikacji i karty, wcześniejszy początkowy Auto przy remisie; zasady przeplanowania zatwierdzonych planów pozostają zachowane. Aktualizacja instrukcji i testy scenariuszy granicznych.

# 0.12.0

- Pogoda PV Lab: inwentaryzacja encji weather, trwałe archiwum prognoz i dostępności oraz osobne pomiary odniesienia. Czas pobrania nie jest czasem wydania; braki nie są zerami.
- Laboratorium prognozy pogody: wspólne godziny, parametry i horyzonty, cztery warianty, kontrola wcześniejszych danych i warunki potwierdzenia przewagi. Nowe warianty nie zmieniają prognozy PV, wejść ML ani Auto.
- Nowa encja weather.pv_lab z prognozą godzinową oraz sensory źródła, wieku odczytu, dostępności i jakości. Jawne źródło zastępcze przy brakach.
- Przygotowane osobne pomiary temperatury przy domu i paczkomatu, wilgotności oraz ciśnienia. Początkowo niesprawdzone: bez uczenia korekt na niepotwierdzonym wzorcu.
- Bezstratna kompresja nowych dzienników, pobieranie archiwum, pełny opis jednostek i przedziałów. Instrukcja i zakres eksperymentu ML z nową pogodą.

# 0.11.0

- Laboratorium prognozy: eksperymentalny odczyt krzywej ML, automatyczny zapis po jej pojawieniu się i wykres godzinowy w kWh. Brak danych nie jest zerem.
- Pięć etapów obserwacyjnych: ML, ocena na kolejnych dniach, pogoda i niepewność, wariant ostatnich godzin, diagnostyka połaci i model temperatury bazy domu.
- Wszystkie nowe warianty mają 0% wpływu na końcową prognozę, Energię, planowanie i Auto. Potwierdzenie poprawy wymaga wspólnych ocen i wcześniejszych danych; nic nie włącza się automatycznie.
- Archiwum dzienne bez surowych stanów HA, eksport w kopii, izolacja błędów i ograniczenie odczytów pogody do jednego na 30 minut.
- Instrukcja opisuje warunki uczenia, jednostki ML, jakość pomiarów, retencję i interpretację testów.

# 0.10.6

Podejrzenie zasłonięcia paneli pozostaje między dniami i po restarcie, aż produkcja wiarygodnie wróci lub użytkownik potwierdzi odsłonięcie. Limit obejmuje również przyszłe dni dostępnej prognozy, więc Auto nie wraca co rano do pełnej produkcji przy nierozwiązanym podejrzeniu. Nowe encje HA: status podejrzenia, przełącznik korekty, wybór lokalnej encji weather oraz przycisk potwierdzenia odsłonięcia. Kontrole korzystają z istniejącego parowania i ograniczonego API; nie wywołują fizycznych switchy. Ręczne potwierdzenie rozpoczyna nowe okno obserwacji. Brak encji pogody nadal pozwala wykrywać podejrzenie zimą przy zgodnych prognozach dwóch dostawców. Dane, zatwierdzone plany i zasady Auto zachowane.

# 0.10.5

Automatyczne wykrywanie podejrzenia zaśnieżenia lub zasłonięcia paneli po około godzinie niemal zerowej produkcji mimo istotnej prognozy. Wymaga świeżych poprawnych pomiarów, normalnych napięć i statusu; pogoda jest opcjonalna, bez niej zimą wymagane są dwie prognozy. Limit obejmuje tylko pozostałą część dzisiejszego dnia i nie mnoży ponownie wcześniejszych redukcji. Potwierdzony powrót produkcji stopniowo zdejmuje ograniczenie. Widoczny komunikat, szczegóły i trwały wyłącznik w Prognozy i korekty; opcjonalna encja weather. Końcowy wynik trafia do Energii, planera i Auto przy zachowaniu zasad przeplanowania oraz stałych terminów. Podejrzane próbki nie uczą kalibracji, dni z aktywacją są wyłączane z uczenia historycznego potencjału bez kasowania produkcji. Stan i oznaczenia zachowane po restarcie i w eksporcie; dziennik Auto zawiera kontekst korekty.

# 0.10.4

Przy jednakowej cenie do grosza i pełnym zakupie energii nowy wybór preferuje wcześniejszy „Start tania strefa”, jeśli również koszt gorszej pogody jest taki sam do grosza. Wspólna reguła w aplikacji, karcie i pierwszym wyborze Auto; zatwierdzone godziny i progi przeplanowania pozostają bez zmian. Nowy binary_sensor.pv_lab_zaplanowane_uruchomienie wskazuje uzbrojone polecenia oczekujące na wysłanie; atrybuty zawierają liczbę cykli, najbliższy start, tryb i urządzenia. Po wysłaniu wszystkich poleceń lub anulowaniu gaśnie. Brak świeżych danych jest oznaczany jako niedostępność. Nie zastępuje encji faktycznej pracy urządzeń. Aktualizacja zachowuje historię i konfigurację.

# 0.10.3

Naprawa aktualizacji niekompletnego obrazu aplikacji: nowy numer pozwala ponownie pobrać i zbudować spójny kod po częściowym 0.10.2. Zawiera wszystkie poprawki od 0.10.0. Budowanie obrazu i kontrola wydania sprawdzają teraz rzeczywiste eksporty modułów, bez uruchamiania serwera, połączeń HA i zapisów danych. Brak executionRecord lub innej wymaganej funkcji zatrzyma budowę przed uruchomieniem. Zachowano historię, konfigurację, profile, zasady Auto i zatwierdzone terminy.

# 0.10.2

Ostrożniejsze Auto: przeplanowanie wymaga co najmniej 15 gr i 15% oszczędności, poprawy oceny kosztu z ryzykiem, niepogorszenia scenariusza gorszej pogody o więcej niż 1 gr i dwóch zgodnych kontroli co 30 min. Pierwszy wybór Auto uwzględnia ryzyko i kandydatów taniej strefy, także w pełni sieciowych. Pozostają ograniczenia terminów, zajętość urządzeń i zamrożenie ostatnich 15 min. Pełna historia decyzji, przyczyn pozostawienia planu, cen, scenariuszy i statusów jest zapisywana w kompresowanych dziennikach auto-decisions, dostępna w aplikacji, plikach i kopii eksportowej. Danych i zatwierdzonych godzin nie usuwamy.

# 0.10.1

Przycisk karty zachowuje nazwę Auto w każdym trybie. Mały, wyrównany do prawej opis pod przyciskiem wskazuje tryb jednorazowy lub ciągły. Oba tryby zachowują szare, zablokowane przyciski dni. Zapisany, jednoznaczny cykl z historii mocy może uzupełnić początek i koniec ostatniego wykonania po aktualizacji; nie uzbraja nowych poleceń. Bezczynność zaobserwowana dopiero po poleceniu nie dowodzi, że urządzenie nie wystartowało. Starsze wykonania są łączone z zapisem kosztu tylko przy jednoznacznej zgodności identyfikatorów, encji i czasu utworzenia. Porównanie uwzględnia koszt ostatniego zatwierdzonego przeplanowania, zachowując pierwotny zapis.

# 0.10.0

Auto jednorazowe wraca do pustej karty po potwierdzonym zakończeniu cykli. Drugie kliknięcie włącza czerwone Auto ciągłe: bezterminowo reaguje na nowe wyłączenie switcha, planując wyłącznie w dniu zdarzenia. Trzecie kliknięcie wyłącza Auto. Oba aktywne tryby blokują szare przyciski dni. Dodano obserwację rzeczywistego startu i końca, automatyczną weryfikację kosztu/PV oraz ocenę przesunięcia tego samego planu po fakcie. Czasowe ograniczenie dostępności paneli (np. śnieg) wpływa na końcową prognozę, z terminem wygaśnięcia i sygnałem niskiej produkcji.

# 0.9.7

Wcześniejsza historia mocy potwierdza bezczynność bez ponownego czekania 20 minut. Niezmienione 0 W w początkowym wpisie HA uwzględnia czas ostatniej zmiany stanu, nie późniejszego odświeżenia atrybutów. Ponowienie niepełnego odczytu przy niskiej mocy najwyżej raz na minutę. Zawiera również poprawki komunikatów i pozornych zer z 0.9.6.

# 0.9.6

Wyjaśnienie blokady planu podczas potwierdzania bezczynności urządzeń: rzeczywisty czas blokady i wpływ bilansowania godzinowego. Niedostępne warianty nie pokazują fikcyjnych 0 zł/0 kWh ani wykresu bez cyklu. Zachowane zabezpieczenia wykrywania pracy i zapisane plany.

# 0.9.5

Ukrywanie minionych wariantów taniej strefy i szczytu PV. Jeśli okno jeszcze trwa, porównanie liczy nowy start od najbliższego kwadransa po teraz; po końcu okna znika z karty. Zatwierdzony plan pozostaje widoczny. Bez zmiany zapisanych godzin, historii i zasad kosztu.

# 0.9.4

Karta: wspólny ranking kosztów również dla porównań taryfy i szczytu, objaśnienie 0% pokrycia PV, brak domyślnie wybranych urządzeń (YAML default_cycles), tylko nazwane programy z preferowanym wariantem oraz wykres w szczegółach przed zatwierdzeniem, z osią kWh i pełnym horyzontem.

# 0.9.3

- Profile: rzeczywisty krok 5 minut bez dopisywania zer do kwadransa. Średni wariant zachowuje średnią energię i średni czas źródeł, z ograniczeniem szczytu do zaobserwowanej mocy.
- Oddzielne nazwy programów i urządzeń: pralka i zmywarka mogą mieć własny profil „60 min”. Dodano zapis domyślnego wariantu oraz profilu podstawowego urządzenia.
- Karta: uproszczony wykres zatwierdzenia domyślnie włączony, opcjonalna nazwa programu w nawiasie przy urządzeniu i wybór z rozwijanej sekcji. Brakujący profil przed zatwierdzeniem zastępuje profil podstawowy lub pierwszy pasujący; już uzbrojony plan zachowuje zapisany program.
- Biblioteka cykli: brak automatycznego kasowania po imporcie, zmianie progów lub wygaśnięciu Recordera; ręczne usuwanie zaznaczonych cykli nie zmienia zapisanych profili. Długa lista jest wyświetlana po 200 pozycji.
- Starsze profile uczone są przebudowywane, gdy pozostały wszystkie cykle źródłowe. Zachowujemy kopię biblioteki sprzed poprawki oraz dotychczasowe identyfikatory, nazwy, ustawienia i historię.

# 0.9.2

- Karta: przyciski programów pod urządzeniami, własne profile jako pierwsze oraz warianty Typowy / Średni / Największy. Konfigurowalne położenie, widoczność, lista lub przyciski oraz osobne przełączniki czasu i kWh. Wybór działa również w Auto i nie nadpisuje ustawień aplikacji.
- Skrócono nazwy porównań do „Start tania strefa” i „Start szczyt PV”. Zawsze pozostają na rozwijanej liście karty, niezależnie od limitu głównych propozycji.
- Identyczne całe harmonogramy pokazujemy raz, pod nazwą porównania. Zatwierdzony wariant zachowuje swoją tożsamość. Dwa identyczne porównania mają wspólną nazwę.
- Zatwierdzenie odczytuje aktualne stany HA i używa tych samych profili co wybrana propozycja. Ujednolicono konserwatywne okresy dostępności planera i zatwierdzania; niepewność uwzględniona już przy obliczeniu nie odrzuca automatycznie przyszłego terminu.
- Faktyczna kolizja lub utrata danych nadal blokuje zatwierdzenie, z nazwą urządzenia i konkretną przyczyną. Nie przesuwamy po cichu wybranych godzin.
- Dodano kompletny przykład YAML i zaktualizowano instrukcję. Dane, ceny, ustawienia i historia pozostają zachowane.

# 0.9.1

- Karta: szczyt PV i początek dziennej taniej strefy jako dodatkowe rozwijane warianty, opcjonalny wykres zatwierdzonego planu i konfigurowalne niższe przyciski oraz kolory.
- Auto: 10 minut na przygotowanie urządzeń, potem świeży odczyt wyłączonych switchy; trwałe odliczanie, anulowanie i ponowienie po chwilowej utracie połączenia.
- Kłódki: czerwony → niebieski → zielony, z krótkim opisem końca planu. Aplikacja pokazuje ostatni harmonogram i porównanie kosztów ostatniej kontroli.
- Ograniczono przebudowy karty i zbędne pełne odczyty po kliknięciach. Kliknięcie karty nie odsuwa okresowego odczytu prognozy HA.
- Czujniki pracy zachowują ostatni potwierdzony stan, jawnie oznaczając jego nieświeżość. Potwierdzony wyłączony switch pozwala rozpoznać bezczynność bez pomiaru mocy.
- Wykres zużycia domu uwzględnia pozostały profil ręcznie uruchomionych cykli, zgodnie z obliczeniami planera; niepewny stan nie tworzy fikcyjnej nadwyżki PV.

# 0.9.0

Zatwierdzanie na karcie uzbraja zapisane w HA polecenia switch.turn_on dla każdego cyklu. Trzy tryby: stałe godziny, elastyczny, elastyczny bez późniejszego końca. Kontrola co 30 minut, wspólna aktualna wycena, próg poprawy i blokada ostatnich 15 minut. Auto tworzy i zatwierdza jedną partię po jednym cyklu urządzeń z wyłączonym switchem. Konfigurowalne encje switch, lokalna historia prób, odporność na restart i anulowanie także bez aplikacji. Starsze zatwierdzenia nie są automatycznie uzbrajane; stara karta musi zostać odświeżona. Silnik prognozy i Gemini bez zmian.

# 0.8.16

Zmywarka jest pierwszym urządzeniem w aplikacji i na karcie. Domyślny wybór to jeden cykl dziś; jutro wybieramy, gdy dzisiejsze poprawne okna wymagają zakupu całej energii lub cykl już się nie zmieści. Brak prognozy nie udaje zera. Profile i ograniczenia pozostają zachowane. Przyspieszono przygotowanie historii domu i usunięto powtarzane oceny tych samych startów; bez ograniczania liczby alternatyw ani zmiany kosztów. Karta wykorzystuje świeży odczyt HA zamiast wymuszać ponowny import historii urządzeń. Moduł Gemini pozostaje bez zmian.

# 0.8.15

Karta HA rozróżnia wybór dnia od działania: Dziś/Jutro mają neutralne tło, po wybraniu delikatne niebieskie podświetlenie i obramowanie. Zaplanuj zachowuje pełny kolor akcji z motywu HA. Zmiana obejmuje układ kompaktowy i pełny; obliczenia, ustawienia i moduł Gemini pozostają bez zmian.

# 0.8.14

Domyślny kompaktowy widok karty HA, nagłówek zmieniany/ukrywany w YAML, wspólny wiersz Dziś/Jutro/Zaplanuj i mniejsze odstępy. Opcje layout, title, show_header, max_plans, show_energy_bar, show_details. Opcjonalny moduł Analiza AI z Gemini: ręczny podgląd wysyłanych podsumowań, limit wywołań i klucz przechowywany wyłącznie po stronie serwera. AI nie zmienia obliczeń ani nie steruje urządzeniami.

# 0.8.13

Karta HA pokazuje jeden polecany plan; strzałka rozwija pozostałe, zielona przy pełnym pokryciu wszystkich ukrytych planów przez PV/bilans, pomarańczowa przy koniecznym zakupie. W aplikacji dodatkowo porównujemy start w dziennej taniej strefie według konfiguracji taryfy oraz początek godziny największej prognozowanej produkcji PV. Ograniczenia czasu, sprzętu i kompletność danych są zachowane.

# 0.8.12

Karta HA wybiera do trzech pełnych harmonogramów z udziałem PV lub bilansu, filtrując przed ograniczeniem listy. Gdy takich planów nie znaleziono, pokazuje jeden najtańszy znaleziony i najwcześniejszy przy tej samej cenie. Pełne porównanie kosztów pozostaje w PV Lab. Dla jednego urządzenia sprawdzane są wszystkie dopuszczalne starty co 15 minut. Zatwierdzenie zapisuje dokładnie wybraną propozycję. Historia, taryfa i ustawienia pozostają zachowane.

# 0.8.11

Karta HA i PV Lab używają tej samej listy różnorodnych harmonogramów i wspólnego wyniku obliczeń przy tych samych ustawieniach. Karta pokazuje pierwsze trzy plany, aplikacja dalsze alternatywy. Usunięto odmienny ranking i dodatkowy bufor startu karty. Wybór cykli przechodzi 0–1–2–3–0; aktywne urządzenie jest zielone, liczba ma mały zapis bez plakietki. Zatwierdzanie jest w nagłówku, godziny przy nazwach cykli, szczegóły pod przyciskiem ?. Dane i ustawienia zachowane.

# 0.8.10

Planowanie zużycia: przyciski liczby cykli 0–3, jedna główna rekomendacja według szacowanego kosztu z PV i bilansowaniem. Różne propozycje są uporządkowane według kryterium; do 5 gr dopłaty preferowany jest zapas PV, potem niższy koszt wariantu z mniej korzystną pogodą. Kolumna Koszt przy innej pogodzie pozostaje z objaśnieniem. Rozwinięcie do 10 jest dostępne także w porównaniu PV. Karta HA ma dwa dni do zaznaczenia, liczniki urządzeń i krótkie propozycje bez wyboru celu. Historia i ustawienia zachowane.

# 0.8.9

Naprawa kompletności aktualizacji: pakiet naprawczy uzupełnia również moduł schedule-alternatives.mjs z 0.8.7. Kontrola wydania wykrywa brakujące lokalne importy przed pakowaniem. Plik karty dashboardu rejestrujemy przed pierwszym połączeniem z aplikacją, więc chwilowa awaria aplikacji nie blokuje jego udostępniania. Obliczenia, dane i ustawienia pozostają bez zmian.

# 0.8.8

- Natywna karta HA Zaplanuj uruchomienie: liczby prań i zmywań, daty, PV/koszt oraz 3 najlepsze znalezione wspólne harmonogramy. Jawne zatwierdzenie i anulowanie, flaga zatwierdzenia i osobne terminy cykli do późniejszych automatyzacji; bez fizycznego sterowania gniazdkami.
- Integracja HACS: Pralka pracuje i Zmywarka pracuje jako binary_sensor z ikonami, atrybutami początku/końca oraz prawidłową niedostępnością przy braku danych, także niezależnie od nocnej prognozy PV.
- Planowanie zużycia na telefonie: karty urządzeń zamiast szerokiego formularza, czytelne zaznaczenie celu i dat, większe pola oraz harmonogramy jako karty z podpisanymi wartościami.
- Początek całego harmonogramu obok końca w obu analizach.
- Bieżąca praca pralki i zmywarki rozpoznawana z istniejących encji mocy oraz krótkiej historii; widoczny start, szacowany koniec, pauzy i brak danych. Bez automatycznego sterowania i bez wymagania nowych encji HA.
- Trwający cykl blokuje kolejne uruchomienia tego samego fizycznego urządzenia. Jego pozostałe zużycie jest dodawane raz do oczyszczonego bilansu domu, poza nowymi cyklami wybranymi w planie.
- Kompaktowy stan detektora przetrwa restart; brak danych nie staje się zerowym zużyciem. Prognoza końca cyklu jest jawnym oszacowaniem, a przekroczony czas wydłuża blokadę.
- Zaktualizowana instrukcja oraz testy pauz, restartów, blokady sprzętu i wspólnego bilansowania trwających cykli.

# 0.8.7

- Planowanie zużycia: domyślnie pięć propozycji oraz przycisk Pokaż do 10; rozwinięcie korzysta z gotowych wyników, bez ponownego wyszukiwania.
- Pierwszy harmonogram pozostaje najlepszy według wybranego celu. Alternatywy dobieramy także według końca pracy, późniejszego startu, zapasu PV i innej kolejności urządzeń, z czytelnym opisem wariantu.
- Pomijamy fizyczne duplikaty i niemal identyczne przesunięcia; gdy pełnych, wyraźnie różnych propozycji jest mniej, lista nie jest sztucznie uzupełniana. Niepełne plany nie wypierają pełnych.
- Koszty G12w, bilansowanie, profile, terminy urządzeń i zapis wybranego wariantu pozostają zachowane. Starty nadal co 15 minut, profile w krokach 5 minut.
- Zaktualizowana instrukcja, testy różnorodności, limitu listy, zachowania najlepszego planu i krótkich okien.

# 0.8.6

- Jeden moduł Planowanie zużycia: wspólny zakres dat, lista cykli, profile, zużycie domu i bilans; równoległa analiza wykorzystania PV oraz kosztu według zachowanej taryfy.
- Szybkie daty Dziś, Jutro, Dziś i jutro oraz zakres własny; terminy zakończenia wszystkich cykli danego urządzenia, opcjonalnie z konkretną datą.
- Różne kolejności i godziny startu, poprawki harmonogramu, do trzech różnych wariantów każdego celu. Te same fizyczne urządzenia nie pracują równocześnie, różne mogą.
- Przy zerowym dodatkowym imporcie i remisie celu wybierany jest większy margines nadwyżki w okresach pracy. Pokazujemy margines i godzinę zakończenia całego wariantu.
- Osobne, trwałe ustawienia wspólnego planu; dawne ustawienia, profile, historia, ceny, importy oraz zapisane plany pozostają zachowane. Przycisk zapisu utrwala dokładnie wybrany wariant.
- Uaktualniona pełna instrukcja, testy zakresów i zmiany czasu, terminów urządzeń, wariantów, wspólnego bilansu i zgodności HTTP.

# 0.8.5

- Bezstratna kompresja istniejących i nowych dzienników prognoz; te same rekordy, czasy wydań i ustawienia retencji. Kopia JSON.gz i zwykły JSON, rozpakowany podgląd i pobieranie plików.
- Ostrożniejsza prognoza na jutro wybrana w retrospektywnym teście kolejnych dni: niższa prognoza lepszego wcześniej dostawcy może obniżyć wynik PV Lab z udziałem 50%. Warunek pełnych wcześniejszych dni, bez danych z dnia wydania i dnia prognozy. Wyłącznik i parametry w ustawieniach.
- Nowe zapisy zachowują wynik przed korektą na jutro do późniejszej oceny. Stare prognozy i archiwum Energii pozostają bez zmian.
- Rzeczywista produkcja w tabeli godzinowej; kolorowanie najlepszych i najsłabszych zapisanych prognoz. Bieżąca godzina jest częściowa i nie jest oceniana.
- Naprawiono planowanie późniejszych dat: horyzont dopasowany do zakresu, do 7 dni, z opisem braku okna. Nie scala to automatycznie ustawień Planowania i Optymalizatora.
- Opcjonalne linie bazy domu i nadwyżki pozostają domyślnie wyłączone.

# 0.8.4

- Wspólne porównanie prognozy na jutro i aktualizowanej w ciągu dnia. Ocena ryzyka: zawyżenie 100%, niedoszacowanie domyślnie 50%, obok zwykłego błędu.
- Poprawione błędy dobowe w widoku godzinowym: kompletne podsumowania dni zamiast sztucznego zera pełnych dób.
- Wspólny plan wielu cykli urządzeń: blokada nakładania pracy tego samego sprzętu, równoległa praca różnego sprzętu i jedna pula bilansowania.
- Domyślny zakres na dziś, pobór fizyczny, pokrycie bilansem i dodatkowa energia do rozliczenia pokazane osobno.
- Zachowane opcjonalne linie bazy domu i nadwyżki, domyślnie wyłączone. Historia i wcześniejsze prognozy pozostają bez zmian.

# 0.8.3

- Osobne mapy paneli PV1 i PV2 według schematu instalacji, z przerwami między panelami.
- Edycja układu: przeciąganie myszą i dotykiem, strzałki, pola położenia, obrót i zamiana numerów w obrębie połaci.
- Zapis układu w osobnym pliku, bez restartu kalibracji, zmiany prognozy lub usuwania historii.
- Zachowane opcjonalne linie zużycia domu i nadwyżki, domyślnie wyłączone.

# 0.8.2

- Godzinowe wykresy kWh pokazują zakresy 09–10, 10–11 zamiast czasu środka przedziału.
- Dodano osobny pusty znacznik i podświetlenie trwającej godziny oraz komunikat „Wyprodukowano dotychczas” z czasem i źródłem pomiaru.
- Bieżąca energia pochodzi z różnicy liczników AC albo poprawnej całki mocy. Brak pomiarów nie jest zerem; niepełna godzina nie jest dopełniana prognozą.
- Pełne godziny, archiwum, prognozy i rozliczenia zachowują swoje znaczenie. Linie domu i nadwyżki pozostają domyślnie wyłączone.
- Zaktualizowano instrukcję i dodano testy granic godzin, braków, resetów liczników oraz zmiany czasu.

# 0.8.1

- Wprowadzono kwalifikowany godzinowy limit poziomu po normalizacji, z edytowalnym marginesem, bezpiecznikiem i możliwością powrotu do dawnej korekty. Nie zmieniamy starych raportów.
- Główny wykres pokazuje minione dni oraz plan wieczorny lub prognozy zapisane przed kolejnymi godzinami. Raporty mają wykresy i porównanie błędów, Historia i trendy — przebieg miesięczny, a historia zmian — przebieg kolejnych wydań.
- Pomiary kWh ponawiamy co 2 minuty; błędy nie blokują odczytu na godzinę. „Odczytaj dane” wymusza odczyt dostępnych danych HA; raport ma osobne odświeżenie kWh.
- Pliki i retencja: łączny rozmiar kodu i danych, osobne rozmiary oraz pobieranie całych pojedynczych plików. Prywatna konfiguracja nadal chroniona.
- Linie domu i nadwyżki pozostają domyślnie wyłączone. Instrukcja i testy zostały zaktualizowane.

# 0.8.0

- Audyt stabilności, danych, rozliczeń oraz głównych widoków; bez nowych zależności i usuwania danych.
- Naprawiono kolizje równoczesnych zapisów JSON i nadpisywanie własnego cennika przez migrację starszych ustawień.
- Brak pomiaru nie jest zerem: odrzucono puste teksty i niepoprawne moce; dodano czytelny błąd niepoprawnej odpowiedzi HA.
- Naprawiono pamięć podręczną ryzyka sieci: słaby lub zakończony kwadrans nie przejmuje potrącenia innego przedziału.
- Uproszczono Prognozy i Optymalizator: wykresy, okna i wspólny harmonogram przed szczegółami; zaawansowane sekcje są rozwijane. Linie domu i nadwyżki są nadal domyślnie wyłączone.
- Przyspieszono grupowanie kroków symulacji bez zmiany wyników; usunięto martwe instrukcje i powtórzone opisy źródeł w dymkach.
- Dodano testy regresji, sprawdzenie kopii użytkownika i raport audytu. Pełna instrukcja jest zaktualizowana.

# 0.7.9

- Naprawiono włączanie linii zużycia domu i nadwyżki: kliknięcie w widoku W automatycznie przełącza na kWh. Pola nie są już zablokowane.
- Linie pozostają domyślnie wyłączone. Zaktualizowano instrukcję; algorytm prognozy pozostaje bez zmian.

# 0.7.8

- Dodano opcjonalne, domyślnie wyłączone linie bazy zużycia domu i nadwyżki godzinowej w kWh. Model bazy jest wspólny z Optymalizatorem, a nadwyżka to aktualne PV minus baza domu.
- Skala wykresu produkcji dopasowuje się do widocznych danych. Limit 5500 W / 5,5 kWh w godzinie jest pokazywany dopiero od około 5000 W / 5 kWh.
- Wyjaśniono pełną bieżącą godzinę, bilansowanie i różnicę między nadwyżką a wspólnym planem urządzeń. Instrukcja jest uaktualniona.

# 0.7.7

- W „Porównaniu prognoz i produkcji” dodano przełącznik mocy W i energii godzinowej kWh. Domyślny widok energii jest zapamiętywany w przeglądarce.
- Zachowano wybór dnia, dostawców i widoczności linii. Sumy godzin wymagają czterech kwadransów, pomiary pochodzą z zakończonych godzin raportów.
- Ograniczono ostrzeżenie o innych prognozach do potwierdzonego przypisania konkretnej działającej integracji do tego samego licznika PV. Sama dostępność nie wywołuje ostrzeżenia.
- Wyjaśniono różnicę między energią produkcji a wolną nadwyżką i uaktualniono instrukcję.

# 0.7.6

- Naprawiono pusty wykres porównania z Energią: godzinne odstępy nie są już traktowane jak luki i punkty są łączone.
- Usunięto przycisk ręcznego odczytu. Kontrola odbioru przez HA działa automatycznie najwyżej raz na minutę, w tle, bez blokowania podglądu eksportu.
- Podgląd nadal używa dokładnie tych samych wartości co integracja HACS. Nie zmieniono prognozy ani archiwum; ponowny import nie jest potrzebny.
- Uaktualniono pełną instrukcję.

# 0.7.5

- Dodano „PV Lab a panel Energia”: wykres i tabelę tych samych pełnych godzin w kWh, z różnicą, wersją, momentem zapisu i przyczyną.
- Podgląd korzysta z dokładnie tego samego eksportera co integracja, bez przeliczania lub nadpisywania archiwum.
- Dodano odczyt prognozy po stronie Home Assistant, kontrolę zgodności i ostrzeżenia o sumowaniu źródeł.
- Wyjaśniono agregację kwadransów, pozycje punktów oraz dymki HA i uzupełniono pełną instrukcję.

# 0.7.4

- Dodano wykres profilu bazy domu używanego w bieżącej symulacji optymalizatora, nad tabelą kwadransów. Podgląd pokazuje moc, energię, źródło i liczbę dni; linia odniesienia wskazuje rezerwę.
- Poprawiono datę ostatniej obserwacji dla historii godzinowej i opis jednostki niezgodności starszych importów statystyk.
- Uzupełniono pełną instrukcję. Zmiany prezentacji nie wymagają ponownego importu historii i nie zmieniają prognozy PV.

# 0.7.3

- Pełna instrukcja wszystkich modułów: obliczenia, interpretacja tabel, wpływ na wynik, retencja i diagnostyka. Instrukcja HTML w menu i kontrola aktualności przed wydaniem.
- Przeliczenie optymalizatora ponawia odczyt HA; panel pokazuje przyczynę braków oraz źródło bieżącej mocy.
- Moc domu może być odtworzona z PV i mocy sieci z prawidłowym znakiem importu/eksportu.
- Import bazy pokazuje postęp, puste dni, brakujące encje i rzeczywiste wykorzystanie historii w kwadransach.
- Dodano wieloletnią rekonstrukcję godzinowej bazy ze statystyk energii HA; brak energii odejmowanych urządzeń nie jest traktowany jako zero.

# 0.7.2

- Usunięto limit ośmiu kwadransów w „Skąd bierze się wynik”. Rozbicie obejmuje wszystkie dostępne przyszłe przedziały wybranego dnia, w tym południe i popołudnie.
- Doprecyzowano nazwę i opis widoku. Obliczenia prognozy i ryzyka pozostają zgodne z 0.7.1.

# 0.7.1

- Kwalifikowanie historii: wysokie napięcie przy poprawnej produkcji i statusie jest ostrzeżeniem, a nie powodem odrzucenia. Błędy statusu, przestoje, luki i skoki nadal wyłączają uczenie potencjału.
- Automatyczne przekwalifikowanie zapisanych kwadransów i godzin z InfluxDB; zachowano pomiary oraz dawne raporty prognoz.
- Końcowa prognoza PV uwzględnia empiryczne ryzyko przestojów według mocy, pory dnia, sezonu i rodzaju dnia. Bez powtarzalnych przesłanek przestoju nie ma potrącenia za sam próg 253 V.
- Jedna prognoza po korekcie trafia do encji HA, Energii i optymalizatora. Panel pokazuje energię przed ryzykiem, wynik końcowy i redukcję; pary ocen zapisane przed produkcją pozwalają sprawdzić skuteczność.
- Domyślne ceny użytkownika: 1,30 / 0,68 PLN/kWh i pozostałe opłaty zero. RCEm 439,78 PLN/MWh (0,43978 PLN/kWh).
- Obsługa liczb z przecinkiem, dokładniejsze komunikaty błędów, wybór jednostki ręcznej RCEm PLN/MWh lub PLN/kWh z przeliczeniem.
- Depozyt domyślnie wyłączony. Parametry RCEm i współczynnika pojawiają się po włączeniu wartości eksportu.

# 0.7.0

- Nowy moduł „Optymalizator zużycia energii” korzystający ze wspólnej prognozy PV Lab, profili urządzeń i bilansowania.
- Konfigurowalne ceny brutto, składniki dystrybucji, sezonowe strefy G12w, weekendy, polskie święta i wersje cenników.
- Miesięczna RCEm i prognozy cen z encji lub ręcznie; jawny koszt utraconego eksportu. Bez symulowania salda depozytu.
- Porównanie wszystkich dostępnych startów co 15 minut: najtaniej, największy udział PV oraz rekomendacja z analizą wrażliwości.
- Wspólny harmonogram do 8 urządzeń: rezerwacja nadwyżek, priorytety, godziny pracy, terminy i limit importu. Heurystyka bez gwarancji globalnego minimum.
- Import oczyszczonego profilu domu z HA/InfluxDB oraz jego bieżące uzupełnianie; brakujące urządzenia nie są traktowane jak zerowy pobór.
- Zapis planu i późniejsze porównanie z pomiarami mocy przy zapisanych stawkach. Weryfikacja wymaga potwierdzenia wykonania; nie odtwarza realnego cyklu z planu.
- Nowe encje rekomendacji w integracji HA. Tryb wyłącznie analityczny — brak sterowania urządzeniami.

# 0.6.3

- Analiza przestojów z InfluxDB dla wybranego dnia: napięcia, statusy, moc i luki pomiarów.
- Osobne oznaczenia ostrzeżeń napięciowych i prawdopodobnych przestojów; wysokie napięcie samo nie oznacza wyłączenia.
- Trwały raport do pobrania bez zapisu surowej historii napięć. Analiza diagnostyczna nie zmienia jeszcze prognozy.

# 0.6.2

- Rozdzielono widoczną referencję historyczną od zgody na korygowanie prognozy.
- Statystyczny profil poprawnych godzin może odtworzyć powtarzalne niedobory poniżej 60% modelu, bez uznawania ich za potwierdzoną pogodę.
- Korekta statystyczna wymaga liczebności, powtarzalności między sezonami i wystarczającego udziału poprawnych obserwacji; jej wpływ jest dodatkowo ograniczony.
- Tabela pokazuje metodę, liczbę potwierdzeń, udział poprawnych dni i konkretne powody blokady korekty.
- Zsynchronizowano historię zmian aplikacji, integracji i repozytorium. Publikacja sprawdza ich zgodność i umieszcza bieżące zmiany w opisie wydania.
- Nie trzeba ponownie importować danych. Nie zmieniono historycznych pomiarów, ustawień jakości, raportów ani trwałego archiwum Energii.

# 0.6.1

- Poprawiono kwalifikację referencji historycznej: pojedyncza zła godzina i brak zapisów nocnych nie wykluczają całego dnia.
- Stabilne fragmenty co najmniej trzech kolejnych godzin mogą zasilać profil z ograniczoną wagą i wpływem.
- Dodano liczebność referencji, informacje o fragmentach, czas przeliczenia i edytowalne progi.
- Istniejąca historia jest wykorzystywana po restarcie bez ponownego importu.

# 0.6.0

- Import wieloletniej produkcji, napięć/statusów jako flag jakości i optymalizatorów z istniejącej bazy InfluxDB.
- Profile godzinowe i sezonowe oraz historyczne porównania paneli bez duplikowania godzin HA.
- Nowy panel importu, postęp, zatrzymywanie, ponowne odczyty i automatyczne uzupełnianie po zakończonym imporcie.
- Odczyt archiwów Solcast/Open-Meteo do porównań opisowych, bez udawania znanego czasu wydania prognozy.
- Opis HACS z README.md; aktualna dokumentacja i zachowane trwałe archiwum Energii.

# 0.5.4

- Trwałe archiwum godzinowych prognoz dla panelu Energia, bez automatycznego kasowania.
- Odzyskanie dostępnych prognoz z dzienników oraz przekazywanie historii przez integrację.
- Historia pozostaje dostępna przy braku bieżącej prognozy.

# 0.5.1

- Automatyczne numerowane wydania dla HACS bez zewnętrznych Actions.
- Profile z historii urządzeń: potwierdzanie cykli, trzy warianty i korekta ręczna.
- Planowanie według faz pracy i dwa wybory profilu w HA.
- Zachowanie funkcji i danych 0.3.0.

[Instrukcja](UPDATE-0.5.1.md).
