# Rytmy i progresje

PWA dla gitarzysty: losujesz tonację, tryb, progresję i bicie, grasz z metronomem, zapisujesz to, co działa.
Spec: [`docs/SPEC.md`](docs/SPEC.md) (kopia dokumentu Claude). Vite + React + TypeScript, local-first (IndexedDB), sync do tego repo przez GitHub Contents API.

Adres po wdrożeniu: `https://rkowaliszyn.github.io/claude-public-pwa-guitar-progressions/`

## Uruchomienie

```bash
npm ci
npm run dev        # http://localhost:5173/claude-public-pwa-guitar-progressions/
npm test           # testy logiki (teoria, bicia, scalanie, sync na fałszywym API GitHuba)
npm run build      # tsc + vite build -> dist/
VITE_BASE=/ npm run build && VITE_BASE=/ npx vite preview   # podgląd pod /
```

`base` w `vite.config.ts` to `/claude-public-pwa-guitar-progressions/` (GitHub Pages pod podkatalogiem repo). Wdrożenie bierze adres i repo z danymi z aktualnej nazwy repo, więc po zmianie nazwy wystarczy nowe uruchomienie workflow `deploy` (Run workflow, nie Re-run, bo ten pamięta starą nazwę). Lokalnie lub pod innym adresem: ustaw `VITE_BASE` (np. `/nowa-nazwa/`) oraz `VITE_DATA_REPO` / `VITE_DATA_DIR` (domyślnie `rkowaliszyn/claude-public-pwa-guitar-progressions` i `data`). Repo, gałąź i katalog z danymi można też zmienić w ⚙ bez przebudowy.

## Co jest w środku

| Ekran | Zakres |
|---|---|
| Graj | Tonacja+tryb (chip), progresja (tap w takt/akord, podział taktu 1/2/4), bicie 8/16, power chordy, Losuj z zamkami 🔒, sticky pasek metronomu (−/BPM/+/klik/play), podświetlanie taktu i uderzenia, tryb pełnoekranowy z Wake Lock |
| Historia | Wpis przy pierwszym play danego zestawu, ★ przenosi do Bazy, tap wczytuje do Graj |
| Baza | Zapisane (filtry, notatka, wniosek, ocena, wczytaj, usuń), Bloki (parser linii, ±1, „pierwszy akord na", Ćwicz blok, Wczytaj całość), Bicia (edytor 8/16, tekst, palm mute, „Użyj w Graj") |
| ⚙ | Motyw, tryby w losowaniu, dźwięk (5) i głośność metronomu, pełny ekran po ▶, repo/gałąź/katalog, token i status sync, eksport TSV/JSON |
| Ukryte | 5 tapnięć w tytuł: dziennik zdarzeń |

Klawiatura (i pedały Bluetooth): spacja play/stop, `R` losuj, ↑/↓ tempo ±1.

```
src/lib/        teoria (tryby, akordy, progresje, bloki), bicia, metronom (AudioContext), ULID, eksport
src/data/       typy, scalanie, klient GitHub, silnik sync, IndexedDB
src/state/      store (zustand), player (metronom ↔ UI), syncRunner (wsad: po zapisie, ukrycie, powrót, co 3 min)
src/ui/         ekrany i arkusze
test/           vitest
```

Dane w repo (katalog `data/` domyślnie): `saved.json`, `blocks.json`, `strums.json`, `history/RRRR-MM.json`, `notes/<id>.md` — format wg spec. `degrees` w wpisie to liczba dla taktu z jednym akordem albo tablica dla taktu podzielonego (`[1,[6,4],4,1]`), `chords` analogicznie (`"F Dm"`).

## Token GitHub (sync)

1. GitHub → Settings → Developer settings → Fine-grained tokens → Generate.
2. Repository access: **Only select repositories** → to repo. Permissions: **Contents: Read and write**. Ustaw termin ważności.
3. Wklej token w ⚙ → Synchronizacja (raz na urządzenie). Trzymany tylko w `localStorage`, wysyłany wyłącznie w nagłówku `Authorization` do `api.github.com`.

Repo jest publiczne: każdy zapis, ocena i notatka są publiczne.

## Decyzje podjęte przy implementacji

Spec zostawia otwarte kwestie. Wybrałem tak (łatwo zmienić, daj znać):

