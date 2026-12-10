import React, { useEffect, useReducer, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Translator } from "@repo/i18n";
import { CharacterService, CharacterSheet } from "@repo/domain";
import "./CharacterSheetView.css";
import { BasicInfoCard } from "./card/BasicInfoCard";
import { LevelCard } from "./card/LevelCard";
import { HitPointCard } from "./card/HitPointCard";
import { DeathSavesCard } from "./card/DeathSavesCard";
import { AttributesCard } from "./card/AttributesCard";
import { characterReducer } from "./CharacterShow.reducer";
import { ListCard } from "../../ui/ListCard";
import { TrainingCard } from "./card/TrainingCard";
import { BaseStatsCard } from "./card/BaseStatsCard";
import { SpellSlotsCard } from "./card/SpellSlotsCard";
import { CoinsCard } from "./card/CoinsCard";
import { SpellsCard } from "./card/SpellsCard";
import { Textarea } from "../../ui/Textarea";
import { FeatureList } from "./ui/FeatureList";
import { Card } from "../../ui/Card";
import { Button } from "../../ui/Button";
import { CharacterEditDialog } from "../../../feature/combat/components/CharacterEditDialog";
import { CreatureApi } from "../../../api/creature-api";
import { API_BASE } from "../../../api/base";

const initialState = {
  character: undefined,
};

export const CharacterSheetView: React.FC = () => {
  const [state, dispatch] = useReducer(characterReducer, initialState);
  const [isEditing, setIsEditing] = useState(false);
  const params = useParams();
  const navigate = useNavigate();

  const character = state.character;
  useEffect(() => {
    if (!character) return;

    const timeout = setTimeout(() => {
      CharacterService.saveCharacter(character, API_BASE);
    }, 300);

    return () => clearTimeout(timeout);
  }, [character]);

  const updateCharacter = (
    field: keyof CharacterSheet | string,
    value: any,
  ) => {
    dispatch({
      type: "UPDATE_FIELD",
      field: field as keyof CharacterSheet,
      value,
    });
  };

  const handleCharacterSaved = async (savedCharacter: CharacterSheet) => {
    const previousName = character?.name;
    dispatch({ type: "INIT_CHARACTER", character: savedCharacter });
    if (previousName && savedCharacter.name !== previousName) {
      // Character was renamed while editing: remove the old file so the
      // character does not appear twice in the list.
      try {
        await CreatureApi.deleteCharacter(previousName);
      } catch {
        // Saving under the new name already succeeded; a leftover old
        // file can be removed manually from the character list.
      }
      navigate(`/character/show/${encodeURIComponent(savedCharacter.name)}`);
    }
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/characters/${params.name}`)
      .then((res) => res.json())
      .then((characterData) => {
        dispatch({
          type: "INIT_CHARACTER",
          character: characterData,
        });
      });
  }, [params.name]);

  const translator = new Translator("characterShow");
  const t = translator.translate;

  const sign = (n: number) => (n >= 0 ? `+${n}` : n);

  if (!character) {
    return <p>Keiner da</p>;
  }

  return (
    <div className="sheet">
      <div className="flex justify-end mb-2">
        <Button type="button" variant="primary" onClick={() => setIsEditing(true)}>
          Charakter bearbeiten
        </Button>
      </div>
      {isEditing && (
        <CharacterEditDialog
          character={character}
          onClose={() => setIsEditing(false)}
          onSaved={handleCharacterSaved}
        />
      )}
      <div className="top">
        <div className="grid-2">
          <BasicInfoCard
            character={character}
            updateCharacter={updateCharacter}
          />

          <LevelCard character={character} updateCharacter={updateCharacter} />
        </div>

        <div className="quickbox">
          <div className="card">
            <div className="label">Rüstungsklasse</div>
            <div className="value">{character.armorClass}</div>
          </div>
        </div>

        <HitPointCard character={character} updateCharacter={updateCharacter} />

        <DeathSavesCard
          character={character}
          updateCharacter={updateCharacter}
        />
      </div>

      <div className="firstpage">
        <div className="left">
          <AttributesCard
            character={character}
            updateCharacter={updateCharacter}
          />
          <TrainingCard
            character={character}
            updateCharacter={updateCharacter}
          />
        </div>
        <BaseStatsCard
          character={character}
          updateCharacter={updateCharacter}
        />
      </div>

      <div className="page-two">
        <div className="page-two-full">
          <div className="page-two-top">
            <div className="card">
              <h2 className="section-title">Zauberwirken</h2>
              <div className="quickstats">
                <QuickStat
                  label="Attribut"
                  value={t(
                    `character.attribute.${character.characterClass.castingAttribute || character.subclass?.castingAttribute || "none"}`,
                  )}
                />
                <QuickStat
                  label="Mod"
                  value={sign(character.spellAttackBonus)}
                />
                <QuickStat label="SG" value={character.spellSaveDC} />
                <QuickStat
                  label="Angriff"
                  value={sign(character.spellAttackBonus)}
                />
              </div>
            </div>
            <SpellSlotsCard
              character={character}
              updateCharacter={updateCharacter}
            />
          </div>
        </div>
        <div className="page-two-left">
          <SpellsCard character={character} updateCharacter={updateCharacter} />

          <FeatureList
            updateCharacter={updateCharacter}
            character={character}
            items={character.equipment.map((equipment, i) => {
              return {
                ...equipment,
                index: i,
                editPath: `equipment`,
              };
            })}
            title={translator.translate(".card.equipment.title")}
            editable={true}
          />
        </div>

        <div className="page-two-right">
          <TextCard title="Aussehen" text={character.appearance} />
          <TextCard title="Hintergrundgeschichte" text={character.story} />
          <div className="card">
            <h2 className="section-title">Gesinnung</h2>
            <div>{t(`alignment.${character.alignment}`)}</div>
          </div>
          <Card>
            <h2 className="section-title">
              {translator.translate(".languages")}
            </h2>
            <p>
              {character.languages.map((l) => t(`language.${l}`)).join(", ")}
            </p>
          </Card>
          <ListCard
            title="Eingestimmte magische Gegenstände"
            items={Object.values(character.attunedMagicItems).map(
              (magicItem) => {
                return { name: magicItem };
              },
            )}
          />

          <CoinsCard character={character} updateCharacter={updateCharacter} />
        </div>
      </div>
      <Card>
        <h3>{translator.translate(".notes")}</h3>
        <Textarea
          className="w-full h-100"
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => updateCharacter("notes", e.target.value)}
          value={character.notes}
        />
      </Card>
    </div>
  );
};

const QuickStat = ({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) => (
  <div className="quickbox">
    <div className="label">{label}</div>
    <div className="value">{value}</div>
  </div>
);
const TextCard = ({ title, text }: { title: string; text: string }) => (
  <div className="card">
    <h2 className="section-title">{title}</h2>
    <div>{text}</div>
  </div>
);
