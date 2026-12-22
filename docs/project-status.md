# Project Status

## Current State

**Status:** In Progress

**Current Phase:** Feature Implementation - Kampf-Manager Verbesserungen

**Last Updated:** 2026-12-22

## Project Overview

SpellCreator is a DnD application for managing and supporting tabletop roleplaying sessions.

## Completed Work

- Kampf-Manager Verbesserungen (2026-12-22):
  - `FolderGroups.tsx`: `defaultCollapsed` Prop hinzugefügt; Encounter-Ordner in `CombatView.tsx` standardmäßig eingeklappt
  - `packages/domain/src/model/character-sheet.ts`: `imageUrl?: string` Feld zu `CharacterSheet` ergänzt
  - `packages/domain/src/model/combat.ts`: `imageUrl`/`portraitUrl` bereits vorhanden
  - `apps/server/src/module/api/apiRouter.ts`: `POST /characters/:name/image` und `DELETE /characters/:name/image` Endpunkte hinzugefügt; `CHARACTER_IMAGES_PATH` und `uploadCharacterImage` Multer-Storage konfiguriert; `deleteCharacterImage` Hilfsfunktion
  - `apps/server/src/server.ts`: Statische Datei-Bereitstellung für `/character-images` hinzugefügt
  - `apps/web/src/api/creature-api.ts`: `uploadCharacterImage` und `deleteCharacterImage` Funktionen ergänzt
  - `apps/web/src/component/character/creator/step/BasicInfoTab.tsx`: Bild-Upload UI (File-Input, Preview, Hochladen, Entfernen) im Charakter-Ersteller hinzugefügt; i18n-Key `characterCreator.steps.basic_info.portrait` in `packages/i18n/src/locales/de.ts` ergänzt
  - `apps/web/src/feature/combat/utils/creatureToCombatant.ts`: `imageUrl` aus `CharacterSheet` in `Combatant` mapping übernommen
  - `apps/web/src/feature/combat/components/AddCreaturesFromList.tsx`: `characterSheetToCombatant(c, true)` statt `characterSheetToCombatant(c)` – Charaktere werden nun korrekt als `type: "player"` zum Kampf hinzugefügt, sodass das Bild-Upload und der Charakter-Sync (`handleCharacterSaved`) funktionieren
  - `apps/web/src/feature/combat/components/CombatantCard.tsx`: Kompaktere Einträge (p-2.5 statt p-4, w-9/h-9 statt w-10/h-10, kleinere Schriften, reduzierte Abstände)
  - `apps/web/src/feature/combat/player/PlayerCombatantCard.tsx`: Kompaktere Einträge (gleiche Anpassungen wie CombatantCard)
  - `packages/domain/dist/model/character-sheet.d.ts`: Manuell aktualisiert (Build-Problem mit dist/Input-Überschneidung)
  - **Bild-Upload UX-Fixes (2026-12-22):**
    - `apps/web/src/feature/combat/components/AddCombatantForm.tsx`: Auto-Upload bei Dateiauswahl (kein separater "Bild hochladen"-Button mehr); Fehlerbehandlung bei fehlendem Server-Charakter (lokale Vorschau beibehalten, "Erneut versuchen"-Button); Kontrast-Fix für Datei-Button-Text (`file:text-white` statt `file:text-primary`)
    - `apps/web/src/component/character/creator/step/BasicInfoTab.tsx`: Gleiche UX-Fixes (Auto-Upload, graceful Error-Handling, Kontrast-Fix)
  - **Bild-Upload Stale-Closure-Fix (2026-12-22):**
    - `apps/web/src/feature/combat/components/AddCombatantForm.tsx`: Datei direkt an `handleUploadImage(file, blobUrl)` übergeben statt über State (Stale-Closure-Bug behoben); Blob-URL als Fallback für `imageUrl` bei fehlgeschlagenem Upload, damit das Bild in der Initiativliste angezeigt wird und beim Wiederöffnen des Editors erhalten bleibt
    - `apps/web/src/component/character/creator/step/BasicInfoTab.tsx`: Gleicher Fix für Konsistenz
  - **Spieleransicht Auto-Scroll (2026-12-22):**
    - `apps/web/src/feature/combat/player/PlayerView.tsx`: Smooth-Scroll zur aktiven Kreatur via `scrollIntoView({ behavior: "smooth", block: "center" })`; Refs auf Scroll-Container und aktive Karte; Auslösung bei Änderung von `currentTurnIndex` oder `round`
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

