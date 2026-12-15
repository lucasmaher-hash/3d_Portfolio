# Portfolio-Optimierung Dezember 2026

Auftrag (Lucas, 15.12.2026): Website so flüssig und schnell wie möglich, keine Bugs,
einheitlich, sauberer Code an der richtigen Stelle. Mobil kleinere Bilder, wo man
keinen Unterschied sieht. Fragen als Bilder in `~/Downloads/Portfolio-Fragen/`.

Arbeitsweise (aus der Recherche, siehe unten): Plan und Fortschritt hier auf der Platte,
ein Schritt nach dem anderen, jeder Schritt mit Messung oder Sichtprüfung, danach
Commit und Push auf `main` (Deploy). Diese Datei ist die Übergabe: eine andere KI kann
hier weitermachen.

## Grenzen

- Cabin Ready (`public/cabin-ready2d.html`, `public/images/cabin-ready/`) wird parallel
  von einer anderen Session bearbeitet. Die ungetrackten Dateien dort gehören ihr.
  Nur gezielte, kleine Änderungen nach frischem Lesen, nie fremde Dateien committen.
- 3D-Galerie (`index.html`, `src/`) ist schon in zwei Läufen optimiert
  (`reports/`). Nur anfassen, wenn die Messung dort einen klaren Fehler zeigt.
- Inhalte, Texte, Gestaltung bleiben. Sichtbare Änderungen nur, wenn sie
  unmerklich sind oder Lucas sie freigibt (Fragen-Ordner).
- Nichts löschen. Verwaiste Dateien werden gelistet, nicht entfernt.

## Werkzeuge

- Messung: `scratchpad/pw/measure.mjs` (Playwright-Core + System-Chrome, CDP-Drosselung:
  mobil 10 Mbit/s, 40 ms, CPU 4x, 390x844 @3x; Desktop 50 Mbit/s, 1440x900 @2x).
  Kopie liegt in `claude_background/optimierung-2026-12/tools/`.
- Safari-Engine: Playwright WebKit 27.2 aus `~/Library/Caches/ms-playwright/webkit-2336`.
- Bilder: `sharp` (in `node_modules`), `cwebp`, `ffmpeg`.

## Schritte

| # | Schritt | Fertig, wenn | Status |
|---|---|---|---|
| 1 | Messbasis live, mobil + Desktop | JSON in `messungen/` | läuft |
| 2 | Fonts: Google-Fonts-Ballast entfernen | keine ungenutzten Familien, Text pixelgleich | offen |
| 3 | Bilder: responsive Größen, Sketchbook-Stapel mobil kleiner | weniger KB mobil, Sichtvergleich ok | offen |
| 4 | Videos: mobile Fassungen wo zu groß, Laden prüfen | weniger KB mobil, gleiche Wiedergabe | offen |
| 5 | Gemeinsamer Seitencode (Menü, Übergang, Nav-Ausblenden) in eine Datei | 8 Kopien weniger, Verhalten getestet | offen |
| 6 | Sprache vor dem ersten Bild setzen (kein Umspringen DE) | CLS mit de-DE nicht schlechter | offen |
| 7 | UI-Prüfung aller Seiten 390/768/1440, Chrome + WebKit | Liste der Fehler, behoben oder gefragt | offen |
| 8 | Fragen-Ordner | Bilder mit Frage daneben | offen |
| 9 | Abschlussmessung + Bericht | Vorher/Nachher-Tabelle | offen |

## Recherche (15.12.2026)

- Bilder: `srcset` + `sizes`, WebP um q80 (AVIF q60 ist kleiner, aber Encoder langsam),
  `width`/`height` gegen Layout-Sprünge, `loading="lazy"` unter dem Falz,
  LCP-Bild nie lazy. Quelle: web.dev "Image performance".
- Video: H.264-MP4 bleibt Basis für stumme Loops; AV1 auf iPhones vor 15 Pro ohne
  Hardware-Decoder. Poster + `preload="none"` unter dem Falz.
- Fonts: selbst gehostete WOFF2, nur kritische Fonts vorladen, `font-display: swap`.
  Google Fonts dynamisch einbinden ist in Deutschland zusätzlich ein DSGVO-Risiko
  (LG München, 2022).
- Lange KI-Läufe: Plan- und Fortschrittsdatei auf der Platte, kleine geprüfte Schritte,
  Commit pro Schritt, Prüfung unabhängig von der eigenen Zusammenfassung.
  Quelle: Anthropic, "Effective harnesses for long-running agents".

## Fortschritt

(neueste oben)

- 15.12. Bestandsaufnahme: Bilder schon großteils WebP. Hauptlast: Videos, Mac-Lamp-JPGs,
  Sketchbook-Stapel (13 x 250-580 KB, mobil nur ~140 CSS-px breit), Google Fonts auf
  jeder Seite (Nunito auf Unify geladen, aber nirgends benutzt). Menü-, Übergangs- und
  Sprachcode identisch in 8 Seiten kopiert. `exit-3d.js` mal `?v=warm-v1`, mal `v2`.
