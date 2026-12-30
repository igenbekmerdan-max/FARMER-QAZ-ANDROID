import assert from "node:assert/strict";
import { ANIMAL_SPECIES, validateAnimal, normalizeAnimal, createOutboxOperation } from "../public/core/domain.mjs";

const valid = { earTag: "KZ-001", species: "cattle", breed: "Әулиекөл", sex: "female", weightKg: 320 };
assert.deepEqual(validateAnimal(valid), []);
const animal = normalizeAnimal(valid, "2026-12-30T10:00:00.000Z");
assert.equal(animal.earTag, "KZ-001");
assert.equal(animal.species, "cattle");
assert.equal(animal.weightKg, 320);
assert.equal(animal.syncStatus, "local");
assert.ok(animal.id.startsWith("animal_"));
assert.equal(ANIMAL_SPECIES.length, 8);

assert.ok(validateAnimal({ ...valid, earTag: "" }).some(value => value.toLocaleLowerCase().includes("сырға")));
assert.ok(validateAnimal({ ...valid, species: "dragon" }).some(value => value.includes("түрін")));
assert.ok(validateAnimal({ ...valid, weightKg: -4 }).some(value => value.includes("Салмақ")));
assert.throws(() => normalizeAnimal({ ...valid, weightKg: 0 }), { code: "INVALID_ANIMAL" });

const operation = createOutboxOperation("animals", "upsert", animal, 123);
assert.equal(operation.entity, "animals");
assert.equal(operation.action, "upsert");
assert.equal(operation.recordId, animal.id);
assert.equal(operation.status, "pending");
assert.equal(operation.createdAt, 123);
assert.throws(() => createOutboxOperation("users", "upsert", animal));
assert.throws(() => createOutboxOperation("animals", "truncate", animal));

console.log("FARMER QAZ offline-core: 12 checks passed.");