- Aktions-Events im Kampf (2026-12-20):
  - `eventActions/types/index.ts`: `ActionTargetType`, `ActionContext`, `ActionEventRule`, `ActionEventRuleDraft`, `ACTION_TARGET_LABELS` ergänzt; Bedingung bleibt ausschließlich im Kampf-Manager
  - `ActionEventList.tsx` / `ActionEventsPage.tsx`: neue Liste und Routen für Aktions-Events (Anlegen, Bearbeiten, Duplizieren, Aktivieren/Deaktivieren, Löschen, Hilfe)
  - `ActionEventAssignmentDialog.tsx`: Klick auf eine nicht auslösende Aktion öffnet Zuweisungs-/Bedingungsdialog; wählt bestehende Regel, setzt Kreatur-Scope und Bedingung, aktiviert Regel und führt sie aus; ohne Regel öffnet sich ein Modal zum direkten Erstellen des Aktions-Events im Combat-Manager
  - `ActionButtons.tsx` / `CombatView.tsx`: Aktionen, Bonusaktionen und legendarische Aktionen sind jetzt klickbar; fehlende Regel öffnet das Erstellungs-/Zuweisungsmodal, treffende Regel wird ausgeführt, Erfolg/Fehler erscheint als dezenter Fixed Toast ohne Layout-Verschiebung
  - `ActionButtons.tsx`: zeigt ⚡ bei Aktionen mit passendem Aktions-Event (global oder für die Kreatur); inaktive Regel wird gedimmt und mit Tooltip gekennzeichnet; andere Kreaturen lösen kein Icon aus
  - `ActionEventAssignmentDialog.tsx`: bei vorhandener Regel zusätzlich „Im Event-Manager bearbeiten“ und „Event löschen“ (mit Bestätigung); Löschen schließt den Dialog und zeigt ein Feedback
  - `CombatView.tsx`: Link „⚡ Aktions-Events verwalten“ in der Detailansicht für den direkten Zugriff auf die Event-Liste
  - `ActionEventList.tsx`: Export/Import über JSON; Import-Dialog mit „Zusammenführen“ und „Ersetzen“; Validierung, Normalisierung von IDs/Zeitstempeln und Merge-Logik
  - `actionEventTransfer.ts`: Export-Format, Parsing/Validierung und Merge-Helfer
  - `ActionEventEditor.tsx`: Prefill von `actionType`/`actionName` über Query-Parameter, Sync des bestehenden Rules nach Laden, Wiederverwendung der gemeinsamen Ziel-Labels
  - `soundboard/db/storage.ts`: `getAll(store)` liest jetzt den gewählten Object Store korrekt; `get(store,id)` ergänzt (vorher war `getAll` eine leere Liste)
- **Soundboard Bulk-Upload (2026-12-20):**
  - `hooks/useStorage.ts`: `importSounds(items, type, ambienceType?)` importiert mehrere Audiodateien sequenziell; `items` ist `Array<{ file: File; name: string }>`; Sounds werden mit `sceneIds: []` (unassigned) gespeichert, sodass die Szene später im Szenen-Editor zugeordnet werden kann; gibt `{ imported, failed }` zurück für granulares Feedback
  - `components/import/SoundBulkImport.tsx`: neue Komponente mit Multi-File-Input (`multiple`, `accept="audio/*"`), pro Datei: Namen-Input (editierbar), Play/Stop-Button (Vorspielen vor dem Import), Entfernen-Button, Typ-Toggle (One-Shot/Ambience), Import-Button mit Ladezustand und Erfolgs-/Fehleranzeige
  - `components/settings/Settings.tsx`: `onImportSounds`-Prop-Typ auf `Array<{ file: File; name: string }>` angepasst, `SoundBulkImport` im Import-Tab gerendert
  - `SoundboardApp.tsx`: `handleImportSounds` verdrahtet, zeigt Erfolgs-/Fehler-Feedback über bestehende `importSuccess`/`error`-Bereiche
  - `SoundboardApp.css`: Styles für `.file-list-item` (Flex-Layout), `.file-name-input`, `.file-info`, `.file-actions`, `.icon-btn.play` ergänzt
  - Tests: `SoundBulkImport.test.tsx` (14 Tests, alle grün)
  - Verifikation: `pnpm --filter @repo/web exec tsc --noEmit` grün; `pnpm --filter @repo/web build` grün; alle Soundboard-Tests (42 Tests in 5 Dateien) grün
  - Tests: `actionEventMatching.test.ts`, `executeEventActions.test.ts`, `actionEventTransfer.test.ts`, `ActionEventStore.test.ts`, `ActionEventList.test.tsx`, `CombatView.actionEvents.test.tsx` (Ausführung, keine Regel, Bedingung nicht erfüllt, Bedingung speichern und ausführen, Icon für aktive/inaktive/fremde Kreatur, Bearbeiten/Löschen im Zuweisungsdialog, Import/Export)
  - Verifikation: `pnpm --filter @repo/web exec tsc --noEmit` grün; `pnpm --filter @repo/web build` grün; Web-Tests ohne `CharacterCreator.test.tsx`: 30 Dateien / 166 Tests grün. `CharacterCreator.test.tsx` hat 2 vorbestehende Fehler (unabhängig)

