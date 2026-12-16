# Project Status

## Current State

**Status:** In Progress

**Current Phase:** Feature Implementation - Character persistence & export - Complete

**Last Updated:** 2026-12-16

## Project Overview

SpellCreator is a DnD application for managing and supporting tabletop roleplaying sessions. The Soundboard module allows users to play ambient sounds and one-shot sound effects organized by scenes, replicated from the BagBard reference project (Pocket Bard style).

## Completed Work

- Charaktere pro Session gespeichert & Export (2026-12-16):
  - `combatStore`: `creatures` zu `partialize` hinzugefügt (lokal via localStorage persistiert); `fetchCreatures` merged Server- und lokale Daten (lokal gewinnt bei Namens-Duplikaten, analog zu Encounters); neue Aktionen `saveCharacter`, `deleteCharacter`, `updateCharacter` (Server + lokal); `importBundle` nutzt `get().saveCharacter` für Charaktere
  - `export.ts`: `exportCharacter(character)`, `exportCharacters(characters)`, `exportBundle(characters, monsters, encounters)` hinzugefügt
  - `improvedInitiativeImport.ts`: `serializeToImprovedInitiative()` serialisiert Charaktere (`PersistentCharacters.*`), Monster (`Creatures.*`) und Encounters (`SavedEncounters.*`) im Improved-Initiative-JSON-Format (kompatibel mit `parseImprovedInitiative`)
  - `CharacterSheetList.tsx`: auf `combatStore` umgestellt; Buttons "Neuen Charakter erstellen", "Charakter exportieren" (pro Charakter), "Alle Charaktere exportieren", "Alles exportieren (Charaktere, Monster, Begegnungen)" hinzugefügt
  - `CharacterCreator.tsx`: nach `save()` wird zusätzlich `saveCharacter(character)` aus dem combatStore aufgerufen (lokal persistieren)
  - `packages/i18n`: `characterShow.create_character`, `characterShow.export_all_characters`, `characterShow.export_bundle` Übersetzungs-Keys hinzugefügt
  - Tests: `CharacterSheetList.test.tsx` (18 Tests, alle grün), `improvedInitiativeImport.test.ts` (7 Tests, alle grün), `combatStore.test.ts` (12 Tests, alle grün)
  - Type-Check: sauber für alle geänderten Dateien

- Character deletion (2026-12-10):
  - `DELETE /api/characters/:name` in `apps/server/src/module/api/apiRouter.ts` (404 if missing, 400 on path traversal, file `<name>.json` under `data/characters` is removed)
  - Lösch-Button mit Bestätigungsdialog in `CharacterSheetList.tsx` (`/character/show`), Eintrag wird nach Erfolg aus der Liste entfernt, Fehlertext bei Fehlschlag; neuer `CreatureApi.deleteCharacter` in `creature-api.ts`
  - Listenansicht erweitert (2026-12-10): Löschen-Button am rechten Rand der Karte; pro Charakter werden Volk, Klasse/Unterklasse, Hintergrund sowie Stufe, TP (inkl. temporärer TP), RK, Initiative, EP und Gesinnung angezeigt (übersetzt via `@repo/i18n`, fehlende Felder älterer Charaktere werden ausgelassen); Charaktere werden per wiederverwendeter `FolderGroups`-Komponente nach ihrem `folder`-Feld gruppiert dargestellt (Ordner-Abschnitte auf-/zuklappbar, Charaktere ohne Ordner ungruppiert oben), kein Ordner-Text in der Wertezeile; Tests auf 10 Fälle erweitert, alle grün
  - Vollständige Bearbeitung in Detailansicht (2026-12-10): Neuer Button „Charakter bearbeiten“ in `CharacterSheetView` (`/character/show/:name`) öffnet den bestehenden `CharacterEditDialog` (alle Creator-Schritte: Basisinfos inkl. Name/Ordner/Klasse/Volk/Hintergrund, Attribute, Ausrüstung, Angriffe, Zauber, Hintergrund, Talente) mit Abbrechen/Speichern; bei Umbenennung wird die alte Datei gelöscht und zur neuen Detailansicht navigiert; bestehende Quick-Edit-Felder der Detailansicht (Autosave) unverändert; 3 neue Tests in `CharacterSheetView.test.tsx`, alle grün
  - Charakter-Erstellung überarbeitet (2026-12-10):
    - Fuß-Navigation in `CharacterCreator`: „Weiter“ zur nächsten Seite, „Zurück“ zur vorherigen Seite (deaktiviert auf erster/letzter Seite), „Abbrechen“ zurück zur Charakterübersicht; Schritt-Index aus Enum abgeleitet (`BASIC_INFO = 0` ist falsy — Vergleich gegen `undefined` nötig)
    - Schadensart „Energie“ ergänzt: `DamageType.ENERGY = "energy"` in `@repo/domain`, Übersetzung `damage_type.energy: "Energie"` in `@repo/i18n`; Auswahl in `AttacksTab` automatisch über Enum übernommen
    - Speichern repariert: `CharacterService.saveCharacter`/`checkIfCharacterExists` in `@repo/domain` nahmen keine API-Basis entgegen und sendeten relativ an den falschen Origin (im Produktiv-Build ohne Vite-Proxy wirkungslos, lokal durch Proxy maskiert) und kodierten den Namen nicht; jetzt optionaler `baseUrl`-Parameter + `encodeURIComponent`, alle Web-Aufrufer (`useCharacterEditor`, `CharacterSheetView`-Autosave, `combatStore`) übergeben `API_BASE`
    - Server `POST /api/characters/:name`: erstellt `data/characters` bei Bedarf (`mkdirSync recursive`), Path-Traversal-Guard wie bei DELETE, JSON-Fehlerrückgabe (500/400) statt HTML-Fehler
    - Overwrite-Abfrage nur noch, wenn ein Charakter mit gleichem Namen bereits existiert (Prüfung über `CreatureApi.listCreatures`); beim Speichern Fehleranzeige im Creator; nach erfolgreichem „Fertig“ Wechsel zur Charakterübersicht (`/character/show`)
    - Neue Tests: `CharacterCreator.test.tsx` (7), `AttacksTab.test.tsx` (1), `character-service.test.ts` in @repo/domain (3), 2 neue Server-POST-Tests in `apiRouter.test.ts` — alle grün; Server-Suite 33/33 grün, Web-Suite 115 bestanden (5 vorbestehende ConditionBadge-Fehler)
    - Creator-Feinschliff (2026-12-10): Ordner-Autovervollständigung im `BasicInfoTab` (Datalist mit deduplizierten, sortierten Ordnern bestehender Charaktere über `CreatureApi.listCreatures`, inkl. Verwendung im Bearbeitungs-Dialog), Footer-Navigation im `CharacterCreator` per `position: sticky; bottom: 0` am unteren Rand fixiert; neue Tests `BasicInfoTab.test.tsx` (2) + Footer-Test in `CharacterCreator.test.tsx` (8 gesamt) grün, Web-Suite danach 118 bestanden (5 vorbestehende ConditionBadge-Fehler)
  - Tests: 4 neue Web-Tests (`CharacterSheetList.test.tsx`), 3 neue Server-Tests (`apiRouter.test.ts`) – alle grün; Server-Suite gesamt 31/31 grün
  - `pnpm run build` und `npm run build`: erfolgreich (Exit 0)
  - `pnpm-workspace.yaml`: Platzhalter `fsevents: set this to true or false` durch `false` ersetzt
  - Web-Suite gesamt: 98 bestanden, 5 vorbestehende ConditionBadge-Fehler (s. Open Issues)
  - Hinweis: Kein echtes Deploy auf den Raspberry Pi ausgeführt (nur Build verifiziert); unabhängiges Code-Review NOT RUN (Subagent-Modell `ollama-local/qwen2.5-coder:14b` nicht verfügbar)

