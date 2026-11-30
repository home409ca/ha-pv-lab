# Aktualizacja 0.12.6 z 0.12.5

Wgraj zmienione pliki z zachowaniem struktury katalogów. Zaktualizuj aplikację i integrację do 0.12.6, uruchom je ponownie i odśwież PV Lab. Nie usuwaj danych ani konfiguracji.

Pogoda → Pogoda: prognoza a pomiar → Temperatura → Odniesienie temperatury: wybierz Czujnik przy domu, Paczkomat albo Średnia obu czujników. Wybierz dzień i horyzont prognozy. Wybrany pomiar będzie na wykresie, w tabeli godzinowej i w rankingu. Tabela „Czy odniesienie zmienia ranking temperatury?” pokazuje wszystkie trzy oceny obok siebie na identycznych godzinach.

Po pierwszym uruchomieniu aplikacja uzupełni ostatnie siedem dni obu czujników w tle. Jeśli potrzeba większego zakresu, wybierz 1–92 dni i „Uzupełnij pomiary z HA”. Brak pomiaru jednego czujnika wyklucza godzinę ze średniej i wspólnego porównania trzech odniesień. Osobne porównanie domu może nadal działać.

Domyślne encje to sensor.temperatura_na_zewnatrz i sensor.parcel_locker_gszv01bapp_temperatura. Zapisane własne wybory zachowujemy. Średnia jest pomocnicza; nie stanowi potwierdzenia temperatury na posesji i nie zmienia prognozy PV, Auto ani publikowanej pogody. Instrukcja: rozdział 35.
