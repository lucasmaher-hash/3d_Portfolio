# Portfolio-Optimierung Dezember 2026

Auftrag (Lucas, 15.12.2026): Website so flüssig und schnell wie möglich, keine Bugs,
einheitlich, sauberer Code an der richtigen Stelle. Mobil kleinere Bilder, wo man
keinen Unterschied sieht. Fragen als Bilder in `~/Downloads/Portfolio-Fragen/`.
Ergänzung (16.12.): Projektordner aufräumen (Unnützes, Duplikate), Cybercoffee und
andere nicht-öffentliche Projekte bleiben. Zwei Versionen des Portfolios (siehe unten).

**Diese Datei ist die Übergabe.** Eine andere KI macht hier weiter: Stand lesen,
nächsten offenen Schritt nehmen, nach jedem Schritt prüfen, committen, auf `main`
pushen (Deploy läuft über GitHub Actions) und hier eintragen.

## Grenzen

- Eine andere Session arbeitet parallel im selben Ordner (Cabin Ready, Notizen).
  Ihre ungetrackten Dateien (`public/images/cabin-ready/*`, PNGs in `public/`) nie
  committen. Nur eigene Dateien gezielt `git add`, vor jedem Edit frisch lesen.
- 3D-Galerie (`index.html`, `src/`) ist schon in zwei Läufen optimiert (`reports/`).
- Inhalte, Texte, Gestaltung bleiben. Sichtbare Änderungen nur unmerklich oder nach
  Freigabe. Nichts löschen ohne Lucas' Freigabe (Liste kommt in den Fragen-Ordner).

## Werkzeuge

- Skripte: `tools/` (Kopien aus dem Scratchpad). Brauchen `playwright-core` 1.66:
  liegt unter `/private/tmp/navtest.wiZLJZwC/node_modules` (temporär!) – sonst
  `npm i playwright-core` in einem Ordner außerhalb des Repos. Chrome über
  `executablePath` (System-Chrome), WebKit über
  `~/Library/Caches/ms-playwright/webkit-2336/pw_run.sh` (Safari-Engine 27.2).
  - `measure.mjs <base> <out.json> [pages]` – LCP, CLS, Long Tasks, KB, 404, Fehler;
    mobil 390x844@3x, 10 Mbit/s, 40 ms, CPU 4x; Desktop 1440x900@2x.
  - `profile.mjs <url>` – CPU-Profil beim Laden (mobil, 4x).
  - `navtest.mjs <base>` – Menü, Sprachknopf, Nav-Ausblenden, Seitenübergang.
  - `vidplay.mjs <base> <pages>` – gewählte Videoquelle und Wiedergabe, Chrome + WebKit.
  - `blackflash.mjs <base> <page> <selector>` – Poster vs. Schwarz bei verzögertem Video.
  - `mediasize.mjs <base> <pages>` – gerenderte vs. Quellgröße aller Videos.
- Bilder/Video: `sharp` (node_modules), `cwebp`, `ffmpeg`. Kein fontTools/avifenc.
- Messbasis: `messungen/live-baseline-2026-12-15.json` (Live-Seite vor dem Lauf).

## Schritte

| # | Schritt | Status | Commit |
|---|---|---|---|
| 1 | Messbasis live | erledigt | – |
| 2 | Startseiten-Blob: Formen vorberechnet (4,5 s Blockade mobil → 0) | erledigt, live geprüft | f3ba88f |
| 3 | Sketchbook: 720-px-Stapelbilder für Handy/Tablet/1x (4,8 → 1,0 MB) | erledigt | b9d12d7 |
| 4 | Fonts: Google Fonts entfernt, Roboto Flex selbst gehostet (pixelgleich) | erledigt | 1c33d4e |
| 5 | `js/site-nav.js` statt 8 Kopien (Menü, Übergang, Nav-Ausblenden) | erledigt, Verhalten = live | 7d04fac |
| 6 | `exit-3d.js` überall `?v=warm-v2` | erledigt | 51ba1bf |
| 7 | Mobile Videos Vaccine + Virtual Cooking; `viewport-media.js` lädt vor, kein Schwarz | erledigt | 477701d |
| 8 | Sprache vor dem ersten Bild setzen (`lang-early`, CLAUDE.md „No source-language flash“) | erledigt, kein Quelltext mehr sichtbar (de + en) | siehe git log |
| 9 | UI-Prüfung aller Seiten 390/768/1440, Chrome + WebKit (`tools/uiaudit.mjs`, `corners.mjs`) | erledigt: kein Overflow, keine Fehler/404, Ecken einheitlich. Desktop-CLS Unify 0,07 / Mac-Lamp 0,05 = gewollte Höhenanimation des Telefonpaars (`.scrolly-media`), unter 0,1, nicht geändert | – |
| 10 | Aufräum-Kandidaten sammeln (`/private/tmp`-Skript orphans.mjs, Ergebnis unten) | erledigt, ≈130 MB, nichts gelöscht | – |
| 11 | Fragen-Ordner `~/Downloads/Portfolio-Fragen/`: 01 Cabin-Hero 41→16,8 MB, 02 Aufräumen, 03 about.html | erledigt, wartet auf Lucas | – |
| 12 | Abschlussmessung live (`messungen/live-nachher-2026-12-16.json`) + Bericht | erledigt. Dabei gefunden und behoben: versteckte Cybercoffee-Zeile lud ihr Video (552 KB) auf der Startseite | siehe git log |
| 13 | Zwei Versionen (Dreifachklick Footer, `?alle`) | erledigt, Chrome + WebKit | 89e2a69 |
| 14 | Saubere Projekt-URLs, alte Namen leiten weiter | erledigt | siehe git log |
| 15 | Volle Version geprüft (`tools/fullmode.mjs`, `gallery3d.mjs`): alle Wege, Chrome + WebKit, 1440/390, de/en; Umschalten jetzt ohne Neuladen, Footer bleibt stehen | erledigt, ALL PASS | siehe git log |

