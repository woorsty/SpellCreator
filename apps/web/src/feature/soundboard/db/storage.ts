const DB_NAME = "spellcreator-soundboard";
const DB_VERSION = 1;

const STORE_SCENES = "scenes";
const STORE_SOUNDS = "sounds";
const STORE_BLOBS = "blobs";

type StoreName = typeof STORE_SCENES | typeof STORE_SOUNDS | typeof STORE_BLOBS;

interface IDBStore {
  getAll<T>(store: StoreName): Promise<T[]>;
  get<T>(store: StoreName, id: string): Promise<T | undefined>;
  put(store: StoreName, value: unknown): Promise<void>;
  delete(store: StoreName, id: string): Promise<void>;
  clear(store: StoreName): Promise<void>;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_SCENES)) {
        db.createObjectStore(STORE_SCENES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_SOUNDS)) {
        db.createObjectStore(STORE_SOUNDS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: "id" });
      }
    };
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;
function getDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = openDB();
  }
  return dbPromise;
}

function tx(storeNames: StoreName[], mode: IDBTransactionMode = "readonly") {
  return getDB().then((db) => {
    const tx = db.transaction(storeNames, mode);
    return new Promise<IDBTransaction>((resolve, reject) => {
      tx.oncomplete = () => resolve(tx);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }).then(() => tx);
  });
}

export const store: IDBStore = {
  async getAll<T>(storeName: StoreName): Promise<T[]> {
    const db = await getDB();
    const tx = db.transaction([storeName], "readonly");
    const store = tx.objectStore(storeName);
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
  },

  async get<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([storeName], "readonly");
      const store = tx.objectStore(storeName);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result as T | undefined);
      request.onerror = () => reject(request.error);
    });
  },

  async put(storeName: StoreName, value: unknown): Promise<void> {
    const db = await getDB();
    const tx = db.transaction([storeName], "readwrite");
    const objectStore = tx.objectStore(storeName);
    return new Promise((resolve, reject) => {
      const request = objectStore.put(value);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async delete(storeName: StoreName, id: string): Promise<void> {
    const db = await getDB();
    const tx = db.transaction([storeName], "readwrite");
    const objectStore = tx.objectStore(storeName);
    return new Promise((resolve, reject) => {
      const request = objectStore.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async clear(storeName: StoreName): Promise<void> {
    const db = await getDB();
    const tx = db.transaction([storeName], "readwrite");
    const objectStore = tx.objectStore(storeName);
    return new Promise((resolve, reject) => {
      const request = objectStore.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
};

export class StorageService {
  async load() {
    const [scenes, sounds, blobs] = await Promise.all([
      this.getScenes(),
      this.getSounds(),
      this.getBlobs(),
    ]);
    return { scenes, sounds, blobs };
  }

  async getScenes() {
    const db = await getDB();
    return new Promise<any[]>((resolve, reject) => {
      const tx = db.transaction([STORE_SCENES], "readonly");
      const store = tx.objectStore(STORE_SCENES);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async putScene(scene: any): Promise<void> {
    await store.put(STORE_SCENES, scene);
  }

  async updateScene(scene: any): Promise<void> {
    await store.put(STORE_SCENES, scene);
  }

  async deleteScene(id: string): Promise<void> {
    await store.delete(STORE_SCENES, id);
  }

  async getSounds() {
    const db = await getDB();
    return new Promise<any[]>((resolve, reject) => {
      const tx = db.transaction([STORE_SOUNDS], "readonly");
      const store = tx.objectStore(STORE_SOUNDS);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async putSound(sound: any): Promise<void> {
    await store.put(STORE_SOUNDS, sound);
  }

  async updateSound(sound: any): Promise<void> {
    await store.put(STORE_SOUNDS, sound);
  }

  async deleteSound(id: string): Promise<void> {
    await store.delete(STORE_SOUNDS, id);
  }

  async getBlobs() {
    const db = await getDB();
    return new Promise<any[]>((resolve, reject) => {
      const tx = db.transaction([STORE_BLOBS], "readonly");
      const store = tx.objectStore(STORE_BLOBS);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async putBlob(entry: any): Promise<void> {
    await store.put(STORE_BLOBS, entry);
  }

  async deleteBlob(id: string): Promise<void> {
    await store.delete(STORE_BLOBS, id);
  }

  async importSound(sound: any, arrayBuffer: ArrayBuffer): Promise<void> {
    await Promise.all([
      this.putSound(sound),
      this.putBlob({ id: sound.id, buffer: arrayBuffer, mimeType: sound.mimeType }),
    ]);
  }

  async exportAll() {
    const [scenes, sounds, blobs] = await Promise.all([
      this.getScenes(),
      this.getSounds(),
      this.getBlobs(),
    ]);
    return { scenes, sounds, blobs };
  }

  async importAll(data: { scenes: any[]; sounds: any[]; blobs: any[] }) {
    await Promise.all([
      this.clearScenes(),
      this.clearSounds(),
      this.clearBlobs(),
    ]);
    await Promise.all([
      ...data.scenes.map((s) => this.putScene(s)),
      ...data.sounds.map((s) => this.putSound(s)),
      ...data.blobs.map((b) => this.putBlob(b)),
    ]);
  }

  async clearScenes(): Promise<void> {
    await store.clear(STORE_SCENES);
  }

  async clearSounds(): Promise<void> {
    await store.clear(STORE_SOUNDS);
  }

  async clearBlobs(): Promise<void> {
    await store.clear(STORE_BLOBS);
  }

  async createScene(name: string, color: string, category?: string) {
    const scene = {
      id: crypto.randomUUID(),
      name,
      color,
      soundIds: [],
      mode: "off" as const,
      category,
      oneShotCategories: [],
      createdAt: Date.now(),
    };
    await this.putScene(scene);
    return scene;
  }
}