- **Zakres**: zrobione v1 **i** v2 (sync, notatki MD, własne bloki i bicia), bo zamówienie brzmiało „wszystko". Poza zakresem zostają pozycje z „Później".
- **Techniki** i karta **„Zadanie, 10 minut"**: usunięte (nie ma ich w specyfikacji ekranów). Tryb wyzwania z timerem nie istnieje.
- **Dźwięk akordów** (odstępstwo od specyfikacji „Podkład: brak, tylko metronom"): na życzenie grane są power chordy (prym, kwinta, oktawa) zgodnie z progresją i biciem (akcenty, góry, palm mute). Domyślnie włączone. Przycisk 🎸 AKORDY/MUTE w pasku metronomu: wyciszone = słychać tylko metronom (podświetlanie działa dalej). Osobny przycisk KLIK włącza/wyłącza kliknięcia, a suwak „Głośność akordów" jest w ⚙. Brzmienie syntezowane, nie sprawdzone na słuch.
- **Wersy**: progresja jest podzielona na wersy, czyli rzędy po 4 takty. „+ Dodaj wers" dopisuje nowy rząd (losowy w tej tonacji), a ⋯ przy wersie pozwala go wylosować osobno, powielić albo usunąć (maks. 4 wersy, 16 taktów). Ręczna zmiana zamyka progresję 🔒. W trybie pełnoekranowym widać „Wers X/Y".
- **Przycisk Losuj**: mały, nie główny, żeby nie wciskać go przypadkiem. W ⚙ można go całkiem schować („Pokaż przycisk LOSUJ"). Losowanie zostaje w panelu „Takty ⋯" i w zmianie trybu.
- **Pauza**: w wyborze akordu pierwsza pozycja „– pauza" daje ciszę w tym takcie (lub w połowie/ćwiartce taktu). Metronom gra dalej. W tekście bloków pauzą jest samotny myślnik `-` (np. `Am -`).
- **Dotknięcie taktu**: gdy gra metronom, dotknięcie taktu przeskakuje do jego początku (od najbliższej miary). Gdy jest zatrzymany, otwiera wybór akordu.
- **Tap tempo**: nie ma (spec: „Później").
- **Hosting**: osobne publiczne repo `claude-public-pwa-guitar-progressions`, GitHub Pages z GitHub Actions.
- **Pełny ekran po ▶**: domyślnie wyłączony (opcja w ⚙). Przycisk „Pełny ekran" przy progresji uruchamia granie.
- **Zapis na żądanie**: nic nie wyskakuje po Stop. Przycisk „⭐ Zapisz" na ekranie Graj otwiera panel oceny i notatki (👍 zapisuje do Bazy, 👎 odrzuca).
- **Ręczna edycja progresji zamyka ją 🔒**, żeby Losuj jej nie nadpisał. Zmiana liczby taktów lub unikalnych akordów w panelu losuje nową progresję, nawet gdy jest zamknięta.
- **„Ćwicz blok"/„Wczytaj całość"** zamykają progresję i od razu uruchamiają metronom. „Wróć do losowania" wraca do trybu generowanego.
- 👍 zapisuje wpis do Bazy od razu (panel zostaje otwarty na ewentualną notatkę); 👎 odrzuca i zamyka; „Zapisz" zapisuje bez oceny.
- Usunięcie wpisu usuwa też plik notatki z repo (tombstone zostaje w JSON).

## Wdrożenie

`.github/workflows/deploy.yml` buduje aplikację i wdraża ją na GitHub Pages przy każdym pushu na `main` (poza zmianami samych danych w `data/**`, które aplikacja commituje przez API). Jednorazowo: Settings → Pages → Source: **GitHub Actions**. `rytmy-ci.yml` uruchamia typecheck, testy i build na PR-ach.

## Weryfikacja i czego nie sprawdzono

Sprawdzone: 40 testów jednostkowych (w tym sync dwóch urządzeń, 409, tombstony, notatki), przepływy end-to-end w Chromium na rozmiarze telefonu (losowanie, zamki, granie, podświetlanie, tryb pełnoekranowy, zapis, Baza, bloki, bicia, trwałość po reloadzie, offline z service workerem, symulacja Pages pod podkatalogiem repo), tempo metronomu na zegarze audio (120 BPM → 8 ćwierćnut w 4,2 s).

**Nie sprawdzone** (brak takiej możliwości w środowisku):
- sync z prawdziwym GitHubem (testy idą na fałszywym API; pierwszy prawdziwy sync zrób na świeżym tokenie i obejrzyj commity),
- brzmienie i odczuwalna zgodność podświetlania z dźwiękiem na realnym telefonie, w tym przełącznik silent na iOS,
- instalacja jako PWA na Androidzie/iOS, Wake Lock na urządzeniu.

## Starter

Pierwotny starter (artefakt „Rytmy i progresje", jednoplikowy, z silnikiem podkładu i rozpoznawaniem bicia z mikrofonu) został przepisany od zera, nie portowany. Rozpoznawanie z mikrofonu jest odłożone zgodnie ze specyfikacją; kod analizy (`detectStrums`/`foldStrums`) istnieje tylko w tamtym artefakcie.
