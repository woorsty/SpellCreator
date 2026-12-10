import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { CharacterService } from "./character-service";

function makeCharacter(name: string) {
  const character = CharacterService.getEmptyCharacter();
  character.name = name;
  return character;
}

describe("CharacterService.saveCharacter", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true }),
    }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should_post_to_base_url_with_encoded_character_name_when_base_url_given", async () => {
    const character = makeCharacter("Em'zie #1");

    await CharacterService.saveCharacter(
      character,
      "https://api.example.org",
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/api/characters/Em'zie%20%231",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("should_post_to_relative_url_when_no_base_url_given", async () => {
    const character = makeCharacter("Aria");

    await CharacterService.saveCharacter(character);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/characters/Aria",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("should_throw_error_when_server_responds_with_error", async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    const character = makeCharacter("Aria");

    await expect(
      CharacterService.saveCharacter(character, "https://api.example.org"),
    ).rejects.toThrow("Fehler beim Speichern");
  });
});
