// FARMER QAZ — Supabase data layer
// Uses only the public publishable key. Row access is enforced by PostgreSQL RLS.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

const SUPABASE_URL = "https://pxmerhzdtrtrhdlrqddt.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_nGoiK-xPycPAAZV23U2HOg_yIUb7tN-";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});

function localISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localISODateAfterDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + Number(days || 0));
  return localISODate(date);
}

async function requireUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Алдымен аккаунтқа кіріңіз.");
  return data.user;
}

export async function signUp({ phone, password, fullName, farmName = null }) {
  return supabase.auth.signUp({
    phone: phone.trim(),
    password,
    options: { data: { full_name: fullName.trim(), farm_name: farmName ? farmName.trim() : null } }
  });
}

export async function signIn({ phone, email, password }) {
  const identifier = email ? { email: email.trim().toLowerCase() } : { phone: phone.trim() };
  return supabase.auth.signInWithPassword({ ...identifier, password });
}

export async function verifyPhoneOtp({ phone, token }) {
  return supabase.auth.verifyOtp({ phone: phone.trim(), token: String(token).trim(), type: "sms" });
}

export async function signOut() {
  return supabase.auth.signOut();
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(callback);
}

export async function createFarm(name) {
  const { data, error } = await supabase.rpc("create_farm", { _name: name.trim() });
  if (error) throw error;
  return data;
}

export async function listMyFarms() {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("farm_members")
    .select("farm_id, role, status, farms(id, name, created_at)")
    .eq("user_id", user.id)
    .eq("status", "active");
  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.farm_id,
    role: row.role,
    status: row.status,
    name: row.farms?.name || "Шаруашылық"
  }));
}

