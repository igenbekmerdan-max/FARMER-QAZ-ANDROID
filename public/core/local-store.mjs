/**
 * FARMER QAZ offline-first IndexedDB repository.
 * Local records do not require an account or internet connection.
 */
import { createOutboxOperation, normalizeAnimal } from "./domain.mjs";

const DB_NAME = "farmer-qaz-core";
const DB_VERSION = 1;
const STORES = ["animals", "vet_records", "tasks", "equipment", "outbox", "meta"];

export class FarmerQazLocalStore {
  constructor(options = {}) {
    this.indexedDB = options.indexedDB || globalThis.indexedDB;
    this.name = options.name || DB_NAME;
    this.dbPromise = null;
    if (!this.indexedDB) throw new Error("Бұл орта IndexedDB қолдамайды.");
  }

  open() {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const request = this.indexedDB.open(this.name, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: name === "outbox" ? "opId" : "id" });
          }
        }
        const animals = request.transaction.objectStore("animals");
        if (!animals.indexNames.contains("earTag")) animals.createIndex("earTag", "earTag", { unique: false });
        if (!animals.indexNames.contains("species")) animals.createIndex("species", "species", { unique: false });
        const outbox = request.transaction.objectStore("outbox");
        if (!outbox.indexNames.contains("nextAttemptAt")) outbox.createIndex("nextAttemptAt", "nextAttemptAt", { unique: false });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Деректер базасын ашу мүмкін болмады."));
      request.onblocked = () => reject(new Error("База жаңартуы бұғатталды. Басқа FARMER QAZ терезелерін жабыңыз."));
    }).catch(error => { this.dbPromise = null; throw error; });
    return this.dbPromise;
  }

  async request(storeName, mode, action) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let request;
      try { request = action(tx.objectStore(storeName)); }
      catch (error) { reject(error); return; }
      tx.oncomplete = () => resolve(request ? request.result : null);
      tx.onerror = () => reject(tx.error || (request && request.error) || new Error("Дерек сақтау қатесі."));
      tx.onabort = () => reject(tx.error || new Error("Транзакция тоқтатылды."));
    });
  }

  async saveAnimalMutation(animal, action) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(["animals", "outbox"], "readwrite");
      const animals = tx.objectStore("animals");
      const outbox = tx.objectStore("outbox");
      if (action === "delete") animals.delete(animal.id);
      else animals.put(animal);
      outbox.add(createOutboxOperation("animals", action, animal));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Мал мен синхрондау кезегін бірге сақтау мүмкін болмады."));
      tx.onabort = () => reject(tx.error || new Error("Мал сақтау транзакциясы тоқтатылды."));
    });
  }

  async addAnimal(input) {
    const animal = normalizeAnimal(input);
    await this.saveAnimalMutation(animal, "upsert");
    return animal;
  }

  async getAnimal(id) {
    return this.request("animals", "readonly", store => store.get(id));
  }

  async updateAnimal(id, changes) {
    const current = await this.getAnimal(id);
    if (!current) throw new Error("Мал табылмады.");
    const updated = normalizeAnimal({ ...current, ...changes, id, createdAt: current.createdAt });
    await this.saveAnimalMutation(updated, "upsert");
    return updated;
  }

  async listAnimals(options = {}) {
    const rows = await this.request("animals", "readonly", store => store.getAll());
    const query = String(options.query || "").trim().toLocaleLowerCase();
    const species = options.species || "all";
    return (rows || [])
      .filter(row => species === "all" || row.species === species)
      .filter(row => !query || [row.earTag, row.breed, row.color, row.groupName, row.ownerName]
        .some(value => String(value || "").toLocaleLowerCase().includes(query)))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }

  async deleteAnimal(id) {
    const current = await this.getAnimal(id);
    if (!current) return false;
    await this.saveAnimalMutation({ id }, "delete");
    return true;
  }

  async listPendingOperations() {
    const rows = await this.request("outbox", "readonly", store => store.getAll());
    return (rows || []).filter(row => row.status === "pending").sort((a, b) => a.createdAt - b.createdAt);
  }

  async markOperationDone(opId) {
    return this.request("outbox", "readwrite", store => store.delete(opId));
  }

  async close() {
    if (!this.dbPromise) return;
    const db = await this.dbPromise;
    db.close();
    this.dbPromise = null;
  }
}

export const localStore = new FarmerQazLocalStore();
