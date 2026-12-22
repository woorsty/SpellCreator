import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
} from "vitest";
import express from "express";
import supertest from "supertest";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";

const IMPORTED_FIXTURE = "Testimported.json";
const originalCwd = process.cwd();

// Die API-Router lösen ihre Datenpfade beim Import aus process.cwd(). Damit die
// Tests niemals die echten Benutzerdaten (custom/, images/, default/) anfassen,
// wird vor dem Import in ein temporäres Verzeichnis gewechselt.
let apiRouter: (typeof import("./apiRouter"))["default"];
let tmpDir: string;
let CUSTOM_DIR: string;
let IMAGES_DIR: string;
let DEFAULT_DIR: string;
let CHARACTERS_DIR: string;

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", apiRouter);
  return app;
}

async function cleanupDirs() {
  for (const dir of [CUSTOM_DIR, IMAGES_DIR, DEFAULT_DIR, CHARACTERS_DIR]) {
    await fs.rm(dir, { recursive: true, force: true });
    await fs.mkdir(dir, { recursive: true });
  }
}

async function createCustomMonster(
  app: ReturnType<typeof createApp>,
  name: string,
) {
  const agent = supertest(app);
  await agent
    .post("/api/monsters")
    .send({ name, type: "npc", hp: 10, maxHp: 10, armorClass: 10 })
    .expect(201);
}