## Current Work

- Kampf-Manager Verbesserungen (Encounter-Ordner eingeklappt, Charakter-Bilder, kompaktere Initiativeliste, Bild-Upload UX, Spieleransicht Auto-Scroll) - abgeschlossen
- Initiative-Stift = vollständige Kreatur-Bearbeitung (2026-12-22): Stift-Button in der Initiativeliste öffnet jetzt den vollständigen Editor statt nur Umbenennen; Klick auf den Namen bleibt schnelles Umbenennen

## Next Steps

- Unabhängiges Code-Review der Kampf-Manager-Änderungen (Encounter-Ordner, Charakter-Bilder, kompakte Karten) vor Merge
- Unabhängiges Code-Review der neuen Initiative-Stift-Änderung (`CombatantEditDialog`, `AddCombatantForm`, Server-Rename) vor Merge
- Dokumentation aktualisieren (i18n-Key `characterShow.export_all_data` fehlt noch in Übersetzungsdateien)
- Optional: `CharacterCreator.test.tsx` vorbestehende Fehler beheben (2 Tests erwarten 1 POST, erhalten 2)

## Open Issues

- CharacterCreator.test.tsx: 2 vorbestehende Test-Fehler (unabhängig von diesen Änderungen; auch allein reproduzierbar)
- Type-Check Server: 2 vorbestehende Fehler in `AutomationEngine.ts` und `combatService.ts` (unabhängig von diesen Änderungen)
- Web-Type-Check und Web-Build sind grün; Web-Tests ohne `CharacterCreator.test.tsx` grün (143 Tests)
- ConditionBadge tests failing (pre-existing, unrelated): text format changed from "3r" to "3⌛"
- `@testing-library/jest-dom` type definitions missing (pre-existing)
- `pnpm -r exec tsc -b` fails with 2 pre-existing server errors in untouched server code
- Bedingungen werden per `new Function` im Browser ausgewertet; akzeptabel für lokalen DM-Client, aber keine serverseitige Isolierung

## Completed Work (this session)

- `apps/web/src/feature/combat/utils/improvedInitiativeImport.ts`: Importierte Kreaturen aus improved-initiative.json landen nie im Ordner "Standard" (der ist nur für vorprogrammierte Kreaturen vorbehalten); `resolveFolder` mapped `undefined`/`"Standard"` auf `"Eigene"` für Monster, Encounter und Spielercharaktere. Importierte Monster erhalten `source: "custom"` und werden damit unter `data/monsters/custom` gespeichert, statt vorprogrammierte SRD-Monster in `data/monsters/default` mit gleichem Namen zu überschreiben (war: "nicht alle Monster übernommen" + Zerstörung von SRD-Inhalten).
- `apps/web/src/feature/combat/utils/improvedInitiativeImport.test.ts`: neue Tests für `parseImprovedInitiative` (source/custom, Ordner niemals "Standard" für Monster, Encounter, Spieler).
- `apps/web/src/feature/combat/combatStore.ts` `importBundle`: Monster werden jetzt einzeln verarbeitet – ein fehlgeschlagenes Monster bricht den gesamten Import nicht mehr ab (Fehler werden gesammelt). Spielercharaktere und Encounters werden ausschließlich lokal (Store/localStorage via zustand persist) gespeichert, niemals auf dem Server (`saveCharacter`/`CombatApi.saveEncounter` entfernt). Einzelne Entity-Fehler landen im Store-`error`, nicht als Abbruch.
- `apps/web/src/feature/combat/components/CombatView.tsx`: Import-Alert zeigt nun zusätzlich Store-Fehler (z. B. welches Monster warum fehlgeschlagen ist) neben den Erfolgszahlen an.
- Verifikation: `vitest run` im betroffenen Bereich 29/29 grün; `tsc --noEmit` grün; gesamtes Web-Test-Suite außer den vorbestehenden `CharacterCreator`-Fehlern grün.

### Initiative-Stift: vollständige Kreatur-Bearbeitung (2026-12-22)

