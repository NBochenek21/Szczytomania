# Szczytomania – podsumowanie i plan prezentacji

## Tydzień 7 (30.11–6.12) – co zrobiliśmy

| Kto (karta projektu) | Zadanie z harmonogramu | Wynik |
|---|---|---|
| Jakub – serwer i dane | Testy reguł bezpieczeństwa, usuwanie konta wraz z danymi, poprawki | 123 testy reguł Firestore i Storage na emulatorze Firebase. *Usuń konto* w edycji konta (po podaniu hasła). Cloud Function `onAccountDeleted` sprząta profil, zdobycze, nick, znajomości, zestawy, wyzwania i zdjęcia. Wyszukiwanie użytkowników ograniczone do 20 wyników. |
| Kacper – mapa, GPS, aparat | Poprawki mapy i działania bez zasięgu | Mapa ograniczona do Polski: nie da się przewinąć za granicę ani oddalić do widoku świata. Bliskie szczyty łączą się przy oddaleniu w znacznik z liczbą, a stuknięcie przybliża mapę. Do tego zapasowy styl mapy przy starcie bez sieci. |
| Norbert – interfejs | Dopracowanie wyglądu, ikona aplikacji, ustawienia prywatności (funkcja dodatkowa) | Własna ikona aplikacji (adaptacyjna, z wersją jednokolorową). Ustawienie „Kto widzi moje zdobycze: Znajomi / Tylko ja” działa w aplikacji, w regułach i w powiadomieniach. Przełączniki i wybrane opcje mają kolory motywu. |
| Cały zespół (początek tygodnia 8) | Testy, plik APK, dokumentacja | APK 1.0.1. Checklista testów na 3 telefonach (`docs/testy_na_telefonach.md`). README z opisem wszystkich funkcji. Ten dokument. |

**Kamień milowy M3 (6.12) jest osiągnięty:** wyzwania, udostępnianie zestawów i powiadomienia działają. Prace
z M4 (plik APK, dokumentacja) są w większości zrobione z wyprzedzeniem.

### Wyniki testów (4.12.2026)

- testy jednostkowe aplikacji: **92 / 92**,
- testy reguł bezpieczeństwa (Firestore + Storage): **123 / 123**,
- testy Cloud Functions: **4 / 4**,
- emulator Android 16: instalacja z APK, mapa, profil, obrót ekranu, powrót z tła – bez awarii.

## Co jest w wersji 1.0 – cały projekt

| Kamień milowy | Funkcje |
|---|---|
| M1 (8.11) – szkielet | Logowanie i rejestracja e-mailem, menu i nawigacja, mapa MapLibre z lokalizacją, 107 szczytów z OpenStreetMap, lista szczytów z wyszukiwarką |
| M2 (22.11) – MVP | Gotowe zestawy (Korona Gór Polski, Tatry, Beskidy, Sudety) z postępem. Karta szczytu. Zdobywanie szczytu z kontrolą GPS (promień 150 m, dokładność, wykrywanie fałszywej lokalizacji). Praca bez zasięgu z synchronizacją. Mapy offline. Znajomi. Profil ze statystykami. Zdjęcie ze szczytu. |
| M3 (6.12) – funkcje dodatkowe | Wyzwania ze znajomymi (wyścig „kto pierwszy” lub „kto więcej”, ranking). Udostępnianie własnych zestawów. Powiadomienia push. Animacja pieczątki. Prywatność. Usuwanie konta. |
| M4 (13.12) – wersja 1.0 | Plik APK, testy reguł, dokumentacja, testy na telefonach |

Technologie: Kotlin, Jetpack Compose (Material 3), MVVM (ViewModel + StateFlow), Firebase (Authentication,
Cloud Firestore z pracą offline, Storage, Cloud Messaging, Cloud Functions), MapLibre z mapami OpenStreetMap,
WorkManager (wysyłanie zdjęć w tle), CameraX (aparat). Minimalny Android: 8.0.

## Przed prezentacją – lista kontrolna

1. **Opublikować reguły** (`firebase/firestore.rules`, `firebase/storage.rules`) w konsoli Firebase albo przez
   `firebase deploy --only firestore:rules,storage`.
2. **Wdrożyć Cloud Functions:** `cd firebase/functions && firebase deploy --only functions`. Bez tego nie
   działają powiadomienia ani sprzątanie po usuniętym koncie.
3. **Przejść checklistę na 3 telefonach** (`docs/testy_na_telefonach.md`) i wpisać wyniki.
4. **Przygotować dwa konta, które są znajomymi**, np. na telefonie Norberta i Jakuba. Na nich: jeden własny zestaw
   udostępniony drugiemu i jedno trwające wyzwanie.