export async function listFarmMembers(farmId) {
  const { data, error } = await supabase
    .from("farm_members")
    .select("user_id, role, status, created_at")
    .eq("farm_id", farmId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createOwner({ farmId, fullName, phone = null, village = null, notes = null }) {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("owners")
    .insert({
      farm_id: farmId,
      user_id: user.id,
      full_name: fullName.trim(),
      phone,
      village,
      notes
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listOwners(farmId) {
  const { data, error } = await supabase
    .from("owners")
    .select("*")
    .eq("farm_id", farmId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createAnimal({
  farmId, ownerId, tagNumber = null, species, sex = "unknown",
  breed = null, color = null, birthDate = null, weightKg = null, notes = null, groupName = null
}) {
  const user = await requireUser();
  let resolvedOwnerId = ownerId;
  if (!resolvedOwnerId) {
    const { data: owners, error: ownerLookupError } = await supabase
      .from("owners").select("id").eq("farm_id", farmId).order("created_at", { ascending: true }).limit(1);
    if (ownerLookupError) throw ownerLookupError;
    resolvedOwnerId = owners?.[0]?.id || null;
    if (!resolvedOwnerId) {
      const { data: owner, error: ownerCreateError } = await supabase
        .from("owners")
        .insert({ farm_id:farmId, user_id:user.id, full_name:user.user_metadata?.full_name || "Шаруашылық иесі" })
        .select("id").single();
      if (ownerCreateError) throw ownerCreateError;
      resolvedOwnerId = owner.id;
    }
  }
  const { data, error } = await supabase
    .from("animals")
    .insert({
      farm_id: farmId,
      user_id: user.id,
      owner_id: resolvedOwnerId,
      tag_number: tagNumber,
      species,
      sex,
      breed,
      color,
      birth_date: birthDate,
      weight_kg: weightKg,
      notes,
      group_name: groupName
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listAnimals(farmId, { limit = 100, offset = 0 } = {}) {
  const { data, error } = await supabase
    .from("animals")
    .select("*, owners(id, full_name, phone, village)")
    .eq("farm_id", farmId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return data || [];
}

export async function updateAnimal(animalId, updates) {
  const allowed = {
    tagNumber: "tag_number",
    species: "species",
    sex: "sex",
    breed: "breed",
    color: "color",
    birthDate: "birth_date",
    weightKg: "weight_kg",
    status: "status",
    notes: "notes"
  };
  const payload = { updated_at: new Date().toISOString() };
  for (const [key, column] of Object.entries(allowed)) {
    if (Object.prototype.hasOwnProperty.call(updates, key)) payload[column] = updates[key];
  }
  const { data, error } = await supabase
    .from("animals")
    .update(payload)
    .eq("id", animalId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function addAnimalLocation({ farmId, animalId, latitude, longitude, accuracyM = null, source = "phone" }) {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("animal_locations")
    .insert({
      farm_id: farmId,
      user_id: user.id,
      animal_id: animalId,
      latitude,
      longitude,
      accuracy_m: accuracyM,
      source
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listAnimalLocations(farmId, animalId, limit = 500) {
  const { data, error } = await supabase
    .from("animal_locations")
    .select("*")
    .eq("farm_id", farmId)
    .eq("animal_id", animalId)
    .order("recorded_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function uploadAnimalMedia({ farmId, animalId, file, caption = null }) {
  const user = await requireUser();
  if (!(file instanceof File)) throw new Error("Файл таңдалмаған.");
  const extension = (file.name.split(".").pop() || "bin").toLowerCase();
  const path = `${user.id}/${farmId}/${animalId}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("animal-media")
    .upload(path, file, { upsert: false, contentType: file.type || undefined });
  if (uploadError) throw uploadError;

  const mediaType = file.type.startsWith("video/") ? "video" : "photo";
  const { data, error } = await supabase
    .from("animal_media")
    .insert({
      farm_id: farmId,
      user_id: user.id,
      animal_id: animalId,
      storage_path: path,
      media_type: mediaType,
      caption
    })
    .select()
    .single();
  if (error) {
    await supabase.storage.from("animal-media").remove([path]);
    throw error;
  }
  return data;
}

export async function getAnimalMediaUrl(path, expiresInSeconds = 3600) {
  const { data, error } = await supabase.storage
    .from("animal-media")
    .createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

export async function listAnimalHealthRecords(farmId, animalId) {
  const [vaccinations, treatments] = await Promise.all([
    supabase.from("vaccinations").select("*").eq("farm_id", farmId).eq("animal_id", animalId).order("administered_on", { ascending: false }),
    supabase.from("treatments").select("*").eq("farm_id", farmId).eq("animal_id", animalId).order("treated_on", { ascending: false })
  ]);
  if (vaccinations.error) throw vaccinations.error;
  if (treatments.error) throw treatments.error;
  return {
    vaccinations: vaccinations.data || [],
    treatments: treatments.data || []
  };
}


export async function createTreatment({ farmId, animalId, medicine, dosage, batchNumber, expiryDate, vetName, meatDays = 0, milkDays = 0, notes = null, diagnosis = null, treatedOn = localISODate() }) {
  const user = await requireUser();
  const meatUntil = Number(meatDays) > 0 ? localISODateAfterDays(meatDays) : null;
  const milkUntil = Number(milkDays) > 0 ? localISODateAfterDays(milkDays) : null;
  const { data, error } = await supabase.from("treatments").insert({
    farm_id:farmId, user_id:user.id, animal_id:animalId, diagnosis, medicine:medicine.trim(),
    dosage:dosage.trim(), treated_on:treatedOn, notes, batch_number:batchNumber.trim(),
    expiry_date:expiryDate, vet_name:vetName.trim(), withdrawal_meat_until:meatUntil,
    withdrawal_milk_until:milkUntil
  }).select().single();
  if (error) throw error;
  const { data: currentAnimal, error: currentAnimalError } = await supabase.from("animals")
    .select("withdrawal_meat_until,withdrawal_milk_until").eq("id",animalId).eq("farm_id",farmId).single();
  if (currentAnimalError) throw currentAnimalError;
  const nextMeatUntil = meatUntil && currentAnimal.withdrawal_meat_until
    ? (meatUntil > currentAnimal.withdrawal_meat_until ? meatUntil : currentAnimal.withdrawal_meat_until)
    : (meatUntil || currentAnimal.withdrawal_meat_until);
  const nextMilkUntil = milkUntil && currentAnimal.withdrawal_milk_until
    ? (milkUntil > currentAnimal.withdrawal_milk_until ? milkUntil : currentAnimal.withdrawal_milk_until)
    : (milkUntil || currentAnimal.withdrawal_milk_until);
  const { error: animalError } = await supabase.from("animals").update({
    withdrawal_meat_until:nextMeatUntil, withdrawal_milk_until:nextMilkUntil, updated_at:new Date().toISOString()
  }).eq("id",animalId).eq("farm_id",farmId);
  if (animalError) throw animalError;
  return data;
}

export async function recordGroupTreatment({ farmId, groupName, medicine, dosage, batchNumber, expiryDate, vetName, meatDays = 0, milkDays = 0, notes = null }) {
  const { data, error } = await supabase.rpc("record_group_treatment", {
    _farm_id:farmId, _group_name:groupName.trim(), _medicine:medicine.trim(),
    _dosage:dosage.trim(), _batch_number:batchNumber.trim(), _expiry_date:expiryDate,
    _vet_name:vetName.trim(), _meat_days:Number(meatDays) || 0, _milk_days:Number(milkDays) || 0,
    _notes:notes
  });
  if (error) throw error;
  return Number(data) || 0;
}

export async function createVaccination({ farmId, animalId, vaccineName, administeredOn = new Date().toISOString().slice(0,10), nextDueOn = null, batchNumber = null, expiryDate = null, administeredBy = null, notes = null }) {
  const user = await requireUser();
  const { data, error } = await supabase.from("vaccinations").insert({
    farm_id:farmId, user_id:user.id, animal_id:animalId, vaccine_name:vaccineName.trim(),
    administered_on:administeredOn, next_due_on:nextDueOn, batch_number:batchNumber,
    expiry_date:expiryDate, administered_by:administeredBy, notes
  }).select().single();
  if (error) throw error;
  return data;
}

export async function createVetEmergencyAlert({ farmId, animalId = null, symptoms, severity = "high" }) {
  const user = await requireUser();
  const { data, error } = await supabase.from("vet_emergency_alerts").insert({
    farm_id:farmId, animal_id:animalId, user_id:user.id, symptoms:symptoms.trim(), severity
  }).select().single();
  if (error) throw error;
  return data;
}

export async function listFarmVetData(farmId) {
  const [treatments, vaccinations, alerts] = await Promise.all([
    supabase.from("treatments").select("*").eq("farm_id",farmId).order("treated_on",{ascending:false}).limit(200),
    supabase.from("vaccinations").select("*").eq("farm_id",farmId).order("administered_on",{ascending:false}).limit(200),
    supabase.from("vet_emergency_alerts").select("*").eq("farm_id",farmId).order("created_at",{ascending:false}).limit(100)
  ]);
  if (treatments.error) throw treatments.error;
  if (vaccinations.error) throw vaccinations.error;
  if (alerts.error) throw alerts.error;
  return { treatments:treatments.data || [], vaccinations:vaccinations.data || [], alerts:alerts.data || [] };
}



let veterinaryRegistryCache = null;
let veterinaryRegistryPromise = null;
const VETERINARY_REGISTRY_CACHE_KEY = "farmer_qaz_veterinary_registry_v1";

function readCachedVeterinaryRegistry() {
  try {
    if (typeof localStorage === "undefined") return null;
    const saved = JSON.parse(localStorage.getItem(VETERINARY_REGISTRY_CACHE_KEY) || "null");
    return Array.isArray(saved?.rows) && saved.rows.length ? saved.rows : null;
  } catch {
    return null;
  }
}

function saveCachedVeterinaryRegistry(rows) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(VETERINARY_REGISTRY_CACHE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), rows }));
    }
  } catch {
    // Storage quota/private-mode failures must not prevent online medicine search.
  }
}

function normalizeRegistryMedicine(raw) {
  const galenUrl=(value)=>{if(!value)return "";try{return new URL(String(value),"https://galen.kz").toString();}catch{return "";}};
  const statusText=String(raw.status||"").toLowerCase();
  const registrationStatus=/active|valid|действ|қолданыста/.test(statusText)?"registered":
    /suspend|stop|приостанов|тоқтат/.test(statusText)?"suspended":
    /expired|истек|мерзім.*өт/.test(statusText)?"expired":"unknown";
  const asText=(value)=>Array.isArray(value)?value.map(v=>typeof v==="string"?v:(v?.name||v?.title||"")).filter(Boolean).join(", "):(value==null?"":String(value));
  return {
    id:raw.ru_number||raw.registration_number||raw.id||raw.url||raw.card_url,
    registration_number:raw.ru_number||raw.registration_number||"",
    registration_status:registrationStatus,
    brand_name:raw.name||raw.brand_name||raw.trade_name||raw.name_alias||"Атауы көрсетілмеген",
    name_kk:raw.name_kk||"",
    name_ru:raw.name_ru||raw.name_alias||"",
    active_ingredient:raw.active_substance||raw.active_ingredient||"",
    strength:raw.strength||"",
    dosage_form:raw.form||raw.dosage_form||raw.release_form||"",
    manufacturer:raw.manufacturer||raw.producer||"",
    country_of_origin:raw.country||raw.country_of_origin||"",
    species:asText(raw.species).split(",").map(s=>s.trim()).filter(Boolean),
    indications_kk:asText(raw.purposes||raw.indications||raw.purpose),
    indications_ru:asText(raw.purposes||raw.indications||raw.purpose),
    administration_route:asText(raw.route||raw.administration_route),
    dosage_instructions:"",
    frequency_duration:"",
    contraindications:asText(raw.contraindications),
    adverse_reactions:"",
    meat_withdrawal_days:null,
    milk_withdrawal_days:null,
    storage_conditions:"",
    shelf_life:"",
    warnings:"Дозалау және каренция мерзімі ашық реестр жиынтығында жарияланбаған. Нақты бекітілген нұсқаулықты тексеріңіз.",
    official_source_url:galenUrl(raw.url||raw.card_url||raw.source_url)||"https://galen.kz/kk/",
    leaflet_url:galenUrl(raw.instruction_url||raw.leaflet_url),
    has_instruction_text:Boolean(raw.has_instruction_text),
    source_name:"ҚР мемлекеттік ветеринариялық препараттар реестрі арқылы Galen ашық деректері (CC BY 4.0)",
    source_checked_at:raw.as_of||raw.updated_at||raw.source_date||"",
    _source:"galen_registry"
  };
}

async function getVeterinaryRegistryCatalog() {
  if(veterinaryRegistryCache) return veterinaryRegistryCache;
  if(!veterinaryRegistryPromise){
    veterinaryRegistryPromise=fetch("https://galen.kz/data/v1/products.json",{headers:{Accept:"application/json"}})
      .then(response=>{if(!response.ok)throw new Error("Ашық ветеринариялық реестр уақытша қолжетімсіз.");return response.json();})
      .then(payload=>{
        const rows=Array.isArray(payload)?payload:(payload.products||payload.data||payload.items||payload.records||[]);
        if(!Array.isArray(rows))throw new Error("Ветеринариялық реестрдің дерек пішімі танылмады.");
        veterinaryRegistryCache=rows.map(normalizeRegistryMedicine);
        saveCachedVeterinaryRegistry(veterinaryRegistryCache);
        return veterinaryRegistryCache;
      }).catch(error=>{
        const cached=readCachedVeterinaryRegistry();
        if(cached){veterinaryRegistryCache=cached;return cached;}
        veterinaryRegistryPromise=null;
        throw error;
      });
  }
  return veterinaryRegistryPromise;
}

export async function searchVeterinaryMedicines({ query = "", registrationStatus = null, limit = 60 } = {}) {
  const term=String(query||"").trim().toLocaleLowerCase();
  const [localResult,registryResult]=await Promise.allSettled([
    (async()=>{
      let request=supabase.from("veterinary_medicines").select("*").order("brand_name",{ascending:true}).limit(limit);
      if(registrationStatus)request=request.eq("registration_status",registrationStatus);
      const safeTerm=term.replace(/[,%()_*]/g," ").replace(/\\s+/g," ").slice(0,100);
      if(safeTerm){
        const pattern=`%${safeTerm}%`;
        request=request.or([`brand_name.ilike.${pattern}`,`name_kk.ilike.${pattern}`,`name_ru.ilike.${pattern}`,`active_ingredient.ilike.${pattern}`,`indications_kk.ilike.${pattern}`,`indications_ru.ilike.${pattern}`].join(","));
      }
      const {data,error}=await request;if(error)throw error;return data||[];
    })(),
    getVeterinaryRegistryCatalog()
  ]);
  const local=localResult.status==="fulfilled"?localResult.value:[];
  const registry=registryResult.status==="fulfilled"?registryResult.value:[];
  const filtered=registry.filter(m=>{
    const statusOk=!registrationStatus||m.registration_status===registrationStatus;
    const haystack=[m.brand_name,m.name_kk,m.name_ru,m.active_ingredient,m.indications_kk,m.registration_number,m.manufacturer,...(m.species||[])].join(" ").toLocaleLowerCase();
    return statusOk&&(!term||haystack.includes(term));
  });
  const merged=new Map();
  for(const row of filtered)merged.set(row.registration_number||row.id,row);
  for(const row of local)merged.set(row.registration_number||row.id,row);
  const results=Array.from(merged.values());
  if(!results.length&&localResult.status==="rejected"&&registryResult.status==="rejected")throw localResult.reason;
  return results.slice(0,limit);
}

export async function listFarmEquipment(farmId) {
  const { data, error } = await supabase.from("equipment").select("*")
    .eq("farm_id", farmId).eq("is_active", true).order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function listEquipmentServiceRecords(farmId) {
  const { data, error } = await supabase.from("equipment_service_records").select("*")
    .eq("farm_id", farmId).order("service_date", { ascending: false }).limit(500);
  if (error) throw error;
  return data || [];
}

export async function createEquipment({ farmId, name, equipmentType, brand = null, model = null, productionYear = null, engineVolumeCc = null, meterUnit = "km", currentMeter = 0, oilType = null, oilIntervalValue = null, lastOilChangeMeter = null, lastOilChangeDate = null, notes = null }) {
  const user = await requireUser();
  const { data, error } = await supabase.from("equipment").insert({
    farm_id:farmId, user_id:user.id, name:name.trim(), equipment_type:equipmentType,
    brand, model, production_year:productionYear, engine_volume_cc:engineVolumeCc,
    meter_unit:meterUnit, current_meter:currentMeter, oil_type:oilType,
    oil_interval_value:oilIntervalValue, last_oil_change_meter:lastOilChangeMeter,
    last_oil_change_date:lastOilChangeDate, notes
  }).select().single();
  if (error) throw error;
  return data;
}

export async function updateEquipmentMeter({ farmId, equipmentId, currentMeter }) {
  const { data, error } = await supabase.from("equipment")
    .update({ current_meter:Number(currentMeter), updated_at:new Date().toISOString() })
    .eq("id", equipmentId).eq("farm_id", farmId).select().single();
  if (error) throw error;
  return data;
}

export async function recordEquipmentService({ farmId, equipmentId, serviceType, serviceDate, meterValue, meterUnit, cost = null, description = null, parts = null, performedBy = null, nextServiceMeter = null, nextServiceDate = null }) {
  const { data, error } = await supabase.rpc("record_equipment_service", {
    _farm_id:farmId, _equipment_id:equipmentId, _service_type:serviceType,
    _service_date:serviceDate, _meter_value:Number(meterValue), _meter_unit:meterUnit,
    _cost:cost === null || cost === "" ? null : Number(cost), _description:description,
    _parts:parts, _performed_by:performedBy, _next_service_meter:nextServiceMeter === null || nextServiceMeter === "" ? null : Number(nextServiceMeter),
    _next_service_date:nextServiceDate || null
  });
  if (error) throw error;
  return data;
}

export async function listTasks(farmId) {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("farm_id", farmId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createTask({ farmId, title, description = null, assignedTo = null, dueDate = null }) {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      farm_id: farmId,
      title: title.trim(),
      description,
      assigned_to: assignedTo,
      created_by: user.id,
      due_date: dueDate
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function completeTask(taskId, farmId, proofFile = null) {
  const user = await requireUser();
  let proofPath = null;
  if (proofFile) {
    const ext = (proofFile.name.split(".").pop() || "jpg").toLowerCase();
    proofPath = `${user.id}/${farmId}/tasks/${taskId}/proof-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("animal-media")
      .upload(proofPath, proofFile, { upsert: false, contentType: proofFile.type || undefined });
    if (uploadError) throw uploadError;
  }
  const { data, error } = await supabase
    .from("tasks")
    .update({
      status: "done",
      proof_path: proofPath,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq("id", taskId)
    .eq("farm_id", farmId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
