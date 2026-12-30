/** FARMER QAZ shared domain rules. */
export const ANIMAL_SPECIES = Object.freeze(["cattle", "sheep", "goat", "horse", "camel", "poultry", "pig", "other"]);
export const ANIMAL_SEXES = Object.freeze(["female", "male", "unknown"]);

export function createId(prefix = "fq") {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ? `${prefix}_${uuid}` : `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function validateAnimal(input) {
  const errors = [];
  if (!input || typeof input !== "object") return ["Жануар деректері дұрыс емес."];
  if (!ANIMAL_SPECIES.includes(input.species)) errors.push("Мал түрін таңдаңыз.");
  if (!String(input.earTag ?? "").trim()) errors.push("Сырға нөмірін енгізіңіз.");
  if (input.weightKg !== undefined && input.weightKg !== null && (!Number.isFinite(Number(input.weightKg)) || Number(input.weightKg) <= 0)) errors.push("Салмақ 0-ден үлкен сан болуы керек.");
  if (input.sex && !ANIMAL_SEXES.includes(input.sex)) errors.push("Жыныс мәні дұрыс емес.");
  return errors;
}

export function normalizeAnimal(input, now = new Date().toISOString()) {
  const errors = validateAnimal(input);
  if (errors.length) { const error = new Error(errors.join(" ")); error.code = "INVALID_ANIMAL"; error.details = errors; throw error; }
  return {
    id: input.id || createId("animal"), earTag: String(input.earTag).trim(), species: input.species,
    breed: String(input.breed ?? "").trim(), sex: input.sex || "unknown", color: String(input.color ?? "").trim(),
    birthDate: input.birthDate || null, weightKg: input.weightKg === "" || input.weightKg == null ? null : Number(input.weightKg),
    groupName: String(input.groupName ?? "").trim(), ownerName: String(input.ownerName ?? "").trim(),
    notes: String(input.notes ?? "").trim(), photoIds: Array.isArray(input.photoIds) ? [...input.photoIds] : [],
    createdAt: input.createdAt || now, updatedAt: now, syncStatus: "local"
  };
}

export function createOutboxOperation(entity, action, record, now = Date.now()) {
  if (!["animals", "vet_records", "tasks", "equipment"].includes(entity)) throw new Error("Белгісіз деректер модулі: " + entity);
  if (!["upsert", "delete"].includes(action)) throw new Error("Белгісіз әрекет: " + action);
  const payload = action === "delete" ? null : (typeof structuredClone === "function" ? structuredClone(record) : JSON.parse(JSON.stringify(record)));
  return { opId: createId("op"), entity, action, recordId: record.id, payload, createdAt: now, attempts: 0, nextAttemptAt: now, status: "pending" };
}