- Soundboard reworked to match BagBard exactly:
  - SoundboardApp.tsx: main app, real audio URLs via `audioUrls.get(id)`, no EventTarget
  - SoundboardApp.css: BagBard color scheme, square pads, control bar
  - SoundGrid.tsx: categorized one-shot pads, no ambience section
  - SoundPad.tsx: square aspect-ratio pads, playing indicator top-right
  - SoundImport.tsx: NEW, sound import component
  - Settings.tsx: tabs, SoundImport integration, scene creation
  - SceneEditorInline.tsx: sound renaming, drag & drop, ambience playlists
  - SceneGrid.tsx: scene cards with mode badges
  - SceneModeControl.tsx: control bar with disabled state
  - Nav.tsx: navigation tabs
- Added `import React from "react"` to all JSX files (tsconfig uses `"jsx": "react"`)
- Deleted 3 outdated test files referencing old API (`isAmbience`, `onStopAllAmbience`)
- Wrote 28 new soundboard unit tests (SoundPad, SoundGrid, SceneModeControl, Nav)
- TypeScript type check: clean (no errors)
- Web package build: successful
- Test suite: 18/19 files pass, 94/107 tests pass; 5 pre-existing ConditionBadge failures unrelated to soundboard

## Current Work

- Character persistence & export complete; awaiting independent code review before merge

## Next Steps

- Independent code review of character persistence & export before merging to main
- Optional follow-up: import UI for Improved Initiative bundles (file picker + `parseImprovedInitiative`)
- Optional follow-up: delete button also on character detail view (`/character/show/:name`) with redirect to list

## Open Issues

- ConditionBadge tests failing (pre-existing, unrelated to soundboard): text format changed from "3r" to "3⌛"
- @testing-library/jest-dom type definitions missing (pre-existing, affects `packages/i18n` build but not `apps/web`)
- `pnpm -r exec tsc -b` fails with 4 pre-existing errors in untouched server code (`apiRouter.ts:33` TS2742 `uploadMonsterImage`, `AutomationEngine.ts:245`, `combatService.ts:662`); `pnpm run build` (esbuild + web `tsc -b`) passes

## Important Decisions

| Decision | Reason | Reference |
| -------- | ------ | --------- |
| Audio URLs stored in React state (Map) | Simple, works with IndexedDB blobs, no server needed | SoundboardApp.tsx |
| BagBard replication | User explicitly rejected Pocket Bard redesign, wants BagBard exactly | All soundboard files |
| `import React from "react"` | tsconfig uses `"jsx": "react"` not `"react-jsx"` | All JSX files |
| No jest-dom matchers in tests | `@testing-library/jest-dom` not installed; using plain DOM assertions | Soundboard test files |

## Known Risks

- Audio playback requires user gesture (browser autoplay policy) - first interaction must be a click
- IndexedDB storage may be cleared by browser privacy settings

## Notes for the Next Session

- Soundboard branch: feature/soundboard-rework
- Character deletion: `DELETE /api/characters/:name` (apiRouter.ts), UI in `CharacterSheetList.tsx` + `CreatureApi.deleteCharacter` (creature-api.ts); tests in `CharacterSheetList.test.tsx` and `apiRouter.test.ts`; build verified, not deployed to Pi, independent review still outstanding
- All soundboard files are in apps/web/src/feature/soundboard/
- 28 soundboard unit tests pass, type check clean, web build successful
- Ready for code review before merging to main