describe("Monster image upload API", () => {
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "apirouter-test-"));
    process.chdir(tmpDir);
    CUSTOM_DIR = path.join(tmpDir, "data/monsters/custom");
    IMAGES_DIR = path.join(tmpDir, "data/monsters/images");
    DEFAULT_DIR = path.join(tmpDir, "data/monsters/default");
    CHARACTERS_DIR = path.join(tmpDir, "data/characters");
    apiRouter = (await import("./apiRouter")).default;
  });

  afterAll(async () => {
    process.chdir(originalCwd);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await cleanupDirs();
    app = createApp();
  });

  afterEach(async () => {
    await cleanupDirs();
  });

  it("should upload an image for a custom monster and return a URL", async () => {
    const name = "Testgoblin";
    await createCustomMonster(app, name);

    const imageBuffer = Buffer.from("fake-png-data");
    const response = await supertest(app)
      .post(`/api/monsters/${name}/image`)
      .attach("image", imageBuffer, "test.png")
      .expect(200);

    expect(response.body.ok).toBe(true);
    expect(response.body.url).toContain("/monster-images/");
    expect(response.body.url).toContain(name);

    const files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);
    expect(files[0]).toMatch(/^Testgoblin-[0-9a-f-]+\.png$/);
  });

  it("should upload an image and return a URL even for a not-yet-saved monster", async () => {
    const imageBuffer = Buffer.from("fake-png-data");
    const response = await supertest(app)
      .post("/api/monsters/NotSavedYet/image")
      .attach("image", imageBuffer, "test.png")
      .expect(200);

    expect(response.body.ok).toBe(true);
    expect(response.body.url).toContain("/monster-images/");

    const files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);
  });

  it("should return 403 for an imported monster", async () => {
    await fs.mkdir(DEFAULT_DIR, { recursive: true });
    await fs.writeFile(
      path.join(DEFAULT_DIR, IMPORTED_FIXTURE),
      JSON.stringify({ name: "Testimported", type: "npc", hp: 10 }),
    );

    const imageBuffer = Buffer.from("fake-png-data");
    await supertest(app)
      .post("/api/monsters/Testimported/image")
      .attach("image", imageBuffer, "test.png")
      .expect(403);
  });

  it("should return 400 when no file is attached", async () => {
    const name = "Testgoblin";
    await createCustomMonster(app, name);
    await supertest(app)
      .post(`/api/monsters/${name}/image`)
      .expect(400);
  });

  it("should delete the image when the monster is deleted", async () => {
    const name = "Testgoblin";
    await createCustomMonster(app, name);

    const imageBuffer = Buffer.from("fake-png-data");
    await supertest(app)
      .post(`/api/monsters/${name}/image`)
      .attach("image", imageBuffer, "test.png")
      .expect(200);

    let files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);

    await supertest(app).delete(`/api/monsters/${name}`).expect(200);

    files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(0);

    const customFiles = await fs.readdir(CUSTOM_DIR);
    expect(customFiles.length).toBe(0);
  });

  it("should delete the old image when replacing via PUT", async () => {
    const name = "Testgoblin";
    await createCustomMonster(app, name);

    const imageBuffer1 = Buffer.from("fake-png-data-1");
    const res1 = await supertest(app)
      .post(`/api/monsters/${name}/image`)
      .attach("image", imageBuffer1, "test1.png")
      .expect(200);

    let files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);

    const imageBuffer2 = Buffer.from("fake-png-data-2");
    await supertest(app)
      .put(`/api/monsters/${name}`)
      .send({ name, type: "npc", hp: 10, maxHp: 10, armorClass: 10, imageUrl: res1.body.url })
      .expect(200);

    // Same image URL, should not delete
    files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);

    const imageBuffer3 = Buffer.from("fake-png-data-3");
    const res3 = await supertest(app)
      .post(`/api/monsters/${name}/image`)
      .attach("image", imageBuffer3, "test3.png")
      .expect(200);

    // Upload ersetzt altes Bild, also nur noch eine Datei
    files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);

    // Update mit neuer imageUrl - nichts mehr zu löschen (gleich wie hochgeladen)
    await supertest(app)
      .put(`/api/monsters/${name}`)
      .send({ name, type: "npc", hp: 10, maxHp: 10, armorClass: 10, imageUrl: res3.body.url })
      .expect(200);

    files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);
    expect(files[0]).not.toContain("test1");
  });

  it("should rename a monster when the name changes via PUT", async () => {
    const oldName = "Testgoblin";
    const newName = "Testgoblin-elite";
    await createCustomMonster(app, oldName);

    await supertest(app)
      .put(`/api/monsters/${oldName}`)
      .send({ name: newName, type: "npc", hp: 20, maxHp: 20, armorClass: 16 })
      .expect(200);

    const customFiles = await fs.readdir(CUSTOM_DIR);
    expect(customFiles).toEqual([`${newName}.json`]);

    const updated = JSON.parse(
      await fs.readFile(path.join(CUSTOM_DIR, `${newName}.json`), "utf-8"),
    );
    expect(updated.name).toBe(newName);
    expect(updated.maxHp).toBe(20);
  });

  it("should delete image via DELETE /image endpoint", async () => {
    const name = "Testgoblin";
    await createCustomMonster(app, name);

    const imageBuffer = Buffer.from("fake-png-data");
    await supertest(app)
      .post(`/api/monsters/${name}/image`)
      .attach("image", imageBuffer, "test.png")
      .expect(200);

    let files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(1);

    await supertest(app).delete(`/api/monsters/${name}/image`).expect(200);

    files = await fs.readdir(IMAGES_DIR);
    expect(files.length).toBe(0);
  });

  it("should reject non-image file types", async () => {
    const name = "Testgoblin";
    await createCustomMonster(app, name);

    const textBuffer = Buffer.from("not an image");
    await supertest(app)
      .post(`/api/monsters/${name}/image`)
      .attach("image", textBuffer, "test.txt")
      .expect(400);
  });
  it("should_delete_character_file_when_name_exists", async () => {
    await fs.mkdir(CHARACTERS_DIR, { recursive: true });
    await fs.writeFile(
      path.join(CHARACTERS_DIR, "Aria.json"),
      JSON.stringify({ name: "Aria" }),
    );

    const response = await supertest(app)
      .delete("/api/characters/Aria")
      .expect(200);

    expect(response.body.ok).toBe(true);
    const files = await fs.readdir(CHARACTERS_DIR);
    expect(files).toEqual([]);
  });

  it("should_return_404_when_character_does_not_exist", async () => {
    const response = await supertest(app)
      .delete("/api/characters/Unbekannt")
      .expect(404);

    expect(response.body.error).toBe("Charakter nicht gefunden");
  });

  it("should_not_delete_files_outside_characters_dir_via_path_traversal", async () => {
    const secretPath = path.join(tmpDir, "data/secret.json");
    await fs.mkdir(path.dirname(secretPath), { recursive: true });
    await fs.writeFile(secretPath, JSON.stringify({ secret: true }));

    await supertest(app)
      .delete("/api/characters/..%2Fsecret")
      .expect(400);

    await expect(fs.readFile(secretPath, "utf-8")).resolves.toContain("secret");
  });

  it("should_create_characters_directory_and_save_character_when_posting", async () => {
    await fs.rm(CHARACTERS_DIR, { recursive: true, force: true });

    const response = await supertest(app)
      .post("/api/characters/Aria")
      .send({ name: "Aria", level: 3 })
      .expect(200);

    expect(response.body.ok).toBe(true);
    const saved = JSON.parse(
      await fs.readFile(path.join(CHARACTERS_DIR, "Aria.json"), "utf-8"),
    );
    expect(saved).toEqual({ name: "Aria", level: 3 });
  });

  it("should_reject_path_traversal_name_when_posting_character", async () => {
    await supertest(app)
      .post("/api/characters/..%2Fpost-secret")
      .send({ name: "post-secret" })
      .expect(400);

    await expect(
      fs.access(path.join(tmpDir, "data/post-secret.json")),
    ).rejects.toThrow();
  });
});