- `apps/web/src/feature/combat/components/CombatantCard.tsx`: Stift-Button öffnet jetzt `CombatantEditDialog` statt des Inline-Renamens; Klick auf den Namen bleibt schnelles Umbenennen. Tooltip/aria-label auf "Kreatur bearbeiten".
- `apps/web/src/feature/combat/components/CombatantEditDialog.tsx` (neu): Für Spieler öffnet es `CharacterEditDialog` (Charakterbogen) und synct den Patch per `characterSheetToCombatantPatch` zurück in den Kämpfer (Runtimestatus bleibt erhalten). Für Monster/NPCs öffnet es `AddCombatantForm` im Bearbeitungsmodus mit dem gespeicherten Monster; beim Speichern wird das Monster via `updateMonster` aktualisiert und der Kämpfer per `combatantPatchFromSource` aktualisiert. Gibt es keinen gespeicherten Bogen (ad-hoc-Kreatur), wird der Kämpfer selbst bearbeitet und als neues Monster gespeichert.
- `apps/web/src/feature/combat/utils/creatureToCombatant.ts`: `RUNTIME_COMBATANT_FIELDS` exportiert; neuer Helper `combatantPatchFromSource` erzeugt einen Patch ohne Runtimestatus (TP, Bedingungen, Initiative etc.). `withMaxHpClamp` in `CombatantEditDialog` clampt TP, wenn die neue Max-TP niedriger ist.
- `apps/web/src/feature/combat/components/AddCombatantForm.tsx`: Typ wird beim Bearbeiten erhalten (`monster.type` statt immer "npc"); Speichern wird awaited, Fehler werden angezeigt, Titel "Kreatur bearbeiten"/"Speichere…", Buttons während des Speicherns deaktiviert.
- `apps/server/src/module/api/apiRouter.ts`: `PUT /monsters/:name` löscht bei Umbenennung die alte Datei, damit kein Duplikat entsteht.
- Tests: `CombatantEditDialog.test.tsx` (4 Tests: Spieler-Sync ohne Runtime-Felder, Max-HP-Clamp, Monster-Update+Sync, unsaved Kreatur als neues Monster); `CombatantCard.test.tsx` erweitert (Stift öffnet vollständigen Dialog, Rename weiterhin über Namen); `apiRouter.test.ts` neuer Rename-Test.
- Verifikation: `pnpm --filter @repo/web exec vitest run src/feature/combat` → 17 Dateien / 92 Tests grün (8 todo); `pnpm --filter @repo/web build` grün; Server-Tests `apps/server/src` → 34 Tests grün; vollständige Web-Suite: 195 Tests grün, 2 vorbestehende `CharacterCreator`-Fehler unverändert. ESLint konnte nicht ausgeführt werden, da `@eslint/js` für die Root-Config nicht installiert ist (umgebungsbedingt, vorhanden vor der Änderung).

## Build Stability (neu)

- `package.json`: `prebuild: pnpm clean` entfernt alle `dist/`-Artefakte vor jedem Build. Das behebt `TS5055: Cannot write file ... because it would overwrite input file`, das durch stale `dist/` nach einem Pull mit geänderten Quellen auftritt (`dist` ist gitignored und bleibt lokal liegen).
- `package.json`: `build` baut Pakete in Abhängigkeitsreihenfolge (`@repo/domain` → `@repo/i18n` → `@repo/server` → `@repo/web`), statt `pnpm -r run build` (keine Garantie für Reihenfolge).
- Nach einem Pull auf einem neuen PC ist `pnpm install` erforderlich, damit die `@repo/*`-Workspace-Symlinks in `node_modules/` erzeugt werden.

## Important Decisions

| Decision | Reason | Reference |
| -------- | ------ | --------- |
| Export-Dateiname `improved-initiative.json` | User gefordert: Format von `./improved-initiative.json` | export.ts:52 |
| "Alle Daten exportieren" Button in Charakter-Menü | Exportiert alle Daten (Charaktere, Monster, Begegnungen) statt nur Charaktere | CharacterSheetList.tsx:188-197 |
| "Alle Daten exportieren" Button in Combat-Menü | Export ebenfalls im Combat-Menü verfügbar | CombatView.tsx |
| Encounter-Ordner standardmäßig eingeklappt | Weniger visuelle Unordnung, mehr Fokus auf aktive Inhalte | FolderGroups.tsx:defaultCollapsed |
| Charakter-Bild-Upload wie bei Monstern | Konsistente UX zwischen Charakteren und Monstern | BasicInfoTab.tsx, creature-api.ts, apiRouter.ts |
| Kompaktere Initiativeliste-Einträge | Mehr Kreaturen gleichzeitig sichtbar | CombatantCard.tsx, PlayerCombatantCard.tsx |
| Stift-Button = vollständige Bearbeitung, Namen-Klick = Umbenennen | Schnelles Umbenennen bleibt, vollständige Editierung ist über den Stift erreichbar | CombatantCard.tsx, CombatantEditDialog.tsx |
| Server-Rename bei `PUT /monsters/:name` | Verhindert Duplikat-Dateien beim Umbenennen eines Monsters | apiRouter.ts |
