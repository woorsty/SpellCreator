import { CharacterSheet } from "@repo/domain";
import { Translator } from "@repo/i18n";
import React, { useEffect, useState } from "react";
import { Card } from "../../ui/Card";
import { A } from "../../ui/A";
import { Button } from "../../ui/Button";
import { CreatureApi } from "../../../api/creature-api";
import { FolderGroups } from "../../../feature/combat/components/FolderGroups";

const translator = new Translator();

function translateOrFallback(key: string, fallback: string): string {
  const translated = translator.translate(key);
  return translated === key || translated.includes(" returns ")
    ? fallback
    : translated;
}

function signed(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

function classLabel(character: CharacterSheet): string | undefined {
  const classId = character.characterClass?.id;
  if (!classId) return undefined;
  const title = translateOrFallback(`characterClass.${classId}.title`, classId);
  const subclassId = character.subclass?.id;
  if (!subclassId) return title;
  const subclassTitle = translateOrFallback(
    `characterClass.${classId}.subclasses.${subclassId}.title`,
    subclassId,
  );
  return `${title} (${subclassTitle})`;
}

function speciesLabel(character: CharacterSheet): string | undefined {
  const speciesId = character.species?.id;
  if (!speciesId) return undefined;
  return translateOrFallback(`species.${speciesId}.name`, speciesId);
}

function backgroundLabel(character: CharacterSheet): string | undefined {
  const backgroundId = character.background?.id;
  if (!backgroundId) return undefined;
  return translateOrFallback(`background.${backgroundId}`, backgroundId);
}

function alignmentLabel(character: CharacterSheet): string | undefined {
  if (!character.alignment) return undefined;
  return translateOrFallback(`alignment.${character.alignment}`, character.alignment);
}

function summaryLine(character: CharacterSheet): string | undefined {
  const parts = [speciesLabel(character), classLabel(character), backgroundLabel(character)].filter(
    Boolean,
  );
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

function statsLine(character: CharacterSheet): string | undefined {
  const parts: string[] = [];
  if (character.level != null) parts.push(`Stufe ${character.level}`);
  if (character.currentHitpoints != null && character.maxHitpoints != null) {
    const temp =
      character.temporaryHitpoints != null && character.temporaryHitpoints > 0
        ? ` (+${character.temporaryHitpoints} temporär)`
        : "";
    parts.push(`TP ${character.currentHitpoints}/${character.maxHitpoints}${temp}`);
  }
  if (character.armorClass != null) parts.push(`RK ${character.armorClass}`);
  if (character.initiative != null) {
    parts.push(`Initiative ${signed(character.initiative)}`);
  }
  if (character.xp != null) parts.push(`EP ${character.xp}`);
  const alignment = alignmentLabel(character);
  if (alignment) parts.push(alignment);
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

export function CharacterSheetList() {
  const [characterData, setCharacterData] = useState<CharacterSheet[]>([]);
  const [deletingName, setDeletingName] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    CreatureApi.listCreatures().then((characters) => {
      setCharacterData(characters);
    });
  }, []);

  const handleDeleteCharacter = async (character: CharacterSheet) => {
    if (!window.confirm(`Charakter "${character.name}" wirklich löschen?`)) {
      return;
    }
    setDeletingName(character.name);
    setDeleteError(null);
    try {
      await CreatureApi.deleteCharacter(character.name);
      setCharacterData((previous) =>
        previous.filter((entry) => entry.name !== character.name),
      );
    } catch {
      setDeleteError(
        `Charakter "${character.name}" konnte nicht gelöscht werden.`,
      );
    } finally {
      setDeletingName(null);
    }
  };

  const renderCharacter = (character: CharacterSheet) => {
    const summary = summaryLine(character);
    const stats = statsLine(character);
    return (
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <A href={`show/${character.name}`}>{character.name}</A>
            {summary && <div className="text-sm text-text-muted">{summary}</div>}
            {stats && <div className="text-sm text-text-muted">{stats}</div>}
          </div>
          <Button
            variant="danger"
            size="sm"
            className="shrink-0"
            aria-label={`Charakter ${character.name} löschen`}
            disabled={deletingName === character.name}
            onClick={() => handleDeleteCharacter(character)}
          >
            Löschen
          </Button>
        </div>
      </Card>
    );
  };

  return (
    <>
      {deleteError && <p role="alert">{deleteError}</p>}
      <FolderGroups
        items={characterData}
        getFolder={(character) => character.folder}
        getId={(character) => character.name}
        renderItem={renderCharacter}
      />
    </>
  );
}
