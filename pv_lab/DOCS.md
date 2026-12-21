# PV Lab — pełna instrukcja użytkownika

<!-- pv-lab-manual-version: 0.15.14 -->

**Wersja aplikacji i instrukcji: 0.15.14.** Instrukcja opisuje obecny kod, również warunki braku wyniku. Wartości domyślne można zmienić.

## 1. Cel i zasada działania

PV Lab tworzy jedną prognozę produkcji AC z prognoz dostawców, pomiarów i historii. Silnik prognoz używa reguł i statystyk, bez AI. Opcjonalna Analiza AI jest osobnym doradcą i nie zmienia wyników. Wynik trafia do wykresów, planowania, optymalizatora i integracji HA. Samo obliczenie nie steruje urządzeniami. Nowe zatwierdzenie na karcie HA może uzbroić polecenia włączenia skonfigurowanych switchy; zabezpieczenia instalacji pozostają poza PV Lab. Nie prognozuje napięcia w woltach.

| Element | Wpływ na końcową prognozę PV |
| --- | --- |
| Dane dostawców i limit falownika | Tak — podstawa oraz fizyczne ograniczenie. |
| Kalibracja i wagi źródeł | Tak — poprawiają powtarzalny błąd i ustalają udział dostawców. |
| Świeża produkcja | Tak — dostosowuje najbliższy okres, ze słabnącym wpływem. |
| Historyczny potencjał całości AC | Tak, po kwalifikacji — ogranicza wynik godzinowy według poziomu po normalizacji. |
| Ostrożniejsza prognoza na jutro | Tak — po ryzyku sieci; wyłącznie obniża następną dobę, gdy wcześniejsza ocena uzasadnia źródło odniesienia. |
| Ryzyko przestojów | Tak, po kwalifikacji — odejmuje oczekiwaną stratę. |
| Pamięć korekt i bezpośrednie modele pogody | Nowe warianty obserwacyjne; 0% wpływu na końcową prognozę i Auto. |
| Karta kondycji instalacji | Podsumowanie diagnostyki; 0% dodatkowego wpływu na prognozę i sterowanie. |
| Panele i zacienienie | Diagnostyka; nie jest dodatkowym mnożnikiem prognozy. |
| Historia i trendy | Widok opisowy; te same dane mogą zasilać kwalifikowany potencjał. |
| Raport porównań | Ocenia wcześniejsze wyniki, nie zmienia przeszłości. |
| Kontrola wykonania PV przed startem planu | Ostrożny scenariusz tylko do przeplanowania zatwierdzonych elastycznych cykli. Nie zmienia głównej prognozy, Energii ani uczenia. |
| Profile urządzeń, zużycie domu, ceny | Zmieniają rekomendacje uruchomienia, nie produkcję PV. |
| Pogoda / Pogoda PV | Osobna pogoda HA oraz modele produkcji. Nowa mediana modeli jest eksperymentalna, z wpływem 0% na końcową prognozę i Auto. |
| PV Strings — eksperyment AC | Oryginalna krzywa AC wyłącznie do porównań: 0% wpływu na produkcję końcową, uczenie głównego modelu, Energię, planowanie i Auto. |
| Laboratorium prognozy — ML i cztery etapy | Wyłącznie obserwacja: 0% wpływu na wynik, Energię, planowanie i Auto. |
| Analiza AI | Wyłącznie raport doradczy; nie zmienia żadnych obliczeń ani urządzeń. |
| Mapa dostępnej energii i zakres niepewności | Podgląd istniejących danych, bez zmiany końcowej prognozy i Auto. Wybranie godziny otwiera zakres planera do edycji. |
| Ukrycie linii wykresu | Tylko wygląd, bez wyłączenia źródła z obliczeń. |

**Historia produkcji** to pomiary. **Historia prognoz** to zapowiedzi znane przed produkcją. **Historia ocen** to ich porównania. Import lat produkcji nie tworzy lat ocen prognoz. Data aktualizacji pliku dostawcy nie zawsze potwierdza czas wydania każdej historycznej wartości.

## 2. Uruchomienie i podstawowe pojęcia

1. Sprawdź wersję aplikacji i integracji HACS — są aktualizowane oddzielnie.
2. W Ustawieniach sprawdź lokalizację, strefę, połacie, limit i encje.
3. W Źródłach sprawdź przebiegi dostawców. Sama suma dobowa nie wystarcza do określenia godzin.
4. Potwierdź licznik rzeczywistej energii AC i zaimportuj statystyki. Opcjonalnie sprawdź encje i historię InfluxDB.
5. Poczekaj na pełne poprawne przedziały produkcji, aby uzyskać pierwsze oceny prognoz.
6. Skonfiguruj bilans, profile urządzeń, a dla optymalizatora również bazę domu i ceny.
7. Podepnij platformę prognozy PV Lab do Energii, pozostawiając prawidłowy licznik rzeczywistej produkcji.

Domyślnie: Huawei, limit AC **5500 W**, bez magazynu. PV1: 4510 Wp, 11 paneli; PV2: 2870 Wp, 7 paneli; pochylenie 30°. Azymut od północy: PV1 220°, PV2 130°; to +40° i −50° przy południu równym 0°. Zmiana geometrii może unieważnić zgodność starych profili.

| Pojęcie | Znaczenie |
| --- | --- |
| W / kW | Moc; 1000 W = 1 kW. |
| Wh / kWh | Energia; 1000 Wh = 1 kWh. 1 kW przez kwadrans daje 0,25 kWh. |
| Wp | Nominalna moc paneli, nie gwarantowana produkcja. |
| 0 | Znana wartość zerowa. |
| — / brak | Brak danych lub warunków do wyniku. Nie jest zerem. |
| Pokrycie | Dostępność danych w przedziale, nie autokonsumpcja. |
| Pewność profilu | Jakość, liczebność i dopuszczony wpływ; nie sprawność ani strata energii. |

Prognoza jest kwadransowa. Godziny wyświetla się w ustawionej strefie, domyślnie Europe/Warsaw. Pliki/API mogą używać UTC. Doba UTC zaczyna się lokalnie o 01:00/02:00; zmiana czasu daje 23/25 godzin. Nocne zera modelowe są oznaczone. Brak dziennej prognozy nie jest zastępowany zerem.

<!-- tab:overview -->
## 3. Przegląd

Na początku jest Energia dzień po dniu: domyślnie trzy karty, pozostałe do siedmiu po rozwinięciu. Dziś pokazuje okres od teraz, kolejne dni pełne doby. Osobna zakładka Minione dni zestawia zapisaną prognozę z pomiarem. Pełne zasady zakresów, niepewności i pokrycia: rozdział 43. Dotychczasowe powtarzające się kafelki prognozy całego dnia, pozostałej energii i jutra zastąpiono tym wspólnym podsumowaniem. Produkcja teraz pozostaje w krótkim wierszu w W.

**Kondycja instalacji:** zwięzłe podsumowanie pod kafelkami energii, z liczbą obszarów do sprawdzenia i braków danych. Rozwiń Sprawdź obszary instalacji, żeby zobaczyć falownik, sieć, panele, porównanie PV1/PV2, połączenie i źródła prognoz. Szczegóły, dane i zalecenia opisuje rozdział 39.

**Mapa dostępnej energii:** godziny najbliższych siedmiu dni, z produkcją PV, zużyciem domu i energią po odjęciu domu oraz zatwierdzonych cykli. Kliknij komórkę, aby zobaczyć składniki i zakres niepewności. Mapa jest także w Prognozie. Szczegóły i ograniczenia: rozdział 36.

**Kafelki:** bieżąca moc AC, dziś, pozostało dziś, jutro. Moc wymaga świeżego odczytu. Po produkcji dzisiejsze encje prognozy i pozostałej energii mogą wynosić 0; zachowane wersje oceniasz w archiwum i Energii.

**Porównanie prognoz i produkcji:** linie źródeł, PV Lab i pomiaru. Przełącznik „Widok wykresu” wybiera „Energia w godzinie · kWh” (domyślnie) lub „Moc · W”. Wybór jest zapamiętany w przeglądarce i wspólny dla Przeglądu oraz Prognoz. Dzień, źródła i ukryte linie zachowują się w obu trybach tak samo. Oś W przedstawia średnią moc, czyli Wh kwadransa × 4. Ukrywanie linii i przełączenie wersji źródłowej/po limicie zmienia tylko wygląd. Mysz/dotyk pokazuje czas, pionową linię i wartości. Noc jest ograniczana; prawdziwe zera w dzień pozostają.

W trybie kWh punkt oznacza sumę czterech kwadransów pełnej godziny, jest rysowany w jej środku, a wskazanie myszą/dotykiem pokazuje pełny zakres. Niekompletny przebieg pozostaje brakiem. Linia zakończonych pomiarów kWh pochodzi z raportów, w pierwszej kolejności statystyk HA, a nie z przypadkowej średniej punktów wykresu. Bieżący niepełny pomiar jest pokazywany osobno jako „Wyprodukowano dotychczas”; nie udaje produkcji całej godziny.

To energia produkcji PV, a nie nadwyżka dla pralki. Przy bilansowaniu godzinowym wcześniejszy eksport w tej samej godzinie może pomóc, ale trzeba uwzględnić też inne odbiorniki. Przykład: 2 kWh produkcji minus 0,4 kWh zużycia reszty domu daje około 1,6 kWh na dodatkowy cykl w tej godzinie. To oszacowanie, nie gwarancja. Bieżącą pozostałą prognozę pokazuje tabela; wybór terminu z profilem urządzenia i domem obsługują Planowanie i Optymalizator. Przełącznik zmienia prezentację, nie model ani wyniki.

**Opcjonalne zużycie domu i nadwyżka:** w trybie kWh można osobno zaznaczyć „Zużycie domu — baza” i „Nadwyżka PV po odjęciu domu”. Obie linie są domyślnie wyłączone przy otwarciu aplikacji. Włączenie ich w trybie W automatycznie przełącza wykres na kWh. Korzystają z tego samego modelu bazy domu co Optymalizator: historii lub jawnej rezerwy, po odjęciu wskazanych urządzeń planowanych osobno. Dymek pokazuje pełną godzinę i źródło profilu. Brak pełnego pokrycia pozostaje przerwą, nie zerem; starszych godzin nie odtwarzamy dzisiejszym profilem.

Nadwyżka godzinowa = max(suma PV w godzinie − suma bazy domu w godzinie, 0). Przykład: PV 2 kWh i baza domu 0,4 kWh dają 1,6 kWh. To szacunek dla bilansowania godzinowego przed rezerwacją energii dla innych dodatkowych cykli, nie gwarancja wolnej energii w każdej minucie. Dla bilansowania 15-minutowego/bez kompensacji oraz wspólnego planu użyj modułów planowania. Bieżąca godzina jest pokazana w całości, choć część czasu już upłynęła; energia dostępna od teraz wymaga uwzględnienia bieżącego salda. Baza jest odświeżana wraz z symulacją, a odejmowana produkcja pochodzi z aktualnej prognozy wykresu. Te linie nie zmieniają modelu PV ani harmonogramu.

**Skala i limit falownika:** oś dopasowuje się do widocznych wartości bez stałego minimum 6000 W. Limit pokazywany jest dopiero po zbliżeniu widocznej produkcji do około 91% mocy falownika, czyli od 5000 W przy limicie 5500 W. W kWh odpowiednio od 5 kWh/h pojawia się 5,5 kWh w pełnej godzinie. Duże zużycie domu samo nie włącza progu PV. Ukrywanie progu na wykresie nie wyłącza rzeczywistego ograniczenia obliczeń.

**Stan kalibracji:** liczba porównań, nie dni importu. Pokazuje blokadę ostatniego kwadransa: brak mocy/statusu, pokrycia lub dostatecznej prognozy. Standardowo wymagane jest co najmniej 95% pokrycia i prognoza ≥20 Wh zapisana przed przedziałem. Nocą obserwacje produkcyjne zwykle nie przyrastają.

**Twoje połacie:** moc DC z napięcia × prąd, nie niezależny pomiar AC połaci. **Jakość danych:** kwalifikacja do uczenia. Samo wysokie napięcie przy normalnej pracy jest ostrzeżeniem, nie automatycznym wykluczeniem.

<!-- tab:forecast -->
## 4. Prognozy i korekty

Energia dzień po dniu oraz mapa dostępnej energii używają tych samych godzin i modelu domu. Przycisk Godzina po godzinie na karcie dnia wybiera dzień dla dotychczasowego wykresu i tabeli. Dawna tabela Prognoza i ostatnia zmiana na kolejne dni jest w szczegółach, aby nie powielać głównego podsumowania.

Lista dni na głównym wykresie obejmuje również minione dni dostępne w raportach godzinowych. Dla minionego dnia wykres przechodzi na kWh i pokazuje oryginalne zapisane wartości: plan z poprzedniego wieczoru albo ostatnią prognozę przed każdą godziną. Drugi wariant łączy różne wydania — nie jest jednym planem znanym na początku dnia. Dostawców, PV Lab, wariant przed historią i rzeczywistą produkcję można ukrywać osobno. Dymek zawiera godzinę zapisu. Brak zapisu nie jest rekonstruowany dzisiejszym modelem. Szczegóły godzinowe są dostępne przez 7 dni; starsze podsumowania są w raportach. Wykres historii zmian pokazuje kolejne całodzienne wyniki wybranego dnia.

Na początku są wykres, najlepsze okna i tabela godzinowa. Dane dostawców, wpływ historii, kontrola panelu Energia, składniki obliczeń, historia zmian i korekta sieci pozostają dostępne w rozwijanych sekcjach. Kliknij tytuł, aby je otworzyć; otwarcie jest zachowywane podczas automatycznego odświeżania widoku. Ukrycie sekcji nie wyłącza korekty ani źródła.

### Prognoza godzina po godzinie

Sumuje kwadranse; aktualna godzina jest wyróżniona, nocne godziny ograniczane.

| Kolumna | Znaczenie |
| --- | --- |
| Dostawca po limicie falownika | Jego energia ograniczona mocą falownika, bez naszej kalibracji. |
| Połączona po limicie | Połączony punkt odniesienia dostępnych źródeł z limitem. |
| Po korektach | Końcowy wynik PV Lab. |
| Pozostało | Energia części okresu, która jeszcze nie upłynęła. |
| Pokrycie | Kompletność wymaganego przebiegu. |

### PV Lab a panel Energia

Nowa karta obok aktualnej tabeli godzinowej porównuje dwie wersje w tych samych pełnych godzinach i w kWh. Zielona linia to aktualna prognoza PV Lab, niebieska przerywana — wartości dokładnie z funkcji przekazującej prognozę integracji. Linie zgodne nakładają się. Rysowanie dopuszcza godzinny odstęp między punktami; godziny nie są traktowane jak luki w pomiarze kwadransowym. Nocne godziny bez znaczenia produkcyjnego są ograniczone.

Tabela pokazuje pełny zakres z przesunięciem strefy i znacznik UTC, aktualną energię, eksportowaną energię, różnicę (eksport minus aktualna), rodzaj wersji, moment jej zapisu i przyczynę. Zakończone godziny zachowują prognozę znaną przed ich początkiem; przyszłe mają aktualną sumę czterech kwadransów. Brak zapisu, brak pełnej godziny lub nieświeże połączenie są opisane, a brak nie staje się zerem. Archiwum nie jest zmieniane przez podgląd.

Kontrola odbioru prognozy przez Home Assistant działa automatycznie podczas korzystania z panelu, najwyżej raz na minutę. Nie wymaga przycisku. Podstawowy wykres i porównanie korzystają bezpośrednio z wyniku eksportera integracji i są dostępne niezależnie od tej kontroli. Osobne kolumny pokazują wartości odebrane przez HA i zgodność z bieżącym eksportem. Odczyt jest migawką z podaną datą; nie potwierdza odświeżenia karty Energia w innej karcie przeglądarki. W razie różnicy sprawdź czas odczytu; kontrola ponowi się automatycznie, a przyczyną może być starsza odpowiedź integracji. Awaria kontroli nie blokuje wyświetlenia lokalnej prognozy; ostatni udany odczyt pozostaje oznaczony swoją datą. Ostrzeżenie o innym dostawcy wymaga potwierdzenia jego konkretnej integracji, danych oraz przypisania do tego samego licznika co PV Lab. Samo istnienie dostępnych integracji lub przypisanie innej instalacji nie wywołuje tego komunikatu. Wielokrotne przypisanie PV Lab jest sprawdzane oddzielnie. Przy kilku instancjach bez jednoznacznego wyboru nie zgadujemy, którą porównywać.

Wykres kwadransowej mocy i wykres godzinowej energii nie muszą mieć identycznego kształtu: sumowanie godzin wygładza różnice wewnątrz godziny. Sama zmiana jednostki tylko skaluje wartości. HA dodatkowo sam pozycjonuje punkty i formatuje dymki, zależnie od wersji interfejsu. Dymek „11:30–12:30” nie jest dowodem, że źródło policzyło taki przedział. Znacznik eksportu jest początkiem pełnej godziny; podgląd pokazuje tę semantykę bez zmiany czasu danych. Ta sama godzina, wersja i jednostka powinny mieć te same wartości — temu służy nowa karta.

### Najlepsze dostępne okna

Maksymalna energia w 1/2/3 kolejnych godzinach, starty co 15 minut. Kolejne najlepsze zakresy mogą się nakładać. To ranking **produkcji**, nie nadwyżki czy kosztu urządzenia. Brak przyszłego pełnego okna oznacza energię 0 i brak terminu. Jutro także wymaga dostępnej prognozy.

### Prognozy dostawców

„Po samym limicie” jest odniesieniem, „Po kalibracji i limicie” dodaje wyuczony mnożnik. „Zmiana” to różnica tych wariantów, nie zmiana pogody od poprzedniego odczytu. „Średni udział wag” jest udziałem źródła w połączeniu; różni się między kwadransami.

### Wpływ historii

Porównuje wynik przed profilem z wynikiem po nim, przed ryzykiem sieci. Gotowy profil nie musi zmieniać prognozy: jeśli jest ona poniżej poziomu historycznego z marginesem, nie odejmujemy ponownie.

### Skąd bierze się wynik — wybrany dzień

Wszystkie dostępne przyszłe kwadranse wybranego dnia. Po dzisiejszej produkcji wybierz jutro. To rozbicie obliczeń, nie archiwum wszystkich dawnych wersji.

Wiersze dostawców są składnikami wyniku. Oryginalne Wh pochodzi ze źródła; mnożnik 0,8 oznacza 20% mniej, 1,2 — 20% więcej przed ponownym limitem. Udział to waga znormalizowana. „Dlaczego” wskazuje regułę lokalną/ogólną, horyzont i liczbę obserwacji.

Podsumowanie prowadzi przez średnią ważoną, korektę bieżącą, historię i sieć do końcowego wyniku. Liczba dni z przestojem dotyczy dopasowanego zakresu, nie całej historii.

### Kolejne dni i historia zmian

Wynik zmienia się po odczytach źródeł, kalibracji, aktualizacji profilu i upływie czasu. Czas obliczenia nie musi być czasem zmiany. Wpisy drobnych zmian są ograniczane do godziny, większa zmiana ≥0,5 kWh względem zapisu może trafić wcześniej. Widać poprzednią/nową wartość, kierunek i przyczyny.


### Ostrożniejsza prognoza na jutro (0.8.5)

Po dotychczasowej kalibracji, historii i ryzyku sieci zachowujemy wynik bazowy jako beforeTomorrowWh. Dla następnej lokalnej doby wybieramy dostawcę z najmniejszym wcześniejszym błędem ważonym (zawyżenie 100%, niedoszacowanie 50%). Zmiana przełącznika oceny w raporcie nie zmienia tej stałej reguły. Dostawca musi wypaść lepiej od bazowego PV Lab. Używamy tych samych pełnych godzin i tego samego zestawu aktywnych dostawców. Minimum to 3 kompletne dni; domyślnie bierzemy ostatnie 14 dostępnych kompletnych dni w zakresie zachowanych podsumowań dobowych. Wykluczamy dzisiejszą dobę, dzień prognozy oraz dni sprzed ostatniego resetu kalibracji. Nie używamy produkcji przewidywanego dnia do wyboru źródła.

W każdym kwadransie nowa energia = minimum z bazowego wyniku i średniej ważonej: 50% wyniku bazowego + 50% prognozy wybranego dostawcy po limicie falownika. Wyższa prognoza dostawcy nie podnosi wyniku. Brak jego przedziału nie tworzy sztucznego zera i pozostawia bazę. Nie przekraczamy wcześniejszego ograniczenia historycznego ani limitu AC. Dzisiejsza i dalsze doby pozostają przy dotychczasowym mechanizmie; korekta na jutro nie zastępuje bieżącej korekty od rzeczywistej mocy. Z chwilą przejścia do dzisiejszej doby działa model bieżący, co może zmienić wynik względem wcześniejszego wydania.

Karta „Ostrożniejsza prognoza na jutro” pokazuje warunki, źródło odniesienia, liczbę pełnych dni i godzin, energię odjętą oraz liczbę zmienionych kwadransów. Wyłącznik, udział 0–0,75, minimum dni i długość historii są w Ustawieniach. Ich zmiana nie zeruje dotychczasowej kalibracji. W historii publikacji zapisujemy wynik przed korektą i po niej. Przy kolejnej ocenie jakości używamy wariantu bazowego bez tej korekty, aby jej własny wynik nie zafałszował wyboru źródła. Jeśli wariant bazowy jest zapisany tylko dla części dnia, ten dzień nie uczy tego mechanizmu. Dawne dni sprzed tej funkcji korzystają z dawnych bazowych wyników.

Udział 50% wybrano na wcześniejszym odcinku retrospektywnego testu spośród 25%, 50% i 75%, preferując umiarkowaną ingerencję przy podobnym błędzie. Późniejszy odcinek sprawdzono z tym ustalonym parametrem. Jest to krótka próba z jednego sezonu i kilku wersji aplikacji; nie gwarantuje poprawy przy każdej pogodzie. Kopia danych nie odtwarza dokładnie chwili dostępności ewentualnie później poprawionych statystyk HA. Stosujemy wyłącznie poprzednie pełne dni i zachowane wersje prognoz, ale ostateczna ocena skuteczności powstanie na nowych dniach po aktualizacji.

### Rzeczywista produkcja i kolory w tabeli godzinowej (0.8.5)

Tabela „Prognoza godzina po godzinie” zawiera rzeczywiste kWh z raportu godzinowego, źródło pomiaru i prognozy dostawców oraz PV Lab. Dla zakończonych godzin dzisiejszej doby pokazuje wersję bieżącą zapisaną przed początkiem godziny, nie przeliczony później przebieg. Dla minionego dnia respektuje wybór wersji na wykresie: plan z poprzedniego dnia lub bieżącą wersję sprzed godziny. Brak wcześniejszego zapisu pozostaje kreską. Łączna krzywa przed kalibracją nie ma osobnego zapisu godzinowego w raporcie, więc w przeszłości jest kreska. Przyszłe godziny pokazują aktualny przebieg. Bieżąca godzina pokazuje „Wyprodukowano dotychczas” z czasem pomiaru, a nie energię pełnej godziny.

Zielony kolor i znak ✓ oznaczają najniższy błąd ważony wśród dostępnych zapisanych prognoz, bursztynowy najwyższy. Remisy są wspólne. Ocena korzysta z aktualnego wyboru kary niedoszacowania w „Prognoza a produkcja”, domyślnie 50%. Wymaga zakończonej godziny, rzeczywistego pomiaru i co najmniej dwóch prognoz. Niepełna godzina ani przyszłość nie dostają rankingu. Kolor ma znaczenie porównawcze, nie oznacza fizycznego ograniczenia ani niedostępności dostawcy. Podsumowanie uczciwego rankingu na wspólnym komplecie dostawców nadal jest w raporcie.

<!-- tab:reports -->
## 5. Prognoza a produkcja

Ocena prognoz znanych przed produkcją. „Plan na jutro” wybiera wersję sprzed skonfigurowanej godziny poprzedniego dnia, domyślnie 20:00. „Przed godziną” — sprzed początku ocenianej godziny. To różne horyzonty. Data wiersza oznacza produkcję, czas zapisu może być z poprzedniego dnia.

Kolumny: rzeczywista energia, PV Lab przed historią, wynik końcowy, dostawcy po limicie i najlepszy błąd. Szczegóły: źródło pomiaru, czas zapisu i jakość. Dwie pozycje PV Lab służą ocenie etapów; dostawcy występują raz. Brak zapisanego wariantu pozostaje kreską — nie odtwarzamy go dzisiejszym modelem.

Statystyki HA mają pierwszeństwo dla energii. Mogą być kompletne mimo braków próbek mocy; ostrzeżenie o próbkach nie musi oznaczać braku energii.

**Ograniczenie:** różnica „przed historią” i wyniku końcowego może obejmować też ryzyko sieci. Czysty wpływ historii pokazuje karta w Prognozach, a wpływ sieci — odpowiednia para w Źródłach.

| Wiek | Szczegółowość |
| --- | --- |
| Ostatnie 7 dni | Godziny. |
| Do 30 dni | Dni. |
| Do 12 miesięcy | Miesiące. |
| Starsze | Lata. |

Agregacja jest trwała; z roku nie odtworzysz godzin. Archiwum produkcyjne i prognoza Energii mają osobne zasady. Nocne okresy bez znaczenia produkcyjnego nie tworzą nowych raportów. Pojedyncza wygrana nie dowodzi przewagi: porównuj wspólne okresy, horyzont i liczebność.


### Ocena zawyżenia i niedoszacowania (od 0.8.4)

„Czy PV Lab poprawia wynik?” pokazuje równocześnie prognozę na jutro i aktualizowaną w ciągu dnia, na tych samych godzinach dla wszystkich aktywnych źródeł. Podsumowanie korzysta z dostępnych danych dobowych ostatnich 30 dni w wybranym zakresie dat. Różne zestawy źródeł są osobnymi grupami. Tabela szczegółowa i wykres poniżej nadal mają wybór jednego horyzontu.

Domyślna kara: zawyżenie × 1, niedoszacowanie × 0,5. Możesz przełączyć wagę niedoszacowania na 0,25 lub 1. Błąd ważony na godzinę to suma tych kar podzielona przez liczbę wspólnych godzin. Zwykły błąd (MAE) nadal liczy oba kierunki jednakowo. Pokazujemy również osobne sumy zawyżenia i niedoszacowania. Ranking tabeli oraz zwycięzca godzinowego wiersza korzystają z wybranej oceny ważonej, wykres zwykłego błędu pozostaje MAE. Jest to wskaźnik ryzyka, nie koszt rachunku; nie uwzględnia decyzji odbiorników ani taryf. Rzeczywisty koszt ocenia Optymalizator. Ocena nie obcina prognoz, nie zmienia wag dostawców i nie zmienia historycznych zapowiedzi.

Starsze agregaty można ocenić asymetrycznie bez odtwarzania prognoz: zawyżenie = (suma błędów bezwzględnych + suma błędów ze znakiem)/2; niedoszacowanie = (suma błędów bezwzględnych − suma błędów ze znakiem)/2. Brakujące prognozy i pomiary nie są zerami.

Kolumna „Średni błąd sum dobowych” wymaga wszystkich oczekiwanych godzin danego dnia ze wspólnym kompletem źródeł. Również przy widoku godzin pobieramy ją z zapisanych kompletnych podsumowań dni; wcześniej interfejs pokazywał zawsze zero pełnych dób w tym widoku. Jeśli warunek nie jest spełniony, widzisz „Brak pełnej doby” i licznik, zamiast samej kreski z jednostką. W trybie bieżącym suma dobowa składa się z kolejnych wersji znanych przed poszczególnymi godzinami, nie jest jedną prognozą wydaną rano.

<!-- tab:planner -->
## 6. Planowanie zużycia — jeden wspólny moduł (0.8.6)

Dawne Planowanie urządzenia i Optymalizator są połączone pod pozycją **Planowanie zużycia**. Dawny odnośnik #optimizer przekierowuje do tego widoku. Jedna lista cykli, ten sam zakres, profile urządzeń, model domu i bilans służą obu analizom. Nie zmieniamy produkcji PV — wybieramy, kiedy użyć energii.

### Co chcesz uruchomić?

Wybierz przyciskiem 0, 1, 2 lub 3 kolejne cykle każdego urządzenia, np. pralka 2 i zmywarka 1. Dawny zapis powyżej 3 zachowujemy i pokazujemy jako dodatkowy przycisk; nie obcinamy ustawień. Cykl już trwający jest pokazywany osobno i nie odejmuje automatycznie liczby nowych uruchomień. Maksymalnie osiem cykli łącznie. Profil programu i wariant (typowy, średni, największy) narzucają rzeczywisty czas, energię i kształt poboru. Przy „Ręcznie” energia i czas znajdują się w rozwijanych parametrach. Przykład: 4 kWh przez 2 h to stałe 2 kW, dopóki nie wybierzesz profilu.

W parametrach dodasz sprzęt, zmienisz nazwę, encję mocy oraz wartości ręczne. Aby zaplanować różne programy jednego fizycznego urządzenia, dodaj kolejny wiersz z tym samym identyfikatorem encji mocy i wybierz inny profil. Wiersze o tej samej encji mają wspólną blokadę i wspólny najwcześniejszy termin zakończenia. Bez encji blokujemy powtórzenia w obrębie jednego wiersza. Profile z historii budujesz w Profile urządzeń.

Na telefonie każde urządzenie ma osobną kartę z pełnymi podpisami: liczba kolejnych cykli, profil, wariant, godzina i dzień terminu. Zaznaczone daty i cel mają wyraźne obramowanie, a pola mają większą czcionkę i obszar dotykowy. Pod kartą tekstowo widać pełną nazwę wybranego profilu, wariant i liczbę cykli; podsumowanie aktualizuje się przy zmianie pola, także gdy nazwa nie mieści się w natywnym selektorze telefonu. Tabele harmonogramów do szerokości 700 px zmieniają się w karty; każda wartość ma widoczny podpis. Na szerszym ekranie pozostają tabelami.

Ten sam sprzęt pracuje kolejno; pralka i zmywarka mogą pracować równocześnie. Nie zakładamy czasu na wyjęcie prania. Wykonanie poleceń uzbrajasz osobno na karcie HA.

### Urządzenia teraz — bieżące pranie i zmywanie (0.8.14)

PV Lab zna istniejące encje mocy sensor.gniazdkopomiarpralka_energy_power i sensor.gniazdkopomiarzmywarka_energy_power (W/kW). Korzysta z identyfikatorów zapisanych w konfiguracji urządzeń; po aktualizacji integracji HACS udostępnia też dwie encje binary_sensor: Pralka pracuje (ikona mdi:washing-machine) i Zmywarka pracuje (mdi:dishwasher). Stan pracy jest wyliczany raz w aplikacji i ten sam wynik trafia do planowania oraz encji HA. Inne urządzenia cykliczne z poprawną encją mocy mogą być obserwowane tak samo; urządzenia oznaczone jako praca ciągła nie są objęte tym detektorem cyklu.

Karta pokazuje moc teraz, początek cyklu, szacowany koniec, granicę blokady kolejnego startu, źródło szacunku i czas odczytu. Dostępne stany: Nie pracuje, Pracuje, Możliwy początek cyklu, Pauza lub kończenie cyklu, Potwierdzanie bezczynności, Brak potwierdzonego stanu. Brak odczytu nie oznacza bezczynności ani 0 W.

Przy uruchomieniu aplikacji, dłuższej luce, zmianie progów lub ręcznym odczycie pobierana jest krótka historia mocy. Obejmuje maksymalny czas cyklu z konfiguracji plus czas ciszy kończącej cykl (domyślnie 8 h + 20 min). Potem wystarczają bieżące odczyty HA. Brak historii jednego urządzenia nie odrzuca poprawnej historii drugiego. Nieudany odczyt historii jest ponawiany po 15 minutach; przycisk Odczytaj dane i przelicz ponawia go od razu. Brak historii pozwala rozpocząć obserwację od teraz, ale nie potwierdza dawnego początku cyklu.

Progi pochodzą z Ustawienia → Urządzenia — profile i sterowanie. Domyślnie start to co najmniej 10 W; pierwsze dwie minuty są oznaczone jako możliwy początek. Koniec potwierdza dopiero co najmniej 20 minut przy mocy do 5 W. Wartości pomiędzy progami i krótkie pauzy nie kończą cyklu. Progi są zmienialne. Jeżeli rzeczywisty program ma dłuższe ciche pauzy, zwiększ czas ciszy — sama moc nie identyfikuje idealnie wszystkich programów.

Wykryty start wymaga wcześniejszej zaobserwowanej bezczynności. Gdy obserwacja zaczyna się przy już pobieranym prądzie, początek pozostaje nieznany, a widoczny jest czas pierwszej obserwacji. Dokładność nowych przejść jest ograniczona częstością odczytów; historia HA może pozwolić ustalić wcześniejszy start.

Szacowany koniec opiera się kolejno na wybranym profilu i wariancie tego sprzętu, ręcznym czasie cyklu, dostępnym profilu typowym, a bez nich na maksymalnym czasie z konfiguracji. Nie mamy potwierdzenia, jaki program został faktycznie włączony, więc jest to jawny szacunek. Pozostałą energię wyznaczamy z niewykonanej części wybranego 5-minutowego profilu; ręczny profil jest równomierny. Bez profilu energii zakładamy dalszy bieżący pobór do przyjętego końca i oznaczamy niepewność.

Gdy urządzenie nadal pracuje po przewidywanym końcu, blokadę wydłużamy o co najmniej kolejne 15 minut i wyświetlamy ostrzeżenie o przekroczonym czasie. Potwierdzony wcześniej koniec zwalnia sprzęt przy następnym odczycie. Przy braku świeżych pomiarów stan jest nieznany, a niepewne najbliższe okresy są wyłączane z planowania. Nie zakładamy, że zniknięcie encji kończy pranie.

**Wpływ na obliczenia:** stan zajętości blokuje wszystkie nowe cykle wskazujące tę samą encję mocy. Różne nazwy/programy tej samej pralki nie obchodzą blokady. Pozostała energia trwającego cyklu obciąża dom przed dodaniem nowych cykli; nie liczymy jej drugi raz jako nowego prania. Baza musi wykluczać to urządzenie (lista odejmowanych encji lub potwierdzony pomiar oczyszczony); przy historii bez tego warunku niepewne okresy są pomijane zamiast podwójnego dodania zużycia. Stała rezerwa ma znaczenie bazy bez nowych i trwających cykli.

Wykres pokazuje osobną linię Trwające cykle. Podsumowany koszt nadal dotyczy dodatkowego uruchomienia cykli z formularza, względem domu z cyklem już trwającym. Nie jest rachunkiem za cały dom. Przy szacowanym saldzie bieżącej godziny uwzględniamy także minioną część trwającego cyklu; jeśli saldo pochodzi z pomiaru, nie dodajemy jej ponownie. Niepewny początek blokuje użycie wymyślonego kredytu bieżącej godziny. Zasady G12w i godzinowego bilansowania pozostają te same.

W /data/appliance-live.json zapisujemy tylko kompaktowy bieżący stan, daty przejść i parametry detektora, bez pełnej historii mocy. Dzięki temu krótki restart zachowuje rozpoczęty cykl; po dłuższej przerwie ponownie odczytujemy historię. Plik jest częścią kopii danych i nie jest drugą bazą HA. Funkcja nie zmienia prognozy produkcji PV, sama nie steruje urządzeniami i nie potwierdza ich faktycznego zakończenia na podstawie samej prognozy.

### Encje pracy w Home Assistant (0.8.14)

Zaktualizuj aplikację oraz integrację PV Lab w HACS do 0.8.14. Następnie uruchom ponownie HA lub przeładuj integrację. Platforma binary_sensor doda dwie encje, z proponowanymi identyfikatorami binary_sensor.pv_lab_pralka_pracuje i binary_sensor.pv_lab_zmywarka_pracuje. HA może nadać sufiks, gdy taki identyfikator już istnieje. Nazwy znajdziesz przy urządzeniu PV Lab: Pralka pracuje oraz Zmywarka pracuje.

Klasa running oznacza pracę on i potwierdzoną bezczynność off. Potencjalny start oraz krótka pauza pozostają on z atrybutem niepewności. Przy unknown, observing, nieaktualnym pomiarze lub błędzie połączenia encja zachowuje ostatni potwierdzony stan, także po restarcie HA. Atrybuty `data_fresh: false`, `last_confirmed_at` i `state_source` wyjaśniają, że nie jest to świeży pomiar. Encja nie przechodzi w niedostępność z powodu braku prognozy lub chwilowej luki. Przed pierwszym wiarygodnym odczytem i bez stanu do odtworzenia pozostaje „nieznany”; nie wymyślamy bezczynności. Planer nadal korzysta wyłącznie ze świeżego detektora, nie z podtrzymywanego stanu encji. Dostępność nie zależy od prognozy PV — encje działają także nocą. Wykrywanie pozostaje w aplikacji; integracja nie uruchamia drugiego, różniącego się algorytmu.

Atrybuty podają encję i moc źródłową, status, wykryty start (cycle_started_at), szacowany koniec (estimated_end_at), blokadę kolejnego startu (blocked_until), źródło oszacowania i niepewność. Daty mają format ISO ze strefą UTC. Ikony pralki i zmywarki są ustawione w encjach. Nie ma usług sterujących sprzętem. Dokumentacja klasy encji: [Home Assistant — binary sensor entity](https://contributors.home-assistant.io/core/entities/binary-sensor/).

### Karta HA „Zaplanuj uruchomienie” (0.8.14)

Karta jest częścią tej samej integracji HACS PV Lab, nie wymaga osobnego repozytorium ani dodatkowej instalacji JavaScript. Po aktualizacji integracji i restarcie HA odśwież stronę lub aplikację mobilną. W edycji wybranego dashboardu dodaj kartę **Zaplanuj uruchomienie**. Można też użyć ręcznej konfiguracji: `type: custom:pv-lab-plan-card`. Integracja rejestruje zasób /pv_lab_frontend/pv-lab-plan-card.js z numerem wersji. Nie nadpisujemy istniejących dashboardów. Przy jednej integracji instalacja wybiera się sama; przy kilku wybierz ją z listy.

Naciśnięcia Pralka lub Zmywarka zmieniają liczbę cykli kolejno 0 → 1 → 2 → 3 → 0. Nie ma osobnego przycisku Wyzeruj. Przy zerze nie pokazujemy liczby; aktywne urządzenie ma zielone tło i ikonę oraz małą cyfrę bez kolorowego kółka. Karta domyślnie nie wybiera cykli; opcja YAML default_cycles pozwala to zmienić; zakres dziś/jutro wynika z dostępnego udziału PV. Zatwierdzony plan zachowuje pierwszeństwo. Nie obcinamy odczytanego starego planu powyżej 3; po kliknięciu nowy wybór mieści się w limicie 3. Dziś i Jutro zaznaczasz niezależnie: oba oznaczają zakres od teraz do końca jutra. Bez dnia lub bez cykli nie można przeliczyć. Własne daty i ograniczenia edytuje się w pełnym PV Lab, a nie na krótkiej karcie.

Karta używa głównego celu kosztowego: szacowany koszt planu z uwzględnieniem PV i bilansowania, w grupie do 5 gr dopłaty dostateczne pokrycie mocy również przy gorszej pogodzie, a przy tej samej cenie do grosza wcześniejszy start. Jeśli pokrycia nie ma, pozostaje porównanie nadwyżki i kosztu scenariusza ostrożnego. Nie ma selektora celu. Profile i ograniczenia urządzeń pochodzą z Planowania zużycia; przy kilku programach jednego sprzętu wybierany jest pierwszy pasujący wiersz. Karta nie nadpisuje zapisanej listy cykli ani cen. Bieżąca zajętość jest uwzględniana tak samo jak w pełnym module.

Przycisk Zaplanuj wybiera do trzech pełnych harmonogramów z dodatnim pokryciem energii z PV lub bilansu. Filtr działa na znalezionych kandydatach przed doborem różnorodności i ograniczeniem do trzech, a nie na samej trójce z poprzedniego widoku. Korzysta z kandydatów obu analiz, żeby nie przeoczyć słonecznego terminu, gdy najtańsze rozwiązania przypadają nocą. Domyślnie widoczny jest jeden polecany plan; strzałka rozwija pozostałe z maksymalnie trzech przygotowanych propozycji. Karta nie jest prostym odwzorowaniem pierwszych trzech wierszy aplikacji: pełne porównanie kosztów w aplikacji pozostaje dostępne, także dla planów wymagających zakupu całej energii. Oba widoki korzystają z tych samych danych, profili, taryf i zasad energii. Jeżeli tylko jeden lub dwa znalezione plany korzystają z PV/bilansu, pokazujemy tyle, bez uzupełniania listy planami całkowicie płatnymi. Informacja brzmi: Pominięto warianty wymagające zakupu całej energii. Jeśli nie znaleziono pełnego planu z PV/bilansem, karta pokazuje jeden najtańszy znaleziony pełny plan; przy tej samej cenie wybiera najwcześniejszy start, potem najwcześniejszy koniec. Nie stosujemy tu dopłaty 5 gr za zapas, którego nie ma. Komunikat wyjaśnia brak pokrycia z PV/bilansu. Brak pełnego planu z powodu prognozy lub ograniczeń jest nadal opisany jako niepełny, a nie jako poprawny plan całkowicie płatny. Zmiana dotyczy doboru propozycji, nie wartości produkcji i cen. Po przeliczeniu karty aplikacja przy kolejnym odczycie może użyć tego samego wyniku; wcześniej otwarty widok trzeba odświeżyć. Przy innym wyborze cykli, profilu, terminów lub nowych pomiarach wyniki mogą się prawidłowo zmienić. Karta nie nadpisuje zapisanych ustawień aplikacji. Brakujący cykl jest opisany, a niepełnego planu nie można zatwierdzić. To heurystycznie znalezione propozycje, bez gwarancji minimum wszystkich kombinacji. Starty nadal są co 15 minut. Zatwierdzenie jest blokowane, gdy do startu zostało mniej niż 60 sekund; to nie przesuwa harmonogramu ani nie zmienia wspólnej listy. Propozycja pozostaje aktualna najwyżej pięć minut, krócej przy granicy kwadransa. Jeżeli zdążyła się zdezaktualizować, ponownie ją przelicz.

**Zatwierdź ten plan** od wersji 0.9.0 uzbraja zapisany w HA harmonogram poleceń `switch.turn_on` dla skonfigurowanych urządzeń. Samo „Zaplanuj” przygotowuje wyłącznie propozycje. Ikona kłódki wybiera tryb stały, elastyczny lub elastyczny bez późniejszego końca; Auto po 10 minutach na przygotowanie zatwierdza jedną partię wyłączonych switchy. Szczegóły wykonania, restartów, anulowania i rejestru poleceń znajdują się w sekcji „Włączanie urządzeń i automatyczna aktualizacja planu — 0.9.4”.

Encje przygotowane pod późniejsze automatyzacje:

| Encja / proponowany identyfikator | Znaczenie |
| --- | --- |
| Zaplanowane uruchomienie — binary_sensor.pv_lab_zaplanowane_uruchomienie | On, gdy jawnie zatwierdzony i uzbrojony plan ma co najmniej jedno polecenie włączenia oczekujące na wysłanie. Po wysłaniu wszystkich poleceń, anulowaniu lub wyłączeniu wykonania: Off. Nie oznacza fizycznej pracy sprzętu. |
| Plan urządzeń zatwierdzony — binary_sensor.pv_lab_plan_urzadzen_zatwierdzony | On tylko dla jawnie zatwierdzonego, niewygasłego planu. Anulowanie wycofuje zgodę. |
| Zatwierdzony plan urządzeń — sensor.pv_lab_dashboard_plan_status | Status planu, plan_id, cel i lista cykli w atrybutach. |
| Zatwierdzony cykl 1 początek — sensor.pv_lab_dashboard_cycle_1_start | Stały termin pierwszego cyklu; atrybuty wskazują sprzęt, koniec, energię i plan_id. |
| Zatwierdzony cykl 2…8 początek | Osobny, stały termin każdego następnego cyklu, także drugiego prania. Pierwsze trzy encje są domyślnie włączone; pozostałe można włączyć w encjach integracji. |

Nie przesuwamy automatycznie encji pierwszego cyklu na drugie pranie po upływie pierwszego startu — każdy cykl ma własną encję. Przy braku zatwierdzenia lub po anulowaniu terminy są niedostępne, nie są datą 1970 ani godziną 00:00. Po zakończeniu planu flaga gaśnie. Brak świeżych danych aplikacji nie jest zgodą na uruchomienie. Nazwy identyfikatorów mogą dostać sufiks HA przy kolizji; odnajdziesz je przy urządzeniu PV Lab.

Encję „Zaplanowane uruchomienie” znajdziesz w HA: Ustawienia → Urządzenia i usługi → PV Lab → urządzenie PV Lab → Encje. Wymaga aktualizacji integracji HACS i aplikacji do 0.10.6 oraz restartu HA. Identyfikator może mieć przyrostek, jeśli nazwę zajmuje już inna encja. Atrybuty: pending_count — liczba pozostałych poleceń, next_start — najbliższy start jako czas Unix w milisekundach, mode — tryb, auto — czy plan Auto, pending_cycles — urządzenia, switche i czasy. Podczas wysyłania polecenia pozostaje On; statusy wysłane, błędne, pominięte i niepewne nie są oczekującymi poleceniami. Samo uzbrojenie Auto i jego 10 minut przygotowania bez konkretnego planu nie włącza encji. Przy danych starszych niż 3 minuty lub utracie połączenia encja staje się niedostępna zamiast potwierdzać nieaktualny stan. Dotychczasowa encja zatwierdzonego planu oraz encje „Pralka/Zmywarka pracuje” zachowują swoje znaczenie i identyfikatory. Nie dodawaj automatyzacji ponownie włączającej switche na podstawie tej encji: polecenia wykonuje istniejący mechanizm planu.

Zmiana pól karty wymaga ponownego przeliczenia przed zatwierdzeniem; stary wynik nie dostaje nowych liczb cykli. Udane nowe przeliczenie zastępuje propozycje i cofa wcześniejsze zatwierdzenie. Zatwierdzony plan można anulować. Opóźniony wynik starszego przeliczenia nie nadpisuje późniejszego anulowania. Gdy zmieni się zajętość sprzętu i dojdzie do konfliktu przed jego przyszłym startem, aplikacja anuluje plan i podaje przyczynę. To dodatkowy bezpiecznik, nie kompletny mechanizm uruchamiania urządzeń.

Najnowsze propozycje i stan zatwierdzenia są przechowywane w kompaktowym /data/dashboard-plan.json oraz kopii danych. Zatwierdzony wariant trafia także do niezmiennej historii planów i weryfikacji; zatwierdzenie nie oznacza jeszcze potwierdzenia rzeczywistego wykonania. Zmiana propozycji nie kasuje tej historii. Po restarcie aplikacji niezatwierdzone propozycje trzeba przeliczyć przed zatwierdzeniem; wcześniej zatwierdzone przyszłe terminy są zachowane i nadal podlegają kontroli danych oraz zajętości.

Komunikacja karty przechodzi przez uwierzytelnione połączenie WebSocket HA i ograniczony interfejs planowania aplikacji. Klucz parowania i adres aplikacji pozostają po stronie HA, nie są przekazywane do JavaScript karty. Źródła interfejsu HA: [rejestracja zasobów statycznych](https://contributors.home-assistant.io/blog/2024/06/18/async_register_static_paths/), [API frontend HA](https://github.com/home-assistant/core/blob/dev/homeassistant/components/frontend/__init__.py).

### Daty i terminy

| Wybór | Zakres w strefie czasowej instalacji |
| --- | --- |
| Dziś | Od teraz do końca dzisiejszej doby. |
| Jutro | Cała jutrzejsza doba. |
| Dziś i jutro | Od teraz do końca jutrzejszej doby. |
| Własny zakres | Zapisane konkretne daty; miniony początek ograniczamy do teraz. |

Presety przesuwają się wraz z datą, a zakres własny pozostaje stały. Zakres może kończyć się najwyżej siedem dni od teraz. Rzeczywiste starty są co 15 minut; przebieg urządzenia i szacowane przepływy mają krok 5 minut. Nocne zero astronomiczne może być poprawną prognozą; brak dziennych danych nie oznacza zera. Gdy własny zakres minie, wybierz nowy — nie zmieniamy po cichu stałej daty.

**Wszystkie cykle zakończ do:** przykładowo wpisz 15:00 przy pralce. Przy dwóch praniach oba muszą być zakończone do tej godziny. Pusta godzina przy zmywarce oznacza wyłącznie wspólny koniec zakresu. Pusta data oznacza ostatni dzień wybranego zakresu. Dla „Dziś i jutro”, gdy prania mają być gotowe już dziś o 15:00, wpisz również dzisiejszą datę. Termin nie oznacza startu; cały cykl musi się zmieścić. Jawnie podana data nie przesuwa się automatycznie. Dawne dodatkowe ograniczenia dat i dozwolonych godzin przejętych urządzeń pozostają zachowane.

### Proponowane harmonogramy — jedna główna rekomendacja (0.8.14)

**Remis przy pełnym zakupie energii:** gdy plan wymaga praktycznie 100% energii z sieci (brak widocznego pokrycia PV/bilansem), preferujemy wcześniejszy dopuszczalny wariant „Start tania strefa”, jeśli ma tę samą energię cykli, cenę i koszt gorszej pogody po zaokrągleniu do grosza. Przykład: 13:00 i 13:15 po 0,62 zł — wygrywa 13:00. Nie opóźniamy już wcześniejszego startu tylko dla tej etykiety. Warunek dotyczy nowych rekomendacji aplikacji, karty i początkowego Auto; nie przesuwa już zatwierdzonych godzin i nie omija progów 15 gr / 15% przy przeplanowaniu. Plany z rzeczywistym udziałem PV nadal są oceniane według zapasu i kosztu. Koszty obliczamy z pełną precyzją; grosz jest wyłącznie regułą rozstrzygnięcia takiego remisu.

Główny cel to mały szacowany dodatkowy koszt wszystkich cykli po uwzględnieniu domu, prognozy PV, bilansowania i taryfy. Wśród pełnych znalezionych planów wyznaczamy najtańszy. Dopuszczamy maksymalnie 0,05 zł dopłaty za cały plan względem tej jednej kwoty. W tej grupie preferujemy plany pokrywające pobór wszystkich nowych cykli także w scenariuszu mniejszej produkcji i większego zużycia domu. Wśród takich planów liczy się cena zaokrąglona do grosza, a następnie wcześniejszy początek całego planu. Większa nadwyżka później nie wymusza czekania, gdy obecny zapas już pokrywa zapotrzebowanie. Jeśli pełnego pokrycia w tym scenariuszu nie ma, nadal porównujemy większy zapas energii w okresach pracy, koszt przy gorszej pogodzie i koszt centralny. Pozostałe plany sortujemy według kosztu. Próg jest odniesiony zawsze do najtańszego pełnego planu; nie narasta przez porównywanie kolejnych par. Tolerancja liczbowa wynosi 10⁻⁸ zł. Większy zapas to wskaźnik odporności, a nie gwarancja ani prawdopodobieństwo. Nie ma uniwersalnego progu wystarczalności 1–2 kWh: zależy ona od całego cyklu i rozkładu energii. Nie uśredniamy kWh ze złotówkami. W tym wspólnym planerze waga ostrożności nie podwyższa niewidocznie wyniku rankingu ponad pokazaną kwotę. Parametr pozostaje zachowany dla starszego API optymalizatora; porównania kosztów historycznych nie są zmieniane.

W szczegółach Porównanie zaawansowane pozostaje Najlepsze wykorzystanie PV. Minimalizuje kWh do dokupienia po bilansowaniu, więc kolejność kosztów może być tam inna. Ta sama prognoza, dom, profile, taryfa i ograniczenia są używane w obu obliczeniach. Oba widoki mają przycisk Pokaż do 10; przy nie więcej niż pięciu propozycjach jest nieaktywny, a licznik wyjaśnia liczbę znalezionych wariantów.

### Alternatywne harmonogramy i margines nadwyżki

Domyślnie pokazujemy do pięciu różnych propozycji, po rozwinięciu do dziesięciu. Dobór uwzględnia inne godziny, kolejności, wcześniejszy koniec i zapas PV. Następnie całą wybraną listę sortujemy według opisanego kryterium, a nie kolejności powodów doboru. Przez jawny limit 5 gr plan polecany może być odrobinę droższy od kolejnego. Różnicę ceny pokazujemy względem planu 1; tańsza alternatywa ma znak minus. Plan 1 jest polecany; kolejne mają numer, koszt i różnicę kosztu względem pierwszego. To najlepszy znaleziony wariant, a nie dowód globalnego minimum. Po zwinięciu wybrany wariant spoza piątki wraca do planu 1.

Szacowany koszt planu to jedna kwota dodatkowego uruchomienia nowych cykli względem domu bez tych cykli. To nie rachunek całego domu i nie opłaty stałe z faktury. Przy wyłączonym depozycie to koszt dokupionej energii; przy włączonej wartości eksportu obejmuje też utracony przychód zgodnie z ustawieniami. Nie sumujemy kosztów pojedynczych cykli obliczonych niezależnie, bo korzystają ze wspólnego bilansu.

Kolumna Koszt przy innej pogodzie pozostaje w tabeli. Pokazuje minimum i maksimum kosztów tego samego planu przy centralnej, większej i mniejszej produkcji PV oraz zmiennym zużyciu domu. Nagłówek ma objaśnienie, a tekst pod tabelą jest dostępny również na telefonie. To analiza wariantów, a nie przedział prawdopodobieństwa lub gwarantowane granice rachunku. Główna kwota jest wynikiem prognozy centralnej. Parametry tych scenariuszy pozostają bez zmian.

Przy ciasnym terminie może istnieć mniej propozycji. Nie dopisujemy fikcyjnych wyników, nie powielamy planu przez zamianę numerów takich samych cykli i nie uzupełniamy listy samymi kosmetycznymi przesunięciami. Dla tej samej kolejności wymagamy co najmniej 30 minut różnicy któregoś porównywalnego cyklu lub końca całego planu; inna kolejność fizycznych urządzeń także może uzasadnić osobny wariant. To filtr prezentowanych możliwości, nie zmiana kroku startów: nadal wynosi 15 minut.

Gdy znaleziono pełne plany, częściowe nie wchodzą do listy. Jeśli żadnego pełnego planu nie znaleziono, pokazujemy wyraźnie oznaczone propozycje z największą znalezioną liczbą cykli. Maksymalnie pokazujemy dziesięć wyraźnie różnych rozwiązań — nie wszystkie kombinacje startów. Rozwijanie i zwijanie nie pobiera danych ani nie uruchamia ponownego przeliczania. Nie zapisuje też dodatkowej historii; dopiero przycisk zapisu utrwala wybrany wariant.

Przy zerowym dodatkowym imporcie i remisie podstawowej oceny preferujemy **większy margines nadwyżki**. To suma dodatnich sald po odjęciu domu i wszystkich zaplanowanych cykli wyłącznie w okresach rozliczeniowych, w których pracuje przynajmniej jeden cykl. Każdą godzinę/kwadrans liczymy raz; nie dodajemy nadwyżki z pozostałej części dnia. Przykład: w godzinach pracy PV daje 5 kWh, baza 1 kWh, cykle 2 kWh — margines 2 kWh. Przy bilansowaniu uwzględnia odpowiedni bieżący pomiar salda. W trybie bez bilansowania używamy kroków 5 minut.

Margines ułatwia ocenę zapasu względem prognozy, ale nie jest prawdopodobieństwem, fizycznym magazynem ani gwarancją. Suma może ukrywać słabszy pojedynczy okres; zweryfikuj też godziny i scenariusze. Zerowy import **po bilansowaniu** nie oznacza braku fizycznego importu w każdej minucie. Ceny i scenariusze pozostają widoczne również przy zerowym wyniku.

Planer sprawdza kilka kolejności (m.in. terminy, czas, priorytety, odwrotność i rotacje), trzy punkty startowe i dwa przejścia poprawek po cyklach. Ponawia próbę wstawienia brakujących cykli. Najpierw preferuje pełniejsze plany, następnie ocenę celu; nie promuje taniego planu pomijającego urządzenia. Zachowuje też poprawne plany sprzed lokalnych ulepszeń oraz sprawdza cztery dodatkowe, ograniczone przebiegi z preferencją wczesnych i późnych startów. Wszystkie używają tych samych ograniczeń sprzętu, terminów i kompletności danych. Usuwa powtórzenia identycznego fizycznego harmonogramu; z puli dobiera do dziesięciu zróżnicowanych propozycji, bez przeszukiwania wszystkich kombinacji. Licznik opisuje ocenione dopuszczalne terminy w przebiegach, a nie wszystkie matematycznie możliwe kombinacje. To **najlepszy znaleziony plan**, bez gwarancji globalnego minimum; nie używamy zewnętrznego solvera.

### Rekomendacja — wspólny plan

Tabela pokazuje cykl, start, koniec, energię, dodatkowy import fizyczny, pokrycie bilansowaniem i energię do dokupienia. Wiersze przypisują przyrosty według kolejności startów; podsumowanie oblicza wspólną pulę raz. Nie sumujemy niezależnych rekomendacji zużywających tę samą nadwyżkę. Wykres przedstawia kwadransową energię PV, oczyszczonej bazy domu, nowych cykli i osobno pozostałej części trwających cykli, przed bilansowaniem godzinowym.

Bilans godzinowy kompensuje import i eksport tylko w tej samej pełnej godzinie, 15-minutowy w kwadransie, a brak czasowego to przybliżenie przepływów co 5 minut. Bieżący pomiar salda jest uwzględniany raz; plus oznacza eksport. Saldo nie przechodzi na kolejny okres. Liczniki narastające nie stają się automatycznie godzinowo zbilansowane.

„Pokryte bilansem” to dodatnia różnica dodatkowego poboru fizycznego i dodatkowego importu po rozliczeniu; w trybie bez bilansowania wynosi 0. Gdy wcześniejsze saldo domu jest ujemne, dodatkowy import do rozliczenia może przekraczać chwilowy import fizyczny. Brak pełnego okna jest opisany przy cyklu i w liczniku kompletności. Nie podajemy fikcyjnego terminu, gdy prognoza lub czas nie wystarczają.

### Zapis i zachowanie ustawień

„Zapisz i przelicz obie analizy” zapisuje wspólną listę i ograniczenia. „Odczytaj dane i przelicz” ponawia odczyt HA i wymusza nowe obliczenie wspólnych planów; najpierw zapisz edytowany formularz. W zwykłym podglądzie wynik jest buforowany do 5 minut, krócej przy granicy kwadransa lub zmianie ustawień i danych modelu domu. Duży plan może potrzebować kilku sekund. Kolejne odświeżenia samego widoku nie uruchamiają całego wyszukiwania od nowa. „Zapisz ten wariant do porównania” utrwala dokładnie wybrany pełny harmonogram z jego cenami, profilami i celem, bez uruchamiania sprzętu. Później jest dostępny w Zapisane plany i weryfikacja.

Nowa konfiguracja to /data/unified-plan.json, zawarta także w kopii danych. Migracja zachowuje liczbę cykli z Planowania, a dodatkowy sprzęt dawnego Optymalizatora włącza, gdy nie powiela już aktywnego sprzętu. Nie dodajemy automatycznie trzeciego prania tylko dlatego, że oba dawne widoki miały pralkę. Łącznie aktywnych jest do ośmiu cykli; nadmiarowe definicje pozostają z liczbą 0. Wspólną bazę domu i rezerwę przejmujemy z Optymalizatora; odmienna dawna rezerwa prostego planera pozostaje w batch-plan.json. Oryginalne batch-plan.json i optimizer-settings.json nie są zastępowane nową listą; zachowane są taryfa, RCEm, profil domu, pomiary, ograniczenia, biblioteka i zapisane plany. Ustawienia kosztów i domu edytowane poniżej nadal zapisują dotychczasowy plik i działają wspólnie dla obu analiz. API dotychczasowych integracji pozostaje zgodne.

<!-- tab:optimizer -->
## 7. Koszty i baza domu — sekcje wspólnego planu

To dalsze sekcje Planowania zużycia, a nie drugi niezależny moduł. Bilans i ceny pokazuje aktualne pomiary. Konfiguracja kosztów i bilansu, model domu i zapisane plany są rozwijane, aby najpierw pokazać rekomendację. Wspólny zakres i bilans wybiera się u góry; dawne wartości horyzontu pozostają zachowane w pliku dla zgodności API.

### Bilans i ceny

Kafelki: moc PV, domu, import, eksport, baza bez urządzeń i cena zakupu oraz eksportu. „—” oznacza brak odczytu; PV 0 W w nocy jest poprawne. Noc nie uzasadnia braku mocy domu. Przeliczenie ponawia odczyt HA. Dla encji sieci z plusem importu: moc domu = moc PV + moc sieci. Domyślna sensor.grid_power_total_historia ma plus import i minus eksport. Usunięta sensor.zamel_pobor_caly_dom może nadal służyć do archiwum InfluxDB. Wzór nie obejmuje akumulatora ani dodatkowego generatora. Sam ponowny odczyt nie odtworzy historii usuniętej encji.

### Wspólne założenia

Przy historii bazy trzeba odjąć osobno planowane urządzenia, aby nie dodać ich drugi raz. Obie analizy używają modelu i rezerwy z tej samej sekcji domu poniżej. Zachowany eksport archiwum dawnego Optymalizatora jest oznaczony jako dawny; aktualny wspólny plan i jego konfiguracja trafiają do pełnej kopii danych. Limit poboru jest oceniany co 5 minut, nie zastępuje zabezpieczeń fazowych.

### Ceny, taryfa i koszt

Dla okresu: `koszt = import × cena zakupu − eksport × wartość eksportu`. Koszt cyklu to różnica domu z cyklem i bez cyklu, wraz z odpowiednim dotychczasowym saldem bieżącego okresu.

Cena zakupu obejmuje energię i skonfigurowane opłaty zmienne brutto. Opłat stałych nie dodajemy do rankingu. Domyślny preset użytkownika: droga 1,30 zł/kWh, tania 0,68 zł/kWh, pozostałe składniki 0. Nie jest to automatycznie aktualna oferta sprzedawcy.

Można wersjonować cennik datami. Sprawdź sezony, godziny taniej strefy, weekendy i święta z umową. Sama nazwa taryfy nie potwierdza jej poprawności. Ustawienia kalendarza i wyjątków są zmienialne.

### Depozyt i RCEm

Domyślnie depozyt jest wyłączony, pola ukryte, wartość utraconego eksportu w kalkulacji 0. Porównuje się dodatkowy zakup. Nie oznacza to zerowej wartości eksportu na fakturze.

Po włączeniu wybierz zł/MWh lub zł/kWh. `439,78 zł/MWh = 0,43978 zł/kWh`. Współczynnik domyślny 1,23 mnoży cenę eksportu. To nominalna wycena okazji do eksportu, nie księgowość depozytu: brak salda, wygasania i rozliczenia faktury.

Ceny mogą pochodzić z ręcznych wartości albo encji. Niedostępna wskazana encja nie zostaje po cichu zastąpiona stawką ręczną. Przecinek dziesiętny jest obsługiwany. Dla nieznanego przyszłego miesiąca ostatnia RCEm jest jawnym założeniem, a nie oficjalną prognozą. RCE godzinowe nie jest tu osobnym modelem.

### Prognoza zużycia pozostałej części domu

Baza to dom **bez cykli planowanych osobno**. Inaczej zużycie pralki byłoby policzone w bazie i drugi raz jako zadanie.

Zapis ustawień nie pobiera historii. Odczyt historii nie zmienia sam trybu „Stała rezerwa” na „Historia oczyszczonego zużycia”. Wybierz właściwy tryb i zapisz. Panel pokazuje, które źródło faktycznie działa w symulacji.

Wskaż moc całego domu i moce odejmowanych urządzeń. Potwierdzenie „pomiar już wyklucza urządzenia” dotyczy rzeczywiście oczyszczonej bazy — nie zwykłego licznika domu.

| Źródło | Co dostarcza |
| --- | --- |
| Historia stanów HA | Do 30 dni mocy, po odjęciu urządzeń kwadranse z ≥95% pokrycia. |
| InfluxDB | Do 3650 dni przebiegów, także archiwalnych encji, jeśli są też pomiary odejmowanych urządzeń. |
| Statystyki energii HA | Do 3650 dni, partie po 30 dni; godzinowa energia domu = produkcja AC + import − eksport, następnie odjęcie energii urządzeń. |

Rekonstrukcja wymaga importu/eksportu **niezbilansowanego już godzinowo**, prawidłowej produkcji AC i statystyk przyrostów kWh. Liczniki energii urządzeń przypisuje się w Ustawieniach. Brak historii urządzenia nie oznacza zera — godzina nie uczy oczyszczonej bazy. Historia samego domu jest cenna, lecz nie jest historią domu bez urządzeń.

Godziny zapisywane są jako godziny; rozkład wewnątrz godziny w symulacji jest szacowany równomiernie. To nie odtworzony pomiar kwadransowy. Prawdziwe kwadranse mają pierwszeństwo w swoich przedziałach.

Model używa mediany dla sezonu, dnia tygodnia i kwadransa. Przy małej liczbie dni próbuje szerszego profilu dnia tygodnia, potem pory dnia, a na końcu rezerwy. Świeża oczyszczona moc może dostosować najbliższe 2 godziny, ze słabnącym wpływem.

**Profil zużycia domu używany w symulacji** to osobny wykres nad rozwijaną tabelą kwadransów. Niebieska linia pokazuje średnią moc bazy W dla całego horyzontu, także w nocy; przerywana szara jest ustawioną rezerwą, wyłącznie jako odniesienie. Nie jest dodawana drugi raz. To ten sam przebieg, który jest używany do oceny terminów urządzeń. Nie obejmuje cykli dodawanych do planu.

Po wskazaniu/dotknięciu odcinka odczytasz czas, moc, energię kWh, źródło i liczbę dni profilu. Dla rozpoczętego kwadransa energia obejmuje tylko pozostałą część, a moc jest wyliczana z jej rzeczywistego czasu. Zmienny profil nie musi oznaczać pomiarów co 15 minut — przy imporcie godzinowym rozkład wewnątrz godziny jest oszacowany. Wykres jest prezentacją danych tabeli i nie dodaje nowej korekty ani nie zmienia prognozy PV.

Widać liczby kwadransów/godzin, dni, postęp, brakujące encje i niezgodności. „Jakiej bazy używa każdy kwadrans?” pokazuje energię, źródło i liczbę dni. Import bez poprawnych danych musi być opisany jako pusty, nie jako udane nauczenie modelu.

### Ostrożność i weryfikacja

Trzy scenariusze zmieniają PV i zużycie domu. Margines PV korzysta z wcześniejszych błędów przy odpowiedniej liczbie ocen; wcześniej jest robocze 25%. Rozrzut bazy wynika z historii lub ustawienia.

Starsze API optymalizatora zachowuje ranking: koszt centralny + waga ostrożności × różnica między najgorszym a centralnym scenariuszem (domyślnie 0,25). Główny wspólny planer od 0.8.14 sortuje według centralnego szacowanego kosztu z opisaną wyżej kolejnością rozstrzygania remisów. Zakres scenariuszy nie jest przedziałem ufności ani gwarantowanym kosztem.

Zapis planu utrwala prognozę, ceny i założenia. Po rzeczywistym wykonaniu zaznacz potwierdzenie, a po zakończeniu okresów uruchom weryfikację. Odczytywane są pomiary domu, PV i urządzeń. Braki nie są zastępowane planem jako rzekomą rzeczywistością. Ocena korzysta z utrwalonych cen, nie faktury. Nie zmienia automatycznie cen ani profilu pralki. Wynik można wyeksportować.


### Zakres danych modelu domu

Wykres bazy i tabela kwadransów pokazują ten sam wybrany zakres co widoczny wspólny harmonogram. Obie analizy korzystają z tej samej bazy; zmienia się cel optymalizacji. Daty i bilans ustawiasz wyłącznie na początku modułu. Stare API Optymalizatora zachowuje własny format horyzontu dla zgodności z wcześniejszą integracją.

<!-- tab:appliances -->
## 8. Profile urządzeń

Urządzenia konfiguruje się w Ustawieniach: nazwa, moc W/kW, opcjonalnie energia Wh/kWh. Można dodać klimatyzację lub pompę ciepła.

Historia cykli pokazuje start, czas, energię, szczyt mocy i uwagi. Domyślnie start >10 W, zakończenie przy niskiej mocy 5 W z bezczynnością 20 minut; progi są zmienialne. Niepełne cykle/luki są odrzucane lub oznaczane. Licznik energii kontroluje zgodność całki z mocy. Nie rozpoznajemy automatycznie programu producenta.

Wybieraj podobne cykle do osobnych profili, np. eco i intensywny. Za tydzień można ponowić odczyt i dodać cykle; są scalane, nie celowo duplikowane. Obowiązuje limit zachowanych cykli. Zapisany profil nie przebudowuje się przy samym otwarciu strony.

| Wariant | Metoda |
| --- | --- |
| Typowy | Rzeczywisty cykl z najczęstszego zakresu czasu i energią bliską medianie grupy. |
| Średni | Średnia po wyrównaniu początków, może wygładzić szczyty. |
| Największy | Jeden rzeczywisty cykl o największej energii, nie suma maksymalnych punktów. |

Profile mają kroki 5 minut. W ręcznym wpisujesz **W**, energia kroku = W/12 Wh; czas profilu jest dopasowany do 5 minut, a możliwe starty planera pozostają co 15 minut. Dla pracy ciągłej wybiera się okno, np. 2 godziny — to nie naturalny pełny cykl ani model cieplny budynku. Inna temperatura/nastawa klimatyzacji zmieni zużycie.

Profile wpływają na planowanie i optymalizator, nie prognozę PV.

<!-- tab:panels -->
## 9. Panele i zacienienie

Mapa strat i różnic PV1/PV2 porównuje wysoki poziom produkcji z modelem odniesienia, osobno według miesiąca i godziny słonecznej. Przełączysz wieloletnie kanały HA/InfluxDB i nowsze pomiary DC laboratorium. Szczegóły, kwalifikacja i ograniczenia: rozdział 37.

Każda połać ma osobną mapę paneli. Układ początkowy odwzorowuje numerowany schemat: PV1 01–11, PV2 01–07, z przerwami. Na panelu widać numer i aktualną moc W. Bursztynowy kolor oznacza najniższą historyczną relację poniżej 80%; szary oznacza brak bieżącego pomiaru. Relacja i moc nie muszą dotyczyć tej samej chwili. Najniższa relacja jest także w podpowiedzi, szczegóły w tabeli.

„Edytuj układ paneli” pozwala przeciągać panele myszą lub dotykiem, przesuwać strzałkami (Shift: większy krok), wpisać położenie i obrócić panel o 90°. Wybór innego numeru w „Panel w tym miejscu” zamienia pozycje dwóch paneli tej samej połaci, bez zmiany ich encji i numerów seryjnych. „Zapisz układ” zapisuje obie połacie dla wszystkich przeglądarek; „Anuluj” odrzuca niezapisane zmiany. „Przywróć schemat” ustawia początkową mapę w edytorze i również wymaga zapisu. Podczas edycji odświeżanie nie zastępuje formularza. Po zapisie moc odświeża się normalnie.

Układ jest wyłącznie wizualny: nie zmienia azymutu, nachylenia, parametrów instalacji, historii ani kalibracji. Zapis znajduje się w /data/panel-layout.json i jest dołączony do eksportu kopii. Brak pliku oznacza układ początkowy. Nowe optymalizatory otrzymują pozycję początkową; istniejące są rozpoznawane po identyfikatorze.

**Powtarzalne różnice według położenia Słońca:** moc panelu jest odniesiona do mediany paneli tej samej połaci. 100% to mediana, 70% — 30% poniżej niej. Agregat to średnia zapisanych relacji, nie sprawność modułu.

Przedział odnosi się do Słońca, nie kierunku dachu. Słońce ma to samo położenie dla wszystkich paneli, dlatego oznaczenie może być wspólne. Grupy porównawcze nadal są osobne dla połaci. Dawne „7:1” to azymut 140–160° i wysokość 10–20°. Koszyki domyślnie 20° azymutu/10° wysokości, z sezonem.

„Za mało danych profilu” oznacza zbyt małą liczbę poprawnych porównań; domyślnie potrzeba ≥20 obserwacji koszyka. To przedziały, nie niezależne dni/lata. Noc i przestoje nie uczą normalnej relacji.

Niski wynik sugeruje cień, zabrudzenie, problem panelu lub danych, ale nie rozstrzyga przyczyny. Równomiernego zacienienia całej połaci nie wykryje samo porównanie jej paneli między sobą.

Brak części optymalizatorów w InfluxDB nie oznacza ich zerowej produkcji. Diagnostyka ma niepełne odniesienie; całkowita energia AC nadal może prawidłowo zasilać prognozę. Nowy numer seryjny nie skleja automatycznie liczników poprzednika. Rozszerzenie eksportu nie dopisze brakujących lat.

To diagnostyka. Sezonowe ograniczenie prognozy pochodzi z Historycznego potencjału całości AC, nie z sumowania relacji paneli.

<!-- tab:voltage -->
## 10. Napięcia i przestoje

Kafelki i wykres pokazują trzy fazy. Oś dopasowuje się do danych dla czytelności; rzeczywiście niski odczyt nadal może poszerzyć zakres. 253 V jest progiem ostrzegawczym analizy, nie potwierdzonym ustawieniem zabezpieczenia. Przekroczenie samo nie dowodzi wyłączenia. Próbki uwagi dotyczą okresów produkcyjnych.

**Analiza dnia z InfluxDB** zestawia napięcia, moc, status i alarmy, początek zdarzenia i wcześniejszą pracę. Prawdopodobny przestój wymaga niskiej mocy, nieprawidłowego statusu, wysokiego napięcia przed zdarzeniem i wcześniejszej normalnej pracy. Luka nie jest przestojem. Długi czas przekroczeń może oznaczać znacznie krótszy czas wyłączeń.

**Wpływ na prognozę:** tabela pokazuje energię przed ryzykiem, końcową pozostałą, redukcję i kwadranse z korektą. To składniki jednej prognozy.

Dobierane są podobna moc, godzina ±1, sezon około ±60 dni i roboczy/weekend. Wymagane ≥5 dni i ≥2 dni z przestojem w dopasowanym zakresie. Bez tego mnożnik 1, nawet przy setkach zdarzeń globalnie. Letnie wyłączenia nie uzasadniają automatycznie redukcji listopadowej prognozy.

Strata jest szacowana względem mocy przed zdarzeniem; niewyprodukowanej energii nie da się bezpośrednio zmierzyć. Starsze obserwacje mają połowę wagi po 30 dniach. Nieaktualność i dalszy horyzont dodatkowo osłabiają wpływ. Maksymalna domyślna redukcja 30%, zwykle znacznie mniej. To oczekiwana strata, nie gwarancja awarii.

**Przekwalifikowanie historii** aktualizuje oznaczenia i odczytuje wybrany zakres sieci. „0 przekwalifikowanych kwadransów” może oznaczać, że oznaczenia były już aktualne, nie brak odczytu. Po pierwszym uzupełnieniu domyślnie ostatnie 3 dni raz na dobę; ręcznie dłuższy zakres.

Wysokie napięcie przy normalnej produkcji samo nie wyklucza potencjału. Faktyczne przestoje nie uczą trwałego zacienienia; ryzyko działa osobno. Nie zapisujemy na stałe całego surowego przebiegu napięć.

<!-- tab:sources -->
## 11. Źródła danych

**Odczyt źródeł:** dostępność przebiegów, czas odbioru i diagnostyka. Odczyt encji z HA nie wymusza nowej prognozy z chmury. Źródła mogą mieć różne horyzonty. Konfiguracja może łączyć połacie lub używać całości — nie dodawaj tego samego jednocześnie jako całości i połaci.

**Który dostawca wypada lepiej?** Ranking obejmuje te same poprawne okresy wszystkich aktywnych źródeł i ten sam horyzont. Stale niedostępne aktywne źródło może go blokować; napraw albo wyłącz. Wcześniej wagi pozostają równe.

**Czy pełny mechanizm pomaga?** Porównanie utrwalonych etapów, np. odniesienia, prostszej korekty, przed historią i końcowego wyniku. Para przed/po ryzyku ocenia sieć, także na poprawnie zmierzonych okresach z przestojem. Nie usuwa się ich tylko dlatego, że wtedy prognoza bez przestoju miała duży błąd. Niektóre starsze warianty nie istnieją; brak pozostaje brakiem.

**Dodatkowa diagnostyka:** pojedynczy dostawca może mieć inne okresy niż drugi. Ta tabela sama nie jest uczciwym rankingiem.

| Miara | Interpretacja |
| --- | --- |
| MAE | Średni błąd bezwzględny, mniej znaczy lepiej. |
| RMSE | Silniej uwydatnia duże błędy. |
| WAPE | Suma błędów bezwzględnych / rzeczywista energia ×100%; niestabilne przy małej produkcji. |
| Bias | Prognoza minus pomiar; plus oznacza zawyżanie. |
| Liczba porównań | Przedziały, nie liczba sezonów; nie porównuj bez sprawdzenia wspólnego zakresu. |

<!-- tab:potential -->
## 12. Historyczny potencjał

Szacuje wysoki poziom osiągalnej produkcji dla podobnej pory roku i Słońca. Krzywa nie musi być symetrycznym Gaussem: połacie, cień, pogoda i limit zmieniają kształt.

| Seria / kolumna | Co oznacza |
| --- | --- |
| Produkcja wybranego dnia | Pomiar; gwiazdka oznacza wyłączenie z uczenia. |
| Rekord historyczny | Maksimum danej godziny. Każda godzina może pochodzić z innego dnia. |
| Wysoki percentyl | Domyślnie p95, mniej wrażliwy na pojedynczy skok niż rekord. |
| Mediana | Środkowy poziom historii, również ze słabszą pogodą. |
| Model bezchmurnego nieba | Fizyczne odniesienie dla geometrii i lokalizacji, nie prognoza pogody. |
| Wysoki poziom po normalizacji | Wysoki poziom historyczny przeskalowany do warunków odniesienia wybranego dnia. |
| Odchylenie od modelu | Procentowa różnica tego poziomu od modelu odniesienia. |
| Dni / lata | Pokrycie danych w zakresie sezonowym. |
| Jasne obserwacje / lata | Dane zakwalifikowane do profilu lub jego dopuszczonych fragmentów. |
| Pewność / zastosowanie | Czy i jak mocno profil może działać, albo dlaczego nie działa. |

Nie sumuj rekordów godzin jako rekordu dobowego ani rekordów połaci jako rekordu całości.

### Kwalifikacja i normalizacja

Domyślnie porównujemy sąsiedztwo sezonowe około 31 dni z różnych lat. Czas odnoszony jest do Słońca. Normalizacja używa modelu promieniowania na połać, sprawności i limitu — to uproszczony model fizyczny, nie pomiar pogody na dachu.

Jasność jest wstępnie rozpoznawana z energii i pokrycia: co najmniej 3 godziny odniesienia, odpowiednie pokrycie i ≥60% modelu w porównywalnych godzinach. Stabilne poprawne fragmenty mogą działać z mniejszą wagą. Sama energia nie dowodzi bezchmurnej pogody.

Ostrożniejszy wariant statystyczny korzysta z poprawnych znormalizowanych obserwacji, jeśli brak jasnego profilu. Wymaga powtarzalnego wysokiego poziomu i pokrycia. Krzywą można narysować wcześniej, niż wolno użyć jej jako korekty.

Profil wstępny może działać od 10 kwalifikowanych dni i 2 sezonów rocznych. 30 dni oznacza dojrzałość, nie konieczność odrzucenia całej mniejszej historii. Starsze dane poziomu znormalizowanego mają połowę wagi po 3 latach; rekord i zwykłe percentyle pokazują zgodną historię.

„56% · Profil dojrzały — 42 jasnych dni” nie oznacza straty 44%. Liczebność jest dojrzała, lecz końcowa pewność uwzględnia inne warunki i może pozostać umiarkowana.

### Wpływ na wynik

Korekta korzysta z potwierdzonego **całego AC**. PV1/PV2 są diagnostyką; AC połaci często jest oszacowanym podziałem.

Domyślnie pełne cztery kwadranse godziny są ograniczane do kwalifikowanego wysokiego poziomu po normalizacji. Margines tego limitu wynosi początkowo 0 i jest edytowalny. To oszacowanie sezonowego potencjału, nie fizyczny rekord ani gwarantowane maksimum. Bezpiecznik pozwala obniżyć godzinę najwyżej o 75%; przy skrajnym zawyżeniu wynik może więc pozostać ponad poziomem odniesienia. Zachowujemy proporcje czterech kwadransów. Niska prognoza nie jest podnoszona. Brak kwalifikacji, niezgodna geometria albo niepełna godzina blokują korektę. W ustawieniach można wybrać dawny tryb łagodny: margines i maksymalna redukcja z dotychczasowych ustawień, a wpływ zależny od pewności. W nowym trybie pewność pozostaje informacją o profilu; nie jest mnożnikiem siły obcięcia. Sam rekord nie wyznacza limitu, ponieważ może być skokiem i może zostać pobity.

Skok nie powinien sam wyznaczać korekty: fizycznie niemożliwe przyrosty są wykluczane, a stosowany poziom wymaga powtarzalności. Sam rekord nadal bywa wrażliwy na błąd źródła; pomarańczowa linia nie jest mnożnikiem korekty. Kreska w pomiarze oznacza brak danych. Noc — korekta nie dotyczy — nie wymaga uczenia nocnej produkcji.

<!-- tab:imports -->
## 13. Import historii

**Połączenie InfluxDB:** adres, baza, użytkownik, hasło i polityka retencji. Odczyt nie zmienia źródła. Hasło przechowujemy oddzielnie, poza eksportem danych; kopia całego dodatku HA może je obejmować.

**Sprawdź encje** wyszukuje pomiary i jednostki. **Importuj historię** przetwarza dni. Warto zacząć małym zakresem. Pasek podaje dni, godziny, dostępne optymalizatory i kwadranse z problemami — wykluczone kwadranse nie oznaczają odrzucenia tylu całych dni.

**Pomiń dni już zapisane** pozwala wznowić. Odznaczenie przelicza zakres ponownie, ale nie tworzy braków w źródle. Zatrzymanie kończy po zapisaniu bieżącego dnia.

AC pochodzi z falownika. Podział połaci to szacunek proporcji V1×I1 i V2×I2, nie niezależny pomiar AC. Długich luk nie zastępujemy zerem.

**Wykryte encje:** rola, ID, jednostka albo brak w bazie. Istnienie teraz w HA nie oznacza archiwizacji w InfluxDB, a usunięcie z HA nie kasuje archiwum InfluxDB.

Przy nakładaniu się pomiarów statystyki HA mają pierwszeństwo. Istotna rozbieżność oznacza wykluczenie z uczenia, nie uśrednianie sprzecznych danych. Ponowny odczyt nie tworzy wielu niezależnych obserwacji tego samego okresu.

**Zużycie domu z historii:** dolny percentyl poprawnych godzin jest propozycją rezerwy. To nie pomiar czystego czuwania. Dopiero przycisk ustawia rezerwę planowania; sam import jej nie nadpisuje.

**Archiwa prognoz dostawców:** odczyt rozpoznanych plików Solcast/Open-Meteo z HA. Bez potwierdzenia czasu wydania poszczególnych wartości są opisowe; szacunki po fakcie nie zwiększają rankingu ani licznika kalibracji.

**Kontrola dnia:** kwadransowa energia, kwalifikacja i przyczyna. Nocne zero modelowe jest oznaczone. Wyłączenie z uczenia nie usuwa pomiaru z widoku i nie zawsze oznacza awarię — możliwa luka danych.

<!-- tab:history -->
## 14. Historia i trendy

Wykres historii, produkcja miesięczna i profile godzinowe pokazują kompletność, sezonowość i zmiany instalacji. Nie są dodatkowym mnożnikiem prognozy.

Import HA pobiera przyrosty energii Wh/kWh, partiami po 30 dni. Wymagane prawidłowe statystyki licznika: zwykle device_class energy oraz state_class total/total_increasing. Dzienny reset może być poprawny, jeśli HA prawidłowo rejestruje przyrost. Moc W nie jest energią.

„0 dni — brak statystyk przyrostów” wymaga sprawdzenia właściwej statystyki w HA. Sama zmiana nazwy czy klasy dziś nie tworzy dawnych przyrostów.

Historia jest trwała po ponownym wejściu. Przy włączonym automatycznym uzupełnianiu odczytywany jest ostatni zakres. Dzisiejsze dane stają się użyteczne po zakończeniu okresów i udostępnieniu statystyk. Otwarcie zakładki nie oznacza nowego importu całych lat. Poprawne dane mogą zasilać Historyczny potencjał.

<!-- tab:storage -->
## 15. Pliki i retencja

Na wejściu automatycznie odczytujemy listę plików i rozmiary. „PV Lab — kod i dane” to suma plików kodu aplikacji oraz jej katalogu danych, w MiB (1 MiB = 1 048 576 bajtów). Osobno pokazujemy kod i dane, w tym rozmiar prywatnej konfiguracji. Nie jest to rozmiar całego kontenera, bazy HA, InfluxDB ani kopii HA. Rozmiary są buforowane przez 30 sekund. Przy pliku „Podejrzyj” pokazuje pierwsze 32 kB, a „Pobierz” zapisuje cały plik. Duże pliki są przesyłane strumieniowo. Klucz API Gemini, klucz parowania, hasło InfluxDB, katalogi i dowiązania nie są udostępniane do pobrania. Archiwum Energii nadal nie ma automatycznej retencji.

Brak nowej bazy. Dane to JSON i JSONL w `/data` dodatku; ta ścieżka nie musi być dostępna w File Editorze.

| Dane | Przeznaczenie / zachowanie |
| --- | --- |
| settings.json, model.json | Konfiguracja oraz wyuczone korekty, wagi i agregaty. |
| Próbki | Domyślnie 7 dni. |
| Prognozy i publikacje | Domyślnie 14 dni wersji. |
| Historia zmian | Domyślnie 90 dni. |
| influx-day-RRRR-MM-DD.json | Trwałe kompaktowe energie i jakość dni, bez surowej historii napięć. |
| influx-history.json, archiwa statystyk | Trwała historia zbiorcza. |
| grid-risk.json | Zagregowane ryzyko, nie pełen zapis woltów. |
| energy-forecast-archive.json | Prognozy do Energii, bez automatycznej retencji. |
| reports.json | Porównania agregowane godzinowo/dobowo/miesięcznie/rocznie. |
| batch-plan.json | Zachowana konfiguracja dawnego planera, nie nowa wspólna lista. |
| dashboard-plan.json | Najnowsze propozycje karty HA oraz stan jawnego zatwierdzenia; bez sterowania sprzętem. |
| appliance-live.json | Kompaktowy bieżący stan pracy urządzeń cyklicznych; bez surowej historii mocy. |
| unified-plan.json | Wspólna lista cykli, daty, bilans i terminy zakończenia urządzeń; trwałe ustawienia od 0.8.6. |
| panel-layout.json | Pozycje i orientacja paneli; wyłącznie prezentacja, trwały zapis. |
| appliance-profiles.json | Cykle i profile. |
| optimizer-settings/load/history.json | Ustawienia, oczyszczona baza i zapisane plany/oceny. Nazwy trzech osobnych plików zaczynają się od optimizer-. |

Surowe napięcia domyślnie nie są trwale przechowywane (0 godzin). Krótki bufor może być w pamięci. Wieloletnim źródłem pozostaje InfluxDB. Retencja próbek nie usuwa automatycznie wyuczonych agregatów.

Podgląd pliku ma limit pierwszych 32 000 bajtów. Nie jest pełnym pobraniem dużego pliku. Pełny stan pobierz przez **Eksportuj kopię danych** w Ustawieniach. Eksport nie zawiera klucza parowania i hasła InfluxDB, ale ujawnia dane o domu i urządzeniach — nie publikuj go w repozytorium.

Brak automatycznego kasowania prognozy Energii nie chroni przed usunięciem danych dodatku lub awarią nośnika. Rób kopie HA. Nie ma odtworzenia archiwum, którego nigdy nie zapisano.


### Bezstratna kompresja i kopie (0.8.5)

Przy pierwszym starcie dzienniki forecast-RRRR-MM-DD.jsonl i published-RRRR-MM-DD.jsonl są kompresowane algorytmem GZIP na miejscu. Przed atomową podmianą sprawdzamy, że rozpakowane bajty są identyczne z oryginałem. Wszystkie rekordy, czasy wydań, źródła, warianty i precyzja pozostają. Nowe rekordy są dopisywane jako kolejne człony GZIP; format obsługuje także wcześniejszy zwykły tekst. Nie tworzymy drugiej trwałej kopii każdego pliku. Podczas podmiany potrzebne jest chwilowe miejsce na jeden plik tymczasowy. Uszkodzenie nie jest maskowane: przy urwanym końcu zachowujemy uszkodzone dane jako .partial i odzyskujemy poprawne rekordy, a przy błędzie sumy kontrolnej odczyt zgłasza błąd.

Nazwy logiczne w /data pozostają takie same, ale zawartość tych dwóch rodzajów dzienników może być binarna GZIP. Przeglądarka plików pokazuje rzeczywisty rozmiar skompresowany i oznaczenie. „Podejrzyj” automatycznie rozpakowuje do czytelnego tekstu. „Pobierz GZIP” dodaje rozszerzenie .gz, a „Pobierz JSON” lub „Pobierz JSONL” pobiera rozpakowany tekst zgodny z rozszerzeniem logicznym pliku. Od 0.15.2 próbki oraz duże pliki stanu i importowane dni również mogą mieć zawartość GZIP; małe ustawienia i klucze zachowują format tekstowy. Lista objętych danych, sprawdzanie zgodności i eksport: rozdział 41. Starsza wersja aplikacji nie obsługuje nowego skompresowanego dziennika: przed powrotem trzeba rozpakować te dzienniki albo odtworzyć kopię dodatku HA.

Kompresja nie usuwa historii, ale nie wyłącza też ustawionej retencji. Wersje prognoz nadal mają skonfigurowany okres przechowywania, a archiwum prognozy Energii pozostaje trwałe. Nie zmieniamy liczby dni na potrzeby oszczędności miejsca. Informacja o oszczędności przy pierwszym starcie dotyczy skompresowanych dzienników; całość aplikacji obejmuje również inne dane.

„Pobierz mniejszą kopię JSON.gz” daje standardowy plik GZIP zawierający ten sam komplet danych co zwykły eksport JSON. Zwykły JSON jest nadal dostępny. Strumieniowy eksport kompresuje kolejne rekordy bez budowania jednego ogromnego tekstu całej kopii w pamięci. Schemat kopii pozostaje w wersji 2, dodano numer aplikacji appVersion. Tak jak wcześniej eksport zawiera zbiorczą historię, a pełna kopia dodatku HA obejmuje również indywidualne pliki dni i plik poświadczeń. Kopia JSON nie jest kopią całego Home Assistant ani InfluxDB.

<!-- tab:integration -->
## 16. Integracja HA i Energia

Aplikacja oblicza, integracja HACS udostępnia encje i platformę prognozy. Zakładka pokazuje adres, klucz i test. Klucz zachowaj w poufności. Test rozróżnia wykrycie platformy, załadowanie integracji, wybranie w Energii i liczbę godzin. Wykryta platforma z 0 godzin nie jest tym samym co brak platformy.

| Encje | Zastosowanie |
| --- | --- |
| Dziś, jutro, kolejne dni | Energia prognozy dostępnego horyzontu. |
| Pozostało dziś / w godzinie | Energia przyszłej części okresu. |
| Okna 1/2/3 godziny dziś/jutro | Energia, termin, status; część dodatkowych encji wymaga włączenia w HA. |
| Obliczenie i zmiana | Czas, kierunek i różnica. |
| Parametry planowania | Zapotrzebowanie, czas, rezerwa, profil — bez sterowania sprzętem. |
| Optymalizator | Status/koszt planu i terminy, koszty, statusy slotów zadań. |

Sloty odpowiadają kolejności aktywnych zadań. Sprawdź atrybut ID/nazwy przed automatyzacją, zwłaszcza po zmianie kolejności. Nie są automatycznym sterownikiem pralki.

W Energii pozostaw rzeczywisty licznik produkcji. W prognozie paneli słonecznych wybierz PV Lab — to prognoza **produkcji**, nie pogody. Po aktualizacji integracji może być potrzebny restart HA.

Przyszłe godziny są aktualizowane, zakończone zachowują wcześniej utrwaloną prognozę. Nie nadpisujemy ich nowym modelem i nie przycinamy automatycznie archiwum. Brak dawnych zapisów nie jest uzupełniany późniejszą produkcją.

Wersja w HACS pochodzi z wydania GitHub. Upload bez udanej publikacji wydania może pozostawić numer commitu zamiast numeru wersji. Odświeżenie HACS nie naprawi nieopublikowanego wydania.

<!-- tab:settings -->
## 17. Ustawienia

Sprawdź lokalizację, strefę, połacie, limit i jednostki. Nazwa falownika jest opisem; limit W działa w obliczeniach. Wp, pochylenie i azymut wpływają na model odniesienia. Encje V/A wspierają diagnostykę i podział AC.

Wyłączenie dostawcy w konfiguracji usuwa jego udział w obliczeniach i wspólnym rankingu. Ukrycie linii nie robi tego. Parametry jakości określają świeżość, pokrycie i dopuszczone statusy.

**Statystyki:** produkcja AC falownika to rzeczywista energia, nie moc W czy prognoza. PV1/PV2 podzielone proporcją DC oznacz jako oszacowanie AC, nie niezależne liczniki DC. Potwierdzenie semantyki nie naprawia szablonu i nie tworzy historii.

**Bilans domu:** „potwierdzone encje” oznacza prawidłowy zakres całego domu, jednostki i znak. „Liczniki narastające są już zbilansowane godzinowo” dotyczy samych wskazanych liczników importu/eksportu. Jeśli godzinowe saldo liczy osobna encja, a liczniki narastają na bieżąco, pozostaw tę opcję wyłączoną.

Urządzenia mają nazwę, encję mocy, opcjonalną energię i progi wykrywania. Ustawienia cen i bazy optymalizatora są odrębne od kalibracji PV. Ich zmiana nie wymaga jej kasowania. Przed większym importem/zmianą eksportuj kopię; zaawansowany JSON przechodzi walidację.

## 18. Obliczenia i częstotliwość

1. Przebiegi dostawców są sprowadzane do Wh kwadransa i łączone bez duplikowania połaci.
2. Punkt odniesienia dostaje limit falownika: 5500 W to 1375 Wh/kwadrans i 5,5 kWh/godzinę.
3. Kalibracja dostawcy zależy od horyzontu, a przy odpowiednich danych od sezonu i położenia Słońca; po niej ponownie limit.
4. Źródła są łączone średnią ważoną na podstawie wspólnych wcześniejszych ocen.
5. Świeża produkcja dostosowuje najbliższą prognozę, ze słabnącym wpływem.
6. Kwalifikowany potencjał ogranicza godzinowe zawyżenie zgodnie z wybranym trybem.
7. Ryzyko sieci odejmuje oczekiwaną stratę.
8. Końcowe kwadranse zasilają sumy, okna, planowanie i integrację.

Kalibracja korzysta ze stosunku skumulowanej energii rzeczywistej i prognozowanej z wygładzeniem 200 Wh. Mnożnik ograniczony do 0,25–1,75, wpływ narasta z liczbą obserwacji. Lokalny koszyk jest preferowany domyślnie od 20; wcześniej działa szerszy dostawca/horyzont z wolniejszym narastaniem. To nie znaczy, że wszystkie korekty są wyłączone do 20. próbki.

Waga zależy od błędu względnego po korekcie: odwrotność kwadratu błędu powiększonego o 0,15, ograniczona do 0,1–10 i normalizowana. Wspólne okresy zabezpieczają uczciwość porównania.

Korekta bieżąca wymaga ≥3 świeżych poprawnych próbek oraz wystarczającej prognozy. Stosunek pomiaru do prognozy jest ograniczony do 0,3–1,5, wpływ zanika w skali około godziny. Jedna chmura nie przepisuje całego jutra.

Domyślny odczyt HA co 60 sekund, dostawców co 15 minut. Sam dostawca może aktualizować rzadziej. Plan optymalizatora przeliczany podczas odczytów najwyżej co 5 minut lub po granicy okresu oraz ręcznie. Czas odczytu mocy i czas planu to różne informacje.

## 19. Diagnostyka i ocena efektu

| Objaw | Co sprawdzić |
| --- | --- |
| Moc domu — nocą | Czy encja istnieje, jednostkę, znak sieci, moc PV oraz świeżość/błąd HA. |
| Import bazy nic nie zmienia | Tryb stały/historyczny, postęp, godziny/kwadranse, brakujące urządzenia, minimalne dni i tabelę źródła kwadransów. |
| Lata domu, brak bazy | Historia energii wszystkich odejmowanych urządzeń. Cały dom to nie oczyszczona baza. |
| Ryzyko 0 | Dni i przestoje dopasowane do danej mocy/sezonu, nie licznik globalny. |
| Potencjał 0% | Kwalifikację, dni/lata, powtarzalność i pokrycie; narysowana linia nie dowodzi dopuszczenia korekty. |
| Brak rankingu | Wcześniejsze prognozy wszystkich aktywnych źródeł dla wspólnego horyzontu. |
| Brak wariantu przed historią | Rzeczywisty czas zapisu etapu, nie tylko datę produkcji. |
| Stary wygląd po uploadzie | Wersję dodatku, udane wydanie, ponowne otwarcie panelu i pamięć starej karty. |
| HTTP 502 /states | Połączenie/obciążenie HA i Supervisor. To błąd, nie nocne zero. |

Do diagnozy przekaż wersje, datę, zrzut właściwej karty, stan/jednostkę problematycznych encji i zakończenie importu. Pełna kopia zawiera znacznie więcej prywatnych danych niż raport; nie publikuj jej publicznie.

Dowodem poprawy jest mniejszy błąd na późniejszym porównywalnym pomiarze. Samo obniżenie prognozy nie dowodzi lepszej trafności. Oceniaj wspólny horyzont, liczbę okresów i więcej rodzajów pogody/sezonów.

## 20. Aktualność instrukcji

Źródło to pv_lab/DOCS.md. Z niego generowana jest instrukcja HTML w bocznym menu oraz plik do przekazania innej osobie. Home Assistant pokazuje ten sam dokument źródłowy w dokumentacji aplikacji.

Każde wydanie wymaga przeglądu zmienionych ekranów, obliczeń, ustawień, retencji i ograniczeń oraz aktualizacji wersji instrukcji. Kontrola publikacji sprawdza wersję, opis wszystkich zakładek i odciski plików programu. Zmiana kodu bez ponownego przygotowania dokumentacji blokuje wydanie.

Kontrola techniczna nie dowodzi merytorycznej kompletności. Zasady repozytorium wymagają przeczytania i poprawienia opisu przy każdej zmianie — samo podmienienie numeru nie wystarcza.

HTML działa bez internetu; można go wydrukować lub zapisać do PDF z przeglądarki. W razie różnic najpierw porównaj numer instrukcji i aplikacji.


Włączenie „Zużycie domu — baza” lub „Nadwyżka PV po odjęciu domu” działa również z widoku W: aplikacja automatycznie przełącza wykres na energię godzinową kWh i zapamiętuje tę jednostkę. Pola nie są blokowane w widoku mocy. Obie dodatkowe linie pozostają domyślnie wyłączone.


## Kontrola stabilności od wersji 0.8.2

Zapisy JSON są wykonywane kolejno, z kopią wartości z momentu zlecenia zapisu. Zmniejsza to ryzyko kolizji równoczesnych operacji. Migracja istniejącego cennika zachowuje własne stawki, daty i wybór depozytu; wartości domyślne dotyczą nowych konfiguracji. Puste tekstowe pomiary, w tym same spacje, nie oznaczają zera. Niepoprawne wartości mocy nie mogą tworzyć pozornej zmierzonej energii.

Ryzyko sieci sprawdza próg energii i zakończenie okresu przed odczytem wyniku z pamięci podręcznej. Słaby kwadrans poniżej 25 Wh nie przejmuje potrącenia z mocniejszego kwadransa tej samej godziny. Zasady identyfikowania przestoju, wymagane dni i maksymalna redukcja pozostają bez zmian. Wyniki cenowe nadal są symulacją przy podanych stawkach; aplikacja nie pobiera rachunku ani nie przewiduje automatycznie przyszłej RCEm.


## Odświeżanie, raporty i ocena limitu od wersji 0.8.2

„Odczytaj dane” wymusza świeży odczyt pomiarów i dostępnych prognoz z Home Assistant oraz ponowienie statystyk kWh. Omija interwał PV Lab; nie jest poleceniem zmiany harmonogramu dostawców chmurowych. Dodatkowy przycisk „Odśwież pomiary kWh” w raportach ponawia tylko statystyki energii. Równoległe żądania statystyk są łączone w jedno. Przycisk nie tworzy brakujących pomiarów.

Automatycznie sprawdzamy statystyki co 2 minuty, po pierwszym odczycie godziny pobierając tylko ostatnie 2 godziny; szersze uzupełnienie następuje raz na godzinę. Błąd nie blokuje ponowienia do kolejnej pełnej godziny. Linia pełnych pomiarów pokazuje zakończone godziny kWh; punkt 08:30 oznacza całe 08:00–09:00. Poprawne całkowanie mocy jest źródłem zastępczym, a brak danych pozostaje brakiem. Panel raportu pokazuje czas odczytu statystyk i ewentualny błąd.

„Prognoza a produkcja” ma wykres z wyborem dnia i źródeł. Przy poziomie dni/miesięcy/lat wykres pokazuje kompletne sumy, a niepełne pozostają w tabeli jako częściowe. Obok jest porównanie średniego błędu źródeł na tych samych godzinach. Liczba wygranych wierszy nie jest jedyną miarą trafności. „Historia i trendy” pokazuje także miesięczny przebieg energii z importu; są to sumy pełnych dni, kompletność nadal widać w tabelach.

Limit po normalizacji został wybrany po retrospektywnym porównaniu kilku wariantów na dostępnych wcześniej zapisanych prognozach. Przy wyznaczaniu profilu wykluczono późniejsze pomiary; nie odtwarzamy jednak dawnej dostępności i kwalifikacji wszystkich plików. Próba jest krótka i nie stanowi niezależnego testu przyszłych dni. Zmiana działa na nowe prognozy. Stare publikacje, raporty i godziny w Energii pozostają zapisami starej wersji i nie są poprawiane po fakcie.


## Zakresy godzin i bieżąca produkcja od wersji 0.8.2

Na godzinowych wykresach kWh oś pokazuje zakresy, np. **09–10**, **10–11**, zamiast czasu środka przedziału. Punkt nadal leży w środku godziny, lecz opis wskazuje cały zakres. Dotyczy to głównego wykresu, archiwum godzinowego, raportu godzinowego oraz porównania z panelem Energia. Osie W, kwartalne oraz podsumowania dobowe/miesięczne nie zmieniają jednostki. Przy jesiennej powtórce godziny dodajemy oznaczenie przesunięcia, aby odróżnić przedziały.

Na głównym wykresie bieżącego dnia trwająca godzina ma podświetlone tło i osobny pusty, przerywany niebieski znacznik. Nie jest połączony z linią pełnych pomiarów. Pod wykresem widnieje np. „10–11 · Wyprodukowano dotychczas: 0,720 kWh”, czas ostatniego odczytu oraz źródło. Włącza i wyłącza go istniejąca opcja **Pomiar**; widok W zachowuje bieżącą moc.

Wartość oznacza wyłącznie zmierzoną energię od początku godziny do ostatniego poprawnego odczytu. Pierwszeństwo ma różnica narastającego licznika AC, następnie licznika dziennego. Początek może być interpolowany między bliskimi odczytami — wtedy jest to opisane w źródle. Reset albo nieprawdopodobny przyrost wyklucza ten licznik z obliczenia. Nie dopisujemy prognozowanej energii do części już zmierzonej i nie przeliczamy wyniku na całą godzinę.

Jeżeli brak odpowiednich liczników, używamy całki z mocy AC, tylko przy co najmniej 95% pokrycia minionego okresu; źródło pokazuje pokrycie. Nie uzupełniamy luk ani czasu po ostatnim odczycie prognozą. Brak świeżych danych daje komunikat i brak znacznika, a nie 0 kWh. Zmierzone 0 pozostaje poprawnym zerem. O pełnej godzinie poprzednia wartość częściowa znika, a zakończony przedział pojawia się na linii po otrzymaniu jego pełnego pomiaru. Archiwum i raporty zachowują pełne godziny; częściowego wyniku nie zapisujemy jako prognozy lub pełnej produkcji. Zmiana dotyczy prezentacji i pomiaru bieżącego, nie algorytmu prognozy, rozliczeń ani kalibracji.

## Aktualizacja 0.8.5 — rozdzielenie wpływu korekt

Raport zapisuje dodatkowy wariant without_tomorrow. Karta „Czy korekta na jutro poprawia wynik?” porównuje go z końcowym PV Lab dopiero po zakończeniu godzin. Brak wcześniejszego wariantu nie jest rekonstruowany dzisiejszym modelem. Aby nie przypisywać tej zmiany historii lub napięciu, ocena historii korzysta z wariantu sprzed korekty na jutro, jeśli jest dostępny, a wspólna ocena ryzyka sieci kończy się przed nią. Historyczne oceny i prognozy pozostają zapisami swoich wydań.


## Naprawa niekompletnej aktualizacji

ERR_MODULE_NOT_FOUND z nazwą schedule-alternatives.mjs oznacza brak wymaganego pliku kodu, a nie uszkodzenie historii. Porównaj katalog repozytorium z pełnym wydaniem tej samej wersji i uzupełnij brakujący plik z zachowaniem podkatalogów. Pakiet przyrostowy 0.8.14 zawiera tylko zmiany względem 0.8.13; nie zastępuje pełnej instalacji starszego, niekompletnego wydania. Odśwież repozytorium aplikacji i wykonaj aktualizację, która przebuduje obraz. Sam restart starego obrazu nie doda brakujących plików. Nie odinstalowuj aplikacji i nie kasuj /data. Historia, modele, ceny i profile pozostają bez zmian; ponowny import nie jest potrzebny. Przed wydaniem kontrolujemy lokalne importy w src i public oraz uruchamiamy testy. To kontrola kodu, nie zmiana obliczeń ani retencji.

Rejestracja pliku karty HA następuje przed pierwszym odczytem aplikacji. Niedostępna aplikacja nie blokuje już udostępnienia /pv_lab_frontend/pv-lab-plan-card.js. Planowanie wymaga jednak działającej i sparowanej aplikacji. Po aktualizacji HACS uruchom ponownie HA. Gdy adres pliku nadal zwraca 404, sprawdź obecność pliku /config/custom_components/pv_lab/www/pv-lab-plan-card.js i log uruchomienia integracji PV Lab. Sama instalacja HACS bez skonfigurowanej integracji PV Lab nie rejestruje pliku.

Na karcie pod ceną znajduje się cienki pasek udziałów energii: zielony PV i bilans, pomarańczowy Do dokupienia. Procent zakupu = dodatkowa energia do dokupienia po bilansowaniu / suma energii cykli, ograniczony do 0–100%; zielony jest dopełnieniem. To udział po rozliczeniu okresów, a nie fizyczny pobór w każdej minucie. Baza domu i trwające cykle są już uwzględnione przed nowymi cyklami. Przy brakującej energii lub niepoprawnym wyniku pasek jest pomijany, nie pokazuje fikcyjnego 100% PV. Gdy miniona część bieżącego okresu miała saldo importu, dodatkowy zakup może być większy niż energia cykli; udział jest wtedy ograniczony do 100%, a wyliczony koszt nie jest obcinany. Procenty zaokrąglamy do pełnych liczb.

### Minimalistyczny układ karty (0.8.14)

Usunięto opisową ramkę Stan: propozycje. Numer planu, kwota, przycisk ? i Zatwierdź są w jednym nagłówku. Po zatwierdzeniu przy wybranym planie widać Zatwierdzony i zielone obramowanie; nad listą pojawia się Anuluj zatwierdzony plan. Ewentualne błędy i przyczyny wycofania pozostają czytelne, nie są ukrywane. Nazwa cyklu i jego przedział czasowy są w jednym wierszu, z datą oraz godziną początku i końca; długie nazwy są skracane wizualnie z pełną nazwą w opisie. Cienki zielono-pomarańczowy pasek udziałów energii pozostaje bez zmian. Przycisk ? otwiera szczegóły danego planu: zakup kWh, zapas PV, wariant kosztu przy innej pogodzie, czas obliczenia i źródła profili. Przycisk działa na telefonie bez najeżdżania kursorem. Rozwinięcie jest lokalnym stanem widoku, nie zapisuje nowej historii. Zmiana liczby cykli lub dni blokuje zatwierdzenie starych wyników do ponownego przeliczenia. Samo rozwinięcie szczegółów nie steruje gniazdkami; od 0.9.4 nowe zatwierdzenie na aktualnej karcie uzbraja wykonanie. Zmiana doboru alternatyw nie zmienia zasad energii, taryfy, reguły dopłaty 5 gr, danych historycznych ani retencji.

### Dobór słonecznych propozycji i wariant bez PV (0.8.14)

Pokrycie = suma energii nowych cykli minus dodatkowy zakup po bilansowaniu, z tolerancją liczbową 0,000001 kWh. Dlatego nie chodzi o fizyczny brak poboru z sieci w każdej minucie. Baza i pracujące już urządzenia są uwzględnione przed nowymi cyklami. Bardzo mały dodatni udział poniżej 1% pokazujemy na pasku do dwóch miejsc po przecinku, zamiast zaokrąglać go do 0%; pozostałe udziały pozostają całkowite.

Dla pojedynczego urządzenia analizujemy wszystkie dopuszczalne starty co 15 minut. Dla kilku cykli nadal używamy ograniczonego przeszukiwania różnych kolejności i poprawek; najtańszy znaleziony nie oznacza udowodnionego minimum wszystkich kombinacji. Karta szuka propozycji ze słońcem w pełnej puli znalezionych planów obu celów, a pełny widok aplikacji zachowuje do dziesięciu zróżnicowanych propozycji i oba porównania. Nie usuwamy zapisanych raportów ani wariantów historycznych. Zatwierdzanie wskazuje stabilny identyfikator konkretnej propozycji z puli karty, żeby po filtrowaniu nie zapisać przypadkiem planu o tym samym numerze w pełnej tabeli. Zapis porównania i blokady sprzętu pozostają bez zmian; wykonanie zatwierdzeń na karcie opisuje sekcja 0.9.4. Nie zapisujemy pełnej surowej puli kandydatów na dysku; stan karty zawiera maksymalnie trzy propozycje, a przy całkowitym zakupie jedną.

Wśród pełnych kandydatów z PV/bilansem karta przechodzi po rankingu kosztu i zapasu, wybierając kolejne wyraźnie różne plany (jak dotąd co najmniej 30 minut zmiany lub inna kolejność sprzętu). Nie wymusza skrajnie wczesnego lub późnego wariantu wyłącznie dla różnorodności. Pełny widok aplikacji nadal pokazuje szersze porównanie alternatyw.

### Jedna rekomendacja i rozwijane alternatywy (0.8.14)

Karta domyślnie pokazuje jeden polecany plan. Strzałka Pozostałe plany rozwija pozostałe przygotowane propozycje, a Ukryj je zwija. Zielona strzałka oznacza, że wszystkie ukryte plany mają zerowy zakup po bilansowaniu (tolerancja 0,000001 kWh). Pomarańczowa oznacza, że co najmniej jeden ukryty plan wymaga dokupienia energii. Kolor dotyczy całej ukrytej grupy, nie planu widocznego. Podpowiedź i opis dostępności wyjaśniają znaczenie koloru; przy brakującym pomiarze nie deklarujemy pełnego PV i używamy szarego oznaczenia. Przy jednej propozycji nie ma strzałki. Nowe przeliczenie ponownie zwija listę. Jeśli zatwierdzono inny plan, po zwinięciu widoczny pozostaje zatwierdzony, a pozostałe są pod strzałką. Jest to wyłącznie lokalny stan widoku — nie zapisuje kolejnej historii i nie zmienia obliczeń. Bardzo małe udziały zakupu oraz PV poniżej 1% pokazujemy do dwóch miejsc po przecinku, zamiast mylącego 100%/0%.

### Start taniej strefy i godzina szczytu PV (0.8.14)

Pod główną listą Proponowane harmonogramy jest tabela dodatkowych porównań. Dla zakresu obejmującego obecną chwilę dodajemy także jeden wariant „Teraz”. Dla każdej doby wybranego zakresu wyliczamy dwa warianty całej kombinacji urządzeń: start w dziennej taniej strefie i start na początku godziny o największej prognozowanej energii PV Lab. Domyślna taryfa daje 13:00 zimą i 15:00 latem, ale używamy zapisanych okien i miesięcy letnich, a nie stałych godzin w kodzie. Jako dzienne wybieramy najwcześniejsze skonfigurowane okno zaczynające się między 06:00 a 18:00. Brak takiego okna jest opisany; nie wymyślamy stawki. W dzień całkowicie objęty tanią strefą, np. weekend G12w, przy porównaniu widnieje informacja, że o tej godzinie nie występuje dodatkowa obniżka ceny. Godziny są w strefie instalacji, z uwzględnieniem czasu letniego.

Szczyt to pełna godzina z największą sumą czterech kwadransów aktualnej prognozy końcowej PV Lab, a nie chwilowa maksymalna moc ani nadwyżka po domu. Przy remisie wybieramy wcześniejszą godzinę. Brak pełnej godzinowej prognozy z dodatnią energią jest oznaczony brakiem danych. Jeśli szczyt wybranego dnia już minął lub jest przed własnym początkiem zakresu, nie przesuwamy go na drugą najlepszą godzinę. Status wyjaśnia, dlaczego start nie jest dostępny.

Dla kilku urządzeń co najmniej jeden cykl musi rozpocząć się dokładnie w wskazanej godzinie. Pozostałe rozpoczynają się najwcześniej wtedy, gdy pozwalają ograniczenia; ten sam sprzęt działa kolejno. Próby różnych pierwszych urządzeń uwzględniają zajętość, terminy zakończenia, dozwolone godziny, prognozę, bazę domu, ceny i limit poboru. Nie uruchamiamy dwóch prań równocześnie. Jeśli nie mieści się pełna kombinacja, tabela podaje powód i nie umożliwia zapisania niepełnego wariantu.

Koszt porównania dotyczy całego planu i jest liczony tym samym mechanizmem bilansowania oraz taryf co rekomendacja. Dopuszczalne pełne porównania trafiają też do puli poszukiwania rekomendacji; nie wypierają automatycznie najlepszego planu. Jeżeli identyczny harmonogram już jest na głównej liście, tabela wskazuje numer planu zamiast udawać nową alternatywę. Pokaż ten plan otwiera jego cykle, koszt i wykres; można zapisać go do późniejszej weryfikacji. Zapis jest świadomą czynnością, a nie sterowaniem sprzętem. Obliczanie porównań nie zapisuje surowych kandydatów na dysku i nie zmienia prognozy PV, taryfy ani dotychczasowej historii.


## Wygląd karty — opcje YAML

Widok kompaktowy jest domyślny. Istniejąca karta po aktualizacji nie wymaga zmiany YAML. Wariant pełny przywraca większe odstępy i opisy.

```yaml
type: custom:pv-lab-plan-card
layout: compact
title: Moje urządzenia
show_header: true
max_plans: 3
show_energy_bar: true
show_pv_surplus: true
show_details: true
show_program_variants: true
show_program_in_device: true
default_cycles: {zmywarka: 0, pralka: 0}
program_variants_style: select
show_program_duration: true
show_program_energy: true
program_variants_position: details
```

| Opcja | Domyślnie | Działanie |
| --- | --- | --- |
| `layout` | `compact` | `compact`: mniejsze odstępy, Dziś/Jutro/Zaplanuj w jednym wierszu, bez opisu i powtórzenia wyboru. `full`: dotychczasowy obszerniejszy układ. |
| `title` | `Zaplanuj uruchomienie` | Dowolna nazwa. `title: ""` ukrywa nagłówek. |
| `show_header` | `true` | `false` ukrywa nagłówek, zachowując wpisaną nazwę w konfiguracji. |
| `max_plans` | `3` | Liczba głównych propozycji na karcie: 1, 2 lub 3, przed usunięciem duplikatów. Nazwane porównania są dodatkowe. Domyślnie widoczny jest jeden, pozostałe rozwija strzałka. |
| `show_energy_bar` | `true` | `false` ukrywa pasek, procenty i towarzyszący im zapas PV. |
| `show_pv_surplus` | `true` | Pokazuje Zapas PV w kWh między procentami. `false` ukrywa tę wartość bez zmiany wyboru planu. |
| `show_details` | `true` | `false` ukrywa przycisk `?` oraz szczegóły. Zatwierdzenie pozostaje dostępne. |
| `entry_id` | automatycznie | Identyfikator integracji przy kilku instalacjach; dotychczasowe działanie pozostaje. |

Najmniejsza karta: `show_header: false`, `max_plans: 1`, `show_details: false`. Wersja pełna: `layout: full`. Zachęcamy do pozostawienia paska energii — szybko pokazuje zakup z sieci. Wszystkie te parametry zmieniają tylko wygląd, nigdy model, taryfę, liczbę cykli ani ranking. Zatwierdzony plan pozostaje widoczny także wtedy, gdy po zmniejszeniu `max_plans` znalazłby się poza zakresem. Pełne alternatywy nadal są w aplikacji.

W kompaktowej karcie przyciski `?` i zatwierdzenia są mniejsze, a przycisk pozostałych planów jest blisko rekomendacji, po prawej. Urządzenia nadal wybierasz dotykiem 0 → 1 → 2 → 3 → 0, z zielonym zaznaczeniem i małą liczbą przy wybranym sprzęcie.

<!-- tab:ai -->
## Analiza AI — opcjonalne testy Gemini

Moduł znajduje się w menu „Analiza AI”. Domyślnie jest wyłączony. W demonstracji nie odczytuje prawdziwych ustawień ani raportów AI; najpierw wróć do danych rzeczywistych. Nie wymaga nowej integracji HA. Prognozy, korekty, bilansowanie i planowanie nadal działają lokalnie według dotychczasowych reguł. AI jest doradcą opisującym przygotowane liczby; nie steruje urządzeniami, nie zmienia ustawień i nie staje się dodatkowym dostawcą prognozy.

1. Otwórz „Analiza AI”. Klucz z Google AI Studio wpisz w pole hasła, wybierz model, włącz ręczne analizy i zapisz. Puste pole klucza przy kolejnym zapisie zachowuje poprzedni. „Usuń zapisany klucz” wyłącza moduł i czyści klucz, pozostawiając raporty.
2. Wybierz temat: trafność prognozy, planowanie urządzeń lub jakość danych. „Przygotuj podgląd danych” wykonuje wyłącznie lokalne obliczenia, także przy wyłączonym AI. Sam zapis konfiguracji również niczego nie wysyła.
3. Przejrzyj dokładny JSON. Podgląd jest ważny 10 minut; zmiana ustawień AI lub restart wymaga przygotowania go ponownie.
4. Dopiero „Wyślij do Gemini i przeanalizuj” wysyła widoczny zestaw do Google. Zablokowano równoległe analizy i automatyczne ponawianie. Nie ma zadań cyklicznych AI.
5. Raport odczytasz poniżej, wraz z czasem, modelem i danymi, na których powstał. Zachowujemy 10 ostatnich raportów; starsze raporty AI są zastępowane. Historia produkcji i prognoz pozostaje bez zmian.

**Dane i obliczenia:** podgląd zawiera do 8 sum dobowych aktualnego oczekiwanego wyniku (dziś: pomiar + pozostała prognoza), osobno energię pozostałą i do 48 najnowszych zakończonych wierszy ocen z ostatnich 7 dni. To prognozy wcześniej zapisane w raporcie, nie dzisiejsze przeliczenie przeszłości. Oceny bieżącej i jutrzejszej prognozy liczymy oddzielnie, na wspólnych kompletnych godzinach dostępnych źródeł. MAE to średni błąd bezwzględny w kWh; błąd ostrożności waży zawyżenie 100%, niedoszacowanie 50%; bias to średnia (prognoza − pomiar). Nie ma danych = brak oceny, nie 0. W temacie planowania dołączamy do 3 planów kosztowych: wspólny koszt, zakup, zapas i anonimowe cykle wraz z czasami. Brak planu pozostaje brakiem. Podgląd nie zawiera kluczy, identyfikatorów encji, numerów paneli, lokalizacji, adresów HA ani pełnych historii. Liczby mają kWh/PLN, czasy Unix ms oraz strefę czasową. Moduł nie pobiera historii ponownie z HA ani InfluxDB.

**Parametry:** domyślny model `gemini-3.5-flash-lite` można zmienić na identyfikator Gemini dostępny w swoim projekcie. Domyślny lokalny limit to 5 prób dziennie (zakres 1–20, dzień Europe/Warsaw). Próba wysłana do usługi zużywa limit także przy błędzie. Limit jest trwały po restarcie, ale nie zastępuje limitu wydatków Google. Oczekiwanie trwa maksymalnie 45 sekund; odpowiedź tekstowa ma lokalny limit 12 000 znaków. Niepełna odpowiedź jest zgłaszana jako błąd. Model nie dostaje narzędzi ani możliwości uruchamiania poleceń. Tekst raportu jest wyświetlany jako tekst, bez wykonywania HTML.

**Koszty i prywatność:** potrzebny jest własny klucz projektu Google. Dostępność, bezpłatne limity, rozliczenia i warunki zależą od projektu, kraju i modelu — PV Lab nie gwarantuje bezpłatności. Linki do aktualnych [cen](https://ai.google.dev/gemini-api/docs/pricing), [limitów](https://ai.google.dev/gemini-api/docs/rate-limits) i [warunków](https://ai.google.dev/gemini-api/terms) są dostępne w module. Interactions API wysyła `store: false`; dotyczy to przechowywania interakcji w tym API, nie oznacza gwarancji braku wszelkich logów lub innego przetwarzania przez Google.

**Pliki:** `ai-private.json` zawiera ustawienia i klucz wyłącznie po stronie serwera; jest wyłączony z przeglądarki plików, podglądu, pobierania oraz eksportu JSON/GZIP. Klucz nie wraca do formularza. `ai-usage.json` przechowuje licznik prób, `ai-reports.json` ostatnie 10 raportów i ich wejścia. Eksport PV Lab zawiera publiczny stan AI i raporty, bez klucza. Pełna kopia dodatku w Home Assistant obejmuje katalog `/data`, więc może zawierać także prywatny plik klucza — taką kopię należy chronić. Uszkodzona opcjonalna konfiguracja AI wyłącza moduł z komunikatem, nie zatrzymuje prognoz PV i nie kasuje plików.

Odpowiedzi AI są opisem i hipotezami, nie dowodem przyczyny ani gwarancją oszczędności. Rzeczywistą poprawę prognozy należy nadal potwierdzać zapisanymi prognozami i późniejszymi pomiarami.

Od wersji 0.8.15 przyciski Dziś/Jutro mają neutralne tło; zaznaczony dzień wyróżnia delikatne niebieskie podświetlenie i niebieskie obramowanie. Zaplanuj zachowuje pełne wypełnienie kolorem akcji motywu Home Assistant. Dzięki temu wybór zakresu jest wizualnie oddzielony od uruchomienia obliczeń. Dotyczy obu układów oraz jasnych i ciemnych motywów. Nie zmienia to wybranych dni, rankingu, obliczeń ani przechowywanych danych.


## Domyślny wybór i kolejność urządzeń — 0.8.16

Zmywarka jest pierwsza, pralka druga, a pozostałe urządzenia dalej, z zachowaniem ich wzajemnej kolejności. Dotyczy kart urządzeń, profili, konfiguracji oraz karty dashboardu. Harmonogram wykonania nadal pokazuje czas pracy; przy jednoczesnym starcie pierwsza jest zmywarka. Kolejność wyświetlania nie jest priorytetem obliczeń i nie zmienia blokady kolejnych cykli tego samego sprzętu.

W aplikacji domyślny wybór to zmywarka ×1 i pralka ×0; karta ma oba liczniki 0, chyba że ustawisz default_cycles w YAML. System sprawdza dopuszczalne starty dzisiaj, korzystając z tego samego profilu programu, ograniczeń, bazy domu, stanu pracy i bilansowania co planer. Nawet częściowy udział PV lub dostępnego bilansu pozostawia dziś. Gdy wszystkie poprawne dzisiejsze okna wymagają zakupu całej energii, automatycznie wybiera jutro. Tak samo, jeśli cykl nie zmieści się już przed końcem doby. Nie wybieramy jutra tylko dlatego, że jutro jest taniej. Przy brakujących dziennych prognozach zostawiamy dziś i podajemy powód — brak nie oznacza zerowej produkcji. Jutro to tylko proponowany zakres, nie obietnica dostępności PV ani kompletnej prognozy.

Profile, warianty, encje, terminy zakończenia oraz zapisane ustawienia nie są kasowane. Domyślny wybór jest propozycją formularza, nie automatycznym zapisem ustawień ani zatwierdzeniem harmonogramu. Zmienione liczby cykli i dni pozostają w bieżącej sesji, a po zapisaniu formularza obowiązują zapisane wybory. Na karcie zatwierdzony plan ma pierwszeństwo i nie jest zastępowany domyślną zmywarką. Wybór możesz dowolnie zmienić przed przeliczeniem. Nowa sesja aplikacji proponuje jeden cykl zmywarki; karta stosuje default_cycles. Zasada dziś/jutro jest obliczana na serwerze raz i udostępniana obu widokom.

## Szybkość planowania — 0.8.16

Przygotowane statystyki wieloletniego zużycia domu są buforowane w pamięci zamiast ponownie przeglądać wszystkie godziny przy każdym przeliczeniu. Bufor dotyczy wyłącznie zagregowanych statystyk; świeży pomiar domu, wiek danych i bieżący czas nadal są uwzględniane na nowo. Import, zmiana danych lub źródeł, strefy oraz nadejście przyszłej próbki unieważniają bufor. Restart przygotowuje go ponownie. Historia na dysku i jej retencja nie zmieniają się.

W obrębie jednego obliczenia ponownie wykorzystujemy oceny tych samych startów przy identycznych rezerwacjach, najwyżej 32 zestawy. Identyczne kolejności urządzeń są sprawdzane raz. Dla jednego cyklu nadal sprawdzamy wszystkie dopuszczalne starty co 15 minut, bez powtarzania wielourządzeniowych przejść. Pozostają dwie analizy, scenariusze pogodowe, porównania taniej taryfy/szczytu PV i dotychczasowa liczba alternatyw. Nie zmniejszono dokładności ani zakresu poszukiwania.

Karta może wykorzystać wspólny odczyt HA młodszy niż 10 sekund. Starszy odczyt jest pobierany ponownie; krótka historia urządzeń jest odświeżana według dotychczasowych warunków świeżości, zamiast wymuszania jej przy każdym kliknięciu. Ręczne „Odczytaj dane i przelicz” zachowuje wymuszenie odczytu. Zmiana bieżącego pomiaru lub stanu urządzenia unieważnia wynik planu. Pierwsze obliczenie po starcie/importowaniu dużej historii może trwać dłużej; problem z HA lub siecią nadal może wydłużyć oczekiwanie.


## Włączanie urządzeń i automatyczna aktualizacja planu — 0.9.4

**Co zmieniło się względem 0.8:** od tej wersji nowe zatwierdzenie na aktualnej karcie HA oznacza zgodę na wysłanie poleceń włączenia switchy. Samo „Zaplanuj”, zapis wariantu w aplikacji do porównania i potwierdzenie wykonania w archiwum nadal nie sterują urządzeniami. Wcześniejsze zatwierdzenia bez sekcji wykonania nie są automatycznie uzbrajane. Stara karta z pamięci podręcznej dostaje komunikat o konieczności odświeżenia, zanim będzie mogła uzbroić sterowanie.

### Konfiguracja switchy

Wejdź w **Ustawienia → Urządzenia — profile i sterowanie → Zmywarka / Pralka**. Pole „Switch do włączenia o zaplanowanej godzinie” przyjmuje wyłącznie encję `switch.*`; puste pole wyłącza możliwość uzbrojenia danego urządzenia. Domyślnie:

| Urządzenie | Switch |
| --- | --- |
| Zmywarka | `switch.gniazdkopomiarzmywarka` |
| Pralka | `switch.gniazdkopomiarpralka` |

Można podać inne encje. Nie wolno przypisać tego samego switcha dwóm urządzeniom. Przed zmianą mapowania anuluj aktywny plan; zatwierdzenie zapamiętuje konkretny switch, więc zmiana ustawień nie może po cichu przekierować istniejącego polecenia. Wykrywanie pracy korzysta z encji mocy. Świeży stan switcha `off` potwierdza bezczynność także przy brakującej lub starej mocy urządzenia; switch `on` nie jest dowodem pracy programu.

### Trzy tryby przy zatwierdzaniu

Kolorowa ikona kłódki obok `?` i „Zatwierdź” przełącza kolejno:

| Kolor / tryb | Reguła |
| --- | --- |
| Czerwony, zamknięta kłódka — **Stałe godziny** | Domyślny. Nie zmieniamy godzin zatwierdzonych cykli. |
| Niebieski — **Elastyczny, bez późniejszego końca** | Jak elastyczny, ale koniec ostatniego cyklu każdego urządzenia nie może przekroczyć jego końca z pierwotnie zatwierdzonego planu. |
| Zielony, otwarta kłódka — **Elastyczny** | Co 30 minut sprawdzamy lepsze terminy przyszłych cykli w pierwotnie wybranym, bezwzględnym zakresie dat i z zachowaniem ograniczeń. |

Po lewej od ikony widać „Koniec o HH:MM” (czerwona), „Koniec przed HH:MM” (niebieska) albo „Koniec elastyczny” (zielona). Niebieski dopuszcza zakończenie wcześniej, także po wybraniu planu alternatywnego; granica oznacza najpóźniejszy dopuszczalny koniec, włącznie z podaną godziną. Każde urządzenie zachowuje własną pierwotną granicę. Opis jest też dostępny po wskazaniu/fokusie i jako etykieta dostępności. Tryb można zmienić także po uzbrojeniu planu. Kliknięcie ikony w Auto przełącza partię na wskazany tryb ręcznie zatwierdzonego planu; nie dodaje cykli. Zmiana trybu sama nie przesuwa żadnego terminu — pierwsza kontrola przypada po 30 minutach.

### Sprawdzanie lepszego terminu

Kontrola działa w integracji HA także po zamknięciu karty. Do PV Lab trafia żądanie oceny co 30 minut, sprawdzane przez niezależny minutowy zegar. Porównujemy pozostawienie pierwotnych przyszłych terminów z nowymi wariantami, **oba na tej samej aktualnej prognozie, bazie domu i cenach**. Od 0.10.2 zmiana wymaga 15 gr i 15% oszczędności, poprawy oceny kosztu z ryzykiem oraz potwierdzenia w dwóch kontrolach co 30 minut. Nie przesuwamy już terminu tylko dla 5 gr albo samego zapasu PV. Szczegóły i historię opisuje sekcja „Ostrożniejsze Auto i historia decyzji — 0.10.2”.

Nie zmieniamy liczby cykli, programu ani horyzontu. Profil i ograniczenia zatwierdzenia są zapamiętane. Przyszłe starty są nadal sprawdzane co 15 minut z 5-minutowym przebiegiem cyklu i wybranym bilansowaniem. Cykle jednego sprzętu nie mogą się nakładać. Wysłane/rozpoczęte cykle nie są ponownie planowane; ich zapamiętany czas zakończenia oraz bieżąca obserwacja pracy blokują wcześniejszy kolejny start. Start w ostatnich 15 minutach jest zamrożony. Niepełne dane lub nieudane połączenie oznaczają zachowanie dotychczasowych godzin, a nie fikcyjną oszczędność. Po częściowym wykonaniu korzyść liczymy dla pozostałych cykli; wyświetlana wycena całego planu zachowuje zapamiętane szacunki wcześniejszych cykli, więc nie jest rachunkiem za faktycznie zużytą energię.

W aplikacji „Planowanie zużycia” → „Wykonanie w Home Assistant” widać ostatni zatwierdzony harmonogram (start i koniec każdego cyklu), jego status i tryb, również dla Auto. Ostatnia kontrola pokazuje czas, koszt zachowania dotychczasowych godzin i koszt najlepszego znalezionego wariantu na tych samych aktualnych danych. Kontrola bez zmiany jest również widoczna; przy braku danych wartości pozostają puste. Karta pokazuje ostatnią kontrolę i zmianę, np. „12:15 → 11:15 · taniej o 0,18 zł”. Podgląd wykonania jest też w aplikacji, w Planowaniu zużycia. Przeliczenie nie gwarantuje globalnie najlepszego spośród wszystkich kombinacji — korzysta z dotychczasowego silnika planowania, bez AI.

### Auto

Kliknięcie **Auto** rozpoczyna trwałe odliczanie **10 minut**. Możesz przygotować urządzenia i wyłączyć ich switche; nie muszą być wyłączone przy kliknięciu. Karta wyróżnia Auto znakiem ✓ i kolorem, pokazuje komunikat oraz godzinę sprawdzenia. Dopiero po 10 minutach integracja HA prosi aplikację o świeży odczyt. Dla każdego switcha ze stanem dokładnie `off` wybieramy jeden cykl i zatwierdzamy wspólny pełny plan w trybie elastycznym. Obowiązuje zakres dat wybrany przy włączeniu Auto, bez przesuwania doby po północy. Urządzenia `on`, brakujące i `unavailable` nie są dodawane. Jeżeli żaden switch nie jest wyłączony albo nie ma pełnego planu, Auto nie uzbraja poleceń. Zachowujemy wybrane w aplikacji programy i terminy zakończenia. Jeśli istnieje aktywny plan, najpierw go anuluj.

**Auto jednorazowe obejmuje jedną partię**, najwyżej po jednym cyklu zmywarki i pralki. Co pół godziny sprawdza lepszą godzinę jej pozostałych uruchomień. Nie dopisuje bez końca kolejnych prań ani nie rozpoczyna nowej partii po ponownym wyłączeniu gniazdka. Po wysłaniu wszystkich poleceń Auto jednorazowe czeka na potwierdzone zakończenie cykli; dopiero wtedy wraca do stanu początkowego. Kolejne kliknięcie aktywnego Auto anuluje odliczanie lub przyszłe uruchomienia tej partii; nigdy nie wyłącza już pracujących urządzeń. Dla kolejnej partii włącz Auto ponownie.

Odliczanie przechowujemy również w HA. Po restarcie czekamy do zapisanego czasu, a przy braku połączenia po upływie 10 minut ponawiamy próbę najwyżej raz na minutę. Brak wyłączonych switchy lub pełnego planu kończy tę próbę Auto z opisem przyczyny. Anulowanie blokuje również spóźnioną odpowiedź z planem.

### Wykonanie poleceń i przerwy w działaniu

Integracja HA zapisuje uzbrojony plan lokalnie i ustawia zegar na konkretny czas UTC. Dla **każdego cyklu**, również kolejnego prania, wywołuje wyłącznie `switch.turn_on` z zapamiętanym `entity_id`. Polecenie jest wysyłane także wtedy, gdy switch już ma stan `on`. Nie wykonujemy `turn_off`, impulsu wyłącz/włącz ani innych usług. Urządzenie musi być przygotowane do startu po podaniu zasilania — samo włączenie już włączonego gniazdka nie daje ponownego impulsu i nie gwarantuje rozpoczęcia programu.

Normalny restart HA odtwarza przyszłe polecenia. Niedostępna aplikacja PV Lab nie zatrzymuje lokalnego wykonania już zapisanego planu, ale uniemożliwia znalezienie lepszych terminów. Jeśli HA nie działał o godzinie startu, dopuszczamy najwyżej 2 minuty opóźnienia; później oznaczamy polecenie jako pominięte. Brak lub niedostępność switcha oznacza błąd, nie wysłanie do innej encji. Anulowanie na karcie rozbraja lokalny plan także przy chwilowym braku połączenia z aplikacją; potwierdzenie anulowania zostanie przekazane po powrocie połączenia. Wyłączenie lub usunięcie integracji zatrzymuje jej zegary.

Przed wysłaniem zapisujemy zamiar wykonania. Normalny restart i powtarzane odczyty nie wysyłają drugi raz tej samej komendy. Nie można zagwarantować jednocześnie dostarczenia i dokładnie jednego wykonania przy awarii między zapisem a wywołaniem usługi: taki przerwany lub niepewny przypadek oznaczamy „niepewny” i **nie ponawiamy automatycznie**. „Wysłano polecenie” potwierdza wywołanie usługi HA, nie pracę programu ani sprzętowe potwierdzenie gniazdka. Faktyczną pracę oceniają istniejące czujniki mocy.

### Dane i retencja wykonania

`/data/dashboard-plan.json` przechowuje bieżący plan, tryb, zamrożone profile, pierwotny zakres, statusy cykli, ostatnią kontrolę kosztów, odliczanie Auto, kompaktowy wykres ostatniego zatwierdzenia lub kontroli i do 20 ostatnich zmian. Zapis wykresu jest zastępowany przy kontroli; nie tworzymy osobnego pliku na każdy odczyt. Dzienniki `/data/execution-RRRR-MM-DD.jsonl` zachowują zdarzenia zatwierdzeń, kontroli, zmian i potwierdzeń; nie podlegają automatycznemu usuwaniu i można je pobrać w Plikach i retencji. Eksport JSON/GZIP obejmuje też te zdarzenia. To małe podsumowania, bez surowych odczytów encji i kluczy.

W HA `.storage/pv_lab_execution_<entry_id>` jest osobnym trwałym rejestrem zegara i do 200 ostatnich tożsamości poleceń, z kolejką potwierdzeń, odliczaniem Auto i pamięcią ostatnich 200 anulowanych identyfikatorów Auto. Ta część należy do kopii Home Assistant, a nie eksportu samej aplikacji. Publiczny odczyt integracji nie przesyła pełnych profili wykonania. Nowe funkcje nie zmieniają prognozy PV, cen, historii produkcji ani ustawień AI.


## Karta i obciążenie domu — zmiany 0.9.4

W rozwijanej liście karty, po maksymalnie trzech głównych propozycjach, domyślnie zawsze pokazujemy osobno wariant **Start tania strefa** i **Start szczyt PV** dla wybranych dni. Mają te same profile, cenę, bilansowanie i ograniczenia co aplikacja i uczestniczą w jej dotychczasowym wyborze harmonogramu. Nie są sztucznie wstawiane na początek rankingu. Można je zatwierdzić bezpośrednio z karty. Miniony termin, niepełny plan lub brak prognozy ma opis przyczyny i nieaktywny przycisk zatwierdzenia. Pozostają widoczne również przy samym zasilaniu z sieci, ponieważ są dodatkowymi porównaniami na życzenie. Przy dwóch dniach wariantów jest po dwa na każdy dzień. `max_plans` dotyczy tylko głównych propozycji; Domyślnie porównania są widoczne po rozwinięciu listy, także gdy `max_plans` ogranicza liczbę zwykłych propozycji. Można je ukryć w edytorze karty. Od 0.15.11 `show_reference_plans: false` ukrywa porównania, a `show_now_plan`, `show_cheap_plan` i `show_peak_plan` pozwalają wybrać ich rodzaje. Zatwierdzony wariant nadal pozostaje widoczny. Zatwierdzony wariant pozostaje widoczny po zwinięciu listy.

Po rozwinięciu „?” opcja `show_plan_chart: true` pokazuje prosty wykres PV, domu (w tym wcześniej trwających cykli) i nowych cykli, w kWh na 15 minut, przed bilansowaniem. Domyślnie wykres jest włączony; jawne `show_plan_chart: false` w YAML nadal go ukrywa. Wykres pochodzi z obliczenia zatwierdzenia lub ostatniej kontroli, z widoczną datą prognozy; nie jest pomiarem wykonania. Dla dawnego planu bez zapisanych punktów pokazujemy brak wykresu. Pełne dane pozostają w aplikacji.

Dodatkowe parametry YAML:

| Parametr | Domyślnie | Znaczenie |
| --- | --- | --- |
| `show_reference_plans` | `true` | Zgodność ze starszym YAML. Porównania są teraz zawsze obecne; `false` również ich nie ukrywa. |
| `show_plan_chart` | `true` | Mały wykres w szczegółach propozycji i zatwierdzonego planu. |
| `device_button_height` | `36` | Wysokość przycisków urządzeń w px, liczba całkowita 28–60. |
| `device_color` | `"#85b866"` | Kolor obrysu i delikatnego tła wybranego urządzenia. |
| `auto_color` | `"#b992df"` | Osobny kolor nieaktywnego przycisku Auto. |
| `auto_active_color` | `"#83c9af"` | Kolor włączonego Auto; dodatkowo znak ✓ i mocniejszy obrys. |

Kolory przyjmują zapis `#RRGGBB` w cudzysłowach. Rozmiary i kolory nie zmieniają żadnych obliczeń. Przykład do edytora karty:

```yaml
type: custom:pv-lab-plan-card
show_reference_plans: true
show_plan_chart: true
device_button_height: 34
device_color: "#85b866"
auto_color: "#b992df"
auto_active_color: "#83c9af"
```

Karta nie wywołuje przeładowania całego dashboardu HA. Pomijamy przebudowę jej zawartości, jeśli okresowy odczyt nie zmienił danych lub stanu planu. Kliknięcia nie wymuszają pełnego pobrania prognoz wszystkich encji; aktualizujemy tylko dane planu, bez odsuwania okresowego odczytu integracji. Ręcznie wybrane dni i otwarte szczegóły zachowują dotychczasowe zasady.

Wykrycie ręcznie uruchomionej pralki lub zmywarki jest niezależne od zatwierdzonego planu. Uczony profil domu pozostaje bazą po odjęciu urządzeń z konfiguracji. Do planowanego obciążenia dodajemy tylko pozostały przebieg pracującego cyklu, ze startem rozpoznanym z historii; nie dodajemy ponownie jego zużycia do oczyszczonej historii. Ten sam sprzęt jest zablokowany do szacowanego zakończenia, a potwierdzona bezczynność zwalnia go przy następnym odczycie. Jeżeli stan lub początek jest niepewny albo baza nie wyklucza urządzenia, obowiązują opisane ograniczenia jakości — nie obiecujemy wolnej energii z brakujących danych.

Opcjonalna linia zużycia domu w „Porównaniu prognoz i produkcji” uwzględnia teraz bazę **i już trwające cykle**, zgodnie z bilansem planera. Nadwyżka to `max(PV − dom z trwającymi cyklami, 0)`. Nie obejmuje jeszcze nowych cykli, które dopiero chcesz zaplanować. Baza i dodany trwający cykl są zapisane osobno; przy niepewnym stanie nie pokazujemy fikcyjnej nadwyżki. Prognoza produkcji PV i ceny nie są przez tę zmianę modyfikowane.

Nie pokazujemy ostrzeżenia o nieuwzględnionej niezaplanowanej pracy dla urządzenia, które już obserwuje detektor, nawet gdy wybrana liczba nowych cykli wynosi zero. Dla brakującego stanu obowiązuje osobny komunikat jakości i blokada niepewnych okresów. Ostrzeżenie o nieuwzględnionym urządzeniu pozostaje dla rzeczywiście nieobserwowanej encji odjętej od bazy.

Ostatni uzbrojony harmonogram pozostaje w podglądzie aplikacji również po przygotowaniu nowych propozycji lub kolejnego odliczania Auto. Przechowujemy tylko ostatni taki plan obok bieżącego; starsze zdarzenia są w dotychczasowym dzienniku, bez powielania pełnych profili przy każdym odczycie.


## Nazwane warianty i zatwierdzanie — 0.9.4

Nazwy na karcie i w dodatkowych porównaniach to **Start tania strefa** i **Start szczyt PV**. Po obliczeniu planu porównania zawsze pozostają dostępne w rozwijanej liście, również przy zerowym udziale PV. „Zawsze” dotyczy obecności porównania, nie dopuszczalności uruchomienia: miniony termin, brak prognozy lub niepełny plan nadal ma opis przyczyny i wyłączony przycisk zatwierdzenia. Przed pierwszym obliczeniem karta nie pokazuje starych porównań z innego wyboru.

Jeżeli zwykły plan jest identyczny z nazwanym wariantem, pokazujemy tylko nazwany wariant, na miejscu zastępowanej propozycji. Porównujemy komplet cykli: urządzenia, starty, końce, energię i źródło profilu; sama wspólna godzina pierwszego startu nie wystarcza. Jeśli oba porównania dają identyczny harmonogram, jeden wpis ma nazwę „Start tania strefa · Start szczyt PV”. Zatwierdzony plan zachowuje pierwotny identyfikator, status i przełączniki wykonania. Nie zmieniamy jego godzin ani oceny kosztów przy usuwaniu duplikatu z widoku.

Przed zatwierdzeniem odczytujemy aktualne stany HA, automatycznie uzupełniając detektor według istniejących zasad odczytu historii. Nie wymagamy osobnego kliknięcia „Odczytaj dane”. Dostępność jest sprawdzana na tych samych profilach co wybrany plan. Jeżeli już podczas obliczenia stan był niepewny, ale start zaplanowano po konserwatywnym czasie blokady, sama etykieta „unknown” lub „observing” nie odrzuca ponownie takiego terminu. Nadal wymagana jest zgodność z aktualnym końcem blokady. To nie jest zamiana braku danych na bezczynność ani gwarancja zakończenia pracy.

Jeśli od obliczenia utracono potwierdzony stan, brakuje danych urządzenia albo rzeczywista lub konserwatywnie oszacowana zajętość koliduje ze startem, zatwierdzenie pozostaje zablokowane. Komunikat podaje urządzenie, przyczynę i, gdy to możliwe, godzinę zwolnienia blokady. Błąd odczytu HA nie uzbraja planu. Wybrany harmonogram nie jest automatycznie zastępowany innymi godzinami przy zatwierdzeniu — w razie prawdziwej kolizji przelicz propozycje. Dotychczasowy limit aktualności propozycji i co najmniej minuta do startu nadal obowiązują.

Powyższe zmiany nie modyfikują prognozy produkcji, cennika ani bilansowania energii. Krótki zapis stanu dostępności z chwili obliczenia jest częścią bieżącego pliku `dashboard-plan.json`; zastępuje go następna propozycja. Nie dodajemy nowych plików historii przy każdym odczycie.

### Kompletny YAML karty

Ten przykład obejmuje wszystkie własne parametry karty. `entry_id` można zostawić puste przy jednej instalacji. Pozostałe opcje układu standardowego dashboardu HA nie są parametrami PV Lab. Liczby cykli, dni i zapisane profile wybierasz na karcie. Bibliotekę profili, switche i taryfę konfigurujesz w aplikacji.

```yaml
type: custom:pv-lab-plan-card
# Puste = automatyczny wybór, jeśli jest jedna integracja PV Lab.
# Przy kilku instancjach wpisz ich entry_id albo wybierz instalację na karcie.
entry_id: ""

# Nagłówek: false go ukrywa; title zmienia jego nazwę.
title: "Zaplanuj uruchomienie"
show_header: true

# compact lub full
layout: compact

# Liczba głównych propozycji: 1–3.
# Nazwane porównania są dodatkowe i zawsze dostępne po rozwinięciu.
max_plans: 3
# Od 0.15.11 false ukrywa dodatkowe porównania.
show_reference_plans: true

show_energy_bar: true
show_pv_surplus: true
show_details: true
show_program_variants: true
show_program_in_device: true
default_cycles: {zmywarka: 0, pralka: 0}
program_variants_style: select
show_program_duration: true
show_program_energy: true
program_variants_position: details
# Wykres pojawia się po rozwinięciu ?, przed zatwierdzeniem.
show_plan_chart: true

# Wysokość przycisków Zmywarka/Pralka: 28–60 px.
device_button_height: 34
# Kolory zapisuj jako #RRGGBB w cudzysłowach.
device_color: "#85b866"
auto_color: "#b992df"
auto_active_color: "#83c9af"
```

Dla niepełnego porównania karta pokazuje „brak pełnego planu”, przyczynę i planowaną godzinę odniesienia, zamiast mylącego kosztu 0,00 zł. Takiego wpisu nie można zatwierdzić.


### Wariant programu na karcie

Osobne przyciski pod zmywarką i pralką wybierają profil lub wariant **Typowy / Średni / Największy** w profilu przypisanym danemu urządzeniu w PV Lab. Domyślnie przyciski programu są pod przyciskami urządzeń. Każde naciśnięcie wybiera kolejną pozycję; po ostatniej wracamy do pierwszej. `program_variants_style: select` zamiast przycisków pokazuje listy rozwijalne. `program_variants_position: details` chowa je w rozwijanej sekcji „Programy urządzeń”; `show_program_variants: false` ukrywa wybór. Domyślnie `show_program_variants: true` i `program_variants_position: below_devices`. Dostępne warianty wynikają z zapisanego profilu, nie dodajemy brakujących krzywych.

Wybrany wariant określa przebieg poboru, energię i długość nowych cykli; dotyczy wszystkich żądanych cykli danego sprzętu. Wybór w karcie jest przekazywany w żądaniu przeliczenia i nie nadpisuje ustawień w aplikacji. Przy pierwszym wczytaniu przyjmujemy zapisany wariant z aplikacji. Wybór jest zachowany również dla urządzenia z zerem żądanych cykli, żeby można je było następnie dodać. Zmiana wariantu wymaga kliknięcia „Zaplanuj”, zanim zatwierdzisz propozycję. Plan już uzbrojony lub odliczanie Auto blokuje zmianę wariantu w karcie; najpierw anuluj plan, jeśli chcesz inny program.

**Auto również używa wybranych wariantów.** Zapamiętuje je przy rozpoczęciu 10-minutowego oczekiwania. Po odliczaniu dopiero wybiera urządzenia z wyłączonym switchem. Późniejsze przeplanowania zachowują zamrożony wariant i profil zatwierdzenia. Wybranie wariantu nie uruchamia urządzenia ani nie ustawia fizycznego programu pralki czy zmywarki — to nadal przygotowujesz na urządzeniu.

Jeśli używasz ręcznego profilu bez różnych krzywych z historii, warianty korzystają z tej samej ręcznie podanej energii i czasu. Widoczne podsumowania mają wtedy takie same wartości; nie wymyślamy różnic pomiędzy programami. Warianty statystyczne z historii nie oznaczają automatycznie konkretnych programów typu Eco czy Bawełna.


### Programy własne, przyciski, czas i energia

Przyciski programu domyślnie pokazują wybrany profil lub wariant, jego czas trwania i energię kWh. Układ zawija dodatkowe wartości do drugiej linii na wąskim ekranie. Pełna nazwa jest w podpowiedzi przycisku. `show_program_duration: false` ukrywa czas, a `show_program_energy: false` ukrywa kWh, niezależnie od siebie. Obie opcje są domyślnie `true`. `program_variants_style` przyjmuje `buttons` (domyślnie) lub `select` (lista rozwijalna). Położenie nadal wybierasz przez `program_variants_position: below_devices` lub `details`.

**Własne zapisane profile są na początku wyboru**, przed standardowymi wariantami profilu z ustawień aplikacji. Profile z przypisanym urządzeniem lub źródłową encją mocy pojawiają się tylko przy właściwym sprzęcie. Profil ręczny bez przypisania jest dostępny dla obu urządzeń; nazwa sama nie decyduje o przypisaniu. Dla własnego profilu wybieramy jego zapisany wariant domyślny, a gdy go nie ma — Typowy lub pierwszy dostępny wariant. Na karcie nie dodajemy osobno wariantów statystycznych nazwanych profili. Wariant domyślny wybierasz w aplikacji.

Domyślnie zaznaczony pozostaje profil i wariant zapisany w aplikacji; kolejność listy nie zmienia go bez kliknięcia. Dane czasu i kWh wynikają z faktycznej krzywej 5-minutowej wybranego profilu: czas to liczba kroków × 5 minut, energia to suma energii kroków. Bez zapisanego profilu korzystamy z ręcznego czasu i energii w ustawieniach. Nie znamy parametrów niezapisanego fizycznego programu urządzenia.

Wybór profilu z karty jest wysyłany wraz z wariantem do planera i Auto. Nie podmieniamy urządzenia ani jego switcha: profil pralki nie może zostać użyty dla zmywarki, jeśli ma przypisane inne urządzenie. Auto zapamiętuje wybór przy włączeniu, a zatwierdzenie i późniejsze przeplanowania zachowują wybrany profil. Nazwy i podsumowania krzywych są odczytywane razem ze stanem karty; nie przesyłamy pełnych krzywych do przeglądarki. Przed zatwierdzeniem brakujący profil zastępujemy podstawowym albo pierwszym pasującym, pokazujemy aktualny wybór i wymagamy ponownego przeliczenia. Zatwierdzony plan zachowuje zamrożony profil.


## Profile, czas cyklu i trwała biblioteka — 0.9.4

**Nazwa programu jest odrębna od urządzenia.** Wpisujesz np. „60 min”; zapisana nazwa pozostaje dokładnie taka. W przeglądarce profili PV Lab widzisz „Zmywarka · 60 min” lub „Pralka · 60 min”, z osobnymi identyfikatorami. Powtarzająca się nazwa jest blokowana tylko w obrębie tego samego urządzenia. Karta dashboardu pokazuje samą nazwę programu. Nowy profil ręczny ma pole przypisania do urządzenia; dotychczasowe nieprzypisane profile pozostają zachowane i dostępne dla obu sprzętów.

W „Zapisanych profilach” wybierz wariant i kliknij **Ustaw ten wariant jako domyślny**. Zapis dotyczy tego profilu i nie zmienia jego przebiegów. Przycisk **Ustaw jako podstawowy dla urządzenia** zapisuje preferowany profil dla karty. Domyślny wariant jest używany przy wyborze nazwanego profilu; wcześniejsze ręczne wybory w planach pozostają zachowane. Usunięty lub brakujący profil przed zatwierdzeniem jest zastępowany podstawowym albo pierwszym pasującym. Jeśli nie ma żadnego zapisanego profilu, pozostaje jawny profil ręczny. Po zmianie wyboru ponownie przelicz plan. Zatwierdzony harmonogram nie podmienia profilu z powodu zmian biblioteki — używa zamrożonego zapisu.

**Czas i energia wariantów:** profil ma kroki 5-minutowe. Nie dodajemy zer do 15 minut. Cykl 70-minutowy ma 14 kroków i trwa 70 minut; częściowy ostatni krok może zaokrąglić czas najwyżej do następnych 5 minut. Typowy wariant jest rzeczywistym cyklem z najczęstszej grupy długości po 5 minut i energią bliską medianie tej grupy. Najbardziej energochłonny jest rzeczywistym cyklem o najwyższej energii, niekoniecznie najdłuższym. Średni ma arytmetyczny średni czas zaokrąglony w górę do 5 minut. Przebiegi źródeł są dopasowane do tego czasu na osi względnego postępu cyklu, z zachowaniem energii każdego źródła, a następnie uśrednione. W efekcie suma energii wariantu jest średnią energią wybranych cykli; nie wydłużamy go do najdłuższego cyklu. Jeżeli dopasowanie czasu dałoby nadmierny szczyt, ograniczamy go zaobserwowaną mocą i rozdzielamy energię nadwyżki na pozostałe kroki z zachowaniem sumy.

Średnia moc wariantu to kWh × 60000 / minuty. Szczyt profilu to maksymalna energia kroku Wh × 12, czyli najwyższa średnia w 5 minutach. Odczytana maksymalna moc źródeł jest osobną wartością i nie jest mylona ze szczytem syntetycznego profilu. Wariant średni jest modelem porównawczym, nie konkretnym fizycznym uruchomieniem. Starty planera pozostają co 15 minut; długość profilu i zakończenia nie muszą być wielokrotnością kwadransa. Zasady taryf i godzinowego bilansowania nie zmieniają się.

Starsze profile uczone są jednorazowo przebudowywane tylko wtedy, gdy biblioteka zawiera wszystkie wskazane cykle źródłowe. Zachowujemy identyfikator, nazwę, preferowany wariant i źródło oraz kopię `appliance-profiles-before-0.9.3.json`. Gdy źródeł brakuje, nie zgadujemy i nie kasujemy profilu; interfejs oznacza starszą metodę. Wybierz wówczas dostępne cykle i zapisz aktualizację profilu. Starych ręcznych przebiegów nie przycinamy na podstawie domysłu, że końcowe zera były sztuczne. Wcześniej zatwierdzone plany zachowują swoją krzywą, nawet po poprawce biblioteki.

**Cykle są trwałe niezależnie od Recordera.** Nowy odczyt łączy zakończone cykle z dotychczasową biblioteką, zachowuje starsze miesiące i nie odcina pierwszych obserwacji po przekroczeniu 2000 pozycji. Zmiana encji lub progów zachowuje dawne cykle z oznaczeniem wcześniejszego kontekstu; różne konteksty nie zastępują się po cichu. Ponowny odczyt tego samego cyklu aktualizuje obserwację bez powielania i zachowuje jej identyfikator. Sam upływ 14 dni retencji HA nie usuwa danych już zapisanych w PV Lab.

Dla płynności ekran pokazuje 200 najnowszych pozycji i przycisk **Pokaż kolejne 200**; to limit widoku, nie retencji. „Zaznacz wszystkie” obejmuje całą zapisaną listę, również niewidoczne jeszcze pozycje; licznik wyjaśnia liczbę zaznaczonych cykli. **Usuń zaznaczone cykle** wymaga potwierdzenia liczby. Usunięcie nie zmienia zapisanych profili ani planów. Kompaktowy zapis usuniętych identyfikatorów i przedziałów zapobiega ich ponownemu dodaniu przy powtórnym imporcie. Bieżąca biblioteka i znaczniki usunięć są w `appliance-profiles.json` i pełnej kopii danych. Zapisujemy krzywe cykli, nie surową historię HA.

**Wykres zatwierdzenia** jest od tej wersji domyślnie włączony. Dla istniejącej karty sprawdź `show_plan_chart: true` — jawne `false` ma pierwszeństwo. Po aktualizacji aplikacji i HACS uruchom ponownie HA i odśwież dashboard, żeby załadować nowy JavaScript. Wykres pokazuje zapisany harmonogram na tle prognozy PV, nie pomiar jego wykonania. Stary plan bez zapisanej osi czasu wymaga nowego przeliczenia, aby otrzymać wykres.

Opcja **`show_program_in_device: true`** pokazuje wybrany program w nawiasie przy urządzeniu, np. „Zmywarka (60 min)”. Domyślnie ta opcja jest `false`. Można połączyć ją z `program_variants_position: details` i `program_variants_style: select`: wybór programu jest wtedy schowany w rozwijanej sekcji, a nazwa nadal widoczna przy ikonie urządzenia. Naciśnięcie urządzenia wciąż zmienia liczbę cykli; nie miesza się z wyborem programu. Widoczność czasu i kWh nadal kontrolują `show_program_duration` i `show_program_energy`.


## Karta — ranking i podgląd przed zatwierdzeniem (0.9.4)

Nazwane porównania i główne propozycje tworzą jeden ranking widocznych planów: pełne najpierw, koszt i dotychczasowy margines 5 gr za zapas PV oraz koszt przy mniej korzystnej pogodzie. Zatwierdzony plan pozostaje na początku. Ta kolejność nie zmienia kwot ani zasad taryfy. Identyczne pełne harmonogramy „Start tania strefa” i „Start szczyt PV” są jednym wpisem z dwiema nazwami. Szczyt odnosi się do energii brutto całej instalacji w pełnej godzinie. Nie oznacza nadwyżki po domu; dlatego możliwe jest 0% pokrycia nowego cyklu. Szczegóły pokazują PV i dom w godzinach rozliczenia oraz kWh do dokupienia. Nie sumuje się nadwyżek różnych godzin. Przy wyłączonej wartości eksportu koszt to suma dodatkowego zakupu razy stawka danego okresu; przy włączonej wartości eksportu dolicza utraconą wartość eksportu.

Domyślnie na świeżo otwartej karcie oba urządzenia mają 0 cykli. Opcja YAML `default_cycles: {zmywarka: 1, pralka: 0}` ustawia własne wartości 0–3; pominięte urządzenie otrzymuje 0. Ręczny wybór i aktywny plan nie są nadpisywane. Reguła proponowania dziś/jutro pozostaje po stronie aplikacji.

Lista programu pokazuje każdy nazwany profil raz, z jego wariantem domyślnym wybranym w PV Lab. Nie dodaje osobnych Typowy/Średni/Największy, jeśli są zapisane profile. Przy braku jakiegokolwiek profilu zachowany jest jawny wariant ręczny. Już uzbrojony plan zachowuje zamrożony przebieg; nowe preferencje dotyczą nowych obliczeń.

`show_plan_chart: true` pokazuje wykres po rozwinięciu „?” każdego wariantu, również przed zatwierdzeniem; nie zajmuje miejsca w zwiniętym planie. Zakres jest od chwili obliczenia (przy późniejszym podglądzie od teraz) do końca wybranego dnia lub jutra. Starty cykli nadal respektują wybrane dni — pokazanie dzisiejszej prognozy przy planie na jutro nie pozwala uruchomić go dziś. Oś pionowa to kWh na 15 minut, pozioma ma daty i godziny. Linie PV, domu z trwającymi cyklami i nowych urządzeń są schodkowe, pokazują energię przed bilansowaniem. Brak danych jest przerwą, nie zerem. Wykres ma datę prognozy i nie jest pomiarem wykonania. Zatwierdzenie nie jest potrzebne do obejrzenia wykresu. Stary zapis bez osi czasu wymaga ponownego obliczenia. Podgląd nie steruje switchami i nie tworzy dodatkowych cyklicznych plików; kompaktowe osie czasu są częścią bieżących propozycji, zastępowanych nowym przeliczeniem.


## Trwające i minione okna na karcie — 0.9.5

Dla dziennej taniej strefy liczymy jej skonfigurowany początek i koniec; dla szczytu PV — pełną godzinę największej produkcji. Jeśli teraz jest w tym oknie, przy przeliczeniu wybieramy najbliższy dopuszczalny start co 15 minut od teraz, z zachowaniem wybranego zakresu i ograniczeń urządzeń. Przykład: 13:20 w taniej strefie 13–15 daje start 13:30. Godzina szczytu 11–12 o 11:20 daje 11:30. Koszt, profil i bilans są przeliczane dla nowego startu; nie podmieniamy samych etykiet czasu. Ostatni dopuszczalny kwadrans musi zaczynać się przed końcem okna. Pełny cykl może skończyć się później, jeśli pozwala na to zakres planu; cena każdego okresu jest liczona osobno.

Po zakończeniu okna jego wariant znika z listy karty przy następnym odświeżeniu (standardowo do minuty), również gdy dane z serwera nie zmieniły się. Pozostałe propozycje i licznik rozwijanej listy są wyliczane bez niego. Zatwierdzony plan nie jest ukrywany ani samowolnie przesuwany. Pozostaje widoczny do kontroli wykonania. Zmiana nie usuwa archiwum ani danych porównań w aplikacji. Nowe godziny trwającego okna powstają po „Zaplanuj”; samo otwarcie szczegółów nie wykonuje ponownej optymalizacji.


## Dlaczego konkretny start jest zablokowany — 0.9.6

0 W nie zawsze oznacza już potwierdzoną bezczynność. Po starcie obserwacji lub przerwie w danych domyślnie potrzeba 20 minut niskiej mocy, aby odróżnić bezczynność od pauzy programu. Przykład: obserwacja od 12:59:20 oznacza potwierdzenie najwcześniej o 13:19:20. Start 13:15 jest wtedy blokowany. Przy bilansowaniu godzinowym niepewny fragment może wykluczyć całą godzinę 13–14; po odczycie potwierdzonej bezczynności i ponownym przeliczeniu ten powód ustępuje. Odczyt switcha off może wcześniej potwierdzić bezczynność. Samo on nie potwierdza pracy. Nie usuwamy zabezpieczenia i nie wymyślamy zerowego zużycia w nieznanym okresie.

Porównanie startu w taniej strefie lub szczycie pokazuje konkretny powód: nazwy urządzeń, godzinę granicy potwierdzenia, wpływ bilansowania, termin zakończenia albo brak danych danego okresu. Niedostępny wariant nie ma policzonego kosztu ani energii: API zwraca null, karta pokazuje brak dopuszczalnego harmonogramu zamiast 0 zł i 0 kWh. Nie rysuje też wykresu udającego plan z zerowym poborem. Szczegóły właściwego pełnego planu działają bez zmian. Jest to poprawa diagnostyki i prezentacji; taryfy, progi detektora, bilansowanie i zatwierdzone terminy pozostają zachowane.


## Potwierdzenie wcześniejszej bezczynności — 0.9.7

Przy rozpoczęciu obserwacji, zmianie progów lub przerwie w odczytach pobieramy wcześniejszą historię mocy HA dla urządzeń. Jeśli zapisany przebieg potwierdza co najmniej wymagany czas niskiej mocy (domyślnie 20 minut), sprzęt od razu otrzymuje stan bezczynny po dołączeniu aktualnego odczytu. Nie trzeba czekać nowych 20 minut od otwarcia aplikacji ani restartu. Odczyt historii obejmuje maksymalny czas cyklu plus czas ciszy; zachowuje informację o rzeczywiście trwającym cyklu.

Pierwszy wpis historii może przedstawiać stan podtrzymany od wcześniejszej chwili. Dla dokładnie 0 W wykorzystujemy wcześniejsze poprawne last_changed, jeżeli last_updated pochodzi tylko z późniejszego odświeżenia tego samego stanu. Ograniczamy czas do zamówionego zakresu. Pozostałe zmiany i wpisy unknown/unavailable są odtwarzane po kolei — nie przenosimy zer przez lukę lub późniejszy pobór. Nie cofamy niezerowego poboru według samej daty last_changed, ponieważ mogła zmienić się jednostka.

Po pustej/błędnej historii lub przy nadal niepotwierdzonej bezczynności i bieżącym niskim poborze ponawiamy odczyt najwyżej raz na minutę, zamiast odkładać próbę na 15 minut. Żądania są wykonywane kolejno; potwierdzona bezczynność nie powoduje odczytu historii co minutę. Bieżące odczyty nadal wystarczają po rozpoznaniu stanu. Utrzymująca się niedostępność bez niskiego pomiaru zachowuje rzadsze ponawianie. Przycisk Odczytaj dane i przelicz wymusza ponowienie.

Gdy poprawna historia nie potwierdza wymaganej ciszy, zachowujemy pozostały czas oczekiwania. Krótka pauza programu, brak danych lub świeże 0 W nie udają wcześniejszej bezczynności. Switch off nadal może ją potwierdzić niezależnie; samo on nie dowodzi pracy. Nie obniżamy progów bezpieczeństwa ani nie zmieniamy godzin zatwierdzonych planów. W migawce diagnostycznej urządzenia widać idleSince, idleSource i historyCheckedAt. Zapisujemy tylko kompaktowy stan detektora; historia surowych pomiarów nie jest kopiowana do nowej bazy. Poprawki komunikatów i braku kosztu niepełnego planu z 0.9.6 są częścią tej wersji.

Ponowny odczyt krótkiej lub skąpej historii nie zeruje już udokumentowanego, ciągłego czasu ciszy z bieżącej obserwacji. Zachowujemy go tylko przy świeżym poprzednim pomiarze, tych samych progach i braku sprzecznych wpisów poboru lub niedostępności.


## Auto, zakończenie i ocena wykonania — 0.10.0

Przycisk na karcie przełącza kolejno: wyłączony → Auto jednorazowe (fioletowe) → Auto ciągłe (czerwone) → wyłączony. Zaznaczenie jest widoczne kolorem, obramowaniem i tekstem. Auto jednorazowe zachowuje zakres Dziś/Jutro wybrany przed włączeniem. Podczas działania obu trybów przyciski dni są szare i nieaktywne; nie można przypadkowo zmienić zakresu już udzielonej zgody. Po potwierdzonym zakończeniu partii jednorazowej karta wraca do pierwotnego wyboru, domyślnie 0 cykli. Na dole pozostaje mała rozwijana informacja „Ostatni proces” z wysłaniem polecenia, wykrytym początkiem i końcem oraz odnośnikiem opisowym do oceny w aplikacji.

### Auto ciągłe — świadoma zgoda bezterminowa

Drugie kliknięcie włącza bezterminowe oczekiwanie na kolejne przygotowanie zmywarki/pralki, do ręcznego wyłączenia Auto. W tym trybie Dziś/Jutro nie ogranicza dat. Nowe przejście poprawnego stanu switcha on → off oznacza przygotowanie jednego cyklu danego urządzenia. Nie traktujemy unknown/unavailable jako wyłączenia. Dajemy 10 minut na przygotowanie; w tym czasie powrót switcha na on usuwa oczekujący sygnał. Początkowa partia nadal korzysta z 10 minut przygotowania po kliknięciu pierwszego Auto; zastane wyłączone switche są wtedy sprawdzane jednorazowo.

Planowanie dotyczy dnia wyłączenia switcha w strefie instalacji. Nie przenosimy spóźnionego zdarzenia na jutro. Jeśli 10 minut upłynie już po północy albo pełny cykl nie mieści się do końca dnia, nie uzbrajamy uruchomienia na następny dzień. Auto ciągłe nadal czeka na kolejne nowe wyłączenie. Samo pozostawanie switcha w stanie off nie dodaje ponownie cyklu. Ponowne on → off tworzy nowe zdarzenie. Podczas aktywnej partii kolejne zdarzenia czekają; nie zastępują działającego planu i nie uruchamiają ponownie tego samego sprzętu. Kolejna partia jest oceniana po zakończeniu bieżącej, o ile nadal mieści się w dniu zdarzenia. Zachowane są profile, koszty, zajętość sprzętu i 30-minutowa kontrola lepszego terminu. Nie wykonujemy turn_off ani impulsów wyłączenia/włączenia.

Oczekiwanie, ostatnie stany switchy i kolejka zdarzeń są trwałe w dashboard-plan.json. Minutowa obsługa integracji HA działa po zamknięciu karty i odtwarza oczekiwanie po restarcie. Anulowanie rozbraja przyszłe komendy lokalnie w HA także przy niedostępnej aplikacji; opóźniona odpowiedź starego Auto nie może go ponownie uzbroić. Brak połączenia nie tworzy nowych godzin ani fikcyjnych pomiarów. Wyłączenie integracji zatrzymuje jej zegary. Bezterminowa zgoda nie jest kopiowana na nowe urządzenia: dotyczy skonfigurowanych switchy zmywarki i pralki. Do zmiany programów wyłącz Auto i włącz je po wyborze nowych profili.

### Polecenie, praca i zakończenie to osobne informacje

„Wysłano polecenie” oznacza wywołanie switch.turn_on, nie start programu. PV Lab dopisuje wykryty start na podstawie detektora mocy. Zakończenie jest potwierdzane dopiero po wykryciu ciszy przez wymagany czas (domyślnie 20 min); zapisany koniec poboru to początek tej ciszy, a nie późniejsza chwila potwierdzenia. Nie kończymy obserwacji tylko dlatego, że upłynął przewidywany czas. Niepewny/nieaktualny odczyt oznacza „zakończenie niepotwierdzone”. Jeśli przez 15 minut po poleceniu nie rozpoznano startu, a stan jest potwierdzony jako bezczynny, zapisujemy „nie wykryto uruchomienia”. Długotrwały brak potwierdzenia zamyka obserwację po 24 h od końca horyzontu planu z jawną informacją o braku potwierdzenia. Wyłączenie zasilania i niska moc potwierdzają koniec poboru, nie gwarantują poprawnego wykonania programu ani umycia naczyń. Wyłączenie Auto nie wyłącza pracujących urządzeń.

Zatwierdzone wcześniej harmonogramy są zachowane. Nowa obserwacja nie wymyśla wstecznie startów i zakończeń, których nie ma w danych. Bieżące i ostatnie wykonanie zawiera rzeczywiste czasy oraz status obserwacji. Szczegóły są widoczne w Planowanie zużycia → Wykonanie w Home Assistant oraz w dolnej informacji karty. Dzienniki execution-RRRR-MM-DD.jsonl zachowują małe zdarzenia; nie podlegają automatycznemu usuwaniu. Pełne krzywe nie są dopisywane co minutę.

### Czy plan faktycznie się opłacił?

W Planowanie zużycia → Zapisane plany i weryfikacja pojawiają się również automatyczne plany. Potwierdzone mocą wykonanie łączy zapis planu z rzeczywistymi czasami, zachowując osobno pierwotne godziny. Po zamknięciu ostatniego okresu bilansowania aplikacja porównuje koszt prognozowany z kosztem pomiarowym. Dla bilansu godzinowego preferuje przyrosty liczników importu/eksportu i zmierzoną moc urządzeń. Dla innych okresów lub przy braku tej metody pozostaje wymagająca kompletnych danych metoda mocy domu, PV i urządzeń. Szczegóły metody, źródła i braków: rozdział 40. Próbę z brakami ponawia najwyżej co 15 minut przez okres dostępności krótkiej historii (automatycznie do 14 dni od wykonania). Ręczny przycisk „Porównaj z pomiarami HA” pozostaje dostępny także dla starszych planów. Starszych niepotwierdzonych wykonań nie oznaczamy jako poprawne automatycznie.

Pokazujemy przewidywany i zmierzony dodatkowy zakup, koszt, energię urządzeń oraz PV podczas ich pracy. Dla kilku równoległych urządzeń produkcja PV jest liczona raz, jako wspólny okres pracy. Koszt jest różnicą domu z cyklami i bez ich zmierzonego poboru przy tych samych zamrożonych stawkach i zasadach bilansowania. To odtworzony dodatkowy koszt cykli ze statystyk energii lub historii mocy przy zapisanych stawkach, nie pełna faktura ani pozycja rozliczeniowa OSD. Przy metodzie godzinowej brak samej krzywej PV nie blokuje kosztu z poprawnych liczników sieci, ale pomiar PV pozostaje brakiem. Nie dodajemy dwa razy domu, salda lub utraconego eksportu. Weryfikacja wymaga kompletnych pomiarów; braki nie są zerami.

Porównanie po fakcie przesuwa ten sam zestaw zmierzonych cykli co 15 minut w już zakończonych, dostępnych okresach zakresu analizy. Zachowuje ich wzajemne przesunięcia, programy i ograniczenia; nie jest globalnym przeszukaniem wszystkich możliwych kombinacji. Odtwarza bazę domu po usunięciu zmierzonego poboru tych cykli, używa rzeczywistej PV i zamrożonych cen. Pokazuje najlepszy sprawdzony start, jego szacowany koszt i różnicę względem wykonania. To analiza z wiedzą o pogodzie po fakcie, nie dowód błędnej decyzji na podstawie wcześniejszej prognozy. Zakłada niezmienione pozostałe zużycie i PV; nie modeluje wpływu przesunięcia urządzeń na napięcie sieci ani temperaturę/program. Dostępny odcinek wcześniejszych danych jest ograniczony do 48 h przed wykonaniem, a przyszłych nie dopisujemy prognozą.

## Śnieg i dostępność paneli — 0.10.0

W Prognozach jest sekcja „Dostępność paneli — śnieg lub przeszkoda”. Po sprawdzeniu instalacji możesz włączyć 0% dostępności do końca jutra albo wcześniej przywrócić prognozę. Ograniczenie zmniejsza końcową PV Lab po dotychczasowych korektach, zanim energia trafi do podsumowań, planowania i eksportu do panelu Energia. Dotyczy przyszłej energii, nie zmierzonych kWh ani zakończonych godzin. Przebiegi źródłowe dostawców pozostają ich własnymi prognozami. Status i termin wygaśnięcia są widoczne; po odsłonięciu paneli przywróć wynik wcześniej. API dopuszcza 0–100% z obowiązkowym końcem najwyżej za 7 dni. Sam restart nie kasuje ograniczenia. Ustawienie jest w production-availability.json oraz kopii eksportu; nie zawiera sekretów.

Przy co najmniej 40 min pokrycia z ostatnich 45 min, przewidywanej energii co najmniej 0,4 kWh i zmierzonej produkcji poniżej 5% tej energii pokazujemy sygnał bardzo niskiej produkcji. Nie uznajemy jednej próbki zera, nocy ani luk w danych za śnieg. Sygnał nie włącza sam ograniczenia na jutro: podobny wynik może oznaczać awarię, pogodę lub problem pomiaru. Ręcznie potwierdzone ograniczenie jest jawną decyzją użytkownika; w tym czasie nowe bieżące próbki są wyłączane z uczenia korekt, aby znany brak dostępności nie stał się trwałym błędem dostawcy. Zmierzone dane nadal trafiają do raportów. Nie odtwarzamy automatycznie przyczyny dawnych zimowych strat i nie poprawiamy po fakcie zapisanych prognoz.


## Uzupełnienie obserwacji i wygląd Auto — 0.10.1

Przycisk na karcie ma zawsze krótki napis „Auto”. Kolor i zaznaczenie nadal wskazują stan, a bezpośrednio pod rzędem przycisków, po prawej stronie, pojawia się dyskretny opis „Tryb jednorazowy” albo „Tryb ciągły · bezterminowo”. Informacja o 10 minutach przygotowania pozostaje osobno. Dziś/Jutro są szare i zablokowane w obu aktywnych trybach; po wyłączeniu wracają do wyboru. Parametry kolorów w YAML pozostają obsługiwane.

Po aktualizacji lub przerwie w obserwacji bieżąca cisza nie dowodzi, że wcześniejszy cykl nie wystartował. Komunikat o niewykrytym starcie wymaga ciągłej, potwierdzonej bezczynności sięgającej chwili polecenia. Zapisany, zakończony cykl z „Profile urządzeń” może uzupełnić ostatni proces: musi mieć tę samą encję mocy, początek między 2 min przed poleceniem a 15 min po nim oraz poprawny koniec przed teraz. Przy wielu pasujących cyklach niczego nie przypisujemy. Aktualny i ostatni proces mogą otrzymać prawdziwy start i koniec także wtedy, gdy wcześniej nie rozpoznano startu. To korekta opisu i powiązania pomiarów; nie wysyła polecenia, nie przywraca anulowanego Auto i nie zmienia dat aktywnego harmonogramu.

Dla starszych zapisów bez recordId powiązanie z historią planów wymaga jednego pasującego zapisu: zgodna liczba cykli, identyfikatory, encje mocy i czas utworzenia różniący się o mniej niż 5 s. Brak lub niejednoznaczność pozostawia zapis bez automatycznego przypisania. Po potwierdzeniu wszystkich cykli rzeczywiste czasy trafiają do weryfikacji; pierwotne pozostają osobno. Koszt/import ostatniego zatwierdzonego przeplanowania są zapisywane niezależnie od pierwotnej rekomendacji, aby koszt wykonania nie był porównywany z porzuconą godziną. Dla starszego pojedynczego cyklu korzystamy z zapisanej przy nim końcowej estymaty; nie sumujemy niezależnych kosztów marginalnych kilku urządzeń. W 0.10.1 zachowano taryfy, bilansowanie, ówczesny próg 5 gr i zapisane prognozy. Nowa reguła 0.10.2 jest opisana poniżej.

Opcja śniegu jest w zakładce Prognozy, zaraz pod wykresem porównania, w sekcji „Dostępność paneli — śnieg lub przeszkoda”. Przyciski pozwalają ustawić 0% do końca jutra lub przywrócić prognozę. Nie jest to automatyczne rozpoznawanie śniegu.


## Ostrożniejsze Auto i historia decyzji — 0.10.2

### Pierwszy wybór Auto

Po przygotowaniu urządzeń Auto porównuje pełne znalezione harmonogramy według oceny **R = K + 0,5 × (K_gorszy − K)**. K jest szacowanym dodatkowym kosztem planu, a K_gorszy najwyższym kosztem spośród istniejących scenariuszy pogody i zużycia domu. Wartość 0,5 jest wagą ostrożności, nie prawdopodobieństwem pogody. Scenariusze wykorzystują wcześniejsze błędy PV dla danego horyzontu, gdy są dostępne; w przeciwnym razie roboczy margines 25%. Wahania bazy domu pochodzą z jej profilu. Nie pokazujemy pozornego procentu pewności i nie zakładamy, że sama zgodność dostawców gwarantuje produkcję. Nie jest to nowy model prognozy PV.

Tania strefa z zapisanej taryfy jest pełnoprawnym kandydatem, również gdy cały cykl wymaga sieci. Dokładne godziny pochodzą z konfiguracji, a nie ze sztywnego założenia 13:00/15:00. Liczymy cały profil, dom i bilans; nie mnożymy całej energii przez cenę z samej godziny startu. Nie wymuszamy taniej strefy: tańszy odporny wariant słoneczny może wygrać. Remisy rozstrzyga koszt podstawowy, koszt gorszego scenariusza, zapas PV, potem wcześniejszy start. Dla kilku urządzeń pozostaje heurystyka, bez gwarancji globalnego minimum.

Dotyczy to automatycznego wyboru po 10 minutach. Zwykłe „Zaplanuj” i ręczna lista propozycji zachowują dotychczasowy koszt oraz margines 5 gr za zapas. Ręcznie zatwierdzona godzina nie jest zastępowana pierwszym wyborem Auto. Automatyczny plan może zatem różnić się od pierwszej ręcznej propozycji, ponieważ bierze pod uwagę odporność kosztu. Nie zmieniamy cen, profili, bilansowania, przewidywanej produkcji ani terminów użytkownika.

### Przeplanowanie zatwierdzonych godzin

Obecny i nowy harmonogram liczymy na tych samych aktualnych danych, przy zachowaniu ustawień programu. Do przesunięcia potrzebne są wszystkie warunki:

- Oszczędność podstawowa co najmniej max(0,15 zł; 15% bezwzględnego kosztu obecnego terminu). Przy koszcie bliskim zeru sam duży procent nie wystarcza.
- Poprawa R co najmniej max(0,15 zł; 15% bezwzględnej wartości R obecnego terminu).
- K_gorszy nowego planu nie przekracza K_gorszy obecnego o więcej niż 0,01 zł; 1 gr jest tolerancją kosztu, nie zgodą na duży wzrost ryzyka.
- Ten sam pełny harmonogram spełnia reguły w dwóch kolejnych kontrolach oddzielonych co najmniej 30 min. Potwierdzenie wygasa po przerwie ponad 45 min; inny kandydat, brak danych lub błąd zerują oczekiwanie. Jeżeli termin kandydata minie przed potwierdzeniem, zachowujemy obecny plan.
- Wszystkie ograniczenia nadal obowiązują: brak nakładania tego samego sprzętu, horyzont, termin końca i zamrożenie zmian na ostatnie 15 min przed startem. Wysłany lub rozpoczęty cykl nie jest przesuwany. Tryb stałych godzin nie podlega przeplanowaniu.

Reguła dotyczy obu Auto oraz elastycznych planów ręcznych. Podobny koszt i sam większy zapas nie wystarczają już do zmiany zaakceptowanej godziny. Brak danych o którymkolwiek koszcie nie jest zerem. Dotychczasowe harmonogramy są zachowane; przy następnej dopuszczalnej kontroli korzystają z nowych warunków. Oczekujące potwierdzenie jest trwałym małym stanem w dashboard-plan.json; zmiana trybu je zeruje.

### Historia — co, gdzie i jak długo

W Planowanie zużycia znajduje się rozwijana „Historia decyzji Auto”. Pokazuje ostatnie 15 zdarzeń: czas, powód, obecny i rozważany start, koszty i wariant taniej strefy. Widać także odrzucenie zmiany, oczekiwanie na potwierdzenie i brak pełnej kontroli. Informacje o przygotowaniu, anulowaniu, wysłaniu polecenia i potwierdzonym cyklu są dopisywane do tych samych dzienników.

Pełne pliki /data/auto-decisions-RRRR-MM-DD.jsonl są bezstratnie kompresowane GZIP; daty nazw są w UTC, a wiersze zapisują także strefę instalacji. Przeglądarka plików pozwala je podejrzeć lub pobrać skompresowane albo rozpakowane. Nie podlegają automatycznej retencji prognoz. W pamięci utrzymujemy do 200 ostatnich zdarzeń (po restarcie z ostatnich 30 dni); archiwum plików pozostaje pełne. Eksport kopii zawiera wszystkie dzienniki Auto, również starsze niż ten podgląd. Odczyt eksportu jest zsynchronizowany z dopisywaniem, aby nie potraktować trwającego zapisu jako uszkodzenia.

Każda kontrola zapisuje próg i wersję reguły, koszt podstawowy, gorszy i R, oszczędność kwotową/procentową, kilka najlepszych alternatyw i tanią strefę, czas przeliczenia i odczytów źródeł, cennik, godziny i statusy cykli. Nie kopiujemy pełnych krzywych dostawców ani surowych historii urządzeń co 30 min. Dziennik łączy się z istniejącymi wersjami prognoz przez czas przeliczenia. Brak miejsca/błąd zapisu historii jest jawnie zgłaszany w zdarzeniach aplikacji; nie udajemy zapisanego audytu.

### Weryfikacja progów

Sprawdzono dostępne zapisane plany Auto, używając wyłącznie wersji prognoz znanych przed każdym porównaniem. Zamrożono zapisane programy i ceny oraz wykluczono późniejsze pomiary z modelu domu. Porównano 5 gr, 10 gr/10%, 15 gr/15% i 20 gr/20%. Próba jest mała i zawiera powtórzenia planów. Wyższe progi dały w niej taki sam wynik; nie dowodzi to optymalności 15 gr/15%. Zastosowano ustaloną ostrożną wartość. Zapisana zmiana za około 5 gr nie spełnia nowego progu. Testy osobno sprawdzają, że istotna i potwierdzona poprawa nadal pozwala zmienić plan oraz że tania strefa może wygrać przy mniejszym ryzyku.

Odtworzenie nie jest dokładną kopią dawnych decyzji: brak pełnej historycznej migawki modelu ryzyka i wszystkich bieżących stanów urządzeń. W próbie użyto roboczego marginesu PV 25%, więc nie przypisujemy jej potwierdzonego wzrostu oszczędności na rachunku. Nowe dzienniki pozwolą dokładniej ocenić przyszłe decyzje. Nie poprawiamy starych prognoz ani zapisów po fakcie.


## Naprawa niepełnego obrazu aplikacji — 0.10.6

Komunikat „execution-monitor.mjs does not provide an export named executionRecord” oznacza niezgodność plików uruchamianej aplikacji: nowszy serwer oczekuje funkcji, której starszy moduł jeszcze nie ma. Nie jest to błąd historii urządzeń ani konfiguracji użytkownika. Poprawne pliki na GitHub nie zmieniają automatycznie już zbudowanego obrazu. Nawet numer 0.10.2 w HA nie dowodzi kompletności kodu, jeżeli aplikację zbudowano przed uzupełnieniem plików. Restart uruchamia ten sam obraz, a aktualizacja samej integracji HACS nie wymienia /app/src aplikacji.

Wersja 0.10.6 ma nowy numer aplikacji i integracji. Paczka jest zbiorczą różnicą od 0.10.0: zawiera także poprawki 0.10.1 i 0.10.2, które mogły zostać pominięte. Wgraj zawartość ZIP do katalogu głównego repozytorium z zachowaniem podkatalogów. Po udanej publikacji odśwież repozytorium w sklepie aplikacji/dodatków HA i zaktualizuj samą aplikację PV Lab do 0.10.6. Zaktualizuj integrację HACS do 0.10.6, uruchom ponownie HA i odśwież kartę. Nie trzeba odinstalowywać aplikacji, usuwać katalogu /data, ponawiać importu ani zmieniać YAML. Zachowane terminy i Auto pozostają zapisane.

Podczas budowania obrazu kontrolujemy połączenie całego grafu modułów ES w src i public. Kontrola sprawdza istnienie plików oraz rzeczywiste nazwy eksportów, w tym executionRecord, i obsługuje statyczny JSON. Nie wykonuje kodu serwera lub interfejsu, nie wywołuje HA i nie otwiera trwałego /data. Taka sama kontrola działa przed testami publikacji. Zastosowano wbudowany mechanizm modułów Node.js 22, bez dodatkowych pakietów. Negatywny test celowo usuwa eksport i potwierdza odrzucenie mieszanki plików; osobny efekt uboczny dodany w teście potwierdza, że aplikacja nie jest wykonywana podczas tej kontroli.

To naprawa dystrybucji i kontroli budowania. Obliczenia PV, taryfy, progi 15 gr/15%, scenariusze ryzyka, historia Auto oraz detekcja cykli pozostają takie jak w kompletnym 0.10.2. Stan karty zależy od załadowanej integracji i działającej aplikacji; przy problemie połączenia po aktualizacji najpierw potwierdź uruchomienie aplikacji, następnie integracji HA.


## Automatyczne podejrzenie śniegu i zasłonięcia paneli (0.10.6)

W Prognozy i korekty jest sekcja „Automatyczne wykrywanie zasłonięcia paneli”. Pokazuje włączone/wyłączone wykrywanie, przyczynę, pokrycie pomiarami w ostatniej godzinie, oczekiwaną i zmierzoną energię. Po aktywacji pokazuje limit i redukcję pozostałej prognozy całego dostępnego horyzontu; ograniczenie trwa do rozwiązania podejrzenia. Widoczny na wszystkich ekranach komunikat prowadzi do tej sekcji. Karta HA pokazuje krótką informację przy planowaniu. To podejrzenie śniegu lub innej przeszkody, nie potwierdzenie przyczyny; podobny niedobór mogą spowodować np. mgła lub błędna prognoza pogodowa.

Domyślnie wykrywanie jest włączone. Nowa instalacja potrzebuje około godziny nowych, świeżych pomiarów. Sprawdzamy ostatnie 60 minut: co najmniej 57 minut pokrycia, prognozę co najmniej 0,4 kWh i produkcję poniżej 5% oczekiwanej. Słońce musi być co najmniej 5° nad horyzontem. Próbki mocy, statusu i napięć muszą pochodzić z bieżących odczytów i spełniać próg świeżości maxGapSeconds. Nie łączymy luk dłuższych od tego progu, nie używamy importowanych próbek, nieznanego statusu ani wysokiego/brakującego napięcia. Wymagamy statusu z listy normalnych statusów falownika; także przy śniegu status Standby może więc zablokować automatyczne rozpoznanie. W takiej sytuacji można skorzystać z istniejącego ręcznego ograniczenia po obejrzeniu instalacji.

Bez źródła pogody działamy tylko w listopadzie–marcu, gdy co najmniej dwie odczytane prognozy dostawców przewidują moc co najmniej 300 W przez co najmniej 80% poprawnie pokrytego czasu. Ta zgodność nie jest gwarancją poprawnej pogody. Opcjonalnie wpisz własną lokalną encję weather, np. weather.dom, i zapisz. Nie wybieramy automatycznie przypadkowej encji. Używamy stanu snowy/snowy-rainy oraz temperatury z jej atrybutów; °F przeliczamy na °C. Informacja pogodowa musi być nie starsza niż 3 godziny. Śnieg w ostatnich 24 godzinach lub temperatura do 3°C wspierają podejrzenie; poza okresem zimowym wymagamy informacji o śniegu. Same niska temperatura lub opad nie uruchamiają ograniczenia bez pomiarów PV. Nie dodajemy połączenia z nową usługą pogodową ani nowych kluczy API.

Przy zgodności dwóch dostawców bez wsparcia pogodowego limit wynosi 10% bazowej prognozy; ze wsparciem pogody 5%. Nie jest to wyliczone prawdopodobieństwo śniegu ani model topnienia. Dla każdego przyszłego kwadransa całego dostępnego horyzontu wybieramy mniejszą z dotychczasowego wyniku i tego limitu. Dotyczy to także jutra i dalszych dni. To ostrożna dostępność przy nierozwiązanym podejrzeniu, a nie pewna prognoza czasu zalegania śniegu. Nie mnożymy ponownie korekty bieżącej, historycznej, sieciowej ani ręcznej. Nie podnosimy żadnej prognozy, nie zmieniamy pomiarów i wcześniej zapisanych prognoz. W szczegółach kwadransa widać wynik przed ograniczeniem i faktyczny mnożnik. Dzisiejsza pozostała energia, okna i prognoza eksportowana do Energii korzystają z wyniku po ograniczeniu. Dopóki podejrzenie nie zostało rozwiązane, Auto dostaje ograniczoną prognozę również dla kolejnych dni i może wybrać tanią strefę zakupu.

Powrót produkcji jest oceniany na 20 minutach: co najmniej 19 minut poprawnego pokrycia, oczekiwana energia co najmniej 0,1 kWh i produkcja co najmniej 30% oczekiwanej pozwalają stopniowo podnieść limit do zaobserwowanej relacji. Przy co najmniej 70% limit zostaje zdjęty. Brak danych lub noc nie są potwierdzeniem powrotu produkcji; istniejący limit pozostaje aktywny. Rano poprawna produkcja może zdjąć go po około 20 minutach, zamiast oczekiwać pełnej godziny nowego wykrywania. Podejrzenie pozostaje między dniami, także po restarcie, dopóki produkcja wiarygodnie nie wróci lub użytkownik nie potwierdzi odsłonięcia. Nie ma nowej godziny pełnej prognozy każdego ranka.

Wyłączenie pola „Automatycznie ograniczaj prognozę przy podejrzeniu zasłonięcia” natychmiast przelicza prognozę bez tej automatycznej redukcji. Wybór jest trwały po restarcie. Ręczne ograniczenie „Panele zasłonięte” jest oddzielne: wyłączenie automatycznej korekty go nie zdejmuje. Jeśli ręcznie przywrócisz prognozę, a automat nadal jest włączony i ma przesłanki, automatyczny limit może nadal działać. W takim przypadku wyłącz również automat.

Planer i początkowy Auto otrzymują tę samą końcową prognozę. Dla istniejącego Auto kolejna kontrola co 30 minut porównuje oba plany po aktualnej korekcie; nadal obowiązują 15 gr i 15% oszczędności, koszt z ryzykiem, dwie zgodne kontrole, terminy, zajętość sprzętu i zamrożenie ostatnich 15 minut. Stałych godzin nie przesuwamy i nie zatrzymujemy rozpoczętego urządzenia. Podejrzenie śniegu nie jest nowym poleceniem sterującym. W historii decyzji Auto zapisujemy także aktywność, limit i przyczynę tej korekty.

Próbki wskazujące prawie zerową produkcję przy znacznej prognozie w zimowym świetle dziennym oznaczamy przed uczeniem kalibracji; pomiar pozostaje rzeczywistą produkcją. Dni, w których automat aktywował limit, są dodatkowo pomijane przy budowaniu historycznego potencjału wszystkich połaci i całości, aby niedoboru nie uczyć drugi raz jako stałego zacienienia. Surowej historii ani ustawień użytkownika nie zmieniamy i nie usuwamy. Nie przekwalifikowujemy automatycznie wszystkich dawnych zim z samych sum energii.

Plik /data/snow-state.json przechowuje ustawienia, bieżący stan, ostatnie przesłanki, listę wyłączonych z uczenia dni i do 40 ostatnich zmian statusu. Lista dni jest trwała; zajmuje niewiele miejsca i jest niezależna od retencji próbek. Pełny kontekst przeplanowań pozostaje w istniejącym dzienniku Auto. Eksport kopii obejmuje snowState, flagi próbek i dziennik Auto. Nie dodajemy archiwum surowych stanów encji pogody; w próbce są tylko temperatura, stan opadu i czas odczytu, zgodnie z retencją próbek. To ogranicza przyrost danych.


### Sterowanie zasłonięciem paneli z Home Assistant (0.10.6)

Po aktualizacji aplikacji i integracji do 0.10.6 oraz restarcie HA otwórz Ustawienia → Urządzenia i usługi → PV Lab → urządzenie PV Lab. Nowe encje są domyślnie dostępne, można je dodać do zwykłej karty encji dashboardu:

| Encja | Działanie |
| --- | --- |
| binary_sensor.pv_lab_podejrzenie_zasloniecia_paneli | On oznacza nierozwiązane podejrzenie. Atrybuty: przyczyna, procent limitu, czas wykrycia, źródło pogody i ostatnie obserwacje. To nie potwierdzenie obecności śniegu. |
| switch.pv_lab_korekta_zasloniecia_paneli | Włącza lub wyłącza automatyczną korektę. Off zdejmuje automatyczny limit i jest zapamiętywane po restarcie. Niezależne ręczne ograniczenie dostępności pozostaje. |
| select.pv_lab_pogoda_dla_zasloniecia_paneli | Lista rzeczywistych encji weather z HA. Wybierz lokalizację instalacji albo Bez encji pogody. Zapis jest wspólny z aplikacją, bez nowych usług pogodowych i kluczy. |
| button.pv_lab_potwierdz_odsloniecie_paneli | Po obejrzeniu paneli zdejmij podejrzenie. Zaczynamy nowe okno obserwacji od chwili naciśnięcia; nie aktywujemy ponownie limitu z tych samych starych zer. Automat pozostaje włączony i może wykryć kolejne zasłonięcie po nowych pomiarach. Nie włącza żadnego urządzenia fizycznego. |

Nazwy encji mogą mieć przyrostek, jeśli podobna nazwa jest już zajęta. Brak aktualnej odpowiedzi aplikacji daje niedostępność, a nie fałszywe potwierdzenie braku śniegu. Stan przełącznika oznacza włączoną funkcję, stan czujnika oznacza aktywne podejrzenie — przełącznik może być On przy czujniku Off.

Jako pogodę wybierz weather odpowiadającą Twojemu domowi, np. istniejącą encję integracji pogodowej używanej na dashboardzie. Nie wpisuj sensora produkcji Solcast ani Open-Meteo Solar: to źródła prognozy PV, a potrzebna jest encja o domenie weather ze stanem pogody i temperaturą. Listę znajdziesz również w Narzędzia deweloperskie → Stany, filtr weather. Nie można wskazać jednej poprawnej nazwy dla wszystkich instalacji. Brak encji jest poprawnym ustawieniem; wtedy zimą obowiązuje warunek zgodności co najmniej dwóch dostawców PV i wszystkie kontrole jakości.

Odsłonięcie można potwierdzić także przyciskiem w Prognozy i korekty. Ręczne potwierdzenie nie usuwa dawnych pomiarów ani wcześniejszych oznaczeń dni; lista wyłączeń z uczenia pozostaje trwała. Nierozwiązane podejrzenie może trwać kilka dni, dlatego przy jego fałszywym rozpoznaniu użyj przycisku potwierdzenia lub wyłącz korektę. Nie zakładamy automatycznie odsłonięcia po nocy ani po samej dodatniej temperaturze.


## 27. Laboratorium prognozy — pięć etapów (0.11.0)

Laboratorium znajdziesz w zakładce **Prognozy**, pod porównaniem produkcji. Łączy eksperymentalną prognozę ML i cztery kolejne etapy analizy. Wszystkie pięć działa w trybie obserwacyjnym. Żaden wynik nie jest przekazywany do końcowej prognozy, panelu Energia, harmonogramów ani Auto. Sam dobry wynik testu również nie włącza korekty. Dotychczasowa kalibracja, profil historyczny, ryzyko sieci i korekta śniegu nadal działają niezależnie.

### 27.1. Podłączenie ML i automatyczny zapis

Domyślnie włączony jest odczyt `sensor.pv_forecast_total_forecast_curve` i statusu `sensor.pv_forecast_fotowoltaika_model_status`. Jeśli zmienisz nazwy w HA, wskaż je w ustawieniach laboratorium. Status „learning” nie oznacza awarii: gdy nie ma krzywej, PV Lab czeka. Gdy pojawią się poprawne przyszłe przedziały, automatycznie zaczyna je zapisywać. Nie trzeba importować historii ani czekać na ręczne zatwierdzenie. Obecność krzywej nie potwierdza zakończenia uczenia modelu; zapisujemy także jego status i wariant.

Odczyt korzysta z pobieranych już stanów HA. Krzywa musi mieć aktualizację lub raport nie starszy niż 45 minut. Preferujemy `quarters`: P10, P50 i P90 są mocą w W dla kwadransa; dzielimy przez cztery, otrzymując Wh. Zapasowy format `hourly` zawiera Wh w godzinie i jest dzielony równo na cztery kwadranse. Nie odczytujemy sumy dobowej jako przebiegu godzinowego. Daty muszą zawierać strefę czasową, przedziały być wyrównane, a liczby nieujemne i uporządkowane P10 ≤ P50 ≤ P90. Błędna lub nieaktualna krzywa oznacza lukę, nie zero. Rzeczywiste nocne zera są poprawnymi danymi. Wariant użyty w porównaniu ograniczamy fizycznym limitem falownika; zachowujemy również oryginalne P50.

Co 15 minut zapisujemy najnowszą wersję znaną przed rozpoczęciem każdej przyszłej pełnej godziny, do 72 godzin naprzód i tylko przy czterech dostępnych kwadransach końcowej prognozy PV Lab. Zapis bieżący i „na jutro” są oddzielne. Wariant na jutro musi pochodzić z poprzedniego dnia i ostatnich sześciu godzin przed skonfigurowaną godziną zamrożenia. Nie odtwarzamy wcześniejszych prognoz ML z później otrzymanej krzywej. Rozpoczęta godzina nie jest uzupełniana nową prognozą po fakcie.

Wykres w kWh porównuje godzinową prognozę PV Lab, P50 ML oraz zmierzoną produkcję. Dodatkowo można włączyć przedziały P10/P90, wariant pogodowy i wariant ostatnich godzin. Brak linii może oznaczać oczekiwanie na dane albo warunki uczenia; nie jest potwierdzeniem zerowej produkcji. Przedział P10–P90 pochodzi z modelu i wymaga sprawdzenia pokrycia na rzeczywistych pomiarach.

### 27.2. Ocena bez znajomości przyszłości

Każdą prognozę porównujemy z wynikiem tej samej godziny i tego samego trybu. Pierwszeństwo ma potwierdzona statystyka energii AC całej instalacji. W jej braku używamy całkowania poprawnych pomiarów mocy z pokryciem co najmniej 95%. Niepełny wynik czeka do siedmiu dni, potem jest oznaczany jako brak pomiaru, nigdy jako zero. Wynik oceny nie przepisuje zapisanej prognozy.

Tabela pokazuje liczbę wspólnych godzin i dni, średni błąd ważony, zmianę błędu i stan potwierdzenia. Ocena laboratorium używa kary 100% za zawyżenie i 50% za niedoszacowanie; nie zmienia wybranej oceny w dotychczasowych raportach. Godziny całkowicie nocne nie decydują o jakości prognozy PV. Dane z innej konfiguracji źródła, instalacji lub bazy domu nie są mieszane w jednym teście.

Wymagamy co najmniej 100 ocenionych godzin z 14 dni oraz co najmniej 2% mniejszego błędu. Dodatkowo powtarzamy losowanie całych dni 500 razy: górna granica 97,5% różnicy błędów musi pozostać poniżej zera. To ogranicza ryzyko przypadkowej poprawy na kilku godzinach; nie gwarantuje przyszłej przewagi. Nawet status „lepiej w obserwacji” oznacza nadal 0% wpływu. Nie ma przycisku automatycznego włączenia eksperymentu.

### 27.3. Pogoda i niepewność

Puste pole encji pogody korzysta z encji wskazanej dla śniegu, np. `weather.dom`. Można wskazać inną encję `weather.*`. Laboratorium pobiera prognozę godzinową przez usługę HA `weather.get_forecasts` najwyżej raz na 30 minut. Zachowuje czas odczytu. Prognoza pogody starsza niż godzinę nie jest używana do nowych wariantów. Awaria usługi nie blokuje głównego odczytu HA ani Auto. Temperatura w °F jest przeliczana na °C; brak temperatury lub zachmurzenia nie jest zgadywany.

Model pogodowy porównuje wcześniejszą rzeczywistą produkcję z prognozą PV Lab w podobnym zachmurzeniu, porze dnia i horyzoncie. Używa ostatnich 90 dni, wyłącznie wyników rozliczonych przed wydaniem nowego wariantu. Potrzebuje minimum 20 godzin z siedmiu dni. Mediana stosunku produkcji do prognozy jest ograniczona do 0,5–1,5 i stopniowo przybliżana do pełnego wpływu wraz z liczbą obserwacji. Jest to osobny wariant obserwacyjny; nie mnożymy nim prognozy końcowej.

Empiryczny przedział niepewności opiera się na wcześniejszych błędach z ostatnich 60 dni. Powstaje od 70 godzin i 14 dni. Sprawdzamy osobno, jak często pomiar jest poniżej P10 i powyżej P90; oczekiwane wartości to około 10% na każdą stronę. Status pokrycia wymaga 100 ocen i 14 dni, z tolerancją ±5 punktów procentowych. Pokrycie przedziału jest inną miarą niż poprawa błędu P50 i nie jest gwarancją pokrycia kolejnego dnia.

### 27.4. Reakcja na ostatnie godziny

Wariant krótkoterminowy wymaga co najmniej dwóch poprawnie zmierzonych, już zakończonych godzin z ostatnich czterech godzin. Porównuje ich produkcję z wcześniej zapisaną prognozą, a nie z prognozą poprawioną po fakcie. Stosunek ograniczamy do 0,5–1,5. Jego znaczenie maleje wykładniczo ze stałą trzech godzin, wyłącznie dla bieżącego dnia i horyzontu do sześciu godzin. Ten eksperyment nie zastępuje istniejącej korekty bieżącej: porównuje swój wariant z całym dotychczasowym wynikiem, bez dodatkowego odejmowania w rzeczywistym planie.

### 27.5. Połacie i temperatura zużycia domu

Diagnostyka połaci porównuje zmierzoną energię DC każdej połaci z modelem odniesienia, przy podobnej pogodzie i położeniu Słońca. Potrzebuje co najmniej 14 wcześniejszych dni i 10 porównywalnych godzin. Sygnalizuje jednostronny spadek, gdy przez dwa ostatnie dni występują co najmniej dwie takie obserwacje na dzień, poziom jednej połaci spada poniżej 70% odniesienia, a druga pozostaje na co najmniej 80%. Wspólny spadek obu połaci nie jest automatycznie uznawany za problem jednej. To sygnał do sprawdzenia, nie rozpoznanie przyczyny ani korekta prognozy AC. Luki, nieprawidłowy status i nieznana jakość napięcia są wyłączane z uczenia. Samo wysokie napięcie przy normalnej pracy jest ostrzeżeniem; wykrywanie uporczywych różnic paneli ma osobne, bardziej restrykcyjne warunki.

Model temperatury uczy się różnicy między oczyszczoną bazą domu a jej prognozą: osobno wpływu chłodu poniżej 15°C i ciepła powyżej 22°C. Wymaga 100 poprawnych godzin z 14 dni w zgodnej konfiguracji. Starsze obserwacje z 90 dni tracą wagę z połowicznym czasem 21 dni. Baza rzeczywista pochodzi ze świeżych pomiarów domu i odejmowanych urządzeń lub z zamkniętych, kompletnych statystyk energii w identycznej zapisanej definicji pomiaru (rozdział 40). Luka nie jest wypełniana zerem; późniejszy odczyt ma osobny czas poznania i nie może wejść do wcześniejszego treningu. Prognoza temperatury musi być znana w momencie wydania wariantu. Nowe uruchomienia urządzeń nie są ponownie dodawane do modelu bazy. Wynik jest oceniany w laboratorium, nie zmienia planera.

### 27.6. Przechowywanie i uruchomienie

`forecast-lab.json` zawiera ustawienia, status, krótki bufor pogody i oczekujące godziny. `lab-day-RRRR-MM-DD.json` przechowuje zwarte porównania: wydaną prognozę, pogodę znaną przy wydaniu, późniejszy pomiar i jakość. Nie zapisujemy całej odpowiedzi `/states` ani surowych pomiarów pogodowych co minutę. Do obliczeń w pamięci trafia ostatnich 92 dni; starsze pliki pozostają na dysku i są objęte eksportem kopii. Odczyt ML nie usuwa ani nie zmienia historii integracji źródłowej. Zmiana ustawień nie usuwa dawnych porównań.

Uszkodzone pliki eksperymentu są zachowane do odzyskania. Laboratorium wyłącza swój zapis i pokazuje błąd, a główna aplikacja działa dalej. Wyłączenie odczytu w ustawieniach wstrzymuje gromadzenie nowych prognoz; nie usuwa zapisów.

Po aktualizacji nie trzeba ponownie importować wieloletniej produkcji. Jej historia nie zastępuje brakujących prognoz ML i pogody wydanych przed zdarzeniem. Pierwsze modele i oceny pojawiają się dopiero po zebraniu wymaganych danych; proces może trwać dłużej niż dwa tygodnie, ponieważ najpierw uczymy wariant, a potem uczciwie oceniamy jego kolejne prognozy. Wszystkie etapy pozostają obserwacyjne także po osiągnięciu liczebności.


<!-- tab:weather -->
## 28. Pogoda — jakość i źródła (0.12.0)

Osobna zakładka **Pogoda** znajduje się w lewym menu. Dane meteorologiczne są oddzielone od zakładki Prognozy i laboratorium PV. Ocenia prognozy meteorologiczne, a nie gotowe prognozy produkcji Forecast.Solar, Open-Meteo Solar lub Solcast. Nowa encja weather.pv_lab działa niezależnie; aktualizacja nie podmienia źródła istniejącego modelu ML, pogody wybranej dla śniegu, prognozy PV ani Auto.

### 28.1. Dostawcy, możliwości i pochodzenie

Po odczycie HA wykrywamy do 12 encji weather.*. Pomijamy własne encje PV Lab, również rozpoznane po atrybucie pv_lab_weather, aby uniknąć pętli. Z rejestru encji, jeśli jest dostępny, odczytujemy integrację źródłową. Nazwa weather.dom nie potwierdza dostawcy. Rejestr potwierdza integrację, ale niekoniecznie model meteorologiczny. Model i wspólną rodzinę można wpisać po ich sprawdzeniu w konfiguracji źródła.

Wykres ma osobny wybór dnia i parametru; wilgotność na wykresie ma jednostkę %, a jej błąd w tabeli — punkty procentowe. Tabela podaje zakres dat, liczbę godzin i dostępne pola, odsetek udanych prób, wiek od pobrania i znany czas wydania. Dostępność oznacza uzyskanie poprawnej krzywej godzinowej w odpowiedzi HA, nie trafność prognozy. Źródło z krzywą co trzy godziny jest archiwizowane w tej rozdzielczości i oznaczone jako nieobsługiwane godzinowo. Nie dopisujemy sztucznych punktów i nie dzielimy jego opadu na zgadywane godziny.

Usługi mogą współdzielić modele. Met.no jest usługą meteorologiczną, OpenWeatherMap ma różne tryby i zakresy, Pirate Weather łączy modele. Nazwa API nie dowodzi niezależności danych. Niepotwierdzone modele domyślnie należą do wspólnej grupy unresolved. Zmiana grup wymaga wiedzy o pochodzeniu; nie rozdzielaj identycznych źródeł tylko po to, aby zwiększyć ich znaczenie. Prosta średnia jest porównaniem kontrolnym i nie ma takiego zabezpieczenia; mieszanka z wagami uwzględnia grupy.

### 28.2. Archiwizacja w chwili odczytu

Prognozy pobieramy przez weather.get_forecasts, najwyżej co 30 minut, z istniejącego połączenia HA. Odczyty źródeł są niezależne; awaria jednego nie blokuje pozostałych ani głównego PV Lab. Zapis zawiera identyfikator źródła, model lub jego brak, rodzinę, czas pobrania, opcjonalny czas wydania, czas obowiązywania, jednostki, pola nieobecne i odrzucone oraz jawne znaczenie przedziałów. Czas pobrania nie jest przedstawiany jako czas wydania. Wiele integracji HA nie udostępnia czasu wydania; pozostaje on nieznany.

Zapisujemy temperaturę, wilgotność, punkt rosy, zachmurzenie, opad, prawdopodobieństwo opadu, wiatr, kierunek, ciśnienie i natężenie promieniowania w zakresie obecnym w danych. Parametr nieudostępniony przez HA pozostaje brakiem. Warunki pogodowe jako kategoria pochodzą z pojedynczego źródła, nie są średnią napisów. Kierunek wiatru jest łączony wektorowo, a przeciwnie skierowane, znoszące się kierunki dają brak określonego kierunku.

Jednostki kanoniczne: °C, %, hPa, mm, m/s, stopnie i W/m². Obsługujemy m.in. °F, Pa/kPa/inHg/mmHg, km/h/mph/kn oraz cale opadu. Nie zgadujemy jednostki na podstawie wartości. Nie traktujemy Wh/m² jak W/m². Parametr promieniowania oznacza poziome globalne GHI. Typ GHI trzeba potwierdzić zarówno u dostawcy, jak i dla czujnika; nie mieszamy z DNI, DHI ani pomiarem w płaszczyźnie panelu tylko dlatego, że mają tę samą jednostkę. Dla opadu i promieniowania osobno wybierz, czy znacznik czasu oznacza początek czy koniec przedziału, dopiero po sprawdzeniu opisu dostawcy. Przy niepotwierdzonym znaczeniu oryginalne liczby i jednostki są w archiwum, ale parametr nie jest oceniany ani publikowany jako godzinowa suma lub średnia. Prawdopodobieństwo opadu wymaga zgodności przedziału z opadem.

Pliki weather-forecast-RRRR-MM-DD.jsonl są bezstratnie kompresowane GZIP. Zmieniona krzywa jest nowym zapisem, nigdy nadpisaniem wcześniejszej. Dla identycznej krzywej zapisujemy małe potwierdzenie kolejnego odczytu i odwołanie do wcześniejszego odcisku, bez powtarzania całej odpowiedzi. Osobne dzienniki weather-availability zachowują wyniki prób. Nie archiwizujemy całego /states ani danych co minutę dla każdego dostawcy. Archiwum rośnie wraz z rzeczywiście nowymi prognozami; kompresja ogranicza, ale nie zeruje przyrostu.

### 28.3. Pomiary odniesienia i Twoje czujniki

Domyślnie przygotowane są:

| Pomiar | Encja | Zastosowanie |
| --- | --- | --- |
| Temperatura przy domu | sensor.temperatura_na_zewnatrz | Pomocniczy punkt odniesienia; montaż przy gruncie, możliwe nagrzewanie latem rano. |
| Druga temperatura | sensor.parcel_locker_gszv01bapp_temperatura | Oddzielny pomiar porównawczy z paczkomatu około 3 km od domu; nie zastępuje automatycznie pierwszego. |
| Wilgotność | sensor.parcel_locker_gszv01bapp_wilgotnosc | Regionalny pomiar pomocniczy. |
| Ciśnienie | sensor.parcel_locker_gszv01bapp_cisnienie | Regionalny pomiar pomocniczy; trzeba sprawdzić jednostkę i redukcję do poziomu morza. |

Wszystkie te punkty są początkowo niesprawdzone. Od 0.15.8 odniesienie uczenia temperatury wybierasz wspólnie dla publikacji; domyślnie jest to średnia godzinowa obu czujników. Szczegóły rozdział 48. Ich obserwacje mogą być zapisywane i porównywane opisowo, ale nie uczą wag i korekt ani nie potwierdzają zwycięzcy. Zaznaczenie „Sprawdzony montaż i jednostki” jest potwierdzeniem jakości pomiaru, nie przełącznikiem zwiększającym liczebność. Czujnik temperatury do oceny pogody powinien reprezentować temperaturę powietrza w odpowiedniej osłonie i bez wpływu promieniowania słonecznego. Różnica paczkomat minus dom nie mówi samodzielnie, który czujnik jest błędny. Ciśnienia rzeczywistego nie porównuj ze zredukowanym bez zgodnej podstawy.

Starsze punktowe temperatury, wilgotność, ciśnienie i kierunek były porównywane z pierwszym świeżym odczytem do pięciu minut po pełnej godzinie. To dopuszczona tolerancja czasowa, nie idealny pomiar dokładnie w chwili prognozy. Główne odczyty muszą mieć raport HA nie starszy niż pięć minut; drugi czujnik temperatury do porównania może mieć do 15 minut. Raport HA nie zawsze potwierdza fizyczny czas pomiaru zewnętrznej stacji — sprawdź atrybuty integracji przed uznaniem jej za wzorzec.

Opad jest integrowany z natężenia mm/h albo liczony z przyrostu licznika mm; spadek licznika nie jest ujemnym deszczem. Promieniowanie jest średnią z przedziału, a nie jednym odczytem. Dla obu potrzebujemy pokrycia co najmniej 95% godziny i przerw nie większych niż pięć minut. Restart lub brak sensora może pozostawić lukę; nie uzupełniamy jej zerem. Nie mamy obecnie wskazanego deszczomierza ani pyranometru. Produkcja PV nie jest bezpośrednim pomiarem promieniowania ani zachmurzenia.

Pomiary godzinowe oraz drugi czujnik zapisują się w weather-observed-RRRR-MM-DD.json. Zmiana czujnika, jego rodzaju lub potwierdzenia jakości rozpoczyna zgodny nowy zbiór ocen, bez kasowania dawnego archiwum. Obecna implementacja ma jeden podstawowy punkt odniesienia na parametr i dodatkowy pomiar temperatury do kontroli. Nie miesza pomiaru lokalnego i regionalnego w jednym wyniku. Przestawienie punktu odniesienia nie jest dowodem poprawy modelu.

### 28.4. Uczciwe porównanie i znaczenie tabel

Wyprzedzenia wynoszą 1–6, 6–24, 24–48 oraz 48+ godzin, przy czym 6 należy do drugiego, a 24 do trzeciego zakresu. Liczymy je od odczytu, ponieważ rzeczywisty czas wydania często jest nieznany. To wyprzedzenie informacji dostępnej w HA, nie potwierdzony wiek modelu meteorologicznego. Czas wydania, gdy jest dostępny, pozostaje zapisany oddzielnie. Oczekujące porównanie zachowuje najnowszą wersję odczytaną przed granicą danego wyprzedzenia; pełne dzienniki zachowują także wcześniejsze wersje.

Trafność dostawców jest liczona na wspólnych godzinach danego parametru i względem tego samego czujnika. Pokazujemy dni, godziny, daty, MAE oraz średnie zawyżanie (+) lub zaniżanie (−). Dodatkowo porównanie dostawców ma 95% przedział różnicy błędu wyznaczany przez losowanie całych dni. Przedział obejmujący zero nie potwierdza różnicy. W obliczeniu przedziału dni mają jednakową wagę przez ich średnie błędy; pojedynczy dzień z większą liczbą odczytów nie udaje wielu niezależnych dni. Wilgotność i zachmurzenie mają błąd w punktach procentowych, nie procentach względnych. Dla opadu oddzielamy błąd ilości i trafienie wystąpienia ≥0,1 mm: trafienia, pominięcia i fałszywe alarmy. Brier dla prawdopodobieństwa jest dostępny tylko po potwierdzeniu, że u dostawcy prawdopodobieństwo opisuje ten sam przedział i zdarzenie ≥0,1 mm. Inaczej pozostaje brak, zamiast pozornie precyzyjnego wyniku.

„Brak możliwości bezpośredniej oceny” oznacza brak odpowiedniego pomiaru albo wspólnych obserwacji. „Porównanie z niezweryfikowanym czujnikiem” nie jest rankingiem jakości meteorologicznej. Kilka zgodnych godzin ani sama aktualność danych nie potwierdzają lepszej prognozy.

### 28.5. Cztery warianty i test bez danych z przyszłości

Porównujemy: pojedynczego dostawcę wybranego z wcześniejszych wspólnych pomiarów, prostą średnią, stabilną mieszankę z wagami i mieszankę z lokalną korektą temperatury/wilgotności. Gdy wcześniejszych danych jest za mało, „pojedyncze źródło” oznacza wskazane źródło zastępcze, a nie wygrany ranking. Wagi i wybór są zapisywane przy wydaniu. Późniejszy pomiar nie poprawia prognozy ocenianej w tej godzinie.

Wagi uczą się oddzielnie dla parametru i wyprzedzenia po co najmniej 100 wspólnych godzinach z 14 dni i zweryfikowanym pomiarze. Część wagi zawsze pozostaje przy równym podziale pomiędzy rodzinami, a część zależy od wcześniejszego MAE. Źródła tej samej rodziny dzielą jej wagę. Przy dwóch rodzinach jedna może dostać najwyżej 75%, co ogranicza gwałtowne przeskoki; z jedną rodziną nie udajemy wielokrotnego niezależnego potwierdzenia. Nie dodajemy podziałów sezonowych przy niewystarczającej próbie.

Lokalna korekta wymaga własnych wcześniejszych błędów mieszanki, co najmniej 100 godzin i 14 dni. Korekta temperatury jest ograniczona do ±3°C, wilgotności do ±15 punktów procentowych. Dodatkowy wpływ ostatniego znanego odchylenia maleje wraz z horyzontem; nie przenosimy obecnej różnicy bez końca na kolejne dni. Punkt rosy nie przekracza temperatury, procenty pozostają w 0–100%, a opad i prędkość nie są ujemne. Kategorii pogody nie uśredniamy.

Nowe warianty najpierw są oceniane obserwacyjnie. Wybranie publikacji mieszanki wymaga dla danego parametru i horyzontu co najmniej 100 ocen z 14 dni, poprawy MAE co najmniej 2% oraz potwierdzenia różnicy przez 500 losowań całych dni. Górna granica 97,5% różnicy błędu musi być poniżej zera. To warunek wstępny, nie gwarancja jakości jutro. Testowe prognozy powstały wcześniej, zanim znaliśmy oceniane pomiary. Żaden wariant nie jest z góry uznany za skuteczniejszy.

### 28.6. Encja weather.pv_lab i diagnostyka w HA

Po aktualizacji aplikacji i integracji HACS do 0.12.0 oraz restarcie HA w urządzeniu PV Lab pojawi się encja weather.pv_lab (przy zajętej nazwie możliwy przyrostek). Obsługuje aktualne warunki oraz weather.get_forecasts z type: hourly. Warunki bieżące pochodzą ze świeżej encji źródłowej; zweryfikowane czujniki mogą dostarczyć wybrane bieżące pomiary. Prognoza przyszłości jest osobnym przebiegiem. Nie zastępujemy aktualnej temperatury temperaturą z przyszłej godziny.

Przy zbyt starym lub niedostępnym źródle wybieramy kolejne dostępne źródło i pokazujemy jego nazwę. Krzywa źródłowa po dwóch godzinach bez udanego pobrania nie jest publikowana. Bieżący raport encji źródłowej też musi mieścić się w dwóch godzinach. Są to limity od pobrania i raportowania, nie domniemany czas wydania meteorologicznego. Gdy brak poprawnych danych, encja jest niedostępna. Nie prezentujemy starych liczb jako nowego pomiaru.

Dodatkowe sensory urządzenia PV Lab opisują źródło pogody, wiek odczytu w sekundach, dostępność oraz jakość. Są niezależne od dziennej produkcji PV. Atrybuty encji weather zawierają źródło bieżących warunków, informację o ich rodzaju, wybrany wariant i wpływ na PV równy zero. Wybrany wariant i rzeczywiście użyty wariant parametru widać także w aplikacji. Zmiana samego wariantu publikacji lub wstrzymanie archiwizacji nie zeruje wcześniejszej oceny; zmiana danych wejściowych i potwierdzenia pomiaru rozpoczyna nowy zgodny zbiór. Parametr bez potwierdzonej korzyści mieszanki pozostaje przy pojedynczym źródle.

Przykład karty dashboardu:

```yaml
type: weather-forecast
entity: weather.pv_lab
forecast_type: hourly
show_forecast: true
```

Nie wybieramy automatycznie weather.pv_lab jako wejścia istniejących automatów. Nie przestawiamy też pogody wskazanej dla śniegu. Najpierw oceń nową encję obok dotychczasowej.

### 28.7. Przechowywanie, ograniczenia i ML

weather-lab.json zawiera ustawienia, ograniczony bufor źródeł i oczekujące oceny. Archiwa forecast, availability, evaluation oraz observed są trwałe. Ostatnie 92 dni ocen służą bieżącym obliczeniom, a około dziewięć dni pomiarów jest w pamięci do rozliczania oczekujących godzin. Starsze pliki pozostają na dysku. Zapis pełnych krzywych jest kompresowany, a kopia PV Lab i przycisk pobrania archiwum obejmują prognozy, oceny, dostępność i pomiary. Uszkodzenie archiwum pogodowego nie powinno zatrzymać głównego PV Lab; pliki są zachowane, a moduł pokazuje błąd. Gdy nie można odczytać całego archiwum do kopii, eksport zwraca jawny błąd części pogodowej i listę plików zamiast blokować resztę kopii. Oryginalne pliki można nadal pobrać w Pliki i retencja.

Zainstalowana według dostarczonej diagnostyki integracja ML 0.9.9 pobiera Open-Meteo bezpośrednio i nie ma standardowego wejścia weather.*. Sama nowa encja nie podłącza jej do wytrenowanego modelu. Ponadto model potrzebuje m.in. promieniowania GHI/DNI/DHI i zachmurzenia warstwowego; standardowe prognozy HA nie gwarantują tych pól. Nie podmieniamy pogody wytrenowanemu modelowi. Konkretny zakres przyszłego rozszerzenia opisuje ML-WEATHER-EXPERIMENT.md. Porównanie alternatywnego ML wymaga osobnego uczenia, zgodnej historii wejść i kolejnych rzeczywistych prognoz. Nie przedstawiamy go jako wykonanego, gdy tych danych nie ma.

Nowe dane zaczynają się gromadzić po instalacji i pierwszym udanym odczycie. Nie można odtworzyć dawnych prognoz pogodowych z samych stanów encji ani z importu produkcji PV. Pierwsze opisowe różnice mogą być widoczne po zakończonych godzinach; wiarygodna ocena wymaga większej próby i sprawdzonych pomiarów. Przy braku wzorca promieniowania, opadu lub zachmurzenia ich bezpośrednia trafność pozostanie nieoceniona.


## 29. Wariant „Teraz” i wystarczający zapas mocy (0.12.1)

W Planowaniu zużycia oraz w porównaniach na karcie HA pojawia się „Teraz”. To najbliższy dopuszczalny start w obecnym zakresie, na siatce co 15 minut, z co najmniej minutą na zatwierdzenie i przekazanie polecenia. Przykłady: o 12:07 może to być 12:15, a o 12:14:30 — 12:30. Pokazujemy konkretną godzinę. „Teraz” nie oznacza uruchomienia bez zatwierdzenia ani obejścia zajętości sprzętu. Nowe propozycje wspólnego planu nie zaczynają się w czasie, w którym przycisk zatwierdzenia byłby już zablokowany przez istniejący minutowy bufor.

Wariant jest jeden, tylko gdy wybrany zakres zawiera obecną chwilę. Dla „Jutro” lub własnego zakresu zaczynającego się później nie tworzymy fikcyjnego „Teraz”. Co najmniej jeden cykl musi zacząć się o wskazanej godzinie. Kolejne cykle tego samego sprzętu czekają na jego zwolnienie; różny sprzęt może działać równocześnie. Dalej obowiązują terminy zakończenia, dozwolone godziny, kompletna prognoza i ceny oraz limit poboru. Brak pełnego okna daje opis przyczyny, a nie przesunięcie wariantu „Teraz” o kilka godzin. Wariant bierze udział w wyborze najlepszej propozycji, nie jest wyłącznie wierszem informacyjnym.

Oprócz nadwyżki kWh po bilansowaniu liczymy moc w każdym aktywnym odcinku profilu pięciominutowego. Od PV odejmujemy bazę domu, uwzględnione pracujące urządzenia i sumę nowych cykli. Sprawdzamy także istniejący scenariusz mniejszej produkcji PV i większej bazy. Minimalny wynik w całym planie to minimalny zapas mocy w W; wartość ujemna oznacza potencjalny pobór z sieci w części cyklu. Nie wystarczy suma energii z całej godziny. Suma kWh może wyglądać dobrze mimo chwilowego niedoboru.

Gdy plan ma dodatni lub zerowy zapas w każdym takim odcinku również w scenariuszu ostrożnym, dodatkowa nadwyżka później nie jest potrzebna do pokrycia cyklu. Wśród takich planów, w istniejącym limicie 5 gr dopłaty, najpierw porównujemy cenę do grosza. Przy takiej samej cenie wybieramy wcześniejszy start, zamiast nieograniczenie premiować większy zapas. Brak potwierdzonego pokrycia nie jest uznawany za dostateczny zapas. Gdy mocy może zabraknąć, późniejszy termin może nadal wygrać. Na karcie w szczegółach „?” pokazujemy minimalny zapas mocy przy gorszym słońcu.

Przykład: „Teraz” kosztuje 0,00 zł i zachowuje w ostrożnym scenariuszu co najmniej 250 W zapasu; późniejszy plan kosztuje 0,00 zł i zachowuje 1500 W. Polecamy wcześniejszy. Jeśli obecny wariant ma niedobór w części cyklu, a późniejszy go nie ma, nie traktujemy ich jak jednakowo pokrytych tylko z powodu tego samego godzinowego kosztu.

Aplikacja i karta używają tego samego kryterium. Na karcie identyczne harmonogramy „Teraz”, taniej strefy lub szczytu PV są pokazywane raz, z połączonym opisem. Nieaktualny wariant „Teraz” jest ukrywany przy zachowaniu widoczności zatwierdzonego wykonania. Początkowy Auto przy remisie kosztu i ryzyka po zaokrągleniu do grosza również preferuje wcześniejszy plan z dostatecznym pokryciem. Przeplanowanie już zatwierdzonego Auto nadal wymaga dotychczasowych oszczędności 15 gr i 15%, potwierdzenia i pozostałych zabezpieczeń. Sam większy zapas później nie wystarcza do zmiany zaakceptowanego planu. Stałych godzin i rozpoczętych cykli nie przestawiamy.

Zapas opiera się na prognozie i uśrednionych odcinkach profilu, nie na gwarancji produkcji ani pomiarze każdej sekundy. Przy małej historii istniejący ostrożny scenariusz może używać roboczego marginesu 25%; nie nazywamy go prawdopodobieństwem awarii. Nie zmieniamy algorytmu prognozy PV, danych pogodowych, taryfy, sposobu bilansowania ani zapisanej historii.


## 30. Porównania laboratorium i opisy cykli (0.12.1)

### 30.1. Modele na głównych wykresach i w raportach

W „Porównanie prognoz i produkcji” można włączyć ML, model pogody, korektę bieżącą i medianę przedziału niepewności z laboratorium. ML jest domyślnie widoczny, pozostałe przełączniki są wyłączone. Są to osobne eksperymentalne serie: nie dodajemy ich do wyniku PV Lab, wag dostawców, Energii ani Auto. Diagnostyka połaci i model zużycia domu nie są prognozą produkcji, więc pozostają w laboratorium.

W kWh porównujemy energię tej samej pełnej godziny. W W modele laboratoryjne pokazują średnią godzinową (kWh × 1000), a dostawcy zachowują swoje kwadranse; nie dorabiamy modelom nieistniejących szczegółów kwadransowych. Mediana przedziału to P50, a nie cały zakres P10–P90. Wyłączenie serii zmienia tylko widok. Archiwalne dni korzystają z oryginalnych zapisów i wybranego trybu: plan z poprzedniego wieczoru albo ostatnia prognoza sprzed godziny. Dane z bieżącej konfiguracji obejmują ostatnie 92 dni załadowanego archiwum laboratoryjnego. Brak zapisu jest przerwą, a nie zerem; późniejszy odczyt nie uzupełnia prognozy po fakcie.

W „Prognoza a produkcja” ML ma osobną kolumnę w tabeli godzinowej i przełącznik na wykresie. Sekcja „Laboratorium a produkcja” używa tego samego zakresu dat i trybu oceny. Pokazuje wykres ostatniego zapisanego dnia, tabelę wszystkich godzin zakresu oraz średni błąd bezwzględny każdej metody i PV Lab na dokładnie tych samych godzinach. Każda metoda może mieć inne pokrycie: nie należy z tych osobnych par tworzyć rankingu między metodami. Dotychczasowy ranking dostawców i jego wybrana kara za niedoszacowanie pozostają niezależne. Na wykresie produkcji są również serie eksperymentalne dla przyszłych godzin, kiedy zapis już powstał.

### 30.2. Własne opisy i wyszukiwanie cykli

W „Profile urządzeń” → „Wybierz cykle do profilu” każdy cykl ma pole „Twój opis programu”. Wpisz np. „Eco 50°C” i kliknij „Zapisz opis”. Możesz też nadać wspólny opis zaznaczonym cyklom. Limit opisu wynosi 300 znaków; pusty opis usuwa tylko komentarz. Pole wyszukiwania filtruje po opisie, a „Zaznacz widoczne” wybiera pokazane wyniki. Wcześniej zaznaczone cykle pozostają zaznaczone po samym filtrowaniu — sprawdź licznik, ewentualnie użyj „Odznacz wszystkie”.

Komentarz jest częścią trwałego zapisu cyklu w appliance-profiles.json i kopii danych. Ponowny odczyt historii aktualizuje pomiar, zachowując własny opis. Opisy nie zmieniają energii, czasu ani istniejących profili. Cykle, także po wygaśnięciu historii Recordera, pozostają do ręcznego usunięcia.

### 30.3. Ręczny podział połączonych programów

Pod wybranym cyklem rozwiń „Obejrzyj i podziel cykl”. Zobaczysz cały zapis mocy ze skalą W i godzinami. Każdy słupek to do 5 minut. Kliknij słupek, od którego zaczyna się następny program; ponowne kliknięcie usuwa granicę. Kolory i numery oznaczają osobne cykle, a pod wykresem widzisz ich zakres, czas i energię. Możesz przewijać dłuższy wykres poziomo. Nie wpisujesz minut z pamięci. Po sprawdzeniu wybierz „Zapisz … osobne cykle” i potwierdź. Dozwolonych jest do 20 granic między słupkami. Używamy zapisanego przebiegu 5-minutowego, więc nie odtwarzamy dokładniejszej chwili przełączenia programu. Suma energii i zakres czasu części są identyczne z oryginałem, także z pauzami między programami. Każda część dziedziczy opis, który można później zmienić.

Oryginał zastępujemy częściami i oznaczamy jako świadomie zastąpiony, aby ponowny import nie połączył ich z powrotem. Zapisane już profile pozostają bez zmian; nowy profil buduj z właściwych części. Osobny przyrost licznika i chwilowy szczyt mocy części są nieznane i oznaczane kreską. Średnia moc oraz energia wynikają z zachowanego przebiegu. To ręczna korekta granic cykli, nie automatyczne rozpoznawanie nazw programów.


## 31. ML w ocenach, ranking pogody i wizualny podział (0.12.2)

### 31.1. ML w tabeli godzinowej i ocenach

Eksperymentalna prognoza ML jest widoczna w „Porównanie prognoz i produkcji”, „Prognoza godzina po godzinie” oraz „Prognoza a produkcja”. Jej udział w końcowej prognozie, Energii i Auto nadal wynosi 0%. Tabela godzinowa pokazuje ML w tej samej jednostce kWh, z tym samym oznaczaniem najlepszej i najgorszej prognozy po zakończeniu godziny. W trwającej godzinie częściowej produkcji nie porównujemy z prognozą pełnej godziny.

W „Czy PV Lab poprawia wynik?” każdy horyzont ma dodatkowe porównanie z ML na wspólnych zapisanych godzinach. Obok niego pozostaje osobne porównanie „Bez ML — pełna dostępna historia”; krótsza historia nowego źródła go nie ogranicza. Stosujemy wybraną karę za niedoszacowanie, tak samo jak w pozostałych ocenach. Nie pokazujemy pełnej doby ML, jeśli brakuje choć jednej wymaganej godziny produkcyjnej. Godziny z innego zestawu dostępnych źródeł tworzą osobne grupy, których nie należy porównywać jak jednego rankingu.

„Średni błąd na wspólnych godzinach wybranego zakresu” uwzględnia ML, gdy ma zapis sprzed początku godziny i pomiar, wraz z kompletem włączonych dostawców. Wszystkie słupki tego porównania są wtedy liczone na tych samych godzinach. Gdy takich godzin nie ma, widoczne pozostaje dotychczasowe porównanie i informacja o oczekiwaniu na ML. Te oceny wykorzystują ostatnie 7 dni dostępnego szczegółowego raportu. Szersze archiwum obserwacji ML pozostaje w sekcji laboratoryjnej; nie odtwarzamy prognoz dostawców po fakcie.

### 31.2. Ranking dostawców pogody i widoczność linii

W zakładce Pogoda ranking dostawców dotyczy wybranego parametru i wyprzedzenia. Dostawcy są ułożeni od najniższego średniego błędu bezwzględnego MAE na wspólnych godzinach względem jednego czujnika. Remis oznacza to samo miejsce. Warianty mieszane pozostają w rozwijanej sekcji „Szczegóły ocen i wariantów pogody”; nie są udawane jako niezależni dostawcy.

Najniższy błąd w próbie nie oznacza jeszcze potwierdzonej przewagi. Taką przewagę oznaczamy dopiero po spełnieniu dotychczasowych warunków: sprawdzony czujnik, co najmniej 14 dni i 100 godzin oraz przedział różnicy błędów potwierdzający przewagę. Bez właściwego pomiaru nie ogłaszamy zwycięzcy. Przy niezweryfikowanym czujniku wynik jest pomocniczy. Dostępność danych pozostaje osobną informacją od trafności.

Przełączniki przy wykresie włączają i wyłączają linie poszczególnych źródeł oraz Pogody PV Lab. Zmieniają wyłącznie prezentację; pobieranie, archiwizacja, oceny oraz publikowana encja weather.pv_lab pozostają zgodne z zapisanymi ustawieniami. Włączenie źródła do pobierania zmieniasz w osobnym formularzu ustawień pogody.

### 31.3. Podział cyklu na wykresie

Szczegółowy sposób wyboru granic i zachowania historii opisano w rozdziale 30.3. Wykres jest ładowany dopiero po rozwinięciu wybranego cyklu, aby długa lista zapisów nie spowalniała aplikacji. Wysokość słupka oznacza średnią moc w danym odcinku, a jego szerokość odpowiada jednemu zapisanemu odcinkowi do 5 minut. Końcowy niepełny odcinek zachowuje rzeczywisty czas i energię. Przerwy między programami można przydzielić do wybranej części; nie usuwamy z nich energii i nie zgadujemy nazw programów. Opisy części edytujesz po zapisaniu podziału.


## 32. Historyczna prognoza pogody a pomiar (0.12.5)

### 32.1. Pięć ocenianych wersji prognozy

W zakładce Pogoda główna sekcja „Pogoda: prognoza a pomiar” jest na początku strony. Wybierasz dzień, parametr i wersję:

| Wersja | Co dokładnie porównujemy |
| --- | --- |
| Dwa dni wcześniej | Ostatni odczyt z dnia D−2, znany do godziny 20:00 czasu instalacji, dla każdej godziny dnia D. |
| Dzień wcześniej | Ostatni odczyt z dnia D−1, znany do godziny 20:00 czasu instalacji, dla każdej godziny dnia D. |
| Aktualna w tym dniu | Ostatni odczyt z dnia D, sprzed początku ocenianej godziny. Każda godzina może mieć inną wersję; to nie jeden stały plan z rana. |
| Rano tego dnia | Ostatni odczyt z dnia D znany do 08:00, dla godzin od 08:00. |
| Po południu tego dnia | Ostatni odczyt z dnia D znany do 14:00, dla godzin od 14:00. |

To czas, w którym prognoza była znana PV Lab, nie dowód, że dostawca wydał ją dokładnie o 20:00. Jeśli ostatni odczyt był o 19:30, taki czas zobaczysz w szczegółach. Tam znajduje się też czas wydania przez dostawcę, jeśli HA go udostępnia; w przeciwnym razie „czas nieznany”. Dni liczymy kalendarzowo w strefie instalacji, z poprawną obsługą zmiany czasu. „Dwa dni wcześniej o 20:00” nie oznacza dokładnie 48 godzin przed każdym punktem dnia.

Prognozy można nadal pobierać co 30 minut dla bieżącego działania. Nie oznacza to tak częstej zmiany ocenianej wersji D−1 lub D−2: po ich terminie są zamrożone. Późniejsze aktualizacje i pomiary nie poprawiają wcześniejszych prognoz.

### 32.2. Naprawione uzupełnianie pomiarów HA

Starszy odczyt pogody zapisywał bieżącą temperaturę tylko w pierwszych pięciu minutach godziny. Nie importował średnich z HA, co mogło dawać luki mimo dostępnych statystyk. Nowy widok korzysta ze średnich godzinowych HA dla temperatury, wilgotności, ciśnienia i innych obsługiwanych wielkości. Nie wymaga, aby czujnik raportował zmianę co minutę.

Po uruchomieniu automatycznie uzupełniamy ostatnie siedem dni, następnie najwyżej raz na godzinę ostatnie dwa dni. W razie luk w najnowszych dwóch dniach próbujemy użyć szczegółowej historii Recordera: liczymy średnią ważoną czasem utrzymywania stanu przy pokryciu co najmniej 95%. Nie zastępujemy nią dostępnej średniej ze statystyk HA. Stan unknown/unavailable przerywa pokrycie, brak jednostki nie jest zgadywany, a rzeczywiste zero i ujemne temperatury są prawidłowe.

Przycisk „Uzupełnij pomiary z HA” pozwala ręcznie wybrać 1–92 dni. Pokazujemy czas odczytu, liczbę wartości i ewentualny błąd. Średnia staje się dostępna po zakończeniu godziny i zapisaniu statystyk przez HA, więc najnowszy punkt może pojawić się z opóźnieniem. Nie udajemy częściowej godziny jako pełnej. Kierunku wiatru nie uśredniamy zwykłą średnią arytmetyczną. Opad jest sumą godzinową obliczoną oddzielnie z historii natężenia lub licznika, nigdy średnią licznika. Przy ręcznym uzupełnieniu korzystamy ze szczegółowej historii wybranego zakresu do 92 dni; dostępność zależy od retencji Recordera. Automatyczny odczyt szczegółów pozostaje ograniczony do dwóch ostatnich dni.

Każdy pomiar zachowuje encję, jednostkę, metodę i czas odczytu. Zmiana czujnika nie pozwala użyć pomiaru innej encji. Potwierdzenie montażu oraz oznaczenie lokalny/regionalny pozostają zgodne z ustawieniami. Niepotwierdzony czujnik przy domu daje ocenę pomocniczą, a paczkomat jest punktem regionalnym. Sam import nie potwierdza jakości montażu.

### 32.3. Wykres, błędy i ranking według wyprzedzenia

Niebieska linia i znaczniki pokazują pomiar odniesienia, teraz jako średnią godzinową. Pozostałe linie to oryginalne prognozy dostawców z wybranej wersji. Przełączniki zmieniają tylko widok. Skala dopasowuje się do danych, także dla ciśnienia i ujemnych temperatur. Wilgotność i zachmurzenie są ograniczone do 0–100%, a błąd liczymy w punktach procentowych.

Tabela godzinowa podaje prognozę, pomiar i podpisany błąd. Plus oznacza zawyżenie, minus niedoszacowanie. Porównanie prognozy godzinowej z godzinową średnią czujnika jest jawnie opisane; nie przedstawiamy średniej jako pomiaru z dokładnej sekundy na początku godziny. Braki są kreską, nie zerem. Bez właściwego pomiaru danego parametru nie oceniamy jego trafności.

„Ranking dostawców” jest osobny dla D−2, D−1, wersji bieżącej, porannej i popołudniowej. Wykorzystuje maksymalnie 90 dni i wyłącznie wspólne zakończone godziny z prognozą każdego dostawcy oraz pomiarem tego samego skonfigurowanego czujnika. Pokazuje MAE, liczbę dni i godzin oraz jakość odniesienia. Najniższy błąd w próbie nie jest automatycznie dowodem trwałej przewagi; mała próba i niepotwierdzony czujnik są opisane. Niżej pozostaje osobna ocena wybranego dnia.

Starsze porównania 1–6, 6–24, 24–48 i 48+ godzin są zachowane w szczegółach technicznych. Ich dotychczasowa nauka mieszanek i publikacja weather.pv_lab nie są automatycznie zastępowane nowymi rankingami kalendarzowymi. Nowa analiza nie zmienia prognozy PV ani Auto.

### 32.4. Odtwarzanie istniejących zapisów i przechowywanie

Podczas pierwszego uzupełnienia oraz jednorazowo po przejściu z wersji trzech horyzontów odczytujemy co najmniej siedem dni już zapisanych dzienników weather-forecast i wybieramy wyłącznie prognozy faktycznie odczytane przed właściwym terminem. Ręczny większy zakres uzupełnienia ponawia ten odczyt dla wybranego zakresu, do 92 dni. Jeśli w dzienniku brak odpowiedniej prognozy, zostaje brak — nie tworzymy jej z późniejszego modelu ani z pomiaru. Obsługujemy również zapisy odsyłające do wcześniejszej niezmienionej krzywej, jeśli jej oryginał jest dostępny.

Nowe odczyty zapisują odpowiednie wersje na kolejne dni bez potrzeby ręcznej migracji. Pliki weather-calendar-RRRR-MM-DD.json zawierają wybrane oryginalne prognozy oraz pomiary godzinowe, a weather-verification.json stan uzupełnienia. W pamięci jest do 92 dni; starsze pliki pozostają na dysku. Eksport pogody i kopia PV Lab zawierają również nową część weryfikacji. Nie usuwamy dawnych dzienników, ocen, ustawień ani pomiarów.

### 32.5. Wydajność i ograniczenia

Pomiary uzupełniają się w tle i nie blokują podstawowego odczytu PV ani Auto. Szczegóły wybranego dnia są pobierane osobno, zamiast przesyłania całego archiwum przy każdym odświeżeniu. Zmiana parametru lub widoczności linii nie wymaga ponownego pobrania pomiarów z HA. Większy ręczny zakres może potrwać dłużej.

Weryfikacja temperatury nie zastępuje pomiaru opadu czy promieniowania. Pogoda z innej usługi i produkcja PV nie są pomiarem temperatury na posesji. Błędy archiwum są jawne, a uszkodzone pliki pozostają do odzyskania. Rozwiązanie nie wymaga kluczy do kolejnych serwisów ani nowych zależności.


## 33. Dzisiejsze cykle urządzenia i przyczyny pominięcia (0.12.4)

W „Profile urządzeń” przycisk „Odczytaj ostatnie 24 godziny” pobiera szczegółową historię skonfigurowanej encji mocy do czasu rozpoczęcia odczytu. Dla pralki jest to domyślnie sensor.gniazdkopomiarpralka_energy_power. Sam bieżący stan w HA lub godzinna statystyka energii nie zastępują przebiegu mocy potrzebnego do odtworzenia programu.

Nowa karta „Dzisiejszy zapis mocy urządzenia” pokazuje czas ostatniego importu, ostatnią dostępną zmianę i moc, liczbę poprawnych odcinków oraz wykres średniej mocy co 5 minut. Stały stan między zmianami jest utrzymywany zgodnie z historią Recordera; unknown/unavailable pozostają luką, a nie zerem. Jeśli historia w ogóle nie podaje jednostki, odczytujemy W/kW z konfiguracji tej samej encji i jawnie opisujemy takie użycie. Nie zastępujemy dawnych pomiarów jej aktualną mocą i nie nadpisujemy znanej, lecz nieprawidłowej jednostki.

Po praniu automat nadal czeka na ustawiony czas niskiego poboru, domyślnie 20 minut poniżej 5 W. To zabezpieczenie przed potraktowaniem pauzy jako końca programu. Teraz widzisz, czy trwa praca, oczekiwanie na potwierdzenie końca, brak początku albo luka danych, oraz kiedy ponowić odczyt. Zakończone, ale pominięte cykle mają dostępne przyczyny z godzinami; nie zmieniamy progów po cichu.

Jeśli program rzeczywiście się zakończył, ale nie został automatycznie rozpoznany, rozwiń „Wskaż cykl ręcznie na wykresie”. Kliknij pierwszy i ostatni odcinek programu, sprawdź pola czasu i wybierz „Zapisz cykl z tego zakresu”. Można też ustawić godziny w polach. Zakres musi mieścić się w odczytanej historii, obejmować odcinki co 5 minut o pokryciu co najmniej 95%, zawierać co najmniej 0,01 kWh i trwać do 24 godzin. Luki nie są uzupełniane zerem. Odcinki trwającej, niepełnej pięciominutówki nie są jeszcze dostępne do zapisu.

Ręczny wybór potwierdza granice zakończonego programu; nie potwierdza ich automat i nie steruje switchem. Energia pochodzi z wybranych pomiarów. Chwilowy szczyt i niezależny przyrost licznika są oznaczane jako nieznane. Już istniejącego, pokrywającego się cyklu nie dublujemy — można go obejrzeć i podzielić. Późniejsza automatyczna analiza tej samej konfiguracji nie nadpisuje ręcznie wybranego zakresu. Nowy cykl można opisać i zaznaczyć do profilu, a stare cykle i zapisane profile pozostają bez zmian.

Przechowujemy tylko kompaktowy bufor ostatnich 24 godzin z ostatniej analizy oraz wybrane, trwałe cykle. Nie zapisujemy całej surowej odpowiedzi historii HA. Nowy import aktualizuje bufor diagnostyczny; nie usuwa zapisanych wcześniej cykli. Jeśli HA nie zwróci szczegółowej historii encji, zobaczysz komunikat wskazujący źródło i Recorder, zamiast pustego „udanego” importu.


## 34. Rano i po południu, opad w Mielcu i wspólne próbki ML (0.12.5)

### 34.1. Dwie stałe wersje tego samego dnia

W Pogoda wybierz dzień i wersję „Rano tego dnia · do 08:00” albo „Po południu tego dnia · do 14:00”. Godziny są liczone w strefie instalacji. To granice czasu odczytu przez PV Lab, a nie deklaracja czasu wydania u dostawcy. Wcześniejsza wersja nie zmienia się po terminie; ostatni odczyt przed terminem jest widoczny w szczegółach godziny. Odczytu dokonanego już po początku ocenianej godziny nie uznajemy za jej prognozę.

Rozwiń „Porównaj rano i po południu · ten sam dzień”. Wykres pokazuje obie oryginalne wersje: rano linia przerywana, po południu ciągła; kolor identyfikuje źródło. Niebieskie punkty to pomiar odniesienia. Każdą linię możesz ukryć. Wykres obejmuje wspólną przyszłą część dnia od 14:00. Tabela porównuje średnie bezwzględne błędy obu wersji na dokładnie tych samych zakończonych godzinach z pomiarem i prognozami wszystkich porównywanych dostawców. Rankingi 90 dni dla obu wersji są osobne. Jedna lepsza aktualizacja nie dowodzi trwałej przewagi.

Nie oceniamy prognozy popołudniowej na godzinach porannych, które już minęły. Jeśli aplikacja rozpoczęła zbieranie dopiero po 08:00, poranna wersja może być pusta. Korzystamy z wcześniejszych dzienników tylko wtedy, gdy rzeczywiście zawierają odpowiednio wczesny odczyt. Nie dorabiamy historii z obecnej pogody. Znaczenie dnia i chwili odczytu pozostaje poprawne także przy zmianie czasu.

### 34.2. Nowe źródła IMGW i Mielec

Encje weather.imgw_prognoza_podleszany i weather.mielec są automatycznie wykrywane w HA i mają pierwszeństwo znalezienia w ograniczonej liście do 12 źródeł. Istniejące wyłączenia źródeł i ustawienia pozostają zachowane. Każdy dostawca jest pobierany niezależnie, najwyżej co 30 minut. W tabeli źródeł sprawdzisz dostępność, zakres, parametry i błąd odpowiedzi.

Sama nazwa encji nie dowodzi, że to inny model niż w pozostałych źródłach. Dopóki pochodzenie modeli nie jest potwierdzone, źródła nie uzyskują sztucznej niezależności w mieszance. Produkt o rozdzielczości trzech godzin nie jest rozciągany na sztuczne godziny. Opad wymaga też potwierdzenia, czy znacznik czasu oznacza początek czy koniec przedziału. Surowa prognoza jest przechowywana również wtedy, gdy nie nadaje się jeszcze do oceny godzinowej.

### 34.3. Opad całkowity, deszcz i śnieg

W ustawieniach pogody tabela „Opad w Mielcu — dostępne czujniki” pokazuje cztery wskazane encje: sensor.mielec_opad, sensor.mielec_intensywnosc_opadow, sensor.mielec_intensywnosc_opadow_deszczu i sensor.mielec_intensywnosc_opadow_sniegu. Obok są wartość i jednostka z HA, czas stanu oraz rola lub powód pominięcia.

Przy pierwszym wykryciu bez ustawionego odniesienia opadu wybieramy całkowitą intensywność, jeśli ma poprawną wartość i jednostkę mm/h lub in/h. Alternatywą jest sensor.mielec_opad z jednostką mm/in/cm i state_class total_increasing. Zwykła wartość w mm bez potwierdzonego znaczenia nie jest samowolnie uznawana za licznik. Odkrywanie nie nadpisuje istniejącego czujnika ani nie przywraca wyboru, który później ręcznie usunięto. Inny czujnik możesz wskazać w „Pomiary odniesienia”.

Automatyczny wybór ma rodzaj regionalny i jest niepotwierdzony. Jednostka nie dowodzi, że encja jest faktycznym pomiarem stacji, a nie przetworzoną prognozą. Potwierdź jej pochodzenie, znaczenie i montaż przed zaznaczeniem potwierdzenia. Tylko wtedy ocena może być podstawą potwierdzonego uczenia istniejących wariantów pogody. Wynik regionalny nie jest równoznaczny z warunkami na posesji.

Do opadu całkowitego nie dodajemy ponownie deszczu i śniegu. Składowe pozostają pomocniczym podglądem bieżących wartości z HA. Dla śniegu nie zakładamy, że wysokość śniegu jest równoważna ilości wody, i nie używamy tych encji do automatycznej zmiany dotychczasowej korekty zasłonięcia paneli.

W historii porównujemy sumę godzinową w mm. Dla natężenia całkujemy utrzymany w Recorderze stan w czasie; dla licznika wykorzystujemy tylko nieujemne przyrosty pomiędzy odczytami odległymi najwyżej o 15 minut. Ujemny skok licznika, nieznany stan, niezgodna jednostka i niepełne pokrycie nie stają się suchą godziną. Wymagamy co najmniej 95% pokrycia. Nie ekstrapolujemy końcowego odczytu licznika. Krótkie przyrosty przecinające granicę godziny rozdzielamy proporcjonalnie do czasu, co jest oszacowaniem ich położenia. Zero natężenia jest poprawnym pomiarem. Brak prognozy opadu ze znanym przedziałem nie pozwala ocenić jej trafności, nawet gdy pomiar już jest.

Nowe dane służą ocenie jakości pogody. Wybór publikowanego wariantu weather.pv_lab pozostaje zgodny z konfiguracją i wcześniejszymi warunkami potwierdzenia przewagi. Nowe rankingi poranne i popołudniowe nie przełączają samodzielnie źródła pogody i nie wpływają na produkcję PV ani Auto.

### 34.4. ML w tabeli dostawców

„Prognozy dostawców” pokazuje również wiersz „ML — eksperyment”. Oryginalna wartość to suma P50 z aktualnie odczytanej krzywej w danym dniu, przeliczona z Wh na kWh. „Po samym limicie” ogranicza oddzielnie każdy kwadrans do limitu falownika. ML nie przechodzi kalibracji dostawców, więc ta kolumna ma opis „Nie kalibrujemy ML”, a udział wynosi 0%. Niepełna krzywa jest opisana jako niepełna; brak świeżej krzywej pozostaje kreską, nie zerem. Dostępne nocne zera nie zastępują brakujących godzin światła dziennego. Tabela porównuje sumy energii, nie stanowi rankingu trafności.

### 34.5. Dwie odrębne oceny w Prognoza a produkcja

W „Czy PV Lab poprawia wynik?” dla obu horyzontów pokazujemy dwa osobne zestawienia: „Bez ML — pełna dostępna historia” i „Porównanie z ML — tylko wspólny okres”. Przy każdym widać rzeczywiste daty dostępnych danych i liczbę dni; przy ML również liczbę wspólnych godzin. Pierwszy korzysta z dotychczasowych podsumowań raportu, drugi z godzin, dla których istnieją wcześniejsza prognoza ML, pozostałe prognozy i poprawny pomiar. Każdy zestaw dostawców jest oceniany tylko na identycznych godzinach w swoim zestawie. Okresy z lukami nie oznaczają pełnych kolejnych dni.

Wykresy „Średni błąd na wspólnych godzinach wybranego zakresu” także pokazują obie próbki oddzielnie. Nie zastępujemy całego okresu dostawców krótkim okresem ML. Data, liczba dni i godzin są jawne. Skala słupków jest osobna dla każdego zestawienia; porównuj liczby wewnątrz danej próbki. To zwykły średni błąd, podczas gdy tabela główna zachowuje wybraną karę za zawyżenie i niedoszacowanie.

Zakres nadal ogranicza retencja raportu: szczegóły godzinowe siedem dni, dobowe podsumowania 30 dni, dalej istniejące sumy miesięczne i roczne. Nowy widok nie odtwarza po fakcie brakujących szczegółów ML. Pełna doba z ML wymaga kompletu godzin produkcyjnych. Nie porównuj MAE ML z dwóch dni z MAE innego źródła z całego miesiąca jako jednego rankingu. Krótka próbka pozostaje wstępna; udział ML w końcowej prognozie i Auto nadal wynosi 0%.


## 35. Temperatura: dom, paczkomat i średnia (0.12.6)

W Pogoda → „Pogoda: prognoza a pomiar” wybierz parametr Temperatura. Nowe pole „Odniesienie temperatury” pozwala przełączać trzy niezależne oceny:

| Odniesienie | Dane |
| --- | --- |
| Czujnik przy domu | Czujnik temperatury ustawiony jako podstawowy w Pomiary odniesienia, domyślnie sensor.temperatura_na_zewnatrz. |
| Paczkomat | Drugi czujnik temperatury ustawiony w pogodzie jako porównawczy, domyślnie sensor.parcel_locker_gszv01bapp_temperatura. |
| Średnia obu czujników | (Średnia godzinowa domu + średnia godzinowa paczkomatu) / 2. |

Wybrany wariant zmienia pomiar na historycznym wykresie, błędy w tabeli godzinowej, ranking 90 dni oraz ocenę wersji porannej i popołudniowej. Wszystkie pięć horyzontów zachowuje swój wcześniejszy termin prognozy. Przełączenie nie pobiera ponownie prognoz z HA i nie zapisuje innego podstawowego czujnika w konfiguracji. Nie zmienia publikowanej pogody, prognozy PV, wag dostawców ani Auto. Inne parametry pogody nadal używają dotychczasowych odniesień.

### 35.1. Rankingi obok siebie na identycznych godzinach

Tabela „Czy odniesienie zmienia ranking temperatury?” pokazuje każdego dostawcę oraz jego średni błąd w °C i miejsce osobno dla domu, paczkomatu i średniej. Wszystkie trzy kolumny mają dokładnie tę samą próbkę: zakończone godziny z obu poprawnych pomiarów oraz prognozami wszystkich porównywanych dostawców, dla wybranego horyzontu, maksymalnie z ostatnich 90 dni. Obok widać liczbę godzin, dni z danymi oraz rzeczywisty zakres dat. Remisy mają wspólne miejsce; kolejny wynik zajmuje miejsce po liczbie poprzedzających go źródeł.

To porównanie pozwala zauważyć, czy kolejność wynika z wybranego czujnika. Główny ranking dla jednego wybranego czujnika poniżej może zawierać więcej godzin, jeżeli drugi czujnik ma luki. Liczebność jest jawna; wyników o różnych liczebnościach nie traktuj jako jednego wspólnego rankingu. Brak wspólnej próbki daje komunikat, a nie automatyczne użycie samego czujnika domu.

### 35.2. Zasady średniej i jakość odniesienia

Średnia powstaje wyłącznie z dwóch różnych czujników, dla tej samej rzeczywistej godziny. Najpierw normalizujemy wartości do °C. Poprawne są zera i temperatury ujemne. Oba odczyty muszą być prawidłowymi średnimi godzinowymi; nie mieszamy pomiaru chwilowego ze średnią ani godzin sąsiadujących. Gdy brakuje jednego odczytu, średnia pozostaje brakiem. Unknown, unavailable i brak jednostki nie stają się zerem. W przypadku braków szczegółowej historii nadal obowiązuje pokrycie co najmniej 95% opisane w rozdziale 32.

Paczkomat około 3 km od domu jest punktem regionalnym i pozostaje odniesieniem pomocniczym. Czujnik przy domu może być nagrzewany rano lub pokazywać mikroklimat przy gruncie. Średnia nie usuwa automatycznie tych błędów i nie jest trzecim pomiarem rzeczywistej temperatury na posesji. Dlatego nie oznaczamy jej jako potwierdzonego wzorca i nie uczymy na jej podstawie automatycznych korekt.

W szczegółach tabeli zobaczysz identyfikatory obu aktualnie ustawionych encji i informację o jakości. Po zmianie encji nie wykorzystujemy pomiarów poprzedniego czujnika; nową historię można uzupełnić przyciskiem z HA. Wybranie tej samej encji jako obu źródeł nie daje sztucznego potwierdzenia ani średniej dwóch czujników.

### 35.3. Odczyt i przechowywanie

Po aktualizacji jednorazowo uzupełniamy ostatnie siedem dni obu czujników. Później, najwyżej raz na godzinę, uzupełniamy dwa ostatnie dni, razem z pozostałymi pomiarami. Oba czujniki trafiają do jednego zapytania o godzinowe średnie HA. Gdy statystyk brak, korzystamy z dostępnej szczegółowej historii według dotychczasowych zasad. Ręczny zakres pozostaje 1–92 dni, w granicach dostępności danych HA.

Archiwum weather-calendar-RRRR-MM-DD.json przechowuje osobne kompaktowe pomiary każdej encji. Średnią i rankingi obliczamy przy wyświetlaniu, bez trzeciej kopii pomiarów i bez powielania prognoz. Starsze pomiary, prognozy, wybory czujników oraz pozostałe ustawienia są zachowane. Stan jednorazowego uzupełnienia jest zapisany w weather-verification.json, a kopia i eksport pogody obejmują te same archiwa.


## 36. Mapa dostępnej energii i niepewność (0.13.0 — etap 1)

### 36.1. Co widać na mapie

Mapa w Przeglądzie oraz Prognozie przedstawia najbliższe siedem lokalnych dni. Wiersze to dni, kolumny to początki godzin; 10 oznacza 10:00–11:00. Możesz wybrać Dostępną energię (domyślnie), Produkcję PV albo Zużycie domu. Kolor pokazuje ilość energii w kWh względem maksimum aktualnego widoku, a nie prawdopodobieństwo. Dokładne wartości znajdziesz po kliknięciu komórki. Przełącznik Cała doba odsłania nocne godziny. Domyślny zakres obejmuje co najmniej kolumny 07–17 oraz margines wokół wcześniejszej/późniejszej produkcji. Na telefonie mapę można przewijać w poziomie.

Kropka oznacza minioną godzinę. Kreska oznacza brak pełnych danych; nie jest zerem. Gwiazdka oznacza wyłącznie pozostałą część bieżącej godziny od czasu obliczenia podglądu. Dla tej części proporcjonalnie dzielimy energię kwadransów, więc jest to szacunek, a nie pomiar. Symbol zegara oznacza odjęcie rezerwacji zatwierdzonego cyklu. Przy zmianie czasu zachowujemy rzeczywiste 23/25 godzin; druga godzina 02 ma osobną kolumnę 02 (2).

### 36.2. Jak liczymy dostępność

Dostępna energia = max(prognoza końcowa PV − prognoza domu − rezerwacje zatwierdzonych cykli, 0). Sumujemy energię kwadransów, przeliczając Wh na kWh tylko raz. Używamy tej samej końcowej prognozy co pozostałe widoki, wraz z istniejącymi korektami i limitem falownika. Mapa nie dodaje kolejnej korekty.

Dom pochodzi ze wspólnej prognozy używanej przez planowanie. Widok szczegółów podaje jej źródło: profil historyczny, rezerwa lub inne obecne źródło zastępcze. Uwzględnia wykryte trwające cykle zgodnie z dotychczasową kwalifikacją. Brak lub niepewny stan urządzenia może pozostawić zużycie nieznane. Dane domu i PV mają osobne czasy obliczenia; nie oznaczają pomiaru chwilowego.

Rezerwujemy tylko zatwierdzone, niewykonane cykle z zapisanymi profilami, w ich godzinach pracy. Same propozycje nie rezerwują energii. Wykryte trwające cykle są już w domu i nie są odejmowane ponownie. Kolejny przyszły cykl tego samego sprzętu pozostaje rezerwacją. Anulowane, ukończone albo potwierdzone jako nieuruchomione cykle nie rezerwują energii. Gdy brakuje zapisanego profilu, nie zgadujemy jego zużycia — dostępność w tych godzinach pozostaje nieznana.

Mapa pokazuje pozostały bilans w godzinie. Nie przenosi nadwyżek z innych godzin i nie wykorzystuje eksportu, który nastąpił wcześniej w trwającej godzinie. Nie gwarantuje pokrycia chwilowej mocy grzałki. Konkretny profil urządzenia, ceny i wybrane bilansowanie sprawdza nadal planer.

### 36.3. Co oznacza zakres prognozy

Po wybraniu godziny pokazujemy jedną z trzech ocen:

| Ocena | Znaczenie |
| --- | --- |
| Zakres historycznych błędów | Empiryczne proporcje rzeczywistej produkcji do wcześniejszej prognozy PV Lab, z bieżącej konfiguracji i tego samego trybu oraz przedziału wyprzedzenia. |
| Rozbieżność dostawców | Najniższa i najwyższa kompletna prognoza źródeł oraz wynik PV Lab, po kalibracji, limicie i wspólnych korektach. To rozbieżność źródeł, nie P10–P90 ani prawdopodobieństwo. |
| Brak oceny niepewności | Za mało historii albo kompletnych źródeł. Nie oznacza pewnej prognozy. |

Wariant historyczny wymaga co najmniej 70 poprawnie rozliczonych godzin z 14 różnych dni z ostatnich 60 dni. Korzysta z dotychczasowej funkcji laboratorium: percentyle 10 i 90 proporcji pomiar/prognoza, ograniczone odpowiednio do 0–2 i 0–3. Dziś wybieramy wcześniejsze oceny bieżące, dla kolejnych dni oceny na jutro w odpowiednim przedziale wyprzedzenia: 0–6, 6–24 albo 24–72 h. Nie stosujemy tego wariantu do trwającej godziny ani dalej niż 72 godziny; tam może wystąpić rozbieżność źródeł albo brak oceny. Nie uczymy się na przyszłych pomiarach. Wyświetlony zakres obejmuje wynik centralny i respektuje limit falownika.

Jeżeli dostępne są wcześniejsze, oryginalnie zapisane granice, pokazujemy, jaki odsetek późniejszych pomiarów znalazł się w tych granicach, z liczbą godzin i dni. Ta ocena nie jest wyliczana na granicach dopasowanych ponownie po pomiarze. Nie opisujemy zakresu jako potwierdzonego prawdopodobieństwa 80%. Poszczególne godziny i podobne prognozy źródeł mogą wspólnie się mylić. Większa rozbieżność dostawców ma jawny opis.

Wartość „Przy dolnej granicy po domu i rezerwacjach” odejmuje te same centralne szacunki domu i zatwierdzonych cykli od dolnej granicy PV. To pomocniczy ostrożniejszy bilans; nie obejmuje pełnej niepewności domu ani gwarancji uruchomienia. Nie sumujemy godzinowych granic jako dobowego P10–P90.

### 36.4. Przejście do planowania i świeżość

Przycisk Planuj od … do końca dnia otwiera edycję wspólnego planu z początkiem w wybranej godzinie (dla trwającej — od teraz) i końcem o lokalnej północy. Zachowuje urządzenia, profile, liczbę cykli i ich ograniczenia. Nie zapisuje ustawień, nie zatwierdza planu i nie wysyła poleceń do switchy. Sprawdź formularz, a potem sam wybierz Zapisz i przelicz plan. Niezapisane zmiany formularza blokują przejście z mapy, żeby ich nie utracić.

Gdy najstarszy odczyt źródła ma ponad większą z wartości: 30 minut lub dwa ustawione okresy odświeżania, albo nie ma potwierdzonego czasu odczytu, mapa pokazuje ostrzeżenie o świeżości. Nie potwierdza wtedy bezpiecznego terminu. Kolor nie ukrywa braków ani starzenia się danych.

Mapa nie tworzy osobnego archiwum, nie usuwa pomiarów, nie zmienia wag, prognozy końcowej, Energii, ML ani reguł Auto. Korzysta z istniejących danych i przy wyświetlaniu buforuje obliczenia zakresu osobno dla trybu i wyprzedzenia. Aktualne zakresy niepewności są informacją dla użytkownika, a nie nowym sygnałem sterowania.

### 36.5. Pozostałe etapy rozwoju

Etap 1 jest gotowy. W 0.14.0 dodano etap 2 opisany w rozdziale 37: diagnostykę strat połaci, pamięć korekt w obserwacji i eksperymenty z modelami pogody. W 0.15.0 dodano etap 3 — kartę kondycji instalacji, opisaną w rozdziale 39.


## 37. Mapa strat, pamięć korekt i modele pogody (0.14.0 — etap 2)

### 37.1. Mapa różnic połaci

W Panele i zacienienie znajduje się Mapa strat i różnic PV1/PV2. Wiersz oznacza miesiąc, kolumna godzinę słoneczną, zależną od długości geograficznej i równania czasu. Nie jest to godzina zegarowa. Każda połać ma własną mapę. Kliknij komórkę, aby zobaczyć dokładną relację produkcja/model i liczebność.

Wybór Historia HA i InfluxDB korzysta z istniejącego, połączonego profilu historycznego bez ponownego importu i bez kopiowania surowych danych. Statystyki HA zachowują pierwszeństwo, konflikty i wykluczenia zachowują swoje oznaczenia. Wybór Nowsze pomiary DC korzysta z oryginalnych, poprawnie rozliczonych godzin laboratorium z aktualnej konfiguracji. Tych źródeł i podstaw AC/DC nie łączymy w jednym percentylu. Szacowany podział AC z prądów i napięć DC jest wyraźnie oznaczony.

Komórka przedstawia 100 × (1 − 90. percentyl relacji energia/model bezchmurnego nieba). Wymaga minimum trzech różnych dni z danymi. 20% oznacza wysoki obserwowany poziom produkcji o 20% niższy od modelu; −10% oznacza o 10% wyższy. Pomarańcz oznacza wynik poniżej modelu, turkus powyżej, kreska brak odpowiedniej próby. To nie jest sprawność paneli ani niezależny pomiar fizycznej straty.

Archiwum wymaga jakości valid, wstępnej kwalifikacji jasnego dnia lub stabilnego fragmentu z istniejącego profilu, energii modelu co najmniej 0,05 kWh i zakończonej godziny. Nieznanej jakości nie zamieniamy na poprawną. Obowiązują wykluczenia dat, podejrzenia śniegu i zgodność geometrii. Nowsze pomiary DC wymagają trainEligible i jasnej pogody w zapisanej prognozie; prognozowana jasna pogoda nie jest dowodem faktycznie bezchmurnej godziny. Różnice mogą obejmować chmury, temperaturę, cień i uproszczenie modelu. Mapa nie potwierdza awarii i nie odejmuje niczego od prognozy końcowej.

### 37.2. Pamięć korekt

W Prognozach znajduje się osobna Pamięć korekt prognozy. Z wcześniejszych błędów końcowego PV Lab uczymy obserwacyjny wariant, bez mnożenia przez mapę połaci i bez kolejnej kopii historii. Pamięć odtwarza się po restarcie z trwałych lab-day-RRRR-MM-DD.json; w obliczeniach używa ostatnich 90 dni.

Porównujemy tę samą konfigurację, tryb bieżący lub na jutro, przedział wyprzedzenia 0–6, 6–24 albo 24–72 h, porę słoneczną z tolerancją 1,5 godziny oraz porę roku z tolerancją 45 dni. Wymagamy wcześniejszego zapisu przed produkcją, rozliczenia przed uczeniem, minimum 20 godzin z 7 różnych dni i bazowej energii co najmniej 0,05 kWh. Luki, przestoje, blokady produkcji, niepoprawne napięcie i status nie uczą pamięci.

Ważona mediana relacji pomiar/prognoza używa połowy wagi po 21 dniach. Pojedynczą relację ograniczamy do 0,25–2; medianę do 0,75–1,15. Siła rośnie stopniowo z liczbą godzin i dni do 60 godzin oraz 21 dni. Propozycja na jutro jest pokazana razem z liczebnością, a nie jako pewne prawdopodobieństwo. Dla horyzontu ponad 72 godziny nie powstaje propozycja.

Wariant memory jest zapisywany przed produkcją i oceniany później na dokładnie tych samych godzinach co bazowy PV Lab. Ocena potwierdzenia korzysta z dotychczasowej funkcji laboratorium: minimum 100 wspólnych godzin z 14 dni, poprawa co najmniej 2% i sprawdzenie powtarzalności przez losowanie całych dni. Nawet potwierdzenie w obserwacji nie przełącza sterowania. W 0.14.0 udział pamięci w końcowej prognozie, Energii, planowaniu i Auto wynosi 0%. Nie deklarujemy poprawy na danych, których jeszcze nie zmierzono.

### 37.3. Bezpośrednie modele Open-Meteo

W Pogoda PV otwórz zakładkę Modele i promieniowanie (od 0.15.8). Pobieranie jest domyślnie wyłączone. Zaznacz Pobieraj modele bezpośrednio z Open-Meteo, wybierz modele i zapisz. Początkowo zaznaczone są ECMWF IFS 0,25°, NOAA GFS Global i DWD ICON Seamless. Możesz wybrać także Météo-France Seamless, UK Met Office Seamless i ECMWF AIFS 0,25°. Nie jest to sześć nowych encji weather HA ani włączenie tych źródeł do publikowanej mieszanki. Od 0.15.8 wspólna mediana krzywych produkcji jest osobnym eksperymentem opisanym w rozdziale 48.

Po włączeniu aplikacja wysyła lokalizację instalacji do stałego adresu api.open-meteo.com/v1/forecast. Bez klucza API dla zastosowania domowego, zgodnie z aktualnymi warunkami Open-Meteo. Źródła i licencja CC BY 4.0 są podlinkowane na ekranie. Odczyt następuje co 6 godzin, z limitem czasu 15 sekund na model i niezależną obsługą błędów. Ręczne zapisanie wyboru pozwala ponowić próbę. Harmonogram kolejnej próby jest zachowany po restarcie.

Pobieramy cztery doby temperatury, zachmurzenia i składników promieniowania: GHI, DHI oraz DNI. Czasy są w UTC jako uniksowe sekundy; jednostki sprawdzamy jawnie. Null i nieznana jednostka nie stają się zerem. Promieniowanie średnie dotyczy poprzedniej godziny, dlatego przypisujemy je do przedziału kończącego się we wskazanym czasie. Temperatura pozostaje przy czasie wskazanym przez API. Czas odczytu jest znany, ale czas wydania pojedynczego modelu pozostaje nieznany. Brak lub błąd modelu nie blokuje pozostałych.

Oryginalne prognozy trafiają do tych samych pięciu wersji w Pogoda: prognoza a pomiar — dwa dni wcześniej, dzień wcześniej, aktualna przed godziną, do 08:00 i do 14:00. Nie uzupełniamy wcześniejszych wersji dzisiejszym modelem. W rankingu uwzględniamy wspólne zakończone godziny z pomiarem. Dostawca zaczynający dzisiaj nie ma automatycznie wielomiesięcznego rankingu. Bez czujnika promieniowania nie oceniamy trafności promieniowania.

### 37.4. Eksperymentalna produkcja z modeli

GHI, DHI i DNI są rzutowane na połacie według ich azymutu, nachylenia i położenia Słońca w dwunastu odcinkach pięciominutowych. Rozproszone promieniowanie jest izotropowe; odbicie od podłoża ma albedo 0,2. Następnie stosujemy te same współczynniki dcFactor i acEfficiency co w modelu odniesienia i limit falownika. Wynik godziny jest w kWh. Nie dodajemy kolejnej kalibracji, korekty cienia, modelu temperatury panelu ani strat z mapy.

To uproszczona niezależna prognoza porównawcza. Nie zastępuje dostawców PV. Brak któregokolwiek składnika promieniowania pozostawia brak wariantu. Źródło starsze niż 8 godzin, z błędem albo z innej lokalizacji nie tworzy nowej prognozy do oceny. Przeliczenia krzywej są buforowane do zmiany modelu lub geometrii, zamiast powtarzane dla każdej komórki ekranu.

W Porównaniu prognoz i produkcji rozwiń Eksperymentalne modele pogody pod legendą. Możesz nałożyć wybrane linie. Są też w Laboratorium a produkcja i w ocenie wariantów. Ukrycie linii nie wyłącza archiwizacji ani nie zmienia wag. Wszystkie modele, pamięć i ML mają nadal 0% wpływu na prognozę końcową i Auto.

### 37.5. Zapis i brak wyników

weather-models.json zawiera ustawienia, terminy prób i ostatnie krzywe. weather-model-RRRR-MM-DD.jsonl zachowuje kompaktowe odczyty, kompresowane bezstratnie GZIP. Niezmieniony odczyt ma odwołanie zamiast drugiej pełnej kopii. weather-calendar-RRRR-MM-DD.json zawiera zamrożone wersje do oceny pogody, a lab-day-RRRR-MM-DD.json wcześniejsze warianty produkcji i późniejsze pomiary. Wszystko jest w kopii PV Lab; modele także w eksporcie pogody. Nowe pliki nie są automatycznie kasowane. Wyłączenie pobierania nie usuwa archiwów.

Puste modele oznaczają oczekiwanie na dane, spełnienie warunków lub późniejszy pomiar, a nie zerowy błąd. W tabeli Laboratorium a produkcja jest teraz osobna przyczyna braku wyniku dla każdej metody. Korekta pogodowa wymaga podobnych warunków i zapisanej prognozy zachmurzenia. Korekta bieżąca wymaga dwóch poprawnych godzin z ostatnich czterech i dotyczy najbliższych sześciu godzin dzisiejszego dnia. Przedział wymaga 70 godzin z 14 dni dla danego trybu i wyprzedzenia. Sama ilość danych ML nie spełnia tych warunków za inne modele. Pod tabelą obliczeń widać liczby zakończonych godzin z pomiarem, godzin dopuszczonych do uczenia oraz zgodnych godzin z prognozą zachmurzenia. Energia ze statystyk może wystarczyć do oceny ML, lecz nie zastępuje poprawnych próbek mocy, statusu i napięcia potrzebnych do uczenia własnych korekt.

Laboratorium a produkcja pokazuje zwykły średni błąd bezwzględny MAE, bez asymetrycznej kary 100%/50%. Każda metoda ma własną, jawną próbkę wspólnych godzin z PV Lab. Pomijamy nocne zera, gdy pomiar, baseline i wariant są poniżej 0,02 kWh. Inna liczebność oznacza inne porównanie. Mediana wariantu przedziału jest bazowym PV Lab, więc jej MAE nie mierzy jakości granic; granice oceniasz przez pokrycie P10/P90 w laboratorium. Wykres przedstawia ostatni zapisany dzień w wybranym zakresie; tabela podsumowuje cały zakres. Brak nie jest interpolowany w rzeczywistą prognozę.

Etap 2 jest gotowy w trybie diagnostyki i obserwacji nowych wariantów. Etap 3 — karta kondycji instalacji — został dodany w 0.15.0; patrz rozdział 39. Automatyczne dopuszczenie nowych korekt do sterowania wymaga osobnego sprawdzenia rzeczywistej przewagi.

## 38. Pogoda: średnia obu czujników i czytelne porównania (0.14.0)

Domyślnym odniesieniem temperatury w porównaniach historycznych jest teraz średnia godzinowa domu i paczkomatu. Wybór działa wspólnie na pomiar, błędy godzinowe, ranking wybranej wersji prognozy i porównanie rano/po południu. Nadal możesz ręcznie wybrać sam dom albo paczkomat. Nie zmieniamy zapisanych encji, nie nadpisujemy dawnych pomiarów i nie przełączamy publikowanej pogody ani wejścia ML.

Średnia jest dostępna tylko przy dwóch różnych, poprawnych średnich z tej samej rzeczywistej godziny. Jednostki są normalizowane przed uśrednieniem. Brak jednego czujnika pozostawia średnią pustą, bez przechodzenia na drugi. Na wykresie i w tabeli godzinowej widoczne są też osobno dom i paczkomat, z możliwością ukrycia linii. Dotyczy to także głównego wykresu Pogoda — jakość i źródła: pomiary obejmują zakończone godziny, a przyszłość nadal pokazuje tylko prognozy. Inne parametry korzystają ze swoich rzeczywistych, archiwalnych odniesień, jeżeli są dostępne.

W legendzie, tabelach źródeł i rankingach dostawców HA pokazujemy pełne identyfikatory encji weather, zamiast krótkich nazw integracji. Modele bezpośrednie mają osobne identyfikatory model.* i pełne nazwy w sekcji modeli. Starsze rankingi temperatury względem samego domu nie są mieszane z nowym rankingiem względem średniej; pozostają w archiwum, a do ocen użyj wybranego odniesienia w historii pogody.

Średnia jest umownym odniesieniem, nie pomiarem wzorcowym. Dom i paczkomat są jednakowo oddalone od swojej średniej; na tej podstawie nie można uznać jednego czujnika za trafniejszy. Przebiegi oraz rankingi względem każdego czujnika pomagają wykryć mikroklimat i nagrzewanie, ale wiarygodność montażu trzeba ocenić niezależnie.


## 39. Kondycja instalacji (0.15.0 — etap 3)

### 39.1. Gdzie jest karta i co oznacza wynik

Kondycja instalacji jest w Przeglądzie, pod czterema głównymi kafelkami, przed mapą dostępnej energii. Domyślnie pokazuje krótkie podsumowanie, czas obliczenia oraz liczbę obszarów do sprawdzenia i obszarów z niepełnymi danymi. Gdy coś wymaga uwagi, nad szczegółami pojawia się lista Najpierw sprawdź z odnośnikami do właściwych zakładek. Rozwiń Sprawdź obszary instalacji, a następnie Szczegóły i zalecenie wybranego obszaru.

Nie wyliczamy arbitralnej oceny 0–100%. Komunikat Bez wykrytych nieprawidłowości w dostępnych danych nie potwierdza pełnej sprawności ani braku awarii. Ocena częściowa ma jawną liczbę braków; brak danych nie jest zerową produkcją ani stratą. Wymaga sprawdzenia może dotyczyć samego połączenia lub prognoz, a nie fizycznej instalacji. Noc ma neutralny opis i wstrzymuje ocenę względnej mocy paneli. Demonstracja nie przedstawia danych jako pomiarów Twojej instalacji.

Kolor zielony oznacza brak sygnału problemu w wykonanym sprawdzeniu, bursztynowy wskazanie do sprawdzenia, szary niepełne dane, niebieski informację lub noc. Znaczenie zawsze jest też zapisane słownie. Szczegóły bieżącej jakości z wcześniejszego widoku pozostają dostępne niżej jako rozwijana sekcja.

### 39.2. Połączenie i falownik

Połączenie wymaga skonfigurowanego HA, ostatniego poprawnego odczytu nie starszego niż większa z wartości: 5 minut lub trzy okresy pollSeconds, oraz braku błędu ostatniego odczytu. Błąd HTTP, np. 502, nie jest ukrywany przez wcześniejszy poprawny pomiar. Karta pokazuje wtedy niepewność bieżącej pracy i zaleca sprawdzenie połączenia.

Moc pochodzi z ustawionej encji entities.power i wymaga W albo kW. Świeżość każdej encji jest liczona z last_reported, a gdy go brak, last_updated, według quality.staleSeconds. Puste, unknown, unavailable, ujemne, stare, z przyszłości i z nieprawidłową jednostką pozostają brakami. Przeliczenie 1 kW = 1000 W nie zmienia jednostek w innych modułach. Czas obliczenia karty nie odmładza starych pomiarów; w szczegółach widać czas danych.

Status porównujemy wyłącznie z normalStatuses zapisanymi w konfiguracji. Przy Słońcu co najmniej 10° nad horyzontem inny świeży status daje wskazanie do sprawdzenia z oryginalnym tekstem HA i oczekiwanymi statusami. Przy niskim Słońcu nie rozpoznajemy awarii na podstawie samego statusu. Nocne czuwanie i zero W nie są alarmem. Dzienne pojedyncze zero W również nie potwierdza śniegu ani usterki — może wynikać z pogody lub ograniczenia pracy.

Ręcznie ustawiona ograniczona dostępność ma opis ustawienia użytkownika. Istniejące aktywne podejrzenie zasłonięcia ma osobny komunikat i odnośnik do korekty; karta nie wykrywa śniegu ponownie i nie mnoży jego współczynnika. Pierwszeństwo ma wiarygodność bieżących danych, więc przy błędzie połączenia nie potwierdzamy aktualnej pracy na podstawie starej próbki.

### 39.3. Napięcie sieci

Każda skonfigurowana faza wymaga świeżej wartości w V. Co najmniej jedna znana faza na lub ponad quality.voltageWarning daje wskazanie Podwyższone napięcie, również gdy inna faza nie ma pomiaru. Próg jest ustawieniem użytkownika, domyślnie 253 V. Sam próg nie potwierdza wyłączenia ani jego przyczyny. Szczegóły podają odczyty i prowadzą do Napięcia i przestoje.

Brak jednej fazy ogranicza ocenę całej sieci. Dzienne 0 V daje zalecenie sprawdzenia pomiaru i sieci, bez orzekania przyczyny. Nocne 0 V raportowane przez falownik nie potwierdza zaniku zasilania; jest opisane jako brak pełnej oceny. Nie odtwarzamy surowych napięć z archiwum i nie zmieniamy ich retencji.

### 39.4. Panele i optymalizatory

Liczymy świeże bieżące odczyty skonfigurowanych encji mocy optymalizatorów. 12/18 danych w starym InfluxDB nie jest oceną bieżącej sprawności 18 paneli. Brak odczytu jest brakiem, nie zerem; pojedynczy niski odczyt nie jest ostrzeżeniem o słabszym panelu.

Dodatkowe wskazanie powtarzalnej różnicy wymaga 30-minutowego okna rzeczywistych, zweryfikowanych próbek, z pokryciem co najmniej 95%. Przerwy nie mogą przekraczać quality.maxGapSeconds. Wykluczamy importowane i niezweryfikowane próbki, nieprawidłowy status, brak/wysokie napięcie i blokadę produkcji. Początek okna musi przypadać przy Słońcu co najmniej 10° nad horyzontem; także bieżąca ocena nie odbywa się przy niskim Słońcu.

Panel porównujemy wyłącznie z pozostałymi panelami tej samej połaci. Potrzeba minimum trzech paneli oraz odczytów co najmniej 70% pozostałych (nie mniej niż dwóch). Mediana ich mocy musi wynosić co najmniej 50 W. Wskazanie powstaje, jeśli obie granice kolejnych poprawnych odcinków są poniżej 50% mediany przez co najmniej 80% pokrytego czasu. Relacja i minuty są widoczne w szczegółach. Nie porównujemy mocy PV1 z PV2 i nie sumujemy wielokrotnie tej samej próbki czasu.

Wskazanie może wynikać z cienia, różnicy pracy albo pomiaru i nie potwierdza uszkodzenia. Przy małej mocy, krótkim oknie lub niepełnej jakości pokazujemy Porównanie w toku zamiast zielonej oceny wykonanego testu. Przy niepełnym zestawie encji liczba odczytów i brakujące panele są jawne. Korzystamy z dostępnych wcześniejszych próbek po restarcie, bez odczekiwania nowego pełnego okna, jeżeli historia już spełnia warunki.

### 39.5. Porównanie PV1/PV2 w dłuższym okresie

Korzystamy z istniejącej diagnostyki DC laboratorium z etapu 2, z dodatkowymi warunkami świeżości. Wybieramy tę samą konfigurację, zapis przed godziną, pomiar i rozliczenie znane przed oceną, zgodny początek kalibracji oraz ostatnie 90 dni. Potrzeba poprawnej energii, prognozowanej klasy zachmurzenia i pomiarów DC obu połaci wraz z modelem odniesienia co najmniej 0,1 kWh. Zmiana konfiguracji nie przenosi starych wniosków na nowy układ.

Diagnostyka wymaga 14 wcześniejszych dni i dwóch nowszych dni porównania. Oba nowsze dni muszą mieć porównywalne godziny z ostatnich 72 godzin; pojedynczy nowy odczyt nie odmładza starego wyniku. Dopasowanie używa podobnej pory słonecznej i tej samej zapisanej klasy zachmurzenia. Istniejący algorytm wskazuje powtarzalną relację poniżej 70% poprzedniego poziomu w co najmniej dwóch godzinach każdego nowszego dnia, przy relatywnie stabilniejszej drugiej połaci. Jeden kwalifikowany sygnał wystarcza do wskazania, nawet gdy nie można osobno ocenić drugiej połaci.

Wspólnego spadku obu połaci nie przypisujemy automatycznie awarii jednej z nich. Za mała próba albo zbyt stare porównania pozostają brakiem oceny, a nie zdrowym wynikiem. Link prowadzi do map i paneli. To nadal diagnostyka DC i modelu, nie niezależny pomiar AC ani ocena wszystkich sezonów. Nie nakładamy dodatkowej korekty prognozy.

### 39.6. Dostępność prognoz i wpływ na aplikację

Ocenie podlegają tylko włączone główne źródła prognoz. Potrzeba przyszłych przedziałów oraz odczytu i obliczenia nie starszego niż większa z wartości: 30 minut lub dwa okresy forecastRefreshMinutes. Brak pojedynczego źródła pokazuje liczbę dostępnych dostawców i odnośnik do Źródła danych. Poprawne zerowe prognozy nie są brakiem. Czas odczytu nie jest potwierdzeniem czasu wydania modelu pogody; dostępność nie jest trafnością.

Wyłączone lub uczące się ML, pamięć i modele eksperymentalne nie pogarszają automatycznie kondycji instalacji. Główne źródła nie są zastępowane eksperymentami. Karta czyta istniejące dane przy odświeżaniu Przeglądu: nie dodaje zapytań do HA, nie tworzy archiwum kondycji, nie usuwa danych i nie zmienia ustawień. Wpływ na końcową prognozę, Energię, planowanie, koszty, wagi i Auto wynosi 0%. Zalecenia prowadzą do istniejących ekranów, bez poleceń włączenia lub wyłączenia.

Wszystkie trzy uzgodnione etapy zostały wdrożone: mapa dostępnej energii i niepewność, diagnostyka strat/pamięć/eksperymenty oraz karta kondycji. Nowe warianty etapu 2 pozostają w obserwacji, dopóki rzeczywiste oceny nie uzasadnią osobnego dopuszczenia ich wpływu.


## 40. Rozliczenie wykonań, pomiary do uczenia i zapas PV (0.15.1)

### 40.1. Rzeczywisty koszt wykonanych cykli

W Planowanie zużycia → Zapisane plany i weryfikacja podsumowanie zapisuje koszt prognozowany, a po udanym odczycie również pomiarowy. Rozwinięcie pokazuje trzy kafelki: Rzeczywisty koszt cykli, Koszt prognozowany i Różnica pomiar minus prognoza, oraz tabelę energii i PV. Dodatnia różnica oznacza drożej, ujemna taniej. To koszt dodatkowy wszystkich wykonanych cykli razem po bilansowaniu, nie koszt całego domu ani pełna faktura.

Dla bilansu godzinowego aplikacja preferuje przyrosty change liczników importu i eksportu z zamkniętych godzin. API statystyk odczytuje energię w kWh. Moc urządzenia W/kW z Recordera jest całkowana tylko podczas jego faktycznej pracy; nigdy nie używamy zaplanowanego profilu jako pomiaru. Wspólny import netto to import minus eksport. Koszt cykli = koszt(net) minus koszt(net minus energia cykli), przy stawkach i zasadach eksportu zapisanych w planie. Dzięki temu asynchroniczne skoki chwilowej mocy urządzenia, PV i sieci nie unieważniają całej godziny, gdy liczniki energii są poprawne. Ta metoda nie wymaga działającej dawnej encji mocy domu. Gdy w środku godziny zmieniają się stawki, pozostaje metoda szczegółowych mocy; nie stosujemy jednej ceny do całej takiej godziny.

Nowe plany zachowują powiązania liczników PV/importu/eksportu i urządzeń. Starszy zapis bez tych pól może skorzystać z obecnych potwierdzonych powiązań tylko przy zgodnej encji mocy PV; opis metody wyraźnie wskazuje tę podstawę. Nie zmieniamy historycznego cennika i ustawień. Gdy użytkownik zmienił liczniki lub sposób ich znaczenia, trzeba sprawdzić te powiązania przed interpretacją starszego kosztu.

Wymagamy pełnego przebiegu mocy danego cyklu, poprawnych nieujemnych przyrostów sieci oraz spójności energii urządzeń z energią całego domu, jeśli jest dostępny licznik PV. Brak statystyki wskazuje konkretną encję i godzinę; brak mocy wskazuje jej pokrycie. Brak danych nie jest kosztem zero. Automatyczna próba ponawia odczyt najwyżej co 15 minut, do 14 dni po wykonaniu; ręczne Porównaj z pomiarami HA pozostaje dostępne. Nie oznaczamy starych niepotwierdzonych planów jako wykonane.

Pomiar PV porównujemy w pierwotnie zapisanym wspólnym oknie planu, licząc nakładające się cykle tylko raz. Przy przesunięciu lub innym czasie rzeczywistej pracy okno PV i czasy wykonania są opisane osobno; nie udajemy, że stare prognozy zostały wydane ponownie. Brak pełnej krzywej PV nie blokuje poprawnego kosztu godzinowego z liczników; w kolumnie PV pozostaje kreska. Brak danych do kontrfaktycznego sprawdzenia innych godzin również nie blokuje kosztu faktycznego wykonania. Porównanie po fakcie nie dowodzi, że wcześniej dało się przewidzieć inną pogodę.

### 40.2. Zachowywanie pomiarów wykonania

Przy odczytach HA nowy lub istniejący zapis planu zachowuje mały zestaw świeżych mocy PV, domu/sieci i urządzeń, maksymalnie jeden punkt na minutę, tylko wokół dotkniętych godzin pracy. Punkty są częścią optimizer-history.json i kopii. Nie kasują ustawień, profili ani wcześniejszej historii i nie tworzą drugiego pełnego archiwum wszystkich stanów HA. Recorder ma pierwszeństwo, lokalne punkty wypełniają tylko brakujące odcinki; luka między lokalnymi punktami dłuższa niż 3 minuty nie jest przenoszona bezterminowo. Nie odtwarzamy danych, których wcześniej nie zapisano. Zakończony wynik rozliczenia pozostaje w historii także po wygaśnięciu Recordera.

### 40.3. Świeżość i oczyszczona baza domu do uczenia

Dodatkowy zbiorczy odczyt szablonu HA pobiera rzeczywiste last_reported (lub dostępne last_updated) mocy PV, sieci, domu, odejmowanych urządzeń i switchy. Czas otrzymania odpowiedzi nie jest podstawiany jako czas pomiaru. Niezmienna wartość ze świeżym zgłoszeniem jest poprawnym pomiarem. Nieprawidłowa odpowiedź nie potwierdza świeżości. Świeży switch off może potwierdzić zerową moc swojego odbiornika; sam stary stan off nie odmładza czujnika.

Co 30 minut uzupełniamy z zamkniętych statystyk ostatnie 48 godzin oczyszczonej bazy: produkcja PV + import − eksport − energie wszystkich odejmowanych urządzeń. Korzystamy z istniejącej metody importu i jej potwierdzeń liczników; brak danych lub istotna niespójność odrzuca godzinę. Dane dołączają do optimizer-load.json bez usuwania wcześniejszych godzin i kwadransów. Ustawienie wybranego źródła bazy pozostaje zachowane. Status podaje liczbę odczytanych godzin i błąd aktualizacji.

Nowe obserwacje laboratorium zachowują pełny klucz definicji oczyszczonego pomiaru. Jeśli całkowanie świeżej mocy nie dało pełnej godziny, zgodne statystyki mogą później uzupełnić brak actualBase. Zapisujemy osobny baseSettledAt i źródło; model temperatury domu nie użyje etykiety wcześniej, niż została poznana. Nie zmieniamy zapisanej prognozy, jej p50 ani czasu wydania. Dawne etykiety bez pełnego klucza liczników nie są automatycznie wymyślane z aktualnych powiązań. W Laboratorium a produkcja widoczna jest liczba godzin oczyszczonej bazy z pomiaru.

Nie poluzowano bramek uczenia PV dotyczących jakości napięcia/statusu ani zasad Auto. Nowe dane bazy mogą ulepszać profil zużycia, ale modele laboratoryjne nadal mają 0% udziału w końcowej prognozie i Auto. Sam odczyt brakujących danych nie potwierdza jeszcze przewagi eksperymentu.

### 40.4. Zapas PV na karcie HA

Pod paskiem udziału PV/bilansu i zakupu widoczny jest Zapas PV w kWh. To ta sama prognozowana nadwyżka po domu i urządzeniach w okresach pracy planu, którą podaje PV Lab, a nie cała pozostała produkcja do końca dnia. Poprawne zero jest pokazywane; brak liczby pozostaje kreską. Parametr show_pv_surplus: true jest domyślny; false ukrywa zapas. show_energy_bar: false ukrywa cały pasek i jego opisy.

Większa nadwyżka energii daje większy margines energetyczny przy porównywalnych warunkach, ale nie jest procentem ufności, zapasem mocy W ani gwarancją pokrycia chwil grzania. Warto sprawdzić koszt przy gorszej pogodzie i minimalny zapas mocy w szczegółach ?. Samo pokazanie zapasu nie zmienia kolejności planów, zatwierdzonego terminu ani sterowania.


## 41. Bezstratne pakowanie archiwów i duże kopie (0.15.2)

### 41.1. Co zajmuje mniej miejsca

Duże pliki stanu JSON o rozmiarze co najmniej 32 KiB zapisujemy jako GZIP. Dotyczy to modelu, statystyk, historycznej energii i InfluxDB, archiwów dostawców i Energii, raportów, historii zmian, cykli/profili, bazy domu i wykonanych planów, laboratoriów PV i pogody, ryzyka sieci, stanu dużego planu na karcie oraz dobowych archiwów Influx/laboratorium/kalendarza/obserwacji pogody. Nazwy logiczne plików w /data nie zmieniają się. Wszystkie odczyty aplikacji rozpoznają zarówno wcześniejszy JSON, jak i GZIP. Mały stan może pozostać tekstowy. Pliki konfiguracji settings.json i optimizer-settings.json, układ paneli, lista cykli planowania oraz klucze i hasła nie są automatycznie kompresowane przez tę migrację.

Nowe dzienniki sample, revision i execution dołączają do dotychczas kompresowanych prognoz, publikacji, Auto i pogody. Dopisanie rekordu pozostaje trwałym dopiskiem na dysk, a nie buforem czekającym w pamięci na koniec godziny. Nie usuwamy pól, czasów, wariantów ani drobnych wartości i nie zmieniamy liczby dni przechowywania. Nie zastępujemy wielu pomiarów średnią. GZIP jest sposobem przechowania tej samej treści.

### 41.2. Pierwsze uruchomienie i późniejsze dopiski

Przy starcie stare kwalifikujące się pliki są pakowane na miejscu. Dzienniki zamkniętych dni UTC są ponownie kompresowane jako jeden strumień zamiast wielu oddzielnych dopisków GZIP, co pozwala wykorzystać podobieństwa kolejnych rekordów. Bieżące i przyszłe już skompresowane dzienniki nie są przepisywane podczas zwykłego dopisywania. Po zamknięciu dnia mogą zostać spakowane przy następnym utrzymaniu, wykonywanym co godzinę. Zwykły tekst bieżącego dnia można raz zamienić na GZIP, aby dopiski miały poprawny wspólny format.

Każda podmiana zachowuje identyczne rozpakowane bajty. Przed rename sprawdzamy także odczyt pliku tymczasowego. Podmieniamy wyłącznie wtedy, gdy wynik jest mniejszy. Podczas tej operacji potrzebne jest chwilowe miejsce na jeden plik tymczasowy; nie pozostawiamy drugiej pełnej kopii każdego archiwum. Błąd odczytu, sumy kontrolnej lub zapisu pozostawia oryginał. Niedokończony koniec dziennika nadal korzysta z istniejącego mechanizmu odzyskiwania i zachowania .partial — pakowanie samo go nie obcina.

storage-compression.json przechowuje rozmiary i czasy modyfikacji już sprawdzonych plików. Dzięki temu restart nie kompresuje ponownie całej niezmienionej historii. Nowy dopisek zmienia sygnaturę i umożliwia późniejsze przepakowanie zamkniętego dnia. Ten indeks nie jest historią pomiarów; brak lub uszkodzenie indeksu oznacza ponowne sprawdzenie plików, a nie usuwanie danych. Zapisy, pakowanie i retencja są kolejkowane, aby podmiana nie zgubiła równoległego dopisku.

### 41.3. Rozmiary, podgląd i pobieranie

Pliki i retencja nadal pokazuje rzeczywisty rozmiar katalogu danych oraz kodu. Przy przeglądarce plików widoczny jest czas ostatniego pakowania, które zmniejszyło dane, liczba plików i odzyskane MiB. To wynik konkretnej operacji, nie prognoza stałego rozmiaru. Lista ewentualnych pominiętych plików nie twierdzi, że ich dane zniknęły — oryginały są zachowane.

Podejrzyj rozpakowuje zawartość do czytelnego fragmentu. Pobierz GZIP pobiera zapisane bajty z rozszerzeniem .gz. Pobierz JSON lub JSONL daje pełną rozpakowaną treść. Prywatne klucze i hasła nadal nie są udostępniane przez tę przeglądarkę.

W próbie na plikach odtworzonych z kopii 0.15.0 uzyskano około 65% mniej miejsca: 110,55 → 38,45 MiB dla 120 plików. Wszystkie rozpakowane pliki porównano bajt po bajcie. Nie jest to pomiar aktualnego /data użytkownika, a wynik zależy od liczby próbek, archiwów i wcześniej stosowanej kompresji. Kompresja plików roboczych nie musi wyraźnie zmniejszyć już dobrze skompresowanej kopii GZIP — zawartość logiczna pozostaje pełna.

### 41.4. Kopia JSON i GZIP bez jednego olbrzymiego tekstu

Oba warianty Eksportuj kopię danych są strumieniowe także wewnątrz zagnieżdżonych danych. Wieloletnie dzienniki pogody i Auto są odczytywane po pliku dobowym, zamiast wczytywania wszystkich rekordów naraz do jednej tablicy. Dostarczanie kopii nie trzyma blokady zapisów przez cały czas pobierania. Błąd archiwum podczas przesyłania przerywa kopię, zamiast zwracać poprawny z pozoru JSON z pominiętą historią.

Zachowujemy dotychczasową strukturę kopii version 2, tablice rekordów, kolejność i precyzję liczb. Przetestowano zagnieżdżony eksport 562 MiB — powyżej limitu pojedynczego ciągu Node — z zgodnym skrótem całej treści. Nie jest potrzebna nowa baza ani dodatkowa biblioteka. Duży plik dobowy i pojedynczy stan nadal wymagają pamięci do odczytu; nie oznacza to nieograniczonej pamięci dla dowolnej wielkości danych.

### 41.5. Widoczność zapasu PV i aktualizacja zasobu karty

Nowa integracja ładuje kartę przez /pv_lab_frontend/0.15.2/pv-lab-plan-card.js?v=0.15.2. Wersjonowana jest też ścieżka jej importowanych plików. Starszy adres /pv_lab_frontend pozostaje dostępny. W szczegółach ? pokazujemy Wersja karty: 0.15.2.

Jeśli pod paskiem widać procenty, lecz nie ma etykiety Zapas PV, sprawdź show_pv_surplus: true i upewnij się, że zaktualizowana jest integracja HACS, a nie tylko aplikacja. Zrestartuj HA i odśwież cały dashboard bez pamięci podręcznej; na telefonie zamknij i ponownie otwórz widok. Nie trzeba zmieniać typu karty.

Ręcznie dodany stary zasób /local/... lub plik z innego repozytorium może nadal rejestrować starszy custom element przed nową kartą. Nie przeładowujemy automatycznie całego dashboardu ani nie zmieniamy cudzych zasobów. Po sprawdzeniu ręcznego zasobu użytkownik może usunąć jego duplikat; integracja sama rejestruje własną kartę. W razie używania ręcznego URL aktualny adres jest podany powyżej. Zero zapasu także ma etykietę: Zapas PV 0 kWh; brak liczby ma kreskę. Duży udział zakupu może współwystępować z zerowym zapasem i nie powinien ukrywać etykiety.

### 41.6. Zachowanie danych i zgodność

Migracja nie zmienia ustawień, nie zatwierdza planów, nie wysyła poleceń do urządzeń i nie zmienia wyników prognoz. Dotychczasowa retencja nadal działa według ustawień użytkownika; nie skracamy jej w celu oszczędności miejsca. Chronologiczne wersje prognoz, pomiary, komentarze cykli i rozliczenia planów pozostają dostępne. Wymaga aktualizacji aplikacji i integracji do 0.15.2.

Starsze aplikacje nie umieją czytać nowych skompresowanych plików stanu i próbek. Powrót do starszej wersji wymaga wcześniejszego rozpakowania tych plików albo przywrócenia kopii HA sprzed aktualizacji. Nie wystarczy sam plik kopii analitycznej JSON, jeśli starsza aplikacja nie ma funkcji jego importu. Nowa wersja nadal czyta wcześniejsze zwykłe pliki, więc nie wymaga ich ręcznej konwersji.

Z wcześniejszego przeglądu pozostają: spójność kwalifikacji do uczenia i zestawów rankingów oraz prostszy ekran podsumowania dni. Trzy uzgodnione etapy zostały wcześniej wdrożone; ta aktualizacja kończy osobną pracę nad rozmiarem zapisów i dużym eksportem.


## 42. Dane do uczenia i wspólne porównania (0.15.3)

### 42.1. Dwie różne oceny jakości

Do oceny prognozy wystarcza wiarygodna energia zakończonej godziny: poprawny przyrost kWh ze statystyk lub całkowanie poprawnej mocy z co najmniej 95% pokrycia każdego kwadransa. W całkowaniu odrzucamy wartości ujemne, nieliczbowe i ponad 125% limitu falownika oraz przerwy przekraczające skonfigurowany limit. Import inspekcyjny bez potwierdzonej świeżości nie zastępuje pomiaru energii. Statystyki mają pierwszeństwo, lecz same nie potwierdzają warunków do uczenia.

Do nauki korekty potrzebne są dodatkowo normalny status falownika, znana jakość napięcia, brak limitu falownika (dotychczasowy próg 98%), brak ograniczenia produkcji lub podejrzenia zasłonięcia oraz potwierdzona jakość historii. Główna kalibracja i nowe rozliczenia laboratorium używają tych samych warunków. Samo wysokie napięcie przy normalnej pracy pozostaje ostrzeżeniem — nie oznacza automatycznie odrzucenia. Pozycje z napięciem, ale statusem przestoju, nie uczą typowej korekty nasłonecznienia.

Oznaczone próbki pozostają w szeregu podczas kwalifikacji. Nie usuwamy ich przed całkowaniem, gdyż połączenie sąsiednich poprawnych punktów mogłoby ukryć krótki okres zasłonięcia. Nie zmieniono progów minimalnej prognozy 20 Wh ani liczby próbek do głównej kalibracji. Przykład: energia 0,5 kWh ze statystyk i brak mocy daje ocenę dostawców, lecz nie daje nowej próbki do uczenia korekty.

### 42.2. Rzeczywista świeżość danych HA

Zbiorczy odczyt last_reported obejmuje teraz nie tylko moc i urządzenia planera, lecz również napięcia faz, moc wejściową, energię całkowitą i dobową oraz napięcia/prądy PV1/PV2. HA może od dawna pokazywać ten sam stan — poprawne świeże zgłoszenie zachowuje jego rzeczywisty czas. Błąd weryfikacji nie odmładza danych. Odczyt mocy lub statusu o ponad minutę z przyszłości jest odrzucany. Encje i ustawienia użytkownika pozostają te same.

### 42.3. Gdzie zobaczyć kwalifikację

Źródła danych → Pomiary do uczenia pokazuje liczniki sprawdzonych kwadransów i spełniających warunki pomiaru, od początku nowej diagnostyki. Rozwinięcie podaje powody pominięcia; jeden kwadrans może mieć kilka powodów. To nie jest liczba faktycznie wyuczonych prognoz: potrzebna jest jeszcze odpowiednia wcześniejsza prognoza, a jeden kwadrans może oceniać kilka źródeł i wyprzedzeń.

Laboratorium a produkcja pokazuje liczbę godzin do uczenia oraz powody ich pominięcia. Nowe rozliczone rekordy zachowują qualification: pokrycie, źródło energii, powody wykluczenia z pomiaru i uczenia oraz ostrzeżenia. Starsze rekordy bez tych szczegółów są opisane osobno; ich dawny trainEligible i wyniki pozostają zachowane. Aktualizacja nie zeruje model.json ani wcześniej wyliczonych korekt i nie tworzy brakujących pomiarów po fakcie.

### 42.4. Uczciwy ranking z ML

Sama ta sama godzina produkcji nie wystarcza do porównania wersji: prognoza zapisana o 09:45 mogła znać inne warunki niż wersja z 09:15. Od tej aktualizacji laboratorium zachowuje providerPredictions i providerIssued razem z baseline PV Lab, ML i issuedAt. Prognozy pochodzą z tego samego momentu dostępności; dostawca może mieć starszy odczyt, o ile nie jest starszy niż 6 godzin. Nie traktujemy tej daty jako gwarantowanej godziny wydania modelu pogodowego.

W Prognoza a produkcja → Czy PV Lab poprawia wynik? porównanie bez ML nadal używa pełnej dostępnej historii dotychczasowych dostawców. Osobny ranking z ML używa wspólnych godzin z pomiarem i prognoz zamrożonych w tym samym momencie zapisu. Ocenia PV Lab z tego wspólnego zapisu, a nie późniejszy wynik głównego raportu. Nowe zapisy mogą być porównane nawet wtedy, gdy później powstała inna publikacja głównego raportu. Dla wcześniejszych rekordów bez kopii źródeł najpierw sprawdzamy oryginalne archiwum forecast: dobieramy ostatnią wersję każdego dostawcy odczytaną nie później niż issuedAt laboratorium i nie starszą niż 6 godzin. Wymagamy pełnych czterech kwadransów i zgodnego kontekstu konfiguracji. Dopisujemy wyłącznie metadane porównania, w tym providerCaptureRecoveredAt i źródło odzyskania; wcześniejsze prognozy ML/PV Lab, wyniki, czasy i oznaczenia uczenia pozostają takie same. Sprawdzenie odbywa się przy obserwacji laboratorium, nie częściej niż co 30 minut. Gdy oryginalne archiwum nie pozwala odzyskać kompletu, wymagamy dokładnie jednakowego czasu zapisu ML i głównego raportu; brak zgodności wyklucza tylko ten ranking. Nie usuwamy wcześniejszych zapisów ani nie rekonstruujemy ich nowym modelem.

Pod rankingiem jest liczba zapisów ML z pomiarem, zgodnych zapisów z kompletem źródeł oraz zapisów z innym momentem wydania. Początkowa liczba wspólnych godzin może spaść po usunięciu nieporównywalnych połączeń. Nie oznacza to utraty historii. Laboratorium nadal pozwala porównać ML z jego własnym równocześnie zapisanym baseline PV Lab. Ranking z dostawcami korzysta z ostatnich 7 dni szczegółów godzinowych raportu; dotychczasowa retencja nie zmienia się.

Tabela Prognoza godzina po godzinie i tabela głównego raportu nadal pokazują wcześniejsze prognozy ML. Jeśli archiwum eksperymentów zawiera wspólny zapis dostawców i PV Lab, tabela godzinowa wykorzystuje ten zapis dla całego porównania, z czasem widocznym w ostatniej kolumnie. Inny czas głównego raportu nie wyklucza wtedy ML. Bez zgodnej podstawy eksperyment pozostaje poza rankingiem z podaniem obu czasów. Wykresy zachowują oryginalne wersje i czasy dostępne w opisach punktów.

Prognoza na jutro i prognoza bieżąca nadal mają osobne rankingi. Kara za zawyżenie pozostaje 100%, za niedoszacowanie domyślnie 50%. Zmiana oceny na ekranie nie zmienia wag modelu. ML i eksperymenty nadal mają 0% udziału w końcowej prognozie, Energii oraz Auto.

### 42.5. Pełne doby, powtórzone godziny i historia

W szczegółowym porównaniu wybranego zakresu błąd sumy dobowej liczymy z faktycznie wybranych, unikalnych godzin. Zaznaczenie fragmentu dnia nie odziedziczy pełnej doby z zapamiętanego podsumowania. Podwójne dostarczenie tego samego rekordu nie zwiększa liczby godzin. Równy najniższy błąd ważony oznaczamy ✓ u wszystkich remisujących dostawców, a nie tylko u pierwszego wiersza. Dwie jesienne godziny o tej samej lokalnej etykiecie mają różne znaczniki UTC i nadal są oceniane osobno.

Nie modyfikujemy dawnych prognoz ani ustawień retencji, taryf, planów i profili urządzeń. Dawne model.scores, commonScores i archiwalne podsumowania pozostają zachowane; nowa kwalifikacja obowiązuje kolejne sprawdzane przedziały. Do ukończenia pozostaje czytelniejsze podsumowanie dni: produkcja, zużycie domu, dostępna nadwyżka, niepewność i wynik rzeczywisty w jednym widoku.


## 43. Energia dzień po dniu (0.15.8)

### 43.1. Ten sam okres dla PV, domu i nadwyżki

W Przeglądzie i Prognozach na początku jest podsumowanie dni. Dziś i kolejne dni pokazuje na początku trzy karty; Pozostałe dni rozwija dalsze prognozy, łącznie do siedmiu dat. Układ dopasowuje się do szerokości ekranu, na telefonie karty są jedna pod drugą. Wybór widoku jest lokalny dla otwartej strony, nie zmienia ustawień obliczeń.

Dziś: trzy główne wartości dotyczą od teraz do końca lokalnej doby. Produkcja PV to pozostała energia, Dom i zatwierdzone cykle to prognozowana baza, wykryte trwające cykle oraz przyszłe zatwierdzone rezerwacje. Do wykorzystania po domu to suma dodatnich bilansów godzinowych. W bieżącej godzinie bierzemy tylko pozostałe części kwadransów. Nie doliczamy już wyprodukowanej energii ani wcześniejszego eksportu jako nowej przyszłej nadwyżki. Osobny wiersz Cały dzień PV dodaje poprawny dzisiejszy pomiar do pozostałej prognozy; obok widoczna jest produkcja dotychczasowa i czas odczytu, jeśli go znamy. Brak dzisiejszego pomiaru oznacza brak pełnej prognozowanej sumy, a nie dodanie zera.

Kolejne dni: wartości dotyczą całych lokalnych dób. Podgląd domu obejmuje także godziny nocne, używając dotychczasowego modelu historii lub rezerwy. Nie uczy ani nie wybiera nowego modelu. Baza zawiera dotychczasowe wykluczenia wskazanych urządzeń; osobno dodajemy tylko wykryte trwające cykle i zatwierdzone przyszłe cykle z zachowanymi profilami. Samo przeglądanie propozycji niczego nie rezerwuje. Ręczne urządzenia, których jeszcze nie uruchomiono ani nie zaplanowano, nie są automatycznie dopisane do całego przyszłego zużycia.

Nadwyżka = suma max(PV w godzinie − dom w godzinie − zatwierdzone rezerwacje, 0). Nie jest to max(PV całego dnia − zużycie całego dnia, 0). Nocny niedobór nie zabiera słonecznej nadwyżki południowej. To energia dla analizy godzinowej, a nie bezpośrednia prognoza eksportu, pokrycie chwilowej mocy grzałki ani harmonogram dla innego trybu bilansowania. Urządzenie zaplanuj w Planowaniu zużycia.

### 43.2. Niepewność bez fałszywej gwarancji

Zakres źródeł PV jest rozbieżnością pełnych krzywych co najmniej dwóch dostawców po kalibracji, limicie i wspólnych korektach PV Lab, obejmującą również końcowy wynik PV Lab. Liczymy sumę każdego źródła dla tego samego okresu karty, potem minimum i maksimum tych sum. Nie składamy minimum jednej godziny od jednego dostawcy z minimum następnej od innego. Dziś zakres dotyczy pozostałej energii, kolejne dni pełnych dób.

To nie jest dobowy P10–P90, procent ufności ani gwarancja produkcji. Zgodne źródła mogą wspólnie się mylić. Nie sumujemy godzinowych przedziałów historycznych jako dobowego przedziału 80%. Jeśli zakresy historyczne są dostępne tylko dla poszczególnych godzin, karta odsyła do mapy. Przy jednym źródle lub niepełnych krzywych zakres jest niedostępny. Prognoza domu również może się mylić.

Karta ostrzega o starej prognozie i wskazuje pokrycie godzin. Braki danych PV, domu lub zamrożonego profilu rezerwacji nie stają się wolną energią. Znana astronomiczna noc może mieć zero PV; luki w godzinach dziennych pozostają nieznane. Dom jest liczony całą dobę, również po zakończeniu krzywej dziennej PV.

### 43.3. Porównanie z rzeczywistą produkcją

Na dzisiejszej karcie porównujemy wyłącznie zakończone wspólne godziny z wcześniej zapisaną prognozą z poprzedniego wieczoru. Nie porównujemy dzisiejszego licznika do 12:15 z pełną prognozą do północy ani z prognozą tylko do 12:00. Pomiar dotychczasowy licznika i rozliczone pełne godziny to osobne, podpisane wartości.

Minione dni pokazuje do siedmiu dostępnych ostatnich dat. Można wybrać Z poprzedniego wieczoru lub Przed każdą godziną. Drugi tryb jest sumą aktualizowanych wersji znanych przed poszczególnymi godzinami; nie jest jednym planem znanym od rana. Zapowiedziano i Zmierzono obejmują identyczne godziny, z liczbą godzin i opisem pełnego albo częściowego porównania. Więcej/mniej o oznacza pomiar minus prognoza. Nie pokazujemy procentowej różnicy przy zerowej energii, nie przeliczamy starego dnia nowym modelem.

Przycisk Godzina po godzinie lub Prognoza i pomiar godzinowy otwiera istniejący widok Prognozy z wybraną datą. Nie zapisuje planu, nie steruje urządzeniem i nie zmienia ustawień. Szczegóły raportów pozostają w Prognoza a produkcja; starsze podsumowania miesięczne i roczne pozostają w swoich widokach.

### 43.4. Rzeczywisty cały dom i pokrycie pomiarów

Oczyszczona baza bez pralki/zmywarki nie jest całym domem. Z tego samego zapytania o statystyki energii, które już zasila bazę i rozliczenia, zachowujemy dodatkowo [początek godziny, zużycie całego domu, PV, import, eksport] w kWh. Cały dom = przyrost PV + przyrost importu − przyrost eksportu, wyłącznie przy potwierdzonych, osobnych i niebilansowanych godzinowo licznikach. Wykonane urządzenia już są w tym pomiarze — nie odejmujemy ich ponownie.

Nowe wholeHourRows w optimizer-load.json to trwały, addytywny zapis jednej pozycji na godzinę. Nowy odczyt tej samej godziny aktualizuje pozycję, nie powiela jej. Istniejące oczyszczone rows, hourRows, ustawienia i historia pozostają zachowane. Nie dodajemy zapytań do HA: wykorzystujemy wynik dotychczasowego odświeżania ostatnich 48 godzin co 30 minut oraz istniejącego importu statystyk bazy. Nie przechowujemy ponownie surowej historii minutowej.

Pomiar całego dnia domu wymaga kompletu godzin danej lokalnej doby: 24 zwykle, 23 albo 25 przy zmianie czasu. Brak kompletu daje kreskę i liczbę dostępnych godzin. W starej historii pełna produkcja PV może pochodzić z raportu kompletnych godzin produkcyjnych; dom i nadwyżka pozostają nieznane, jeśli zapisano tylko oczyszczoną bazę. Nie rekonstruujemy ich z prognozy. Dane pojawią się po poprawnym dotychczasowym automatycznym odczycie, o ile liczniki i konfiguracja pozwalają na rekonstrukcję. Dłuższy zakres można uzupełnić istniejącym importem statystyk bazy.

Historyczna nadwyżka godzinowa to suma dodatnich różnic zmierzonego PV i domu. Nie jest bezpośrednim pomiarem energii oddanej do sieci: fizyczny import i eksport są pokazane oddzielnie w szczegółach. Brak wyniku nie jest zerowym zużyciem ani zerowym eksportem.

### 43.5. Zachowanie danych i zakres zmiany

Podsumowanie jest widokiem istniejących danych, bez nowego algorytmu prognozowania PV i bez zmiany kolejności planów, Auto, taryf lub cen. Nowy podgląd domu korzysta z tego samego modelu, tylko dla pełnego okresu mapy. Dotychczasowe wyuczone korekty i historia ocen pozostają zachowane. Nie zmieniamy konfiguracji, profili urządzeń, retencji ani wcześniejszych publikacji. Katalog danych zachowuje bezstratną kompresję z poprzednich wersji.

Ukończono kolejność prac: rozliczanie wykonanych planów, odchudzenie zapisów, kwalifikacja uczenia i wspólne porównania oraz czytelne podsumowanie dni. Następna ocena skuteczności wymaga kolejnych rzeczywistych dni; szersze propozycje wizualne ze Słonecznika nie są tu automatycznie dodawane.

## 44. PV Strings — eksperymentalna prognoza AC

### 44.1. Odczyt i wybór encji

W Prognozach → Laboratorium prognozy → Ustawienia eksperymentu i zapisu jest osobna opcja Zbieraj prognozy AC PV Strings oraz pola Prognoza AC na dziś i Prognoza AC na jutro. Domyślnie odczyt jest włączony, oba pola puste. Puste pole wykrywa tylko jednoznaczną encję całej instalacji według atrybutów kontraktu AC PV Strings 1.28. Nie zgadujemy podstawy AC po nazwie ani samej jednostce kWh. Kilka kandydatów wymaga ręcznego wskazania sensorów. Identyfikatory zależą od nazwy instalacji i języka HA.

Odczyt wykorzystuje już pobrane stany HA, bez nowych zapytań lub resetowania modelu PV Strings. Zapis przebiega razem z laboratorium najwyżej raz na kwadrans, po aktualizacji stanów HA. Główny przełącznik zbierania eksperymentów obejmuje także PV Strings; osobny przełącznik wyłącza tylko to źródło. Ustawienia ML i istniejące archiwum pozostają zachowane przy migracji.

Wymagany kontrakt: unit_of_measurement = kWh, forecast = lista datetime (początek pełnej godziny z offsetem UTC) i potential_kwh (liczba nieujemna), semantics potwierdzające Hardware potential behind the inverter, capped at its rated AC power, partial = false, unconverted_strings = [] oraz storage_strings = []. Ta krzywa reprezentuje potencjał AC za falownikiem, z limitem sprzętowym PV Strings, a nie gwarantowaną produkcję ani eksport. Zwykłe prognozy potencjału DC, prognozy nieprzeliczonych stringów i magazynu są odrzucane. Nie sumujemy osobnych prognoz stringów ani dwóch instalacji.

Każda encja musi zawierać godziny wyłącznie właściwej lokalnej daty. Potwierdzenie HA last_reported albo last_updated musi być nie starsze niż 45 minut i nie późniejsze niż minuta w przyszłości. To czas potwierdzenia stanu encji, nie dowód nowego wydania modelu pogody. Obserwacja zapisuje osobno moment odczytu PV Lab i potwierdzenia encji. Nie przypisujemy PV Strings wymyślonej daty wydania pogody.

Duplikaty, czas bez strefy, niepełna godzina, wartości ujemne, brak jednostki, niepotwierdzona pełna instalacja i przekroczenie limitu AC skonfigurowanego w PV Lab (z tolerancją 0,001 kWh na zaokrąglenie) dają brak danych z wyjaśnieniem. Nie obcinamy ponownie krzywej AC. Poprawny drugi dzień może być dostępny mimo problemu pierwszego; lista Sprawdź odczyt PV Strings pokazuje status każdej daty. Brak encji lub uczenie nie zatrzymuje aplikacji. Jeśli wersja PV Strings nie wystawia takiej krzywej, potrzebna jest diagnostyka integracji; nie przechodzimy po cichu na DC.

### 44.2. Wykresy i oryginalna energia

Porównanie prognoz i produkcji ma linię PV Strings — eksperyment AC z osobnym przełącznikiem widoczności. W kWh punkt oznacza oryginalną energię pełnej godziny; w W pokazuje jej średnią moc, nie chwilowy pomiar ani rzeczywistą prognozę kwadransową. Nie rozdzielamy tej krzywej na sztuczne kwadranse do uczenia lub sterowania. Znaczniki kwadransowe wykorzystywane do informacji o pokryciu doby określają tylko, że dana godzina została dostarczona.

PV Strings pojawia się też w Laboratorium prognozy, tabeli Prognoza godzina po godzinie, Prognozy dostawców i w Prognoza a produkcja. W tabeli dostawców Oryginalna i Po samym limicie mają ten sam wynik: prognoza AC jest już ograniczona u źródła. Nie stosujemy dodatkowej sprawności, mapy zacienienia, kalibracji, pamięci korekt, bieżącej korekty ani śniegu PV Lab. Waga i wpływ na końcową prognozę, HA Energia, plany, uczenie głównego modelu oraz Auto wynoszą stale 0%. Ukrycie linii dotyczy tylko widoku.

### 44.3. Uczciwa ocena wspólnego okresu

Czy PV Lab poprawia wynik? oraz wykres Średni błąd na wspólnych godzinach pokazują trzy odrębne zestawienia: pełna dostępna historia bez eksperymentów, wspólny okres z ML oraz wspólny okres z PV Strings. Nowe źródło nie skraca pełnej historii innych dostawców i nie jest porównywane z ich błędem z innych miesięcy. Każdy zestaw używa identycznych godzin z rzeczywistym pomiarem i kompletem prognoz wszystkich jego członków. Brak jednego dostawcy wyklucza tę godzinę z całego zestawu. Okres, liczba dni i wspólnych godzin są widoczne.

Wersje dostawców i PV Lab są przechwytywane razem z eksperymentem. Gdy nie ma oryginalnych wersji z tego momentu, wymagamy identycznego momentu zapisu raportu i eksperymentu; samo trafienie w ten sam dzień nie wystarcza. Stare prognozy nie są uzupełniane dzisiejszą krzywą. Zakończone godziny z różnymi momentami zapisu pozostają widoczne w tabeli, ale eksperyment nie dostaje za nie koloru ani wygranej. Zestawienie osobne może używać kompletu źródeł przechwyconych razem z eksperymentem, opisując tę wspólną podstawę.

Oddzielnie oceniamy na jutro, według wspólnej godziny zamrożenia PV Lab (domyślnie 20:00 poprzedniego dnia), i bieżącą prognozę zapisaną przed początkiem każdej godziny. Nie porównujemy natywnego wskaźnika day-ahead PV Strings, zamrażanego według jego własnych zasad, ze wskaźnikiem PV Lab. To nasze zapisy ustalają porównywalną podstawę. Kolorowanie godzin nie dotyczy trwającej, niepełnej godziny.

Główne zestawienie zachowuje ocenę ważoną: zawyżenie 100%, niedoszacowanie domyślnie 50%, z możliwością zmiany wagi. Zwykły MAE i WAPE pozostają opisane osobno; MAE na wykresie słupkowym nie jest kosztem. Błąd dobowy wymaga kompletu godzin produkcyjnych danej doby. Wstępna ocena wymaga minimum 14 dni i 100 wspólnych godzin; mała próba jest wyraźnie oznaczona i nie uzasadnia wniosku o przewadze. Laboratorium dodatkowo ocenia poprawę ≥2% i powtarzalność na całych dniach. Nawet potwierdzenie nie aktywuje wpływu. Krótka zimowa próba nie potwierdza skuteczności latem.

### 44.4. Historia, retencja i diagnostyka

Nowa sekcja pvStrings w forecast-lab.json zawiera ustawienia, stan odczytu i bieżącą znormalizowaną krzywą. Kompaktowe rekordy predictions.pvstrings są dopisywane do istniejących lab-day-RRRR-MM-DD.json: oryginalna energia AC, encja, czas potwierdzenia, moment zapisu eksperymentu, podstawa i rozdzielczość oraz wersja adaptera. Nie zapisujemy całego stanu HA, mapy zacienienia PV Strings ani kopii jego bazy SQLite. Pozostaje bezstratna kompresja dotychczasowych zapisów.

Archiwum dni jest trwałe, ostatnie 92 dni są używane w bieżącym laboratorium, a podstawowe raporty godzinowe nadal mają swój ostatni 7-dniowy zakres. Nie dodajemy retencji usuwającej historię. Eksport kopii PV Lab obejmuje ustawienia i archiwum tego źródła. Ręczna zmiana wybranych encji oddziela ocenę nowej definicji źródła; stare rekordy pozostają w archiwum i eksporcie. Nie resetuje to modeli ani porównań ML i innych dostawców.

Plik PVSTRINGS-DIAGNOSTICS.jinja w repozytorium należy wkleić do Home Assistant → Narzędzia deweloperskie → Szablony. Zwraca listę encji PV Strings, jednostki, stany oraz krzywe z opisem podstawy i kompletności. Jest wyłącznie odczytem. Wynik wystarczy przesłać razem z numerem zainstalowanej wersji PV Strings. Nie potrzeba tokenów, całej bazy HA ani bazy SQLite PV Strings. Nie zaznaczaj równocześnie PV Strings i PV Lab jako sumowanych źródeł prognozy tego samego licznika w panelu Energia.

## 45. Kontrola rzeczywistej produkcji przed uruchomieniem

### 45.1. Co porównujemy

Po zatwierdzeniu planu w trybie Elastyczny albo Elastyczny — bez późniejszego końca kontrola pozostaje co 30 minut. Dodatkowo minutowy zegar integracji HA wywołuje kontrolę w oknie od 20 do ponad 15 minut przed każdym oczekującym cyklem, nawet jeśli od zwykłego sprawdzenia nie minęło 30 minut. Dlatego nie czekamy do chwili wysłania switch.turn_on. Pozostawiamy dotychczasowe 15 minut bez zmian godzin: ostatnie sprawdzenie następuje wcześniej niż przykładowy termin 10 minut przed startem. Minutowy zegar i kontrola wymagają działającej integracji oraz połączenia z aplikacją. Przy awarii lub długim imporcie nie gwarantujemy wykonania kontroli; dotychczasowy plan pozostaje zapisany. Restart w ostatnich 15 minutach nie znosi blokady.

W ostatniej ruchomej godzinie całkujemy rzeczywistą moc AC. W każdym kwadransie punktem odniesienia jest najnowsza publikacja PV Lab znana najpóźniej na jego początku, nie starsza niż 6 godzin. Używamy jej staticWh: prognozy po kalibracji i wspólnym limicie falownika, przed bieżącą korektą, profilem historycznym, ograniczeniami sieci i śniegu. Taką podstawę opisujemy w dzienniku. Ponownie odczytana prognoza po zakończeniu kwadransa nie może poprawić lub pogorszyć dawnego oczekiwania. Nie mieszamy z prognozą DC ani eksperymentami ML i PV Strings.

Wymagamy łącznie minimum 57 minut pokrycia z 60, przewidywanej energii co najmniej 0,2 kWh w porównanych odcinkach, wysokości słońca co najmniej 5°, potwierdzonej świeżości mocy/statusu/napięć, normalnego statusu i napięcia oraz przerw nie większych od skonfigurowanego maxGapSeconds. Odrzucamy importowane i niepotwierdzone historyczne próbki oraz moc poza zakresem fizycznym. Zero z prawidłowych pomiarów jest zerem, brak odczytu nie jest zerem. Nie obniżamy prognozy za samą noc, bladą godzinę bez wymaganej energii lub awarię łączności.

### 45.2. Ostrożny scenariusz dla planu

Wykonanie = zmierzona energia AC / energia wcześniejszej prognozy bazowej na dokładnie tych samych poprawnych odcinkach. Gdy wykonanie wynosi najwyżej 35%, w ocenie oczekujących cykli używamy dla pozostałej części dzisiejszego dnia limitu min(obecna energia PV Lab, bieżąca bazowa energia staticWh × wykonanie). Przykładowo 10% wykonania daje scenariusz maksymalnie 10% bazowej energii. Jeżeli obecna korekta śniegu ograniczyła ją już do 5%, pozostaje 5%, a nie 0,5%. Nie mnożymy ograniczeń ponownie.

To ostrożne założenie decyzji o uruchomieniu, a nie stwierdzenie, że pogoda musi pozostać taka sama. Niski uzysk może wynikać z chmur, zasłonięcia lub błędnej prognozy; nie rozpoznajemy w ten sposób śniegu. Po kolejnych odczytach ruchoma godzina jest oceniana ponownie. Gdy nie potwierdza już dużego niedoboru, ten scenariusz znika. Nie przenosimy go na jutro; istniejąca osobna pamięć podejrzenia śniegu nadal działa według swoich zasad.

Scenariusz służy wyłącznie sprawdzeniu zatwierdzonego planu. Nie zmienia głównego wykresu prognozy, publikacji do Energii HA, danych do uczenia, wag dostawców ani ich ocen. Podgląd wykonania może więc pokazywać bardziej ostrożną krzywą niż główna prognoza; powód i procent są widoczne. Plan pierwotny i nowe warianty liczymy na tej samej ostrożnej podstawie, z tym samym zużyciem domu, profilami i taryfą. Pomiar bieżącego salda, gdy jest dostępny, pozostaje pomiarem — nie jest zastępowany scenariuszem.

### 45.3. Decyzja o przesunięciu

Ponownie porównujemy wszystkie znalezione pełne warianty, również Start tania strefa. Późniejszy start ma sens, jeśli nawet ograniczona produkcja daje lepszy wynik po zużyciu domu, albo niższa stawka pozwala taniej dokupić energię. Nie wybieramy automatycznie godziny największej surowej produkcji. Progi nadal wymagają co najmniej 0,15 zł i 15% oszczędności, poprawy kosztu uwzględniającego ryzyko oraz wzrostu kosztu gorszego scenariusza najwyżej o 0,01 zł. Zysk kilku groszy nie uzasadnia przeniesienia.

Przy zwykłych zmianach nadal wymagamy potwierdzenia tego samego korzystnego terminu po 30 minutach. Wyjątek dotyczy kontroli w oknie 15–20 minut przed startem: świeża pełna godzina z wykonaniem najwyżej 20% jest dodatkowym potwierdzeniem utraty produkcji. Gdy wszystkie progi kosztu i ryzyka są spełnione, nie czekamy następnych 30 minut. W dzienniku decyzja confirmed_production_drop zawiera wyjaśnienie tego wyjątku. Brak pełnych danych nie uruchamia wyjątku.

Nie przesuwamy czerwonej kłódki Stałe godziny ani cyklu już rozpoczętego, wysłanego lub zamrożonego w ostatnich 15 minutach. Niebieska kłódka zachowuje najpóźniejsze zakończenie właściwe dla urządzenia; zielona pierwotny zakres analizy i inne ograniczenia. Brak lepszego pełnego wariantu pozostawia dotychczasowe godziny z powodem w historii. Nie anulujemy automatycznie planu z powodu samych chmur. W przypadku równoczesnego anulowania, zmiany trybu, wykonania polecenia lub zastąpienia planu nowszy stan ma pierwszeństwo przed kończącym się odczytem kontrolnym.

### 45.4. Widoczność, zapis i ograniczenia

Planowanie zużycia → Historia decyzji Auto i Wykonanie w Home Assistant pokazują ostatnią kontrolę: rzeczywiste i oczekiwane kWh, procent wykonania, liczbę minut pokrycia oraz powód zastosowania lub braku ograniczenia. W auto-decisions-RRRR-MM-DD.jsonl i dashboard-plan.json ostatnia kontrola zawiera productionGuard, a pole preflight rozróżnia kontrolę przedstartową od zwykłej. Zapisujemy metadane i sumy, bez kopii surowych próbek. Pozostaje dotychczasowa bezstratna kompresja i trwała historia decyzji.

Nowa kontrola nie przyspiesza sprzętowych pomiarów falownika. Wykorzystuje istniejące próbki aplikacji; sam odczyt stanów przy kontroli nie tworzy brakującej godzinnej historii. Nowa instalacja lub dłuższa przerwa wymagają zebrania odpowiedniej obserwacji i publikacji prognoz. Poprawność działania potwierdzają testy przypadków z 10% wykonania, lukami pomiarowymi, silniejszym ograniczeniem śniegu, ochroną terminów oraz rzeczywistym silnikiem planowania i tanią strefą. Nie jest to dowód poprawy rachunków w Twojej instalacji — to oceniamy na kolejnych wykonanych cyklach i ich pomiarach.

## 46. Stabilne potwierdzanie przeplanowania Auto

### 46.1. Remis kosztów i wybór wcześniejszego startu

Wersja polityki Auto wynosi 2. Kwoty 0,6227932127333332 i 0,6227932127333333 zł nie oznaczają realnej różnicy kosztu. Reszty obliczeń nie mogą raz wybierać 13:00, a za chwilę 13:15 i w ten sposób od nowa rozpoczynać 30 minut potwierdzania.

Dla dwóch pełnych wariantów tych samych cykli, o tej samej energii i praktycznie pełnym zakupie energii z sieci, po remisie kosztu z ryzykiem, kosztu planu i gorszego scenariusza zaokrąglonych do grosza pierwszeństwo ma wcześniejszy start. Używamy istniejącej definicji pełnego zakupu: różnica między energią cykli a energią do dokupienia najwyżej max(0,000001 kWh, energia × 0,00005). Nie utożsamiamy pozostałej energii całego domu ze zużyciem cykli. Tani start 13:00 nie przegrywa z 13:15 z powodu reszty arytmetycznej. Dla innych wariantów zachowujemy kolejność oceny ryzyka, kosztu, zapasu i czasu, z porównaniem dalszych różnic do 0,00000001 zł/kWh zamiast pełnej precyzji maszynowej. Rzeczywiste koszty nie są zmieniane ani zapisywane po zaokrągleniu.

### 46.2. Potwierdzamy aktualnie sprawdzony plan

Przy następnym sprawdzeniu liczymy dotychczasowe zatwierdzone godziny, nowe alternatywy oraz osobno dokładny wariant oczekujący na potwierdzenie. Ten ostatni nie może zniknąć tylko dlatego, że heurystyka zwróciła dziesięć innych wyników. Odtwarzamy wyłącznie czasy i tożsamość cykli z zapamiętanej sygnatury. Ceny, produkcja, zużycie domu, bieżące blokady urządzeń i wykonalność są obliczane na nowo. Zapisany stary koszt nie służy do zatwierdzenia zmiany.

Niepoprawna sygnatura, inna encja poboru, inna liczba cykli, czas w przeszłości, naruszenie pierwotnego zakresu, limitu zakończenia lub zamrożenia nie rozszerzają zgody użytkownika. Taki wariant nie trafia do puli potwierdzanych pełnych planów. Samo odtworzenie godzin nie powoduje uruchomienia urządzeń.

Jeżeli wcześniejszy kandydat nadal spełnia wszystkie dotychczasowe progi 15 gr i 15%, poprawy kosztu z ryzykiem i ochrony gorszego scenariusza, utrzymujemy jego początek potwierdzania. Drobna zmiana lidera nie zeruje odliczania. Przed upływem 30 minut istotnie lepszy nowy wariant może rozpocząć nową obserwację: musi dawać względem oczekującego wariantu co najmniej 15 gr i 15% oszczędności, tyle samo poprawy kosztu z ryzykiem oraz nie zwiększać gorszego scenariusza o ponad 1 gr. Gdy poprzedni kandydat jest już potwierdzony czasowo i nadal bezpieczny, nie odkładamy jego wykonania dla kolejnego lidera — dalsze korzyści można rozważyć w następnej kontroli.

Jeśli poprzedni kandydat nie jest już korzystny lub wykonalny, nie zachowujemy potwierdzenia. Przerwa dłuższa niż 45 minut oraz niepoprawne/przyszłe znaczniki czasu także wymagają świeżej obserwacji. Wszystkie zabezpieczenia z rozdziałów o Auto i kontroli produkcji nadal obowiązują, w tym 15 minut bez zmian, stałe godziny i limit końca urządzenia. Wyjątek przedstartowy przy silnie ograniczonej produkcji działa według dotychczasowych warunków; naprawa potwierdzania nie obniża jego progów ani nie zakłada śniegu.

### 46.3. Diagnostyka i eksport

Planowanie zużycia → Historia decyzji Auto pokazuje od kiedy trwa potwierdzanie, kiedy może zakończyć się oczekiwanie i dlaczego ewentualnie rozpoczęto je od nowa. Pole retainedCandidate mówi, że wcześniejszy wariant zachowano po aktualnym przeliczeniu; bestAvailable pokazuje najlepszy nowo znaleziony wynik. To różne informacje, aby stabilność nie wyglądała jak przypadkowe wybranie droższego planu.

W istniejących rekordach autoHistory i dashboardState.execution.lastCheck dochodzą metadane confirmation, bestAvailable oraz retainedCandidate. Dotychczasowy eksport kopii obejmuje je tak samo jak widoczne na ekranie koszty, statusy i procent wykonania produkcji. Nie trzeba osobno dostarczać zrzutów tych samych widoków, jeżeli przesłano pełną kopię. Stare decyzje pozostają zapisane ze swoją wersją polityki; nie poprawiamy historii po fakcie. Zasady kompresji i retencji pozostają zachowane.

Zmiana dotyczy podejmowania i potwierdzania decyzji wykonania, bez nowego modelu prognozy PV, zmiany taryf lub ingerencji w pracujący cykl. Pomiary rzeczywistego kosztu są nadal rozliczane po zakończeniu cyklu i zamknięciu wymaganych godzin. Odtworzenie wcześniejszych decyzji z zapisanych prognoz nie jest pomiarem rzeczywistej oszczędności.

## 47. Wspólny zapis ML w tabeli godzinowej (0.15.8)

Tabela Prognoza godzina po godzinie wykorzystuje tę samą kwalifikację wspólnego zapisu co osobne porównania z ML i PV Strings. Różnica między at głównego raportu i issuedAt laboratorium nie wyklucza eksperymentu, jeśli istnieją zachowane providerPredictions i baseline dostępne w momencie issuedAt sprzed początku ocenianej godziny. Nie wystarczy sama zgodność godziny produkcji.

Dla zakończonej godziny z pełnym wspólnym zapisem wszystkie pokazane prognozy dostawców i PV Lab pochodzą z archiwum eksperymentów. Pomiar rzeczywisty nadal pochodzi z raportu zakończonej godziny. Kolumna Pokrycie / wersja pokazuje czas wspólnego zapisu. Wartości mogą różnić się od głównej tabeli raportów, której pierwotna wersja pozostaje nienaruszona. Ranking stosuje te same kary za zawyżenie i niedoszacowanie; status eksperymentalny nie jest wykluczeniem. ML i PV Strings mają niezależną kwalifikację dostępności. Nie wprowadzamy tolerancji czasowej ani nie uzupełniamy prognoz późniejszym odczytem. Starszy zapis bez zachowanych dostawców jest dopuszczany wyłącznie przy identycznym czasie głównego raportu.

Przy braku wspólnej podstawy pozostają oryginalne wartości i opis z oboma czasami; bez koloru zwycięzcy dla nieporównywalnego eksperymentu. Godziny trwające i przyszłe nie są oceniane. Zmiana dotyczy prezentacji i rankingu godzinowego, bez wpływu na uczenie, końcową prognozę, Energię, planowanie, Auto, historię lub retencję. Podział Pogoda / Pogoda PV oraz pozostałe zmiany tego wydania opisano w rozdziale 48.

<!-- tab:weatherpv -->
## 48. Pogoda, Pogoda PV i zakładki (0.15.8)

### 48.1. Trzy osobne zadania

Pogoda porównuje meteorologiczne prognozy i pomiary, z naciskiem na temperaturę, oraz publikuje weather.pv_lab do HA. Pogoda PV zbiera istniejące bezpośrednie modele Open-Meteo, pokazuje ich promieniowanie GHI i przeliczenie na energię instalacji. Prognozy zachowują dotychczasowych dostawców i pokazują nową własną prognozę PV jako osobny wariant. Pobieranie i archiwum modeli pozostają wspólne; nie dublujemy zapisów ani zapytań. Nie przenosimy wag rankingu temperatury na promieniowanie. weather.pv_lab nie jest automatycznie podpinane do ML, wykrywania śniegu, końcowej prognozy lub Auto.

W Pogoda PV ustawienia modeli zachowują dotychczasowy wybór oraz przełącznik enabled. Nie ograniczamy wcześniej wybranych sześciu modeli do trzech. Promieniowanie i energia mają osobne osie i jednostki: W/m² oraz kWh. Modele udostępniają różne przyszłe horyzonty; kreska i brak wariantu nie są zerem.

### 48.2. Własna prognoza PV

model_consensus jest medianą godzinowej energii AC istniejących modeli obliczonych dla geometrii instalacji, współczynników i limitu falownika. Potrzeba minimum dwóch poprawnych, świeżych krzywych w tej samej godzinie; źródła starsze niż 8 godzin, przyszłe daty odczytu, błędy lub inna lokalizacja nie są używane. Dla parzystej liczby modeli bierzemy średnią dwóch środkowych wartości. Nie stosujemy dodatkowej kalibracji, modelu temperatury paneli ani kolejnego mnożnika cienia. To nowy wariant kontrolny, nie dowód lepszej prognozy. Model może być nadmiernie optymistyczny zimą i przy zasłonięciu paneli.

Minimum i maksimum modeli stanowią rozrzut, bez deklaracji P10/P90 lub procentu pewności. Modele mogą być zależne. Tabela pokazuje ich nazwy w każdej godzinie, a suma obejmuje wyłącznie pokazane przyszłe godziny: nie udaje pełnej dzisiejszej produkcji. Dzień można przełączyć. Wynik jest widoczny w Prognozach, tabeli godzinowej oraz jako przełączana linia Własna prognoza PV — mediana modeli. Historia jest zapisywana w istniejących lab-day i oceniana na późniejszym pomiarze wraz ze współczesnym baseline PV Lab. Nie tworzymy dawnych konsensusów z późniejszych modeli.

Pogoda PV → Trafność pokazuje MAE każdej metody oraz baseline na jej wspólnych godzinach. Różne liczby godzin oznaczają różne próby, więc tabela nie jest jednym rankingiem modeli. W raporcie pozostaje wybór wyprzedzenia. Wpływ model_consensus, pozostałych modeli, ML i PV Strings na końcową prognozę, Energię, planowanie, uczenie głównego modelu oraz Auto nadal wynosi 0%.

### 48.3. Odniesienie i publikacja pogody

weather-lab.json zachowuje dotychczasowe źródła, references, checks i publish. Nowe temperatureReference przyjmuje mean (domyślnie), home lub parcel. Potwierdzenie jakości paczkomatu jest osobną właściwością checks.parcelTemperature.confirmed; nie włączamy jej automatycznie. Średnia jest potwierdzona do uczenia wyłącznie, gdy oba źródła są potwierdzone. Pomiary muszą dotyczyć tej samej zakończonej rzeczywistej godziny i mieć podstawę hourly_mean. Brak jednego z nich pozostawia brak średniej, bez zastępowania zerem lub drugim czujnikiem. Ich zgodność nie dowodzi prawidłowego montażu.

Nowe oczekujące oceny uczące wybór źródła, wagi i korekty temperatury rozliczamy według wybranego odniesienia z już istniejącego archiwum godzinowych pomiarów HA. Nie zależą od trafienia odczytem w pierwsze pięć minut godziny. Na opóźniony pomiar czekamy do ośmiu dni. Definicja odniesienia ma nowy kontekst ocen; wcześniejsze prognozy, oceny i czujniki nie są nadpisywane lub kasowane. Pierwsze nowe oceny mogą więc mieć małą próbę. Minimum 100 wspólnych godzin i 14 dni, zweryfikowany pomiar, poprawa MAE co najmniej 2% i test różnicy pełnymi dniami nadal warunkują dopuszczenie mieszanki. Wybrane publish jest zachowane — single nie jest potajemnie zmieniane na weighted.

Historyczny podgląd pozwala niezależnie wybrać dom, paczkomat lub średnią. Potwierdzenie do uczenia i zwykłe oglądanie różnic to osobne czynności. Bieżące warunki encji HA pozostają aktualnym odczytem źródłowej usługi; dla home można użyć potwierdzonego świeżego lokalnego pomiaru. Nie przedstawiamy średniej zakończonej godziny jako bieżącej temperatury. Ustawione średnie/parcel dotyczą oceny i prognozy przyszłości.

Publikowana po odczycie prognoza jest odtąd zapisywana jako derived.pv_lab w dzienniku weather-forecast oraz w istniejącym kalendarzu pogody. Archiwum zawiera wartości i wybrane metody; identyczna krzywa ma odwołanie zamiast kopii. Porównanie Prognoza a pomiar może dzięki temu oceniać rzeczywiście opublikowany wynik, od momentu nowej archiwizacji. Nie tworzymy go dla dawnych dni. derived.pv_lab nie jest wejściem uczenia ani kolejnym niezależnym dostawcą; to ocena wyniku aplikacji. Podane nowe issuedAt dotyczy obliczenia tej mieszanki, nie wydania zewnętrznego modelu meteorologicznego.

### 48.4. Źródła i uproszczenie

Źródła pokazują nazwę usługi wraz z pełnym identyfikatorem encji. Potwierdzona platforma z rejestru HA ma pierwszeństwo; znane nazwy użytkownika to weather.dom (Open-Meteo), weather.dom_2 (Gismeteo), weather.openweathermap, weather.pirateweather oraz weather.imgw_prognoza_podleszany. Model meteorologiczny pozostaje osobną informacją: sama usługa lub nazwa encji go nie potwierdza. Modele bezpośrednie mają pełne nazwy i model.*.

Nieobecna encja jest ukryta w bieżących źródłach i wyłączona z bieżącego zasilania mieszanki, także zanim wygasłby jej bufor dwóch godzin. Po powrocie jest ponownie wykrywana i odczytywana z zachowaniem wcześniejszych ustawień. Wcześniejsza wyłączona encja nie włącza się samoczynnie. Historia nadal pokazuje oryginalne źródła, które faktycznie wydały dawną prognozę. Zapis formularza zachowuje również ustawienia niewidocznych źródeł i parametrów. Przy nieobecnym fallback zachowujemy jego identyfikator, dopóki użytkownik nie wybierze innego.

Nie rozwijamy agregacji 10-minutowego opadu IMGW. Usunięto automatyczne dopisywanie czujnika opadu do konfiguracji oraz panel namawiający do jego użycia. Zapisane wcześniej ustawienia, pomiary i obsługa ręcznie skonfigurowanego licznika/natężenia pozostają zachowane. Główne listy parametrów nie pokazują opadu; zachmurzenie i promieniowanie są pokazywane do oceny dopiero po skonfigurowaniu potwierdzonego odniesienia. Surowe prognozy tych parametrów nadal są archiwizowane i używane przez dotychczasowe eksperymenty. Nie dodano deszczomierza z paczkomatu ani sumowania Tarnowa z Mielcem.

### 48.5. Zakładki wewnętrzne

Długie moduły dzielą istniejące karty na zakładki, bez powielania formularzy i pobierania danych. Prognoza a produkcja ma Ocena PV Lab, Prognoza a produkcja, Laboratorium, Wpływ historii oraz Szczegóły. Ostatnia grupa obejmuje korektę na jutro, szczegółowe porównanie i historię bez dodatkowej bazy. Filtry zakresu i trybu są ponad zakładkami, wspólne dla całego raportu. Pierwotne dane statystyczne i algorytmy kosztów pozostają te same.

Analogiczne grupy są w Prognozach, Pogodzie, Pogodzie PV oraz dłuższych widokach planowania, paneli, profili, potencjału, ustawień, importu, historii, źródeł, napięć i plików, jeśli rzeczywiście mają co najmniej dwie różne grupy. Krótki moduł nie dostaje pustych zakładek. Przełączanie ukrywa istniejące elementy zamiast usuwać je z DOM, więc nie niszczy pól ani ich identyfikatorów. Ostatni wybór jest pamiętany w przeglądarce, niezależnie od konfiguracji HA. Bez localStorage nadal działa. Klawisze lewo/prawo przełączają sekcje; na telefonie pasek jest przewijany poziomo. Niezapisane formularze nadal blokują automatyczne odświeżanie; zmiana modułu nadal ostrzega o ich porzuceniu.

### 48.6. PV Strings i zgodność zapisów

Automatyczny wybór PV Strings rozpoznaje jednodniową krzywą AC całej instalacji z metadanymi partial, zamiast mylić ją z wielodniowym Remaining AC forecast samego falownika. Każdy punkt automatycznie wybieranej krzywej musi należeć do właściwej daty lokalnej. Wszystkie dotychczasowe warunki AC, kompletności, świeżości, limitu i jednostki nadal obowiązują. Dwie zgodne instalacje nadal wymagają jawnego wskazania; nie wybieramy pierwszej. Jawne todayEntity i tomorrowEntity nie są nadpisywane. Dla używanej instalacji właściwe encje to sensor.pv_strings_forecast_ac_today i sensor.pv_strings_forecast_ac_tomorrow. Nie wpisujemy ich w ciemno innym użytkownikom.

Tabela godzinowa i godzinowy raport mogą użyć oryginalnych providerPredictions oraz baseline zapisanych wraz z ML, PV Strings lub nową medianą modeli. Pokazują wówczas wspólne wartości dostępne w tej samej chwili, z oznaczeniem czasu. Starsze bezpośrednie raporty pozostają niezmienione. Wersja PV Lab przed historią jest pusta, jeśli nie istnieje dla tej wspólnej chwili. Wpływ historii i podsumowania pełnej historii nadal liczą oryginalne raporty. Nie dopuszczamy późniejszych prognoz tylko dlatego, że pasuje data lub godzina. Różnice momentów bez wspólnego archiwum pozostają jawne. Indeks porównań jest budowany raz na tabelę, bez powtarzania przeszukiwania całej historii dla każdego wiersza.

### 48.7. Zachowanie danych i granice aktualizacji

Żadne archiwum, próbka, profil urządzenia, ustawienie taryfy, harmonogram ani wybór modeli nie jest usuwany. Istniejące pliki i zasady retencji pozostają takie same. Nowa mediana i publikowana pogoda dodają wpisy do istniejących kompresowanych archiwów, bez osobnej bazy i zależności. Nie wprowadzamy nowych poleceń switchy ani zmiany progów Auto. Integracja HACS i karta mają zgodny numer 0.15.8; ich logika działania nie zmienia się. Aktualizacja z 0.15.7 obejmuje tylko zmienione i nowe pliki.

## 49. Szybszy i poprawny pierwszy widok (0.15.9)

Przegląd instalacji prawidłowo przekazuje funkcje formatowania do karty własnej prognozy PV. Błąd niezdefiniowanego h mógł przerwać renderowanie całego pierwszego widoku po zakończeniu pobierania danych.

Wspólne formatery dat, dat lokalnych i liczb są tworzone raz dla danego zestawu parametrów, zamiast dla każdej próbki wykresu. Każdy z trzech buforów mieści najwyżej 32 formatery. Nie buforujemy wartości ani wyników prognozy; strefa czasowa nadal stanowi część klucza. Zmiana daty, strefy i nowy odczyt są widoczne od razu. Historia, ustawienia, korekty, Auto oraz retencja nie zmieniają się. Nie jest to obietnica przyspieszenia sieci lub Home Assistant — poprawka usuwa błąd renderowania i koszt formatowania po stronie przeglądarki.

### 49.1. Pogoda przed i po teraz

W Pogodzie PV Lab wykres pokazuje również zamknięte godziny z archiwum kalendarzowego ostatnich kilku dni. Dla każdej godziny i źródła wybiera najnowszy rzeczywiście zachowany zapis znany przed początkiem tej godziny. Nie jest to jedna prognoza wydana rano. Czas zapisu jest w szczegółach punktu. Późniejsze wydania nie zastępują wcześniejszego przewidywania, a brak wcześniejszego rekordu pozostaje luką. Prognoza własnej pogody korzysta z derived.pv_lab, archiwizowanego od 0.15.8; starszych wartości nie tworzymy. W części przyszłej nadal widać aktualne krzywe. Ten wykres nie zmienia rankingów ani zasad publikacji i nie wymaga dodatkowego odczytu HA.

Przy prognozie wyjaśniamy sposób publikacji. Domyślne single oznacza wybór pojedynczego źródła, a nie uśrednianie. Dopóki brak wystarczających wspólnych pomiarów, jest to skonfigurowane źródło zastępcze, zwykle weather.dom. Warianty mean, weighted i local pozostają do wyboru w ustawieniach, ale publikowane są tylko po potwierdzeniu przewagi: co najmniej 14 dni i 100 wspólnych godzin z potwierdzonym odniesieniem, minimum 2% poprawy oraz przedział różnicy błędu potwierdzający poprawę. Ranking pojedynczych dostawców nie jest dowodem przewagi mieszanki. Nie zmieniamy użytkownikowi publish ani potwierdzeń czujników automatycznie.

### 49.2. Modele PV a rzeczywista produkcja

Karta Własna prognoza PV w Pogodzie PV pozwala wybrać także miniony dzień z zapisanymi modelami lub pomiarami. Pokazuje energię AC w kWh w pełnej godzinie dla własnej mediany, poszczególnych modeli i falownika. Dla zakończonych godzin używa oryginalnych zapisów laboratorium sprzed produkcji, a nie aktualnej prognozy z dzisiejszego pobrania. Czas zapisu jest w tabeli. Brak mediany lub modelu oznacza kreskę. Rzeczywista energia pochodzi z godzinowych raportów, nie z sumowania pojedynczych wskazań W. Trwająca godzina ma osobny znacznik i opis Wyprodukowano dotychczas; nie jest oceniana jako cała godzina. Podsumowania sum pokazują liczbę dostępnych godzin — nie udają pełnej doby ani wspólnego okresu przy różnych brakach. Rozrzut modeli pozostaje min–max, nie gwarantowanym przedziałem.

Czy PV Lab poprawia wynik oraz godzinowy wykres błędów mają osobne porównanie Pogoda PV — własna prognoza, tylko wspólny okres. Każdy dostawca wewnątrz zestawu oceniany jest na tych samych godzinach i z wartości zapisanych w tej samej chwili co mediana. Pozostałe źródła zachowują dłuższą historię. Szczegółowa tabela raportu pokazuje także kolumnę własnego modelu; przy różnych czasach zapisu nie tworzy wspólnego rankingu po fakcie. Wpływ nowego wariantu nadal 0% na prognozę końcową i Auto.

Przy porównaniu PV Strings pokazujemy bieżący powód statusu odczytu oraz oddzielnie liczbę wcześniejszych prognoz w wybranym zakresie, zakończonych godzin z zapisem i wspólnych godzin z pomiarem. Dostępna obecnie krzywa nie oznacza, że istnieją wcześniejsze zapisy na jutro. Tryb na jutro i bieżący są liczone osobno. Pusta tabela nie oznacza zerowego błędu; nie uzupełniamy jej późniejszymi prognozami.

## 50. Pralka — zakończ przed wyjęciem prania (0.15.10)

### 50.1. Wybór godziny

Na karcie HA pod programami, po stronie pralki, jest pole Pralka · Zakończ do godziny. Wybierz godzinę z listy co 30 minut, np. 16:00. Nie trzeba wpisywać minut. Bez ograniczenia wyłącza nowe okno. Ta sama opcja znajduje się w Planowaniu zużycia obok profilu programu pralki. Jest dostępna niezależnie od sposobu prezentowania programów na karcie.

Wybrana godzina oznacza czas, do którego możesz wyjąć pranie. Przy 16:00 model planuje koniec cyklu od 13:00 do 16:00 włącznie; przy 16:30 od 13:30 do 16:30. Limit oczekiwania wynosi stałe trzy godziny. Dotyczy końca, nie startu cyklu. Czas programu i jego profil poboru pozostają bez zmian. Rzeczywisty koniec zależy od faktycznego przebiegu wybranego programu, więc zmiana programu w pralce może zmienić czas wykonania względem planu.

Przy Dziś i jutro każdy z tych dni ma osobne takie okno. System nie traktuje czasu między nimi jako dopuszczalnej przerwy nocnej. Godzina jest w strefie czasowej instalacji. Trzy godziny liczymy jako rzeczywisty upływ czasu, również przy zmianie czasu letniego. Wczesne godziny, np. 01:00, mogą oznaczać początek okna poprzedniego wieczoru, lecz start i koniec nadal muszą mieścić się w dozwolonych datach całego planu. Godzina 00:00 oznacza północ rozpoczynającą wybrany dzień; nie jest skrótem 24:00. Aby zakończyć pranie o najbliższej północy wybierz również kolejny dzień.

Każdy planowany cykl z wpisanym ograniczeniem musi zmieścić swój koniec w jednym z okien. Wiele cykli tej samej pralki nadal nie nakłada się. Ograniczenie końca nie automatyzuje wyjmowania, ładowania ani wyboru programu. Przy zbyt wielu cyklach lub za długim programie może nie być pełnego planu.

### 50.2. Auto i kłódki

Wybierz godzinę przed naciśnięciem Zaplanuj lub Auto. Przy Auto ustawienie obowiązuje także wtedy, gdy pralka nie jest zaznaczona licznikiem — urządzenia są wybierane według wyłączonych switchy po dotychczasowym czasie przygotowania. Auto ciągłe zachowuje godzinę na kolejne zdarzenia wyłączenia, stosując ją do dnia danego zdarzenia. Gdy okno tego dnia minęło lub cykl się nie mieści, nie uzbraja uruchomienia poza oknem i nie przenosi go samowolnie na jutro.

Obie odblokowane kłódki pozwalają przeplanować tylko wewnątrz tego okna. Niebieska dodatkowo zachowuje wcześniejszy limit końca zatwierdzonego planu. Zielona może wybrać późniejszy koniec, ale nadal przed wybraną godziną. Stała czerwona kłódka wykonuje zaakceptowane godziny; ograniczenie było uwzględnione przy ich wyliczeniu. Przeplanowanie nadal podlega dotychczasowym progom kosztu i ryzyka oraz zamrożeniu przed startem.

Godzina i dokładne okna są zapisane z zatwierdzonym planem i odtwarzane po restarcie. Kontrola akceptacji przeplanowania odrzuca nawet tańszy wariant, jeśli koniec wychodzi poza zapisane okno. Gdy brak dopuszczalnego planu, aplikacja i karta proszą o zmianę godziny, dnia lub wybór Bez ograniczenia. Nie zamieniamy braku planu na uruchomienie poza oknem.

### 50.3. Zachowanie ustawień i aktualizacja

Nowa wartość unloadBy w wierszu pralki jest niezależna od dotychczasowego finishBy i finishDate. Gdy istnieją oba ograniczenia, muszą być spełnione łącznie. Zapisane wcześniej ustawienia innych urządzeń nie są kasowane. Przy braku nowego pola zachowanie pozostaje takie jak wcześniej. Dotychczasowy termin zakończenia może nadal mieć dokładność co do minuty; nowy szybki wybór ma krok pół godziny.

Karta przekazuje washer_finish_by w zapytaniu HA, Auto zachowuje ją w przygotowaniu i obserwacji ciągłej, a silnik przelicza ją na finishWindows dla rzeczywistej długości profilu. Zmiana na karcie dotyczy jej planu i nie nadpisuje po cichu ustawień aplikacji. Godzinę w Planowaniu zużycia można zapisać jako ustawienie domyślne. Nowe pole domyślnie jest puste, bez ograniczenia; aktywne dawne plany zachowują poprzednie zasady. Historia, zapisane profile, odczyty, taryfa i retencja nie zmieniają się.

Wymagana jest aktualizacja aplikacji i integracji HACS, ponieważ zmienił się kontrakt zapytań karty. Po aktualizacji integracji zrestartuj Home Assistant, a potem odśwież dashboard. Nie wystarczy podmiana samego JavaScript przy starej integracji. Karta sprawdza również obsługę pola przez aplikację i blokuje użycie nowego ograniczenia ze starym serwerem, zamiast pozwalać na ciche pominięcie terminu. Integracja, aplikacja, karta i instrukcja mają numer 0.15.10.

## 51. Elastyczna karta i edytor w Home Assistant (0.15.11)

### 51.1. Gdzie zmieniać wygląd bez YAML

Wejdź na dashboard HA, wybierz Edytuj dashboard, następnie Edytuj przy karcie Zaplanuj uruchomienie. Otwórz edytor wizualny/Pokaż edytor wizualny, jeśli dotychczas widzisz kod YAML. Formularz ma sekcje Podstawowe, Wygląd i kolory, Programy i liczba cykli, Zakończenie prania, Plany i porównania oraz Szczegóły i widoczność. Rozwiń potrzebną sekcję. Zmiany zobaczysz w podglądzie, a zapiszesz standardowym przyciskiem Zapisz w HA. Nie ma drugiego osobnego przycisku zapisu w formularzu.

Edytor zmienia konfigurację tej konkretnej karty na dashboardzie. Nie zmienia ustawień taryfy, profili, Auto ani prognozy w aplikacji. Inna karta może mieć inny wygląd. Zachowuje typ karty, wybór integracji, warunki widoczności HA, grid_options i pozostałe nieznane pola YAML oraz niezmienione ustawienia zagnieżdżone. Przy jednej integracji pole Instalacja może pozostać puste; edytor podpowiada aktualnie dostępne identyfikatory po jednym odczycie listy integracji. Brak połączenia nie usuwa wpisanego identyfikatora.

Wybór kolorów, odstępów i układu nie wysyła poleceń switchy. Podgląd oznaczony przez HA jako preview blokuje akcje planowania, zatwierdzania, anulowania, zmiany trybu i Auto; służy wyłącznie ocenie wyglądu. Możesz lokalnie rozwinąć pole godziny i sprawdzić jego obsługę. Faktyczne uruchomienia zatwierdzasz po zakończeniu edycji.

### 51.2. Sposób i miejsce wyboru godziny to dwie osobne opcje

washer_finish_style wybiera sposób: compact — mały przycisk z edytorem −/+ co pół godziny i Gotowe; chips — szybkie godziny 14:00, 16:00, 18:00, 20:00 oraz Inna i Bez limitu; slider — suwak co 30 minut; select — lista całej doby; input — wpisanie godziny lub natywny selektor przeglądarki. Wpisanie 16:15 nie jest zaokrąglane po cichu: karta prosi o godzinę co pół godziny. Wszystkie sposoby wysyłają tę samą wartość washer_finish_by i zachowują dotychczasową logikę 16:00 → koniec 13:00–16:00.

washer_finish_position niezależnie wybiera położenie: program — w rozwijanych ustawieniach programu pralki; below_devices — pod urządzeniami; below_programs — pod programami; below_controls — pod dniami i przyciskami planowania. Działa każde z 20 połączeń sposobu i miejsca. Gdy ukryto wybór programów, położenie program nadal ma własną rozwijaną sekcję dla czasu, żeby nie zgubić dostępu do ograniczenia. Alias washer_finish_style: program jest akceptowany jako suwak przy programie, lecz formularz zapisuje już oddzielne opcje.

Domyślnie używamy compact i below_programs. Pole znika, kiedy pralka nie jest wybrana. Pokazuje się także przy aktywnym Auto przygotowującym oba urządzenia, Auto ciągłym obserwującym wyłączenie pralki oraz aktywnym planie z pralką. Przy już aktywnym planie pozostaje zablokowane do edycji; aby zmienić ograniczenie, anuluj plan i przelicz ponownie. show_washer_finish: false ukrywa kontrolkę, lecz nie usuwa zapisanej godziny ani ograniczenia. Zmiana wariantu, miejsca lub wyglądu nie zeruje godziny. Ręczne Bez limitu jest jedyną akcją, która czyści nową godzinę.

Podgląd −/+ jest roboczy aż do Gotowe; nie oznacza jeszcze zmiany planu. Suwak zapisuje nową godzinę po zakończeniu zmiany, dzięki czemu nie przebudowuje całej karty przy każdym przesunięciu palca. Mała etykieta aktualizuje się w trakcie przesuwania. Kontrolki są blokowane podczas Auto, wysyłania zapytania i aktywnego wykonania; blokada nie jest nadpisywana przez ogólną obsługę pól.

### 51.3. Pozostałe opcje wyglądu

Układ compact/full, nagłówek, wszystkie dotychczasowe opcje programów, domyślne liczby cykli, kolory oraz wysokość przycisków pozostają dostępne. show_unselected_programs domyślnie false pokazuje programy tylko wybranych urządzeń. show_program_variants nadal może wyłączyć je całkowicie. Istniejące profile i warianty nie są kasowane przez ukrywanie.

card_style ma warianty standard — obramowane plany, soft — delikatne tło, minimal — proste separatory. card_padding ustala odstępy, a card_radius zaokrąglenie całej karty. Niepowiększone wartości pełnego układu zachowują dotychczasowe 20 px, kompaktowego 12 px. show_mode_labels, show_hints i show_execution_history kontrolują dodatkowe opisy i historię ostatniego procesu. Błędy, stan wykonania i komunikaty przygotowania Auto pozostają widoczne.

show_reference_plans od 0.15.11 rzeczywiście ukrywa dodatkowe porównania. show_now_plan, show_cheap_plan i show_peak_plan wybierają konkretne rodzaje. Dotychczas domyślnie porównania zawsze były widoczne; wszystkie cztery przełączniki nadal domyślnie true. max_plans dotyczy głównych propozycji, nie porównań. alternatives_expanded pozwala od razu rozwinąć dodatkowe plany. Ukrywanie dotyczy widoku, bez zmiany obliczeń lub sortowania aplikacji. Zatwierdzony wariant pozostaje widoczny, nawet jeśli wyłączono jego kategorię.

show_auto_button ukrywa nieaktywny przycisk Auto. Jeżeli Auto już działa, przycisk oraz anulowanie nadal są widoczne, by nie pozbawić użytkownika kontroli. Ukrywanie szczegółów lub zmiana wyglądu nie anuluje wykonania i nie zmienia kłódki. Zmiana entry_id przestawia wyłącznie oglądaną integrację — plan poprzedniej instalacji nie jest automatycznie anulowany.

### 51.4. Pełny przykład YAML

Możesz nadal używać YAML. Ten sam zestaw opcji obsługuje formularz; definicja i walidacja są wspólne. Konfiguracja jest również w CARD-CONFIG-0.15.11.yaml w paczce.

```yaml
type: custom:pv-lab-plan-card
title: "Zaplanuj uruchomienie"
# entry_id: "identyfikator integracji — przy jednej nie jest wymagany"
layout: "compact"
show_header: true
max_plans: 3
show_energy_bar: true
show_pv_surplus: true
show_details: true
show_program_variants: true
show_program_in_device: false
show_program_duration: true
show_program_energy: true
program_variants_style: "buttons"
program_variants_position: "below_devices"
show_reference_plans: true
show_plan_chart: true
default_cycles:
  zmywarka: 0
  pralka: 0
device_button_height: 36
device_color: "#85b866"
auto_color: "#b992df"
auto_active_color: "#b992df"
washer_finish_style: "compact"
washer_finish_position: "below_programs"
show_washer_finish: true
show_unselected_programs: false
card_style: "standard"
card_padding: 12
card_radius: 12
show_auto_button: true
show_mode_labels: true
show_hints: true
show_execution_history: true
alternatives_expanded: false
show_now_plan: true
show_cheap_plan: true
show_peak_plan: true
```

### 51.5. Aktualizacja i zgodność

Zaktualizuj aplikację i integrację HACS z paczki 0.15.11, zrestartuj HA i odśwież dashboard. Nowe card-config.js, laundry-controls.js i pv-lab-plan-card-editor.js są częścią integracji i muszą być w tym samym katalogu www co karta. Nie trzeba dodawać osobnych zasobów dashboardu. Karta ładuje własny edytor przez getConfigElement i standardowe zdarzenie config-changed. Nie dodano bibliotek ani połączeń do usług zewnętrznych. Historia, zapisane profile, konfiguracja aplikacji i aktywne plany pozostają zachowane; algorytm i trzygodzinne okno nie zmieniają się.


## 52. Odzyskanie wykonań Auto i planowanie następnego cyklu (0.15.12)

Wysłano polecenie oznacza potwierdzenie wysłania switch.turn_on, a nie fizyczny start lub koniec programu. Stan pracy pochodzi z bieżącej mocy. Gdy nie ma pewnej wcześniejszej bezczynności, pierwszy obserwowany pobór po poleceniu może być punktem początku obserwacji, z jawnym opisem źródła. Nie przypisujemy do starego polecenia innego uruchomienia z kolejnego dnia.

**Naprawa starszego zapisu:** przy odczycie danych PV Lab sprawdza istniejące minutowe pomiary planu oraz zapisane cykle z historii mocy. Wymaga początku blisko wysłanego polecenia, wystarczającego czasu i energii oraz potwierdzonej bezczynności. Punkty lokalne wygasają najpóźniej po trzech minutach; luka nie staje się ciągłym poborem. Kilka niejednoznacznych uruchomień nie potwierdza jednego cyklu. Odtworzone czasy z minutowych próbek mają dokładność tych próbek, a nie dokładność co do sekundy.

Odzyskanie nie uzbraja Auto i nie ponawia poleceń. Anulowanie zatrzymuje przyszłe polecenia, ale nie zatrzymuje obserwacji już uruchomionego urządzenia. Po potwierdzeniu końca jednorazowe Auto jest zamykane, a ostatni proces zostaje zachowany. Auto ciągłe zachowuje wcześniejszy wybór użytkownika. Przy braku danych zakończenie pozostaje niepotwierdzone, zamiast wymyślonej godziny i kosztu.

**Planowanie podczas pracy:** fizyczna obserwacja wysłanego cyklu nie blokuje nowej symulacji ani zatwierdzenia następnego cyklu. Niewysłane przyszłe polecenia i aktywne przygotowanie/obserwacja Auto nadal chronią plan przed przypadkowym zastąpieniem. Obserwacja wcześniejszego wykonania jest archiwizowana oddzielnie i nadal uzupełnia jego własny zapis i rozliczenie. Silnik planera odsuwa nowy cykl do przewidywanej dostępności urządzenia i uwzględnia trwający pobór w bazie domu. Gdy znany jest zatwierdzony program, jego zapisany profil służy do oszacowania końca; wybranie krótszego programu dla następnego prania nie skraca trwającego cyklu. Przy przekroczeniu przewidywanego czasu lub brakach pomiarów blokada jest ostrożnie wydłużana. To oszacowanie, nie odczyt pozostałego czasu z elektroniki urządzenia.

**Karta HA:** pracujące urządzenie ma napis Pracuje i delikatnie poruszającą się ikonę; ustawienie ograniczenia ruchu w systemie wyłącza animację. Potwierdzenie samego wysłania polecenia nie uruchamia animacji. W czasie pracy ukrywane są pola programu i zakończenia tego urządzenia. Można wskazać liczbę kolejnych cykli; zachowany wybrany profil i termin są nadal przesyłane do planera. Szczegóły procesu, w tym przewidywana dostępność i komunikaty, rozwija się opcjonalnie. Bieżące odliczanie przygotowania Auto i przycisk anulowania pozostają widoczne. Odświeżanie statusu nie wymaga porzucenia ręcznych zmian wyboru.

Szybkie przyciski pokazują Bez limitu oraz 13:00, 13:30, 14:00, 14:30, 15:00, 15:30 i 16:00. Inna pozwala wybrać pozostałe godziny. Lista rozwijana zaczyna się od zakresu 13:00–16:00, a dalej zawiera resztę doby co pół godziny. Wszystkie pięć sposobów wyboru i cztery miejsca pozostają dostępne. 16:00 nadal oznacza zakończenie między 13:00 a 16:00.

**Planowanie zużycia → Zapisane plany i weryfikacja:** tabela zestawia zachowany pierwotny/zaakceptowany plan z rzeczywistym startem i końcem. Pokazuje wymagane okno zakończenia i wynik jego dotrzymania. Przebieg decyzji Auto pokazuje kolejne sprawdzenia, zachowany i rozważany start, ocenę kosztu oraz powód decyzji. Zmiana oceny kosztu nie oznacza sama w sobie zmiany cennika: może wynikać z nowej prognozy PV. Rozliczenie używa cen zapisanych w planie i rzeczywistych pomiarów po zamknięciu okresu. Dopóki brakuje tych danych, nie pokazujemy prognozy jako kosztu rzeczywistego. Po odzyskaniu cyklu porównanie jest ponawiane automatycznie; można również użyć Porównaj z pomiarami HA.

Retencja dotychczasowych dzienników i historii nie zmienia się. Do istniejącego planu dopisywane są czasy, źródło potwierdzenia, wynik okna oraz zwięzłe decyzje Auto, bez powielania pełnych krzywych. Nie usuwamy surowej historii profili, komentarzy, ustawień ani oryginalnego zapisu prognozy. Dane odzyskiwane są z zapisów użytkownika; prywatna kopia nie jest elementem aktualizacji.

Zaktualizuj aplikację i integrację HACS do 0.15.12, zrestartuj integrację/Home Assistant i odśwież dashboard. Konfiguracja YAML pozostaje zgodna z 0.15.11; brak nowych wymaganych parametrów. Nie trzeba importować kopii ponownie ani usuwać zapisów. Kontroluj fizyczne zakończenie bieżących urządzeń przed restartem HA; aktualizacja nie wysyła poleceń wyłączenia.


## 53. Trwające urządzenia i niezależne pozostałe cykle (0.15.14)

### 53.1. Dwie osobne listy

PV Lab oddziela to, co fizycznie pracuje, od tego, co chcesz jeszcze uruchomić. Przykład: zatwierdzono dwie pralki i dwie zmywarki; pierwsza pralka i pierwsza zmywarka wystartowały. Pozostają jedna pralka i jedna zmywarka. Zmiana kolejnych uruchomień nie usuwa pomiarów pierwszych cykli i nie wysyła wyłączenia.

Fizyczny start rozpoznajemy z mocy, po potwierdzonym aktywnym poborze. Wysłanie switch.turn_on i sam stan on nie dowodzą rozpoczęcia programu. Gdy w zakresie aktywnego planu wykryto samodzielny start, zużywa on najbliższy niewykonany cykl tego sprzętu. Oznaczenie manual zapobiega ponownemu poleceniu dla tego samego cyklu. Jedno wykryte uruchomienie nie zalicza dwóch cykli. Start poza uzgodnionym zakresem pozostaje osobnym wykrytym uruchomieniem; nie pomniejsza samoczynnie jutrzejszego planu.

Jeśli urządzenie już pracowało przed utworzeniem nowego planu, liczby wskazywane w nowym planie oznaczają dodatkowe uruchomienia po jego zwolnieniu. Wcześniejszy cykl nie jest liczony drugi raz.

### 53.2. Faktycznie uruchomiony program

Rozwiń Program bieżący i wybierz zapisany program właściwego urządzenia. To opis tego, co ustawiłeś na pralce lub zmywarce; nie przeprogramowuje elektroniki sprzętu. Wybór zamraża przebieg profilu i aktualizuje przewidywany koniec oraz pozostałą energię liczonych od wykrytego początku. Przyszłe kwadranse i krótsze odcinki modelu domu uwzględniają pozostałą część przebiegu. Zmiana nie rozpoczyna całego profilu ponownie od chwili kliknięcia i nie podmienia profilu przyszłych cykli.

Zachowany zostaje pierwotny plan oraz lista zmian faktycznego programu z czasami. Profil dłuższego trwającego cyklu nie jest zastępowany krótszym programem wybranym tylko dla kolejnego prania. Po przekroczeniu przewidywanego końca urządzenie nadal jest zajęte, dopóki pomiar nie potwierdzi bezczynności. Brak danych nie staje się potwierdzonym końcem.

### 53.3. Zmiana pozostałego planu

Opcjonalne Zmień plan otwiera ponowną symulację. Bezpośrednia zmiana programu lub godziny na karcie zastępuje pozostały plan zgodnie z rozdziałem 54. Integracja najpierw wycofuje przyszłe lokalne timery, a aplikacja zachowuje trwające cykle i wycofuje niezrealizowaną resztę. Jednorazowe i ciągłe Auto są zatrzymywane na czas ręcznej zmiany. Formularz pokazuje liczbę pozostałych uruchomień.

Możesz ustawić np. pralka 1 i zmywarka 0, zmienić program kolejnego prania i zakończenie, wybrać Dziś/Jutro oraz nacisnąć Zaplanuj. Wybierasz propozycję i zatwierdzasz ją jak dotychczas. Rezerwacja trwającego sprzętu i jego obciążenie są uwzględnione. Stare wycofane terminy nie pozostają równocześnie uzbrojone. Jeżeli po wycofaniu zrezygnujesz z nowego planu, przyszłe cykle pozostają wycofane, a rozpoczęte są nadal obserwowane.

To świadome przejście do edycji, a nie zwykły odczyt. Samo rozwinięcie szczegółów lub zmiana wyglądu karty nie wycofuje poleceń. Przy awarii połączenia lokalne wycofanie nie jest automatycznie cofane; powtórz operację po przywróceniu połączenia.

### 53.4. Pojedynczy cykl: Teraz lub Usuń

W sekcji Zaplanowane są pozostałe godziny. Przy wybranej zwiniętej liście rozwiń Godziny uruchomień. Usuń od razu usuwa wybrane niewykonane uruchomienie z bieżącej listy. Ślad wycofania pozostaje w historii, bez pozostawiania przekreślonego wiersza w aktywnym planie. Teraz przekłada tylko ten cykl na najbliższe sekundy i uzbraja jedno polecenie przez integrację HA. Wymaga potwierdzonej bezczynności, zachowania zakresu, okna zakończenia i braku kolizji z innymi cyklami tego samego sprzętu. Gdy ograniczenia nie pozwalają na start, pokaże się powód; użyj edycji pozostałych cykli. Urządzenia różnego typu mogą pracować jednocześnie, jeśli plan i limity na to pozwalają.

To ręczna decyzja użytkownika, więc nie wymaga progów oszczędności Auto i może zmienić termin zamrożony dla automatycznego przeplanowania. Nie omija fizycznej dostępności ani terminu wyjęcia. Nie traktujemy starej wyceny jako nowego kosztu zmienionych godzin; aby poznać nową prognozę kosztu, przelicz pozostały plan. Podczas zmiany pojedynczy lokalny timer jest wstrzymywany. Utrata połączenia pozostawia go wstrzymanym, a nie uruchomionym według starej godziny.

Tuż przed wysłaniem polecenia HA sprawdza również świeży pobór W/kW. Jeżeli sprzęt już pobiera moc ponad próg rozpoczęcia, polecenie nie jest powielane, a polecenie jest blokowane. Powiązanie z wykrytym uruchomieniem odbywa się na podstawie pomiarów; nadal pracujący pierwszy cykl nie zalicza następnego. Stan switch on bez aktywnego poboru nie blokuje uzgodnionego włączenia. Nie ponawiamy niepewnych poleceń po restarcie i nie wysyłamy switch.turn_off.

Jeżeli w terminie kolejnego cyklu poprzedni nadal pracuje, następne polecenie otrzymuje blokadę. Przelicz pozostałe cykle; nie uruchamiamy ich równocześnie na tym samym sprzęcie. Pralka musi być fizycznie rozładowana i ponownie przygotowana przez użytkownika — sygnał do switcha nie przekłada prania.

### 53.5. Auto i interfejs

Przy zaznaczonych liczbach Auto zachowuje ten zestaw, maksymalnie osiem cykli łącznie. Po dziesięciu minutach bierze pod uwagę wybrane urządzenia z wyłączonymi switchami. Nowe Auto wymaga wybrania urządzeń. Już aktywnych harmonogramów starszych wersji nie anulujemy przy aktualizacji. Auto ciągłe przechowuje wybrane liczby i programy na kolejne przygotowania w dniu wykrycia wyłączenia. Nie dopisuje co pół godziny nowych kopii tych samych cykli.

Na karcie widoczne jest krótkie podsumowanie pozostałych cykli. Domyślnie lista pokazuje nazwę i godziny uruchomienia, przycisk Teraz oraz Usuń. Zmień plan otwiera ponowny wybór cykli. Rozwijanie listy można włączyć w konfiguracji; faktyczne programy i historia pozostają zwinięte. Podczas aktywnego planu formularz dat i obliczania jest domyślnie schowany, zamiast wyświetlać wyszarzone przyciski. Naciśnięcie licznika zmienia liczbę przyszłych cykli; w aktywnym planie przelicza pozostałe terminy, a przy wyzerowaniu wszystkich anuluje plan. Gdy realizacja zmieniła się po zatwierdzeniu, stare propozycje nie są pokazywane jako aktualna wycena. Ustawienia programu i zakończenia nowego cyklu pojawiają się także podczas pracy urządzenia po przejściu do edycji pozostałych. To inny wybór niż Faktycznie uruchomiony program.

W edytorze UI: Programy → Pozwól wskazać faktycznie uruchomiony program oraz Plany → Pokaż sterowanie pozostałymi cyklami. Odpowiedniki YAML: show_running_program: true i show_cycle_controls: true. Domyślnie obie opcje są włączone. Wyłączenie widoczności nie zmienia zatwierdzonych poleceń. Wszystkie dotychczasowe opcje wyglądu i wybierania godzin pozostają dostępne.

### 53.6. Historia i rozliczenia

W Planowaniu zużycia tabela Teraz pracuje pokazuje faktyczny program, start, przewidywany koniec i pozostałe kWh. Ostatnie uruchomienia zawierają również samodzielnie uruchomione urządzenia. W zapisanych planach zachowane są rzeczywiste czasy, faktyczny program i jego poprawki. Dla częściowo wykonanego planu anulowane cykle pozostają w pierwotnym zapisie, a pomiar i rozliczenie kosztu obejmują tylko wykonane urządzenia. Prognoza dla pierwotnego większego zestawu nie jest używana jako porównywalny koszt mniejszej części; brak porównywalnej kwoty pozostaje kreską. Cena zakupu nie jest zmieniana przez opis programu.

Nowa lista runSessions w dashboard-plan.json zachowuje zamrożony profil, wykryte czasy i zwięzłe zmiany programu, bez drugiej kopii surowych pomiarów. Nie ma automatycznego kasowania tych zapisów. Pełna kopia obejmuje je w dashboardState; karta pokazuje ostatnie pięć zakończonych uruchomień, a aplikacja ostatnie dwadzieścia. To limit widoku, nie historii. Brak potwierdzonego końca po zmianie obserwowanego początku jest opisany, bez wymyślonej godziny.

Wymagana aktualizacja aplikacji i integracji HACS do 0.15.14, restart Home Assistant i odświeżenie dashboardu. Konfiguracja pozostaje zgodna, nic nie trzeba usuwać ani ponownie importować. Aktualizacja nie włącza sprzętu sama z siebie. Zmienia sposób zarządzania cyklami i obciążenie w planowaniu; nie zmienia końcowej prognozy PV, uczenia dostawców ani taryfy.


Dodatkowe ustawienia edytora UI (sekcja Plany), z odpowiednikami YAML:

| Ustawienie | Domyślnie | Znaczenie |
| --- | --- | --- |
| cycle_list_style | simple | Czytelna lista godzin; compact wybiera zwiniętą listę. |
| cycle_list_expanded | false | Początkowe rozwinięcie wariantu compact. |
| show_pending_times | true | Daty i godziny kolejnych uruchomień. |
| show_pending_program | false | Nazwa programu w wierszu przyszłego cyklu. |
| show_start_now | false | Widoczność przycisku Teraz. |
| show_remove_cycle | true | Widoczność przycisku Usuń. |
| hide_form_during_plan | true | Chowanie nieaktywnego formularza podczas realizacji planu. |

Każdą opcję można ustawić formularzem HA, bez wpisywania YAML. Zmiana widoczności nie zmienia zapisanych poleceń. Przyciski Usuń i Zmień plan są świadomą zmianą harmonogramu.


Domyślny widok na telefonie: urządzenie i godzina w jednym wierszu, mały znak × usuwa uruchomienie. Przycisk Teraz jest domyślnie schowany (show_start_now: false), dodatkowe objaśnienia również (show_hints: false). Program bieżący i Szczegóły pozostają zwinięte. remove_cycle_style: icon wybiera mały znak ×, text wybiera napis Usuń; opcja jest dostępna w edytorze UI w sekcji Plany. Zapisane własne ustawienia widoczności mają pierwszeństwo przed nowymi domyślnymi.


## 54. Zwarta karta i program każdego uruchomienia (0.15.14)

### 54.1. Widok bez wyboru

Domyślnie są tylko kafelki Zmywarka i Pralka. Dopiero zaznaczenie pokazuje programy oraz Dziś / Jutro / Zaplanuj / Auto. Opcjonalny action_layout: steps daje rozwijane Kiedy / Uruchom; domyślnie action_layout: buttons. Nie ma pustego nagłówka Zaplanowane 0. Po anulowaniu Auto gaśnie, liczby wracają do skonfigurowanych default_cycles (domyślnie zero), a stary opis i historia nie zajmują pustej karty. Informacja o aktualnej fizycznej pracy pozostaje dostępna. Anulowanie nie wyłącza sprzętu.

### 54.2. Programy kolejnych cykli

Naciśnięcia urządzenia wybierają 0 → 1 → 2 → 3 → 0. Pod nim pojawia się pasek z tyloma częściami, ile kolejnych uruchomień. Każda część niezależnie przełącza zapisane programy właściwego sprzętu. W podzielonym pasku nie pokazujemy czasu i kWh; przy jednym zachowane są dotychczasowe przełączniki metryk. Opcja listy zamiast przełączanych przycisków i umieszczenie w Programach nadal działają. Kolejność programów jest kolejnością uruchomień; ten sam sprzęt nie pracuje równolegle. Inne urządzenia mogą pracować jednocześnie, jeśli pozwalają limity.

Nazwa programu na głównym kafelku, jeżeli włączysz show_program_in_device, pojawia się po planowaniu, w Auto albo podczas pracy. Przed zaplanowaniem nie dopisujemy nawiasu do nieaktywnego urządzenia. Program trwający jest osobnym wyborem od programu przyszłego uruchomienia. Zmiana w karcie nie przeprogramowuje elektroniki urządzenia.

### 54.3. Koniec ostatniego prania

Szybkie godziny: 14:00, 14:30, 15:00, 15:30, 16:00. Inna udostępnia pozostałe półgodziny. Lista, suwak, wpisywanie i mały przycisk są nadal konfigurowalne niezależnie od położenia. Pole jest schowane bez wybranej pralki i podczas jej fizycznej pracy; ponowna edycja dodatkowych cykli może je pokazać.

16:00 oznacza zakończenie ostatniego prania od 13:00 do 16:00, aby do wyjęcia leżało najwyżej trzy godziny. Przy kilku praniach wcześniejsze mogą zakończyć się przed 13:00, ale przed następnym praniem. Okno stosujemy do ostatniego, zamiast sztucznie wciskać wszystkie zakończenia w te same trzy godziny. Termin można zmienić podczas odliczania i aktywnego Auto, także przy Dziś i Jutro. Okno dobowego terminu obowiązuje w wybranym zakresie; wybór obu dni nie oznacza, że wszystkie cykle muszą odbyć się dziś.

### 54.4. Zmiana aktywnego planu i bezpieczeństwo

Program, licznik, dzień i koniec prania można zmieniać bez Zmień plan. Nowa operacja update_plan aktualizuje odliczanie bez przesuwania readyAt. Gdy plan już czeka na start, przelicza pozostałe cykle, zachowuje tryb kłódki/Auto i zastępuje przyszłe godziny. W trybie niebieskim zachowany jest maksymalny uzgodniony koniec. Usunięcie ostatniego urządzenia wyłącza Auto; nie uzbraja automatycznie obu switchy. Opcjonalne Zmień plan nadal otwiera ponowną symulację.

Integracja przed wysłaniem zmiany wstrzymuje wszystkie przyszłe lokalne timery, również gdy nie ma połączenia z aplikacją. Tylko poprawna odpowiedź z nowym planem uzbraja zastępstwo. Stare terminy zostają wycofane. Błąd, niekompletna prognoza lub brak okna pozostawia lokalne polecenia wstrzymane; popraw wybór lub anuluj. Samo odświeżenie starego stanu ich nie odwiesza. Bieżące wykryte cykle i ich obciążenie pozostają w planowaniu. Zmiana programu trwającego cyklu pozostaje w osobnym rozwijanym polu.

### 54.5. Ustawienia i dane

Wszystkie poniższe opcje są w edytorze UI HA i YAML:

| Parametr | Domyślnie | Znaczenie |
| --- | --- | --- |
| action_layout | buttons | Zwykłe przyciski; steps to opcjonalne Kiedy / Uruchom. |
| hide_actions_without_selection | true | Działania po wybraniu urządzenia; aktywne Auto zawsze można anulować. |
| show_change_notice | false | Dodatkowy opis Zmieniono wybór. |
| show_idle_history | false | Dawne szczegóły na pustej karcie. |
| show_change_plan_button | false | Dodatkowe Zmień plan; programy można zmieniać bezpośrednio. |

Pozostałe opcje karty zachowują zapisane wartości. Pełny przykład jest w CARD-CONFIG-0.15.14.yaml. Różne programy zapisujemy jako cycle_programs w żądaniu i cyclePrograms w ustawieniach planu. W wykonaniu utrwalamy profil i kolejność każdego cyklu, a zamrożona biblioteka obejmuje wszystkie użyte profile. Przeplanowanie zachowuje stare wykonanie i dodaje nowy zapis rozliczeniowy. Nie kasujemy historii ani ustawień; nie kopiujemy dodatkowych surowych pomiarów. Nie zmieniamy taryfy, końcowej prognozy PV ani uczenia dostawców.

Wymagane: aplikacja, integracja i karta 0.15.14. Starsza aplikacja pokaże prośbę o aktualizację przy próbie nowych funkcji. Zapisane wcześniejsze plany i Auto pozostają obsługiwane.