5. **Wcześniej pobrać region offline** (np. Tatry), żeby nie czekać na pobieranie w trakcie pokazu.
6. **Telefon do pokazu zdobywania** z wersją uruchomioną z Android Studio (debug). Tylko ona ma testowy szczyt
   blisko sali. W APK są wyłącznie prawdziwe szczyty. Druga możliwość: emulator z ustawioną lokalizacją.
7. Naładowane telefony, włączone udostępnianie ekranu albo kabel do rzutnika (np. scrcpy).

## Plan prezentacji (ok. 10–12 minut)

| Czas | Kto | Co pokazać / powiedzieć |
|---|---|---|
| 1 min | Norbert | **Problem i pomysł.** Aplikacja dla osób chodzących po polskich górach: mapa szczytów, zbieranie zdobyczy jak pieczątek w książeczce, zestawy typu Korona Gór Polski, rywalizacja ze znajomymi. |
| 1 min | Jakub | **Architektura.** Kotlin + Compose + MVVM, Firebase jako serwer. Kto co robił według karty: serwer i dane, mapa/GPS/aparat, interfejs. Repozytorium na GitHubie, praca na gałęziach i pull requestach. |
| 5–6 min | wszyscy, na żywo | **Pokaz.** Scenariusz niżej. |
| 2 min | Jakub | **Bezpieczeństwo.** Reguły Firestore: obcy nie widzi zdobyczy, nie da się dopisać zdobyczy komuś innemu, wyzwanie tylko ze znajomymi. 123 testy reguł na emulatorze. Usuwanie konta sprząta wszystkie dane (RODO). |
| 1 min | Kacper | **GPS i teren.** Promień 150 m, odrzucanie słabej dokładności i fałszywej lokalizacji, praca bez zasięgu, mapy offline. |
| 1 min | Norbert | **Podsumowanie.** Wszystkie 4 kamienie milowe zrobione. Liczby: ok. 11 tys. linii Kotlina, ponad 200 testów, 14 pull requestów. Co dalej (patrz niżej). Pytania. |

### Scenariusz pokazu na żywo

1. **Logowanie** → mapa z kropką pozycji. Przewinąć poza Polskę (nie da się) i oddalić: szczyty łączą się w
   znaczniki z liczbą.
2. **Stuknięcie w szczyt** → karta szczytu (wysokość, pasmo, oznaczenie Korony Gór Polski, czy już
   zdobyty).
3. **Zdobycie szczytu testowego** → animacja pieczątki „Szczyt zdobyty!” → zdjęcie aparatem.
4. **Moje zdobycze** i **Zestawy**: postęp Korony Gór Polski. Utworzyć własny zestaw i udostępnić go znajomemu.
5. **Drugi telefon:** przychodzi powiadomienie o zdobyczy znajomego. Profil znajomego ze zdobyczami.
6. **Wyzwania:** ranking z punktami po świeżej zdobyczy.
7. **Prywatność:** w profilu „Tylko ja” → na drugim telefonie zdobycze znikają („ukrywa swoje zdobycze”).
8. **Tryb samolotowy:** zdobycz zapisuje się bez internetu i wysyła po jego włączeniu. Mapa pobranego regionu
   działa offline.
9. **Ikona i motyw ciemny** – szybkie przełączenie w profilu.

Jeśli coś zawiedzie na żywo (np. brak GPS w sali), plan B to emulator z ustawioną lokalizacją albo nagrany
wcześniej film ekranu.

### Możliwe pytania prowadzącego

- **Jak zabezpieczacie dane?** Reguły Firestore i Storage pilnują dostępu i są pokryte testami. Telefon nie
  może zmieniać cudzych danych. Rzeczy, których telefon nie może zrobić, robią Cloud Functions z uprawnieniami
  administratora.
- **Co jeśli ktoś oszuka GPS?** Aplikacja odrzuca fałszywą lokalizację (mock location), słabą dokładność i
  odległość powyżej 150 m od szczytu.
- **Jak działa bez zasięgu?** Cache Firestore zapisuje zdobycz lokalnie i wysyła ją po powrocie sieci. Zdjęcia
  wysyła WorkManager w tle. Mapy regionów można pobrać wcześniej.
- **Skąd dane szczytów?** Z OpenStreetMap (Overpass). Skrypt czyści dane i przypisuje pasma, wynik leży w
  `assets/peaks/peaks.json`.
- **Czemu Firebase, a nie własny serwer?** Logowanie, baza z pracą offline, pliki i powiadomienia w jednym.
  Przy 3 osobach i 8 tygodniach to pozwoliło skupić się na funkcjach.

### Dalszy rozwój (gdyby padło pytanie)

Publikacja w Google Play z własnym kluczem podpisu, więcej szczytów i zestawów (np. Diadem Polski), odznaki za
zestawy, ranking globalny, iOS.
