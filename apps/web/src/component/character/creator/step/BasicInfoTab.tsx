import React, { useEffect, useId, useState } from "react";
import { Translator } from "@repo/i18n";
import { Card } from "../../../ui/Card";
import { Label } from "../../../ui/Label";
import { Button } from "../../../ui/Button";
import {
  Background,
  CharacterClass,
  CharacterClassId,
  LEVEL_XP,
  SPECIES,
  AllSpecies,
  SUBCLASS_SPELLSLOTS,
  Subclass,
  CLASS_SPELLSLOTS,
} from "@repo/domain";
import { LabeledNumberInput } from "../../../ui/LabeledNumberInput";
import { LabeledInput } from "../../../ui/LabeledInput";
import { StepProps } from "../../../../feature/character/characterCreator.types";
import { API_BASE } from "../../../../api/base";
import { CreatureApi } from "../../../../api/creature-api";
import { ImageCropDialog } from "../../../../feature/combat/components/ImageCropDialog";

export function BasicInfoTab({ character, updateField }: StepProps) {
  const [classes, setClasses] = useState<CharacterClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [backgrounds, setBackgrounds] = useState<Background[]>([]);
  const [folderOptions, setFolderOptions] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const folderListId = useId().replace(/:/g, "");

  function updateClass(classId: CharacterClassId) {
    const newClass = classes.find((cls) => classId === cls.id);
    updateField("characterClass", newClass);
    updateField("subclass", undefined);
    console.log("newClass:", newClass);
    if (newClass) {
      updateField("hitDieValue", newClass.hitDice);
      const spellSlots = CLASS_SPELLSLOTS[newClass?.id];
      updateField("spellSlots.total", spellSlots);
      console.log(spellSlots);
      console.log(character);
    }
  }

  function updateSubclass(subclass: Subclass) {
    updateField("subclass", subclass);

    const spellSlots = SUBCLASS_SPELLSLOTS[subclass.id];
    if (spellSlots) {
      updateField("spellSlots.total", spellSlots);
    }
  }

  function updateSpecies(species: AllSpecies) {
    const spec = SPECIES[species];
    updateField("species", spec);
    updateField("size", spec.size[0]);
  }

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/classes`).then((res) => res.json()),
      fetch(`${API_BASE}/api/backgrounds`).then((res) => res.json()),
    ])
      .then(([classesData, backgroundsData]) => {
        setClasses(classesData);
        setBackgrounds(backgroundsData);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    CreatureApi.listCreatures()
      .then((characters) => {
        if (cancelled) return;
        const folders = [
          ...new Set(
            characters
              .map((character) => character.folder?.trim())
              .filter((folder): folder is string => Boolean(folder)),
          ),
        ].sort((a, b) => a.localeCompare(b, "de"));
        setFolderOptions(folders);
      })
      .catch(() => {
        // Autocomplete is optional; typing a new folder still works.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setImageError(null);
    if (file) {
      const blobUrl = URL.createObjectURL(file);
      setCropSrc(blobUrl);
    }
    e.target.value = "";
  };

  const handleCropConfirm = async (blob: Blob) => {
    const file = new File([blob], "cropped.png", { type: "image/png" });
    setCropSrc(null);
    setSelectedImage(file);
    const blobUrl = URL.createObjectURL(file);
    setImagePreview(blobUrl);
    void handleUploadImage(file, blobUrl);
  };

  const handleUploadImage = async (file?: File, blobUrl?: string) => {
    const imageFile = file ?? selectedImage;
    if (!imageFile) return;
    const name = character.name.trim();
    if (!name) {
      setImageError("Bitte zuerst einen Namen eingeben");
      return;
    }
    setUploading(true);
    setImageError(null);
    try {
      const { url } = await CreatureApi.uploadCharacterImage(name, imageFile);
      updateField("imageUrl", url);
      setImagePreview(url);
      setSelectedImage(null);
    } catch (err) {
      // Upload fehlgeschlagen (z. B. Charakter existiert noch nicht auf dem Server).
      // Lokale Blob-URL als Fallback verwenden, damit das Bild trotzdem angezeigt wird.
      setImageError((err as Error).message || "Bild konnte nicht hochgeladen werden");
      if (blobUrl) {
        updateField("imageUrl", blobUrl);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    updateField("imageUrl", undefined);
    setImagePreview(null);
    setSelectedImage(null);
    setImageError(null);
  };

  const translator = new Translator("characterCreator.steps.basic_info");
  const selectedClass = classes.find(
    (cls) => cls.id == character.characterClass.id,
  );

  return (
    <>
      <h3>{translator.translate(".title")}</h3>
      <Card>
        <LabeledInput
          value={character.name}
          onChange={(e) => updateField("name", e.target.value)}
          placeholder="Name"
          className="w-40"
          label={translator.translate(".name")}
        />
        <LabeledInput
          value={character.folder ?? ""}
          onChange={(e) => updateField("folder", e.target.value)}
          placeholder="Ordner (optional)"
          className="w-40"
          label={translator.translate(".folder")}
          list={folderListId}
        />
        <datalist id={folderListId}>
          {folderOptions.map((folder) => (
            <option key={folder} value={folder} />
          ))}
        </datalist>
        <LabeledNumberInput
          label={translator.translate(".level")}
          value={character.level}
          min={1}
          max={20}
          onChange={(value) => {
            const levelValues = LEVEL_XP[(value as number) - 1];
            updateField("level", value);
            updateField("xp", levelValues.xp);
            updateField("proficiencyBonus", levelValues.proficiencyBonus);
            if ((value as number) < 3) updateField("subclass", undefined);
          }}
        />

        <LabeledNumberInput
          value={character.armorClass}
          onChange={(e) => updateField("armorClass", e)}
          label={translator.translate("character.armor_class")}
        />

        <LabeledNumberInput
          value={character.maxHitpoints}
          onChange={(e) => {
            updateField("maxHitpoints", e);
            updateField("currentHitpoints", e);
          }}
          label={translator.translate("character.hitpoints")}
        />
      </Card>

      <Card>
        <Label>{translator.translate(".species")}</Label>{" "}
        {Object.values(AllSpecies).map((species) => (
          <Button
            key={species}
            variant={character.species.id == species ? "primary" : "secondary"}
            onClick={() => updateSpecies(species)}
          >
            {translator.translate(`species.${species}.name`)}
          </Button>
        ))}
        <br />
        <Label>{translator.translate(".size")}</Label>{" "}
        {Object.values(character.species.size).map((size) => (
          <Button
            key={size}
            variant={character.size === size ? "primary" : "secondary"}
            onClick={() => updateField("size", size)}
          >
            {translator.translate(`size.${size}`)}
          </Button>
        ))}
      </Card>
      <Card>
        <Label>{translator.translate(".background")}</Label>{" "}
        {backgrounds.map((background) => (
          <Button
            key={background.id}
            variant={
              character.background.id == background.id ? "primary" : "secondary"
            }
            onClick={() => updateField("background", background)}
          >
            {translator.translate(`background.${background.id}`)}
          </Button>
        ))}
      </Card>
      <Card>
        <Label>{translator.translate(".character_class")}</Label>{" "}
        {Object.values(CharacterClassId).map((characterClassId) => (
          <Button
            key={characterClassId}
            variant={
              character.characterClass.id == characterClassId
                ? "primary"
                : "secondary"
            }
            onClick={() => updateClass(characterClassId)}
          >
            {translator.translate(`characterClass.${characterClassId}.title`)}
          </Button>
        ))}
      </Card>
      {character.level >= 3 && (
        <Card>
          <Label>{translator.translate(".subclass")}</Label>{" "}
          <Button
            variant={!character.subclass ? "primary" : "secondary"}
            onClick={() => updateField("subclass", undefined)}
          >
            {translator.translate(".none")}
          </Button>
          {loading && <div>Lade Subklassen...</div>}
          {!loading &&
            selectedClass?.subclasses?.map((sub) => (
              <Button
                key={sub.id}
                variant={
                  character.subclass?.id == sub.id ? "primary" : "secondary"
                }
                onClick={() => updateSubclass(sub)}
              >
                {translator.translate(
                  `characterClass.${selectedClass.id}.subclasses.${sub.id}.title`,
                )}
              </Button>
            ))}
        </Card>
      )}
      <Card>
        <Label>{translator.translate(".portrait")}</Label>
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <div className="w-32 h-32 shrink-0 rounded-lg border border-border bg-surface overflow-hidden flex items-center justify-center">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt={character.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-text-muted text-sm">Kein Bild</div>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-text">
                  Bilddatei
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="block w-full text-sm text-text-muted
                  file:mr-4 file:py-2 file:px-4 file:rounded file:border-0
                  file:text-sm file:font-semibold file:bg-primary file:text-white
                  hover:file:bg-primary/90"
                />
              </div>
              {selectedImage && uploading ? (
                <Button size="sm" disabled>
                  Wird hochgeladen…
                </Button>
              ) : imageError ? (
                <Button
                  size="sm"
                  onClick={() => handleUploadImage()}
                  disabled={!character.name.trim()}
                >
                  Erneut versuchen
                </Button>
              ) : imagePreview && !uploading ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleRemoveImage}
                >
                  Bild entfernen
                </Button>
              ) : null}
            </div>
          </div>
          {imageError && <p className="text-sm text-danger">{imageError}</p>}
        </div>
      </Card>

      {cropSrc && (
        <ImageCropDialog
          src={cropSrc}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropSrc(null)}
        />
      )}
    </>
  );
}
