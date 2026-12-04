# Testy na telefonach – wersja 1.0

Karta projektu, tydzień 8: testy na co najmniej 3 telefonach. Instalacja z pliku APK
(`./gradlew assembleRelease`, plik `app/build/outputs/apk/release/app-release.apk`).
Przy każdym punkcie wpisz ✅ albo ❌ i krótki opis błędu.

| | Telefon 1 | Telefon 2 | Telefon 3 |
|---|---|---|---|
| Model i wersja Androida | | | |
| Kto testował | | | |

## Konto

| Co sprawdzić | T1 | T2 | T3 |
|---|---|---|---|
| Rejestracja (nowy nick), wylogowanie, logowanie | | | |
| Reset hasła – przychodzi mail | | | |
| Edycja konta: zmiana nicku i hasła | | | |
| Usunięcie konta (konto testowe!) – powrót do logowania, nick znów wolny | | | |

## Mapa i zdobywanie

| Co sprawdzić | T1 | T2 | T3 |
|---|---|---|---|
| Mapa pokazuje Polskę, nie da się przewinąć za granicę ani oddalić do całego świata | | | |
| Zgoda na lokalizację, kropka pozycji na mapie | | | |
| Zdobycie szczytu (w pobliżu / szczyt testowy w wersji debug), pieczątka | | | |
| Zdjęcie ze szczytu – aparat, zdjęcie trafia na serwer | | | |
| Tryb samolotowy: zdobycz zapisuje się i wysyła po powrocie internetu | | | |
| Pobranie regionu offline i mapa bez internetu | | | |

## Znajomi, zestawy, wyzwania

| Co sprawdzić | T1 | T2 | T3 |
|---|---|---|---|
| Wyszukanie po nicku, zaproszenie, powiadomienie push, akceptacja | | | |
| Profil znajomego ze zdobyczami; „Tylko ja” ukrywa zdobycze | | | |
| Powiadomienie o zdobyczy znajomego | | | |
| Własny zestaw, udostępnienie znajomemu | | | |
| Wyzwanie ze znajomym, wynik rośnie po zdobyczy | | | |

## Ogólne

| Co sprawdzić | T1 | T2 | T3 |
|---|---|---|---|
| Ikona aplikacji, motyw jasny i ciemny | | | |
| Obrót ekranu / powrót z tła nie gubi stanu | | | |
| Brak awarii (aplikacja się nie zamyka) | | | |

## Testy automatyczne i emulator (4.12.2026, wersja 1.0.1)

Przed testami na telefonach – wszystko przechodzi:

| Co | Wynik |
|---|---|
| Testy jednostkowe aplikacji (`./gradlew testDebugUnitTest`) | ✅ 92 / 92 |
| Testy Cloud Functions (`firebase/functions`, `npm test`) | ✅ 4 / 4 |
| Testy reguł Firestore i Storage na emulatorze (`firebase/rules-tests`, `npm test`) | ✅ 123 / 123 |
| Emulator Android 16 (API 36): instalacja APK release, mapa, profil, edycja konta | ✅ |
| Emulator: obrót ekranu i powrót z tła nie gubią ekranu | ✅ |
| Emulator: brak awarii aplikacji (`adb logcat -b crash`) | ✅ |

## Znalezione błędy

| Telefon | Co się stało | Jak powtórzyć | Kto poprawia |
|---|---|---|---|
| | | | |
