# Project Status

## Current State

**Status:** In Progress

**Current Phase:** Feature Implementation - Export all data including monsters

**Last Updated:** 2026-12-20

## Project Overview

SpellCreator is a DnD application for managing and supporting tabletop roleplaying sessions.

## Completed Work

- Kampf-Manager Verbesserungen (2026-12-20):
  - `packages/domain/src/model/combat.ts`: `Combatant.passivePerception` und `ActionEntry.damageType` (optional) ergänzt; `movementRate`-Kommentar auf Meter korrigiert
  - `creatureToCombatant.ts`: mappt `passivePerception`, `species.speed` → `movementRate` und `attack.damageType` → Action
  - `CombatView.tsx`: Zurück-Button (→ Startseite `/`), Passive-Wahrnehmung im Detailpanel, Sprachen via i18n (`language.*`), Schadenstyp bei Aktionen via i18n (`damage_type.*`), INI mit +/- Vorzeichen
  - `CombatantCard.tsx`: INI-Badge mit +/- Vorzeichen
  - Tests: `creatureToCombatant.test.ts` erweitert (movementRate/passivePerception/damageType), neues `CombatView.display.test.tsx` (Zurück-Navigation, Passive Wahrnehmung, Bewegung, i18n-Sprachen, Schadenstyp, INI-Sign); `CombatView.characterSync.test.tsx` mit MemoryRouter + i18n-`translate`-Mock aktualisiert
  - `pnpm --filter @repo/web build` (tsc -b && vite build) grün; alle Combat-Tests grün (15 Dateien, 74 Tests)

- Charaktere pro Session gespeichert & Export (2026-12-16):
  - `combatStore`: Charakter-Persistence (lokal via localStorage); `fetchCreatures` merged Server- und lokale Daten; `saveCharacter`, `deleteCharacter`, `updateCharacter`; `importBundle` nutzt `saveCharacter`
  - `export.ts`: `exportCharacter`, `exportCharacters`, `exportBundle` im Improved-Initiative-Format; `exportBundle` schreibt nun `improved-initiative.json`
  - `improvedInitiativeImport.ts`: `serializeToImprovedInitiative()` serialisiert Charaktere, Monster und Encounters im Improved-Initiative-JSON-Format
  - `CharacterSheetList.tsx`: Buttons "Neuen Charakter erstellen", "Charakter exportieren", "Alle Daten exportieren" (alle Daten via `exportBundle`)
  - `CharacterCreator.tsx`: nach `save()` wird `saveCharacter(character)` aufgerufen
  - Tests: `CharacterSheetList.test.tsx` (16 Tests, alle grün), `improvedInitiativeImport.test.ts` (7 Tests, alle grün), `combatStore.test.ts` (12 Tests, alle grün), `export.test.ts` (5 Tests, alle grün)

- Export aller Daten inklusive Monster (2026-12-16):
  - `export.ts`: `exportBundle` Dateiname geändert von `spellcreator-bundle.json` → `improved-initiative.json`
  - `CharacterSheetList.tsx`: "Alle Charaktere exportieren" → "Alle Daten exportieren" (ruft `exportBundle(creatures, monsters, encounters)` auf); redundanter "Alles exportieren" Button entfernt
  - `CombatView.tsx`: Neuer Button "Alle Daten exportieren" im Encounters-Bereich hinzugefügt (ruft `exportBundle(creatures, monsters, encounters)` auf)
  - Standard/importierte Monster (`source === "imported"`) werden beim Bundle-Export ausgeschlossen (analog zu "Eigene Monster exportieren" im MonsterManager)
  - Tests: `export.test.ts` neuer Test für Bundle mit Dateiname `improved-initiative.json`; `CharacterSheetList.test.tsx` auf "Alle Daten exportieren" Button und `exportBundle`-Aufruf umgestellt, Test für Ausschluss importierter Monster hinzugefügt

## Current Work

- Kampf-Manager Detailansicht verbessert (Passive Wahrnehmung, Bewegungsrate, i18n-Sprachen, Schadenstyp bei Aktionen, INI-Sign, Zurück-Button) - abgeschlossen
- Export aller Daten inklusive Monster abgeschlossen
- Encounter-Serialisierung für Improved Initiative kompatibel gemacht:
  - `improvedInitiativeImport.ts`: `"ImprovedInitiative.SavedEncounters"` wird nun als JSON-Array der tatsächlichen Encounter-IDs gesetzt (war zuvor immer statisches `"[]"`)
  - Spieler-Charaktere in Encounters erhalten `PersistentCharacterId` im SavedEncounter-Format

## Next Steps

- Unabhängiges Code-Review der Kampf-Manager-Änderungen (Detailansicht, i18n, INI-Sign, Zurück-Button) vor Merge
- Unabhängiges Code-Review der Export-Änderungen vor Merge
- Dokumentation aktualisieren (i18n-Key `characterShow.export_all_data` fehlt noch in Übersetzungsdateien)

## Open Issues

- CharacterCreator.test.tsx: 2 vorbestehende Test-Fehler (unabhängig von diesen Änderungen)
- Type-Check: 3 vorbestehende Fehler in `apiRouter.ts`, `AutomationEngine.ts`, `combatService.ts` (unabhängig von diesen Änderungen); `BasicInfoTab.test.tsx` behoben (2026-12-18)
- ConditionBadge tests failing (pre-existing, unrelated): text format changed from "3r" to "3⌛"
- `@testing-library/jest-dom` type definitions missing (pre-existing)
- `pnpm -r exec tsc -b` fails with 4 pre-existing errors in untouched server code

## Important Decisions

| Decision | Reason | Reference |
| -------- | ------ | --------- |
| Export-Dateiname `improved-initiative.json` | User gefordert: Format von `./improved-initiative.json` | export.ts:52 |
| "Alle Daten exportieren" Button in Charakter-Menü | Exportiert alle Daten (Charaktere, Monster, Begegnungen) statt nur Charaktere | CharacterSheetList.tsx:188-197 |
| "Alle Daten exportieren" Button in Combat-Menü | Export ebenfalls im Combat-Menü verfügbar | CombatView.tsx |