Schritt 8, Befund (live, `tools/langflash.mjs`, Handy gedrosselt): Deutsche Besucher
sehen auf allen 2D-Seiten 30–250 ms lang englischen Text, weil das HTML englisch ist
und `applyLang()` erst am Ende von `<body>` läuft. Ausnahme to.morrow2d.html: HTML ist
deutsch, dort sehen englische Besucher kurz Deutsch. Fix-Idee: die Übersetzung pro Seite
direkt nach dem jeweiligen Block bzw. vor dem ersten Paint anwenden, oder `[data-i18n]`
bis `applyLang()` unsichtbar halten (Risiko: Text fehlt, wenn ein Skript scheitert).

Geprüft und verworfen: Mac-Lamp-Fotos 5/6/7.jpg als WebP (bei gleicher Qualität
743 statt 753 KB). Desktop-CLS 0,07 (Unify) und 0,05 (Mac-Lamp) beim Scrollen:
Ursache noch nicht gesucht → in Schritt 9.

## Lucas' Antworten (16.12.2026: dreimal „ja“), umgesetzt

- Cabin-Ready-Desktop-Hero de+en: 41 → 16,8 MB (CRF 26, SSIM 0,992), `?v=6`. Commit 672abe1.
- Aufräumliste gelöscht (`git rm`, Historie behält alles), Notizen nach `claude_background/notes/`. Commit f1e8fcf.
- `about2d.html` → `about.html`, alter Name leitet weiter. Siehe git log.
- `<html lang>` folgt dem manuellen Sprachwechsel. Commit 92b338b.
- Übrig, nicht gefragt: `public/color-preview/` (gehörte nur zu a.html) und `IS_COLOR_PREVIEW` in den Navis sind jetzt ungenutzt; weitere Notizen im Hauptordner (`GALLERY-*.md`, `research_notes/`, `design-sources/`, `dev-tuner/`, `wash-tuner/`, `reports/`, `glb-backups/`) betreffen die 3D-Galerie und blieben.

## Aufräum-Kandidaten (Stand vor dem Löschen, erledigt)

- `public/videos/vaccine/vaccine_render_V1.mov`, `vr-cookbook/timer_V1.mov`,
  `manual_click_V2.mov`: Vorgänger der .mp4, nirgends verlinkt, werden mit deployt.
- `public/js/vendor/flubber-0.4.2.min.js`: nur noch Rückfallebene des Blobs, behalten.
- Entwürfe: `public/a.html`, `to.morrow2d1.html`, `to.morrow2d2.html`,
  `to.morrow2d2-unison.html`, `to-shove2d.html`. NICHT `Questionmark_Button3d.html`:
  die 3D-Galerie lädt sie (gesehen im Frame-Test 16.12.).
- Root: alte Notizen `shove95-*`, `*-casestudy-plan.md`, `timetable-source.html` –
  prüfen, ob Lucas sie braucht.
- `public/de-desktop-full.png`, `de-mobil-full.png` (ungetrackt, 7,7 MB) – gehören
  vermutlich der anderen Session, nicht anfassen.

## Zwei Versionen (Konzept, mit Lucas besprochen 16.12.)

Eine Seite, kein Duplikat. Zentrale Projektliste mit `public: true/false`; Startseite,
Vor/Zurück und 3D-Galerie lesen sie. Unsichtbarer Modus (kein sichtbarer Schalter):
Dreifachklick auf den Footer öffnet die volle Version, gilt per `sessionStorage` für
den Tab (Home bleibt in der vollen Version), neuer Tab = öffentlich. Teilbarer Link
z. B. `/?alle`. Lucas will KEINEN sichtbaren Hinweis/Knopf. GEBAUT 16.12. (`js/portfolio-mode.js`),
Cybercoffee wieder im Build mit `noindex`. Doku in CLAUDE.md, „Two versions“.

## Recherche (15.12.2026)

- Bilder: `srcset` + `sizes`, WebP um q80–90, `width`/`height`, `loading="lazy"`
  unter dem Falz, LCP-Bild nie lazy. Quelle: web.dev "Image performance".
- Video: H.264-MP4 bleibt Basis; AV1 auf iPhones vor 15 Pro ohne Hardware-Decoder.
  Poster + `preload="none"` unter dem Falz, eine Bildschirmhöhe vorher laden.
- Fonts: selbst gehostete WOFF2, `font-display: swap`. Google Fonts dynamisch
  einbinden ist in Deutschland ein DSGVO-Risiko (LG München, 2022).
- Lange KI-Läufe: Plan/Fortschritt auf der Platte, kleine geprüfte Schritte, Commit
  pro Schritt. Quelle: Anthropic, "Effective harnesses for long-running agents".

## Messwerte (live vor dem Lauf, mobil gedrosselt)

Startseite: FCP 3,6 s, Long Tasks 4,5 s (Blob). Sketchbook: 3,6 MB Bilder.
Vaccine: 2,6 MB beim Laden. Keine 404, keine JS-Fehler auf 9 Seiten.
Nach dem Lauf neu messen (Schritt 12).
