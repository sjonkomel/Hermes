# Changelog

Alle opvallende wijzigingen aan dit project worden in dit bestand gedocumenteerd.
Indeling volgt [Keep a Changelog](https://keepachangelog.com/), versie volgt
[SemVer](https://semver.org/).

## [1.2.3] — 2026-12-27

### Added

- Gedeelde voertuigkeuze: de selectie op het dashboard geldt nu ook op
  Tanken & laden en Uitgaven (en omgekeerd).
- Onderhoudsinterval per voertuig (km en/of maanden) in de
  voertuiginstellingen; dashboard-tegel "Onderhoudsfrequentie" toont de
  verwachte beurt ("nog X km", "over ~Y weken", of "onderhoud te laat").
  Een uitgave met categorie "onderhoud" reset het interval.
- Definitieve kosten per maand naast de definitieve kosten per km bij een
  verkocht voertuig.

### Changed

- Nieuwe databasevelden `vehicles.maintenance_interval_km` en
  `vehicles.maintenance_interval_months` (SQL-migratie vereist).

## [1.2.2] — 2026-12-27

### Added

- Kolom "Δ km" in het tanken/laden-overzicht: afgelegde kilometers
  sinds de vorige sessie (alleen als beide km-standen bekend zijn).

## [1.2.1] — 2026-12-21

### Changed

- Voertuigvolgorde in de hele app (dashboard-knoppen, dropdowns,
  voertuigpagina): actieve voertuigen vooraan, verkochte voertuigen
  achteraan rechts; binnen de groep op aanmaakdatum.

## [1.2.0] — 2026-12-07

### Added

- Favicon voor de browsertab (`icon-32.png`, gegenereerd door
  `scripts/gen-icons.mjs`).
- Verbruik-tegel op het dashboard is klikbaar: wisselt tussen l/100km en
  km/l (alleen de statistiekweergave; EV blijft kWh/100km).
- Foto-invoer kan nu ook uit de galerij: extra knop "🖼️ galerij" naast de
  scan-knop, handig voor een gisteren gemaakte foto.

## [1.1.2] — 2026-11-26

### Changed

- Bandensets-sectie op de voertuigkaart is nu altijd zichtbaar (het
  vinkje "wissel zomer-/winterbanden" bepaalt alleen nog of tankbeurten
  om een bandenseizoen vragen). Registreer een bandenset om de km-teller
  te starten.

## [1.1.1] — 2026-11-26

### Added

- Dashboard-tegel "Bandenset (huidig)": km op de huidige bandenset,
  seizoen + startdatum en gemiddelde km per afgesloten set.

### Changed

- Kostenpost "bandenwissel" is voor elk voertuig een bandensetgrens
  (ook 4-seizoenenbanden = nieuwe set), niet alleen bij
  zomer/winter-wisselaars. Seizoenkeuze uitgebreid met "4-seizoenen".
- Bandensets-paneel op de voertuigkaart verschijnt ook als er al
  wissels geregistreerd zijn.

## [1.1.0] — 2026-11-26

### Added

- Bandenbeheer (backlog #1): vinkje "Ik wissel zomer-/winterbanden" bij de
  voertuiginstellingen. Staat dit uit (4-seizoenen, motor), dan verdwijnt de
  bandenkeuze bij tankbeurten. Staat het aan, dan volgt de standaard het
  seizoen van de laatste bandenwissel.
- Bandensets: kostenpost "bandenwissel" (of het Bandensets-paneel op de
  voertuigkaart) legt datum + km-stand + nieuw seizoen vast. Km per set,
  gemiddelde levensduur per set en de huidige set zijn zichtbaar op de
  voertuigkaart. Nieuwe tabel `tire_changes`, nieuw veld `vehicles.swaps_tires`.

## [1.0.2] — 2026-11-16

### Changed

- Dubbele OCR-pass per foto (Otsu-gebinariseerd + grijscontrast); beide
  resultaten worden geparseerd en samengevoegd: de pass met de beste
  kruiscontrole (liters x prijs = bedrag) wint, ontbrekende velden worden
  aangevuld uit de andere pass.
- 2-decimalen-bedragen op een "Prijs"-regel worden niet meer als totaal
  genomen; een prijs-regel zonder 3 decimalen geldt nu ook als prijs.
- Bij een onvolledig resultaat toont de scan de ruwe OCR-tekst, zodat
  mislezingen zichtbaar en rapporteerbaar zijn.

## [1.0.1] — 2026-11-16

### Changed

- Pompdisplay-verbeteringen: label-gebaseerde parsing (Bedrag € / Liters /
  Prijs €), kruiscontrole liters x prijs = bedrag en afleiding van een
  ontbrekende waarde. Otsu-binarisatie in de preprocessing leest backlit-
  displays met reflectie (o.a. motorkilometerstand) beter. Knop heet nu
  "pompdisplay scannen" i.p.v. "bon scannen".
- Datumveld wordt nu overgenomen uit de foto (EXIF-datum, anders
  bestandsdatum van de camera).

## [1.0.0] — 2026-11-16

### Added

- Foto-invoer bij Tanken & laden: maak een foto van de kilometerstand of de
  pompbon, OCR loopt op het toestel zelf (tesseract.js, pas geladen bij gebruik).
  Herkende km-stand, liters/kWh, totaalbedrag en prijs per eenheid worden
  overgenomen in het formulier. De foto blijft in het geheugen en wordt na de
  scan weggegooid: niets opgeslagen, niets geüpload.

## [0.2.2] — 2026-11-16

### Added

- PWA-iconen: `scripts/gen-icons.mjs` genereert de PNG's (192, 512, maskable
  en apple-touch) bij prebuild/predev, puur Node zonder dependencies.
- Manifest uitgebreid met iconen en `lang: "nl"`; apple-touch-icon in
  `index.html`. Hiermee is de app nu echt installeerbaar op Android/iOS.

## [0.2.1] — 2026-11-16

### Added

- Motormigratie: `scripts/migrate-motor.mjs` + `scripts/migration-motor.json`
  (107 tankbeurten, juli 2023 t/m november 2026, €2.911,76, 4,46 l/100km).
- Grafieken (verbruikshistorie + energiekosten/km) staan boven de tabel op
  Tanken & laden.
- Purge-stap met diagnose in het deploy-log (sha256-vingerafdruk key, zone,
  HTTP-status); purge-fouten zijn niet-fataal (continue-on-error).

## [0.2.0] — 2026-11-16

### Added

- Versienummer in de footer (uit `package.json`, via `__APP_VERSION__`).

## [0.1.0] — 2026-11-16

### Added

- Eerste versie: multi-voertuig kosten- en verbruikregistratie (React + TS +
  Vite + Tailwind, PWA).
- Supabase-backend (Frankfurt) met Auth en Row Level Security.
- Brandstof- én laadregistraties met contextvlaggen (bandenseizoen,
  aanhanger, dakkoffer).
- Terugkerende kosten als periodes met ingangsdatum (wegenbelasting,
  verzekering, afschrijvingsreserve), inclusief bedragswijzigingen.
- Dashboard met kosten/maand per categorie, kostenverdeling, brandstofprijs-
  trend, verbruik per volle tank en restwaarde volgens maandreserve.
- Voertuigverkoop: afsluiting met definitieve afschrijving en €/km; historie
  blijft beschikbaar.
- Migratiescript Google Sheet → app (`npm run migrate:sheet`).
- CI + deploy naar Bunny.net via GitHub Actions.
