import React, { useState, useRef } from "react";
import type { Combatant } from "@repo/domain";
import { HPBar } from "../components/HPBar";
import { Badge } from "../../../component/ui/Badge";
import { Button } from "../../../component/ui/Button";
import { getHpStatus } from "../utils/hpStatus";
import { ImageCropDialog } from "../components/ImageCropDialog";
import { useCombatStore } from "../combatStore";
import { CreatureApi } from "../../../api/creature-api";

type PlayerCombatantCardProps = {
  combatant: Combatant;
  isActive: boolean;
  isDead: boolean;
};

export function PlayerCombatantCard({
  combatant,
  isActive,
  isDead,
}: PlayerCombatantCardProps) {
  const status = getHpStatus(combatant);
  const { updateCombatant, updateCharacter } = useCombatStore();
  const imageUrl = combatant.portraitUrl || combatant.imageUrl;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);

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
    const name = combatant.name.trim();
    if (!name) return;
    setUploading(true);
    setImageError(null);
    try {
      const { url } = await CreatureApi.uploadCharacterImage(name, imageFile);
      await updateCombatant(combatant.id, { imageUrl: url });
      await updateCharacter(name, { imageUrl: url });
      setImagePreview(url);
      setSelectedImage(null);
    } catch (err) {
      setImageError((err as Error).message || "Bild konnte nicht hochgeladen werden");
      if (blobUrl) {
        await updateCombatant(combatant.id, { imageUrl: blobUrl });
        await updateCharacter(name, { imageUrl: blobUrl });
        setImagePreview(blobUrl);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    await updateCombatant(combatant.id, { imageUrl: undefined });
    await updateCharacter(combatant.name, { imageUrl: undefined });
    setImagePreview(null);
    setSelectedImage(null);
    setImageError(null);
    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
  };

  const handleOpenUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div
      className={`rounded-xl border p-2.5 flex items-center gap-2.5 transition-all duration-300 ${
        isActive
          ? "bg-surface-2 border-primary ring-1 ring-primary shadow-[0_0_20px_rgba(139,92,246,0.25)] animate-glow"
          : "bg-surface border-border"
      } ${isDead ? "border-danger/50" : ""}`}
    >
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center font-serif font-bold text-lg border ${
          isActive
            ? "bg-primary text-white border-primary"
            : "bg-surface-2 text-text-muted border-border"
        }`}
      >
        {combatant.initiative}
      </div>

      <div
        className="relative w-9 h-9 shrink-0"
        onClick={handleOpenUpload}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpenUpload();
          }
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={combatant.name}
            className="w-full h-full rounded-lg object-cover border border-border"
          />
        ) : (
          <div className="w-full h-full rounded-lg flex items-center justify-center border border-border border-dashed text-text-muted text-[10px]">
            +
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          className="hidden"
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <h3
            className={`text-sm font-serif font-semibold truncate ${
              isActive ? "text-primary" : "text-text"
            }`}
          >
            {combatant.name}
          </h3>
          <Badge
            variant={
              combatant.type === "player"
                ? "primary"
                : combatant.type === "monster"
                  ? "danger"
                  : "default"
            }
          >
            {combatant.type === "player"
              ? "Spieler"
              : combatant.type === "monster"
                ? "Monster"
                : "NSC"}
          </Badge>
        </div>

        <div className="flex items-center gap-3 text-xs text-text-muted mb-1">
          {combatant.initiativeRoll !== undefined && (
            <span className="flex items-center gap-1">
              <span className="text-[10px]">🎯</span> W20 {combatant.initiativeRoll}
            </span>
          )}
        </div>

        <HPBar
          hp={combatant.hp}
          maxHp={combatant.maxHp}
          tempHp={combatant.tempHp}
        />
        <div className="flex items-baseline gap-2 mt-0.5">
          <span className={`text-sm font-medium ${status.color}`}>
            {status.label}
          </span>
          {combatant.tempHp > 0 && (
            <span className="text-xs text-primary">
              +{combatant.tempHp} temporär
            </span>
          )}
          {isDead && <span className="text-xs text-danger">💀 TOT</span>}
        </div>

        {(combatant.conditions ?? []).filter((c) => !c.hidden).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {combatant.conditions
              .filter((c) => !c.hidden)
              .map((c) => (
              <span
                key={c.id}
                className="text-xs px-2 py-0.5 rounded bg-surface-2 text-text-muted"
              >
                {c.name}
                {c.rounds !== undefined ? ` (${c.rounds} Runden)` : ""}
              </span>
            ))}
          </div>
        )}
      </div>

      {imageUrl && !uploading && !imageError && (
        <Button
          size="sm"
          variant="secondary"
          onClick={handleRemoveImage}
          className="shrink-0"
        >
          Entfernen
        </Button>
      )}

      {cropSrc && (
        <ImageCropDialog
          src={cropSrc}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropSrc(null)}
        />
      )}

      {selectedImage && uploading ? (
        <Button size="sm" disabled className="shrink-0">
          Wird hochgeladen…
        </Button>
      ) : imageError ? (
        <Button
          size="sm"
          onClick={() => handleUploadImage()}
          disabled={!combatant.name.trim()}
          className="shrink-0"
        >
          Erneut versuchen
        </Button>
      ) : null}
    </div>
  );
}
