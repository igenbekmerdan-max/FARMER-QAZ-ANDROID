// FARMER QAZ — Supabase migration contract tests
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const client = fs.readFileSync(path.join(root, "public/supabase-client.js"), "utf8");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, status: "PASS" }); }
  catch (error) { results.push({ name, status: "FAIL", error: error.message }); }
}

test("Supabase client uses the official JS client and persists sessions", () => {
  assert.match(client, /@supabase\/supabase-js/);
  assert.match(client, /persistSession:\s*true/);
  assert.match(client, /autoRefreshToken:\s*true/);
  assert.doesNotMatch(client, /service_role|sb_secret_/i);
});

test("Email/password signup, signin and signout are implemented", () => {
  assert.match(client, /supabase\.auth\.signUp/);
  assert.match(client, /supabase\.auth\.signInWithPassword/);
  assert.match(client, /supabase\.auth\.signOut/);
  assert.match(app, /sbSignUp\(/);
  assert.match(app, /sbSignIn\(/);
  assert.match(app, /sbSignOut\(/);
});

test("Auth state restores a Supabase session and loads farm data", () => {
  assert.match(app, /supabase\.auth\.onAuthStateChange/);
  assert.match(app, /async function loadSupabaseUserSession/);
  assert.match(app, /listMyFarms\(\)/);
  assert.match(app, /listAnimals\(state\.farm\.id\)/);
  assert.match(app, /listTasks\(state\.farm\.id\)/);
});

test("New account profile and farm creation use the authenticated Supabase user", () => {
  assert.match(app, /profiles"\)\.upsert/);
  assert.match(app, /sbCreateFarm\(pendingName\)/);
  assert.match(client, /supabase\.rpc\("create_farm"/);
});

test("Farm name survives email-confirmation flow in signup metadata", () => {
  assert.match(client, /farm_name:\s*farmName/);
  assert.match(app, /user\.user_metadata\?\.farm_name/);
  assert.match(app, /fq_pending_farm_name/);
});

test("Animal creation writes to Supabase instead of the legacy Firebase outbox", () => {
  assert.match(app, /sbCreateAnimal\(/);
  assert.match(client, /\.from\("animals"\)/);
  assert.match(client, /user_id:\s*user\.id/);
});

test("Task creation and photo-proof completion use Supabase", () => {
  assert.match(app, /sbCreateTask\(/);
  assert.match(app, /sbCompleteTask\(/);
  assert.match(client, /\.from\("tasks"\)/);
  assert.match(client, /\.storage[\s\S]*\.upload\(/);
});

test("Legacy Firebase authentication initialization is removed", () => {
  assert.doesNotMatch(app, /firebase-auth\.js|signInWithEmailAndPassword|initFirebaseIfConfigured/);
  assert.doesNotMatch(html, /__firebase_config|firebaseConfig/);
});

test("Offline local database remains available for local sandbox mode", () => {
  assert.match(app, /indexedDB\.open\(DB_NAME, DB_VERSION\)/);
  assert.match(app, /async function enterSandboxMode/);
});

test("Veterinary page uses Supabase for emergency alerts, treatments and vaccinations", () => {
  const vetPage = app.slice(app.indexOf("function renderVetPage"), app.indexOf("// --- PAGE 6: TASKS"));
  assert.match(vetPage, /sbCreateVetEmergencyAlert/);
  assert.match(vetPage, /sbCreateTreatment/);
  assert.match(vetPage, /sbRecordGroupTreatment/);
  assert.match(vetPage, /sbCreateVaccination/);
  assert.doesNotMatch(vetPage, /state\.fb|enqueueOutbox/);
});

test("Veterinary data is loaded into the authenticated farm session", () => {
  assert.match(app, /listFarmVetData\(state\.farm\.id\)/);
  assert.match(app, /type:"emergency_alert"/);
  assert.match(app, /type:"vaccination"/);
  assert.match(client, /from\("vet_emergency_alerts"\)/);
});

test("Group treatment is processed by a role-checked Supabase RPC", () => {
  assert.match(client, /rpc\("record_group_treatment"/);
  assert.match(app, /sbRecordGroupTreatment/);
});

test("Animal groups and withdrawal periods persist in Supabase", () => {
  assert.match(client, /group_name: groupName/);
  assert.match(app, /group:a\.group_name/);
  assert.match(client, /withdrawal_meat_until/);
  assert.match(client, /withdrawal_milk_until/);
});

test("The app identifies the current partial Supabase migration honestly", () => {
  assert.match(html, /supabaseMigrationBanner/);
  assert.match(app, /SUPABASE/);
});


test("Veterinary medicine directory is available as a separate searchable app page", () => {
  assert.match(app, /id: "medicines", icon: "💊"/);
  assert.match(app, /pageId === "medicines"\) renderMedicinesPage/);
  assert.match(app, /sbSearchVeterinaryMedicines/);
  assert.match(app, /function renderMedicinesPage/);
});

test("Medicine directory reads Kazakhstan veterinary registry data and preserves source attribution", () => {
  assert.match(client, /https:\/\/galen\.kz\/data\/v1\/products\.json/);
  assert.match(client, /ru_number/);
  assert.match(client, /active_substance/);
  assert.match(client, /CC BY 4\.0/);
});

test("Medicine directory does not invent dosage or withdrawal periods absent from the source", () => {
  assert.match(client, /dosage_instructions:\s*""/);
  assert.match(client, /meat_withdrawal_days:\s*null/);
  assert.match(client, /milk_withdrawal_days:\s*null/);
  assert.match(client, /Дозалау және каренция мерзімі ашық реестр жиынтығында жарияланбаған/);
});



test("Veterinary registry catalog is cached on-device for offline medicine lookup", () => {
  assert.match(client, /VETERINARY_REGISTRY_CACHE_KEY/);
  assert.match(client, /readCachedVeterinaryRegistry/);
  assert.match(client, /saveCachedVeterinaryRegistry/);
  assert.ok(client.includes("if(cached){veterinaryRegistryCache=cached;return cached;}"));
  const medicinePage = app.slice(app.indexOf("async function renderMedicinesPage"), app.indexOf("// --- PAGE 6: TASKS"));
  assert.doesNotMatch(medicinePage, /state\.mode!==["']cloud["']/);
  assert.match(medicinePage, /соңғы сақталған нұсқасы ізделеді/);
});



test("Equipment module has farm-scoped CRUD and service history data access", () => {
  assert.match(client, /from\("equipment"\)/);
  assert.match(client, /from\("equipment_service_records"\)/);
  assert.match(client, /rpc\("record_equipment_service"/);
  assert.match(app, /function renderEquipmentPage/);
  assert.match(app, /pageId === "equipment"\) renderEquipmentPage/);
});

test("Equipment maintenance reminders support km and engine-hour meters", () => {
  assert.match(app, /suggestEquipmentOilInterval/);
  assert.match(app, /last_oil_change_meter/);
  assert.match(app, /equipmentMeterLabel/);
  assert.match(app, /Май ауыстыру мерзімі келді/);
});

test("Equipment data is included in the local snapshot for offline sandbox use", () => {
  assert.match(app, /equipmentServiceRecords: state\.equipmentServiceRecords/);
  assert.match(app, /state\.equipment = snap\.equipment \|\| \[\]/);
});


const equipmentMigration = fs.readFileSync(path.join(root, "supabase/migrations/20261215170000_equipment_maintenance_module.sql"), "utf8");
const equipmentAccessMigration = fs.readFileSync(path.join(root, "supabase/migrations/20261215173000_equipment_member_owned_records.sql"), "utf8");
const sqlMigration = fs.readFileSync(path.join(root, "supabase/migrations/20261215175000_equipment_service_interval_updates.sql"), "utf8");

test("Equipment rows are farm-scoped and protected by RLS", () => {
  assert.match(equipmentMigration, /alter table public\.equipment enable row level security/);
  assert.match(equipmentMigration, /alter table public\.equipment_service_records enable row level security/);
  assert.match(equipmentMigration, /foreign key \(equipment_id, farm_id\)/);
  assert.match(equipmentAccessMigration, /equipment_insert_member_owned/);
  assert.match(equipmentAccessMigration, /user_id = \(select auth\.uid\(\)\)/);
});

test("All farm members can register their own equipment while service RPC checks ownership", () => {
  assert.match(app, /if\(hasRole\("owner","shepherd","vet","worker"\)\)/);
  assert.match(equipmentAccessMigration, /private\.is_farm_member\(_farm_id\)/);
  assert.match(equipmentAccessMigration, /e\.user_id = \(select auth\.uid\(\)\)/);
});

test("Equipment meter readings can be updated separately from service history", () => {
  assert.match(client, /updateEquipmentMeter/);
  assert.match(app, /Көрсеткішті жаңарту/);
});


test("GPS map page is available to all farm roles and displays a live OpenStreetMap map", () => {
  assert.match(app, /id: "map", icon: "📍", roles: \["owner", "vet", "shepherd", "worker"\]/);
  assert.match(app, /pageId === "map"\) renderGpsMapPage/);
  assert.match(app, /https:\/\/\{s\}\.tile\.openstreetmap\.org/);
  assert.match(app, /navigator\.geolocation\.getCurrentPosition/);
  assert.match(app, /navigator\.geolocation\.watchPosition/);
  assert.match(app, /setLatLng\(point\)/);
  assert.match(app, /stopMapLocationWatch/);
});

test("Equipment oil-change records update the configured interval and can store calendar reminders", () => {
  assert.match(app, /item\.oil_interval_value=record\.next_service_meter-record\.meter_value/);
  assert.match(app, /latestService\?\.next_service_date/);
  assert.match(sqlMigration, /oil_interval_value = case/);
});


test("Authentication tabs keep the active tab styling synchronized with the visible form", () => {
  assert.match(app, /const setAuthMode = \(mode\) =>/);
  assert.match(app, /loginForm\.classList\.toggle\("hidden", isRegister\)/);
  assert.match(app, /registerForm\.classList\.toggle\("hidden", !isRegister\)/);
  assert.match(app, /loginTab\.classList\.toggle\("btn-primary", !isRegister\)/);
  assert.match(app, /registerTab\.classList\.toggle\("btn-primary", isRegister\)/);
  assert.match(app, /setAuthMode\("login"\)/);
  assert.match(app, /setAuthMode\("register"\)/);
});


test("Phone-number authentication uses Supabase phone/password and SMS OTP", () => {
  assert.match(app, /normalizeAuthPhone/);
  assert.match(app, /sbSignIn\(credentials\)/);
  assert.match(app, /identifier\.includes\("@"\)/);
  assert.match(app, /sbSignUp\(\{ phone,/);
  assert.match(app, /sbVerifyPhoneOtp\(\{ phone, token \}\)/);
  assert.match(html, /id="loginPhone"/);
  assert.match(html, /id="regPhone"/);
  assert.match(html, /id="phoneOtpForm"/);
  assert.doesNotMatch(app, /loginEmail|regEmail/);
});

const passed = results.filter((result) => result.status === "PASS").length;
const failed = results.length - passed;
console.log(JSON.stringify({ total: results.length, passed, failed, results }, null, 2));
if (failed) process.exit(1);
