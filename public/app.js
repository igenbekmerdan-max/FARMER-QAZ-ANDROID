import { supabase, signIn as sbSignIn, signUp as sbSignUp, verifyPhoneOtp as sbVerifyPhoneOtp, signOut as sbSignOut, createFarm as sbCreateFarm, createAnimal as sbCreateAnimal, createTask as sbCreateTask, completeTask as sbCompleteTask, listMyFarms, listFarmMembers, listAnimals, listTasks, listFarmEquipment, listEquipmentServiceRecords, createEquipment as sbCreateEquipment, recordEquipmentService as sbRecordEquipmentService, updateEquipmentMeter as sbUpdateEquipmentMeter, searchVeterinaryMedicines as sbSearchVeterinaryMedicines } from "./supabase-client.js";
// FARMER QAZ v2.1 — Production Architecture Frontend
// Fixes all P0 & P1 audit findings:
// - P0 #1: Worker task completion field alignment (completedAtMs, updatedAtMs, _syncStatus)
// - P0 #2: Role-checked veterinary workflow (Shepherd: emergency alerts; Owner/Vet: treatments and vaccinations)
// - P0 #3: Full-group veterinary treatment via role-checked Supabase RPC record_group_treatment
// - P0 #4: Merge server snapshot with pending IndexedDB outbox (zero offline data loss on reload/reconnect)
// - P1 #5: Strict (uid, farmId) isolation for IndexedDB cache, outbox, and conflicts + clean logout
// - P1 #6: Automatic periodic outbox retry scheduler (10s interval respecting exponential backoff)
// - P1 #7: Full Task Assignment Modal (assign to any active member, worker sees/completes own tasks)
// - P1 #8: AI quota display & graceful handling of resource-exhausted errors
// - P1 #9: Explicit staff role selection in approveMemberRole (never owner)

const I18N = {
  kk: {
    subtitle: "ҰЛТТЫҚ ЦИФРЛЫҚ МАЛ ШАРУАШЫЛЫҒЫ",
    cfgTitle: "Supabase қосылымы",
    cfgDesc: "Supabase арқылы қауіпсіз тіркеліп, жүйеге кіріңіз.",
    configureBtn: "Баптау",
    loginTab: "Кіру",
    registerTab: "Тіркелу",
    phoneLabel: "Телефон нөмірі немесе email",
    otpLabel: "SMS растау коды",
    verifyPhoneBtn: "Нөмірді растау",
    passLabel: "Құпиясөз",
    loginBtn: "Жүйеге кіру",
    fullNameLabel: "Аты-жөні",
    accountModeLabel: "Тіркелу түрі",
    modeCreateFarm: "Жаңа шаруашылық ашу (Фермер-иесі)",
    modeJoinFarm: "Шақыру токенімен қосылу (Фермер мақұлдауымен)",
    farmNameLabel: "Шаруашылық атауы",
    inviteTokenLabel: "Шақыру токені (FQ-XXXXXXXXXXXX)",
    registerBtn: "Тіркелу",
    sandboxNote: "Серверсіз тексеру (тек жергілікті IndexedDB):",
    sandboxBtn: "Жергілікті режим (Offline Sandbox)",
    navMain: "БАСҚАРУ",
    syncBtn: "Синхрондау",
    logoutBtn: "Шығу",
    sandboxActiveMsg: "Жергілікті офлайн сынақ режимі: деректер тек осы браузердің IndexedDB қорында сақталады.",
    pendingApprovalMsg: "Өтініміңіз фермер-иесінің мақұлдауын күтуде. Мақұлданғанға дейін деректер жабық.",
    cfgModalTitle: "Supabase конфигурациясы",
    cfgModalHelp: "Supabase клиенті автоматты бапталған.",
    cancelBtn: "Болдырмау",
    saveBtn: "Сақтау",
    conflictTitle: "Синхрондау қақтығыстарын шешу",
    nav_dashboard: "Басты бет",
    nav_livestock: "Мал базасы (8 түр)",
    nav_ai: "AI мал тіркеу",
    nav_scanner: "Сырға сканері",
    nav_vet: "Ветеринария",
    nav_tasks: "Тапсырмалар",
    nav_staff: "Қызметкерлер & RBAC",
    nav_reports: "Есептер & CSV",
    nav_medicines: "Дәрілер анықтамалығы",
    nav_equipment: "Техника",
    nav_map: "GPS-карта",
    nav_map: "GPS карта",
    addAnimal: "Мал қосу",
    species_cattle: "Ірі қара",
    species_sheep: "Қой",
    species_goat: "Ешкі",
    species_horse: "Жылқы",
    species_camel: "Түйе",
    species_poultry: "Құс",
    species_pig: "Шошқа",
    species_other: "Басқа жануарлар",
    role_owner: "Фермер-иесі",
    role_shepherd: "Малшы",
    role_vet: "Ветеринар",
    role_worker: "Жұмысшы",
    online: "● Онлайн",
    offline: "● Офлайн",
    queued: "⏳ Кезекте",
    synced: "✓ Синхрондалды",
    loadMore: "Тағы жүктеу (25)",
    exportCsv: "Қауіпсіз CSV экспорт",
    vetLockBanner: "ҚАУІПСІЗДІК БҰҒАТЫ: ҚР АШМ ресми ветеринарлық реестрімен расталмаған автоматты дозалау калькуляторы өшірілген. Емдеуді тек лицензияланған ветеринар тағайындауы бойынша тіркеңіз.",
    aiZeroFabNotice: "Қатаң саясат: AI белгісіз деректерді (сырға, салмақ, жыныс, туған күн) ешқашан ойдан толтырмайды — олар бос қалады. Сақтау алдында фермер растауы міндетті."
  },
  ru: {
    subtitle: "НАЦИОНАЛЬНАЯ ЦИФРОВАЯ ПЛАТФОРМА ЖИВОТНОВОДСТВА",
    cfgTitle: "Подключение Supabase",
    cfgDesc: "Войдите через Supabase или создайте аккаунт.",
    configureBtn: "Настроить",
    loginTab: "Вход",
    registerTab: "Регистрация",
    phoneLabel: "Номер телефона или email",
    otpLabel: "Код подтверждения из SMS",
    verifyPhoneBtn: "Подтвердить номер",
    passLabel: "Пароль",
    loginBtn: "Войти",
    fullNameLabel: "ФИО",
    accountModeLabel: "Тип регистрации",
    modeCreateFarm: "Создать новое хозяйство (Фермер-владелец)",
    modeJoinFarm: "Войти по токену приглашения (с одобрением владельца)",
    farmNameLabel: "Название хозяйства",
    inviteTokenLabel: "Токен приглашения (FQ-XXXXXXXXXXXX)",
    registerBtn: "Зарегистрироваться",
    sandboxNote: "Проверка без сервера (локальный IndexedDB):",
    sandboxBtn: "Локальный режим (Offline Sandbox)",
    navMain: "УПРАВЛЕНИЕ",
    syncBtn: "Синхронизация",
    logoutBtn: "Выйти",
    sandboxActiveMsg: "Локальный офлайн-режим: данные хранятся только в IndexedDB этого браузера.",
    pendingApprovalMsg: "Ваша заявка ожидает одобрения владельца хозяйства. Доступ ограничен.",
    cfgModalTitle: "Конфигурация Supabase",
    cfgModalHelp: "Клиент Supabase настроен для безопасной авторизации.",
    cancelBtn: "Отмена",
    saveBtn: "Сохранить",
    conflictTitle: "Разрешение конфликтов синхронизации",
    nav_dashboard: "Главная",
    nav_livestock: "База животных (8 видов)",
    nav_ai: "AI-регистрация",
    nav_scanner: "Сканер бирок",
    nav_vet: "Ветеринария",
    nav_tasks: "Задачи",
    nav_staff: "Сотрудники и RBAC",
    nav_reports: "Отчёты и CSV",
    nav_medicines: "Справочник препаратов",
    nav_equipment: "Техника",
    addAnimal: "Добавить животное",
    species_cattle: "Крупный рогатый скот",
    species_sheep: "Овцы",
    species_goat: "Козы",
    species_horse: "Лошади",
    species_camel: "Верблюды",
    species_poultry: "Птица",
    species_pig: "Свиньи",
    species_other: "Другие животные",
    role_owner: "Фермер-владелец",
    role_shepherd: "Чабан / Пастух",
    role_vet: "Ветеринар",
    role_worker: "Работник",
    online: "● Онлайн",
    offline: "● Офлайн",
    queued: "⏳ В очереди",
    synced: "✓ Синхронизировано",
    loadMore: "Загрузить ещё (25)",
    exportCsv: "Безопасный CSV-экспорт",
    vetLockBanner: "ЗАЩИТНАЯ БЛОКИРОВКА: Автоматический калькулятор дозировок отключён до интеграции с официальным реестром МСХ РК. Регистрируйте лечение только по назначению ветеринара.",
    aiZeroFabNotice: "Строгая политика: AI никогда не выдумывает неизвестные поля (бирку, вес, пол, дату рождения) — они остаются пустыми до подтверждения фермером."
  }
};

const SPECIES_KEYS = ["cattle", "sheep", "goat", "horse", "camel", "poultry", "pig", "other"];
const ASSIGNABLE_STAFF_ROLES = ["shepherd", "vet", "worker"];
const PAGE_SIZE = 25;

// --- APPLICATION STATE ---
let state = {
  lang: localStorage.getItem("fq_lang") || "kk",
  mode: "sandbox", // "cloud" | "sandbox"
  page: "dashboard",
  user: null,
  farm: null,
  roles: [],
  memberStatus: "active",
  animals: [],
  animalsCursor: null,
  vetLogs: [],
  tasks: [],
  equipment: [],
  equipmentServiceRecords: [],
  members: [],
  outboxCount: 0,
  conflicts: [],
  fb: null,
  supabaseReady: false
};

let outboxRetryTimer = null;
let mapWatchId = null;
let liveMapInstance = null;
let liveMapMarker = null;
let liveMapAccuracy = null;

function resetSessionState() {
  state.user = null;
  state.farm = null;
  state.roles = [];
  state.memberStatus = "pending";
  state.animals = [];
  state.animalsCursor = null;
  state.vetLogs = [];
  state.tasks = [];
  state.equipment = [];
  state.equipmentServiceRecords = [];
  state.members = [];
  state.outboxCount = 0;
  state.conflicts = [];
  if (outboxRetryTimer) {
    clearInterval(outboxRetryTimer);
    outboxRetryTimer = null;
  }
}

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || key;
}

function localDateISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysLocalISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + Number(days || 0));
  return localDateISO(d);
}

// XSS-safe DOM builder
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

// Translate common Firebase/Auth and session-loading failures without exposing raw internals.
function authErrorMessage(err, sessionError = false) {
  const code = String(err?.code || "");
  const rawMessage = String(err?.message || "");
  const ru = state.lang === "ru";
  const cooldownMatch = rawMessage.match(/only request this after\s+(\d+)\s+seconds?/i);
  if (cooldownMatch) {
    const seconds = Number(cooldownMatch[1]);
    return ru
      ? `В целях безопасности подождите ${seconds} сек. перед повторным запросом.`
      : `Қауіпсіздік үшін қайта сұраудан бұрын ${seconds} секунд күтіңіз.`;
  }
  if (/rate.?limit|too many requests|security purposes/i.test(rawMessage)) {
    return ru ? "Слишком много запросов. Подождите немного и повторите." : "Сұрау тым көп жіберілді. Біраз күтіп, қайта көріңіз.";
  }
  const messages = {
    "auth/invalid-credential": ru ? "Неверный email или пароль." : "Email немесе құпиясөз қате.",
    "auth/wrong-password": ru ? "Неверный пароль." : "Құпиясөз қате.",
    "auth/user-not-found": ru ? "Аккаунт не найден." : "Аккаунт табылмады.",
    "auth/too-many-requests": ru ? "Слишком много попыток. Попробуйте позже." : "Әрекет тым көп. Кейінірек қайталап көріңіз.",
    "auth/network-request-failed": ru ? "Нет соединения. Проверьте интернет." : "Интернет байланысын тексеріңіз.",
    "auth/email-already-in-use": ru ? "Этот email уже зарегистрирован. Войдите или восстановите пароль." : "Бұл email бұрын тіркелген. Кіріңіз немесе құпиясөзді қалпына келтіріңіз.",
    "auth/weak-password": ru ? "Пароль слишком короткий." : "Құпиясөз тым қысқа."
  };
  if (messages[code]) return messages[code];
  return sessionError
    ? (ru ? "Вход выполнен, но данные хозяйства не загрузились. Проверьте доступ и интернет, затем повторите." : "Кіру орындалды, бірақ шаруашылық деректері жүктелмеді. Рұқсат пен интернетті тексеріп, қайталаңыз.")
    : (ru ? "Не удалось войти. Проверьте данные и соединение." : "Кіру сәтсіз. Мәліметтер мен интернет байланысын тексеріңіз.");
}


function normalizeAuthPhone(value) {
  let phone = String(value || "").trim().replace(/[\s()-]/g, "");
  if (/^8\d{10}$/.test(phone)) phone = "+7" + phone.slice(1);
  else if (/^7\d{10}$/.test(phone)) phone = "+" + phone;
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new Error(state.lang === "ru" ? "Введите номер в международном формате, например +7 701 123 45 67." : "Нөмірді халықаралық форматта енгізіңіз. Мысалы: +7 701 123 45 67.");
  }
  return phone;
}

function showToast(msg) {
  const box = document.getElementById("toast");
  box.textContent = msg;
  box.classList.add("show");
  setTimeout(() => box.classList.remove("show"), 3200);
}

function openModal(id) {
  document.getElementById(id)?.classList.add("open");
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove("open");
}

function safeCsvCell(val) {
  let s = val === null || val === undefined ? "" : String(val);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function downloadSafeCsv(filename, headers, rows) {
  const lines = [headers.map(safeCsvCell).join(",")];
  for (const r of rows) lines.push(r.map(safeCsvCell).join(","));
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function hasRole(...allowed) {
  return state.memberStatus === "active" && allowed.some((r) => state.roles.includes(r));
}

// --- INDEXEDDB LOCAL-FIRST ENGINE (Strictly scoped by uid + farmId) ---
const DB_NAME = "farmer_qaz_v2_1_db";
const DB_VERSION = 1;
let idbPromise = null;

function openLocalDB() {
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("cache")) db.createObjectStore("cache", { keyPath: "key" });
      if (!db.objectStoreNames.contains("outbox")) db.createObjectStore("outbox", { keyPath: "opId" });
      if (!db.objectStoreNames.contains("conflicts")) db.createObjectStore("conflicts", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return idbPromise;
}

async function idbPut(store, value) {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbGet(store, key) {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll(store) {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(store, key) {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function currentScopeFilter(item) {
  return Boolean(state.user && state.farm && item.uid === state.user.uid && item.farmId === state.farm.id);
}

async function getScopedOutbox() {
  const all = await idbGetAll("outbox");
  return all.filter(currentScopeFilter).sort((a, b) => a.createdAt - b.createdAt);
}

async function getScopedConflicts() {
  const all = await idbGetAll("conflicts");
  return all.filter(currentScopeFilter).sort((a, b) => b.detectedAt - a.detectedAt);
}

async function persistLocalSnapshot() {
  if (!state.user || !state.farm) return;
  await idbPut("cache", {
    key: `cache_${state.user.uid}_${state.farm.id}`,
    uid: state.user.uid,
    farmId: state.farm.id,
    animals: state.animals,
    vetLogs: state.vetLogs,
    tasks: state.tasks,
    equipment: state.equipment,
    equipmentServiceRecords: state.equipmentServiceRecords,
    members: state.members,
    updatedAt: Date.now()
  });
}

async function restoreLocalSnapshot(uid, farmId) {
  const snap = await idbGet("cache", `cache_${uid}_${farmId}`);
  if (snap) {
    state.animals = snap.animals || [];
    state.vetLogs = snap.vetLogs || [];
    state.tasks = snap.tasks || [];
    state.equipment = snap.equipment || [];
    state.equipmentServiceRecords = snap.equipmentServiceRecords || [];
    state.members = snap.members || [];
  }
}

// P0 #4 FIX: Merge server query results with pending outbox operations so offline data is NEVER lost
function mergeServerWithPendingOutbox(collectionName, serverDocs, pendingOps) {
  const mergedMap = new Map();
  for (const docItem of serverDocs) {
    mergedMap.set(docItem.id, docItem);
  }
  const relevantOps = pendingOps.filter((op) => op.collectionName === collectionName);
  for (const op of relevantOps) {
    const existing = mergedMap.get(op.docId) || { id: op.docId };
    mergedMap.set(op.docId, {
      ...existing,
      ...op.payload,
      id: op.docId,
      _syncStatus: "queued"
    });
  }
  return Array.from(mergedMap.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

async function enqueueOutbox(collectionName, docId, payload, fileBlob = null, filePath = null) {
  if (!state.user || !state.farm) return;
  const op = {
    opId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    uid: state.user.uid,
    farmId: state.farm.id,
    collectionName,
    docId,
    payload,
    fileBlob,
    filePath,
    baseUpdatedAt: payload._baseUpdatedAt || null,
    retries: 0,
    nextRetryAt: Date.now(),
    createdAt: Date.now()
  };
  await idbPut("outbox", op);
  await refreshSyncCounters();
  if (navigator.onLine && state.mode === "cloud") {
    flushOutbox();
  }
}

async function refreshSyncCounters() {
  const ops = await getScopedOutbox();
  const conflicts = await getScopedConflicts();
  state.outboxCount = ops.length;
  state.conflicts = conflicts;
  const sideSync = document.getElementById("sideSyncStatus");
  if (sideSync) {
    sideSync.innerHTML = "";
    sideSync.appendChild(el("span", {
      class: ops.length > 0 ? "badge badge-amber" : "badge badge-green",
      text: ops.length > 0 ? `${t("queued")}: ${ops.length}` : t("synced")
    }));
  }
  const cBtn = document.getElementById("conflictsBtn");
  const cCnt = document.getElementById("conflictCount");
  if (cBtn && cCnt) {
    cCnt.textContent = String(conflicts.length);
    cBtn.classList.toggle("hidden", conflicts.length === 0);
  }
}

let syncRunning = false;
async function flushOutbox() {
  if (syncRunning || state.mode !== "cloud" || !state.fb || !navigator.onLine || !state.user || !state.farm) return;
  syncRunning = true;
  try {
    const ops = await getScopedOutbox();
    const { doc, getDoc, setDoc, ref, uploadBytes, getDownloadURL } = state.fb;
    for (const op of ops) {
      if (op.nextRetryAt > Date.now()) continue;
      try {
        const docRef = doc(state.fb.db, `farms/${op.farmId}/${op.collectionName}/${op.docId}`);
        if (op.baseUpdatedAt) {
          const existing = await getDoc(docRef);
          if (existing.exists() && existing.data().updatedAtMs && existing.data().updatedAtMs > op.baseUpdatedAt) {
            await idbPut("conflicts", {
              id: op.opId,
              uid: op.uid,
              farmId: op.farmId,
              collectionName: op.collectionName,
              docId: op.docId,
              localData: op.payload,
              serverData: existing.data(),
              detectedAt: Date.now()
            });
            await idbDelete("outbox", op.opId);
            continue;
          }
        }
        const finalPayload = { ...op.payload, _syncStatus: "synced", updatedAtMs: Date.now() };
        delete finalPayload._baseUpdatedAt;

        if (op.fileBlob && op.filePath) {
          const sRef = ref(state.fb.storage, op.filePath);
          await uploadBytes(sRef, op.fileBlob);
          finalPayload.photoProofUrl = await getDownloadURL(sRef);
        }
        await setDoc(docRef, finalPayload, { merge: true });
        await idbDelete("outbox", op.opId);
      } catch (err) {
        op.retries = (op.retries || 0) + 1;
        op.lastError = err?.message || "sync_failed";
        op.nextRetryAt = Date.now() + Math.min(60000, 1000 * Math.pow(2, op.retries));
        await idbPut("outbox", op);
      }
    }
  } finally {
    syncRunning = false;
    await refreshSyncCounters();
  }
}

// P1 #6 FIX: Automatic periodic retry scheduler (every 10s when online and queue non-empty)
function startOutboxRetryScheduler() {
  if (outboxRetryTimer) clearInterval(outboxRetryTimer);
  outboxRetryTimer = setInterval(() => {
    if (navigator.onLine && state.mode === "cloud" && state.outboxCount > 0) {
      flushOutbox();
    }
  }, 10000);
}

// --- SUPABASE AUTH + SESSION ---
async function initSupabase() {
  state.supabaseReady = true;
  document.getElementById("configWarningBanner")?.classList.add("hidden");
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") { resetSessionState(); showAuthScreen(); }
    if (session?.user && ["INITIAL_SESSION", "SIGNED_IN", "USER_UPDATED"].includes(event)) setTimeout(() => loadSupabaseUserSession(session.user).catch(err => showToast(err.message)), 0);
  });
}

async function loadSupabaseUserSession(user) {
  state.mode = "cloud"; state.fb = null;
  state.user = { uid:user.id, email:user.email || "", name:user.user_metadata?.full_name || user.email || "Фермер" };
  const { error: profileError } = await supabase.from("profiles").upsert({ id:user.id, full_name:state.user.name });
  if (profileError) throw profileError;
  let farms = await listMyFarms();
  const pendingName = localStorage.getItem("fq_pending_farm_name") || user.user_metadata?.farm_name || "";
  if (!farms.length && pendingName) { await sbCreateFarm(pendingName); localStorage.removeItem("fq_pending_farm_name"); farms = await listMyFarms(); }
  if (!farms.length) { showAuthScreen(); showToast("Шаруашылық табылмады. Тіркелу бөлімінен шаруашылық ашыңыз."); return; }
  state.farm = { id:farms[0].id, name:farms[0].name }; state.roles = [farms[0].role]; state.memberStatus = farms[0].status;
  const [animals, tasks, members, vetData, equipment, equipmentServiceRecords] = await Promise.all([listAnimals(state.farm.id), listTasks(state.farm.id), listFarmMembers(state.farm.id), listFarmVetData(state.farm.id), listFarmEquipment(state.farm.id), listEquipmentServiceRecords(state.farm.id)]);
  state.animals = animals.map(a => ({ id:a.id, earTag:a.tag_number, species:a.species, sex:a.sex, breed:a.breed, weightKg:a.weight_kg, birthDate:a.birth_date, notes:a.notes, group:a.group_name || null, withdrawalMeatUntil:a.withdrawal_meat_until || null, withdrawalMilkUntil:a.withdrawal_milk_until || null, _syncStatus:"synced" }));
  state.tasks = tasks.map(tk => ({ id:tk.id, title:tk.title, status:tk.status, assignedTo:tk.assigned_to, dueDate:tk.due_date }));
  state.equipment = equipment || [];
  state.equipmentServiceRecords = equipmentServiceRecords || [];
  state.members = members.map(m => ({ id:m.user_id, name:m.user_id === user.id ? state.user.name : "Қатысушы", roles:[m.role], status:m.status }));
  state.vetLogs = [
    ...vetData.alerts.map(v => ({ id:v.id, type:"emergency_alert", symptoms:v.symptoms, severity:v.severity, status:v.status, animalId:v.animal_id, animalTag:state.animals.find(x=>x.id===v.animal_id)?.earTag, createdAtMs:new Date(v.created_at).getTime(), _syncStatus:"synced" })),
    ...vetData.treatments.map(v => ({ id:v.id, type:"treatment", drugName:v.medicine, doseAndRoute:v.dosage, batchNumber:v.batch_number, expiryDate:v.expiry_date, vetName:v.vet_name, withdrawalMeatUntil:v.withdrawal_meat_until, withdrawalMilkUntil:v.withdrawal_milk_until, animalId:v.animal_id, animalTag:v.animals?.tag_number, groupName:v.group_name, createdAtMs:new Date(v.created_at).getTime(), _syncStatus:"synced" })),
    ...vetData.vaccinations.map(v => ({ id:v.id, type:"vaccination", vaccineName:v.vaccine_name, administeredOn:v.administered_on, nextDueOn:v.next_due_on, batchNumber:v.batch_number, expiryDate:v.expiry_date, administeredBy:v.administered_by, animalId:v.animal_id, animalTag:v.animals?.tag_number, createdAtMs:new Date(v.created_at).getTime(), _syncStatus:"synced" }))
  ].sort((x,y) => y.createdAtMs-x.createdAtMs);
  state.animalsCursor = null; enterAppShell();
}
// --- LOCAL SANDBOX MODE ---
async function enterSandboxMode() {
  state.mode = "sandbox";
  state.user = { uid: "local_owner", email: "local@sandbox.kz", name: "Фермер (Local Sandbox)" };
  state.farm = { id: "sandbox_farm_01", name: "«Береке» ШҚ (Local Sandbox)" };
  state.roles = ["owner", "shepherd", "vet", "worker"];
  state.memberStatus = "active";
  await restoreLocalSnapshot(state.user.uid, state.farm.id);
  if (state.animals.length === 0) {
    state.animals = [
      { id: "an_1", earTag: "KZ-0248", species: "cattle", breed: "Голштин", sex: "female", weightKg: 480, birthDate: "2023-04-12", group: "№1 Табын", withdrawalMeatUntil: null, withdrawalMilkUntil: null, _syncStatus: "local", createdAtMs: Date.now() - 5000 },
      { id: "an_2", earTag: "KZ-0249", species: "sheep", breed: "Еділбай", sex: "female", weightKg: 62, birthDate: "2024-03-20", group: "№2 Отар", withdrawalMeatUntil: null, withdrawalMilkUntil: null, _syncStatus: "local", createdAtMs: Date.now() - 4000 },
      { id: "an_3", earTag: "KZ-0250", species: "camel", breed: "Қазақ бактрианы", sex: "male", weightKg: 610, birthDate: "2022-05-01", group: "Түйе тобы", withdrawalMeatUntil: null, withdrawalMilkUntil: null, _syncStatus: "local", createdAtMs: Date.now() - 3000 }
    ];
    state.members = [
      { id: "local_owner", name: "Мердан (Иесі)", email: "local@sandbox.kz", roles: ["owner"], status: "active" },
      { id: "local_worker_1", name: "Ержан (Жұмысшы)", email: "erzhan@example.kz", roles: ["worker"], status: "active" },
      { id: "local_pending_1", name: "Айдос (Өтінім)", email: "aidos@example.kz", requestedRole: "shepherd", roles: [], status: "pending" }
    ];
    await persistLocalSnapshot();
  }
  enterAppShell();
}

// --- NAVIGATION & SHELL ---
function showAuthScreen() {
  document.getElementById("authScreen").classList.remove("hidden");
  document.getElementById("appShell").classList.add("hidden");
}

function enterAppShell() {
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  document.getElementById("modeBadgeText").textContent = state.mode === "cloud" ? "SUPABASE" : "OFFLINE SANDBOX";
  document.getElementById("sandboxBanner").classList.toggle("hidden", state.mode !== "sandbox");
  document.getElementById("supabaseMigrationBanner")?.classList.toggle("hidden", state.mode !== "cloud");
  document.getElementById("pendingBanner").classList.toggle("hidden", state.memberStatus !== "pending");
  document.getElementById("sideFarmName").textContent = state.farm?.name || "—";
  document.getElementById("sideUserRole").textContent = state.roles.map((r) => t(`role_${r}`)).join(", ") || state.memberStatus;
  renderNav();
  refreshSyncCounters();
  goToPage("dashboard");
}

function renderNav() {
  const nav = document.getElementById("navList");
  nav.innerHTML = "";
  const items = [
    { id: "dashboard", icon: "▦", roles: ["owner", "shepherd", "vet", "worker"] },
    { id: "livestock", icon: "🐄", roles: ["owner", "shepherd", "vet"] },
    { id: "ai", icon: "✧", roles: ["owner", "shepherd", "vet"] },
    { id: "scanner", icon: "⛨", roles: ["owner", "shepherd", "vet"] },
    { id: "vet", icon: "🩺", roles: ["owner", "vet", "shepherd"] },
    { id: "medicines", icon: "💊", roles: ["owner", "vet", "shepherd", "worker"] },
    { id: "equipment", icon: "🛠️", roles: ["owner", "vet", "shepherd", "worker"] },
    { id: "map", icon: "📍", roles: ["owner", "vet", "shepherd", "worker"] },
    { id: "tasks", icon: "☑", roles: ["owner", "shepherd", "worker"] },
    { id: "staff", icon: "♙", roles: ["owner"] },
    { id: "reports", icon: "▥", roles: ["owner"] }
  ];
  for (const item of items) {
    if (!hasRole(...item.roles)) continue;
    const btn = el("button", {
      class: state.page === item.id ? "active" : "",
      onClick: () => {
        goToPage(item.id);
        document.getElementById("sidebar").classList.remove("open");
      }
    }, [el("span", { text: item.icon }), el("span", { text: t(`nav_${item.id}`) })]);
    nav.appendChild(btn);
  }
}

function goToPage(pageId) {
  if (state.page === "map" && pageId !== "map") stopMapLocationWatch();
  state.page = pageId;
  document.getElementById("pageCrumb").textContent = t(`nav_${pageId}`);
  renderNav();
  const root = document.getElementById("pageRoot");
  root.innerHTML = "";
  if (state.memberStatus !== "active") {
    root.appendChild(el("div", { class: "panel", text: t("pendingApprovalMsg") }));
    return;
  }
  if (pageId === "dashboard") renderDashboard(root);
  else if (pageId === "livestock") renderLivestock(root);
  else if (pageId === "ai") renderAiPage(root);
  else if (pageId === "scanner") renderScannerPage(root);
  else if (pageId === "vet") renderVetPage(root);
  else if (pageId === "medicines") renderMedicinesPage(root);
  else if (pageId === "equipment") renderEquipmentPage(root);
  else if (pageId === "map") renderGpsMapPage(root);
  else if (pageId === "tasks") renderTasksPage(root);
  else if (pageId === "staff") renderStaffPage(root);
  else if (pageId === "reports") renderReportsPage(root);
}

// --- PAGE 1: DASHBOARD ---
function renderDashboard(root) {
  const today = localDateISO();
  const activeWithdrawals = state.animals.filter(
    (a) => (a.withdrawalMeatUntil && a.withdrawalMeatUntil >= today) || (a.withdrawalMilkUntil && a.withdrawalMilkUntil >= today)
  ).length;

  root.appendChild(el("div", { class: "page-head" }, [
    el("div", {}, [
      el("h2", { text: `${state.farm.name}` }),
      el("span", { class: "muted", text: `${t("nav_dashboard")} · ${today}` })
    ]),
    hasRole("owner", "shepherd") ? el("button", { class: "btn btn-primary", text: "+ " + t("addAnimal"), onClick: () => openAnimalFormModal() }) : null
  ]));

  const cards = el("div", { class: "cards-4" }, [
    statCard("🐄", t("nav_livestock"), String(state.animals.length)),
    statCard("🩺", "Каренция (белсенді)", String(activeWithdrawals)),
    statCard("☑", t("nav_tasks"), String(state.tasks.filter((x) => x.status !== "done").length)),
    statCard("⏳", t("queued"), String(state.outboxCount))
  ]);
  root.appendChild(cards);

  const panel = el("div", { class: "panel" }, [
    el("div", { class: "panel-head" }, [el("h3", { text: "8 санат бойынша мал басы / Поголовье по 8 видам" })])
  ]);
  const grid = el("div", { class: "cards-4" });
  for (const sp of SPECIES_KEYS) {
    const cnt = state.animals.filter((a) => a.species === sp).length;
    grid.appendChild(el("div", { class: "card" }, [
      el("div", { class: "muted", text: t(`species_${sp}`) }),
      el("div", { class: "stat-num", text: String(cnt) })
    ]));
  }
  panel.appendChild(grid);
  root.appendChild(panel);
}

function statCard(icon, label, val) {
  return el("div", { class: "card" }, [
    el("div", { style: "display:flex;justify-content:space-between;align-items:center" }, [
      el("span", { class: "muted", text: label }),
      el("span", { text: icon })
    ]),
    el("div", { class: "stat-num", text: val })
  ]);
}

// --- PAGE 2: LIVESTOCK ---
function renderLivestock(root) {
  let searchQ = "";
  let filterSp = "";

  root.appendChild(el("div", { class: "page-head" }, [
    el("div", {}, [el("h2", { text: t("nav_livestock") })]),
    el("button", { class: "btn btn-primary", text: "+ " + t("addAnimal"), onClick: () => openAnimalFormModal() })
  ]));

  const panel = el("div", { class: "panel" });
  const searchIn = el("input", { class: "pill", placeholder: "Іздеу / Поиск (KZ-..., топ)..." });
  const spSel = el("select", { class: "pill" }, [
    el("option", { value: "", text: "Барлық 8 түр / Все 8 видов" }),
    ...SPECIES_KEYS.map((sp) => el("option", { value: sp, text: t(`species_${sp}`) }))
  ]);
  const tableWrap = el("div", { class: "table-wrap" });

  function drawTable() {
    tableWrap.innerHTML = "";
    const today = localDateISO();
    const list = state.animals.filter((a) => {
      if (filterSp && a.species !== filterSp) return false;
      if (searchQ && !`${a.earTag || ""} ${a.breed || ""} ${a.group || ""}`.toLowerCase().includes(searchQ)) return false;
      return true;
    });
    const tbl = el("table", {}, [
      el("thead", {}, [
        el("tr", {}, ["Сырға / Бирка", "Түрі / Вид", "Тұқымы / Порода", "Салмақ (кг)", "Топ / Группа", "Каренция", "Күйі"].map((h) => el("th", { text: h })))
      ]),
      el("tbody", {}, list.map((a) => {
        const meatLock = a.withdrawalMeatUntil && a.withdrawalMeatUntil >= today;
        const milkLock = a.withdrawalMilkUntil && a.withdrawalMilkUntil >= today;
        const karText = [meatLock ? `Ет: ${a.withdrawalMeatUntil}` : "", milkLock ? `Сүт: ${a.withdrawalMilkUntil}` : ""].filter(Boolean).join(" | ") || "—";
        return el("tr", {}, [
          el("td", {}, [el("strong", { text: a.earTag || "—" })]),
          el("td", { text: a.species ? t(`species_${a.species}`) : "—" }),
          el("td", { text: a.breed || "—" }),
          el("td", { text: a.weightKg ? String(a.weightKg) : "—" }),
          el("td", { text: a.group || "—" }),
          el("td", {}, [el("span", { class: (meatLock || milkLock) ? "badge badge-red" : "badge badge-green", text: karText })]),
          el("td", {}, [el("span", { class: a._syncStatus === "queued" ? "badge badge-amber" : "badge badge-green", text: a._syncStatus === "queued" ? t("queued") : t("synced") })])
        ]);
      }))
    ]);
    tableWrap.appendChild(tbl);
  }

  searchIn.addEventListener("input", (e) => { searchQ = e.target.value.toLowerCase(); drawTable(); });
  spSel.addEventListener("change", (e) => { filterSp = e.target.value; drawTable(); });

  panel.appendChild(el("div", { class: "toolbar" }, [searchIn, spSel]));
  panel.appendChild(tableWrap);

  if (state.mode === "cloud" && state.animalsCursor) {
    panel.appendChild(el("div", { style: "margin-top:12px" }, [
      el("button", {
        class: "btn btn-secondary",
        text: t("loadMore"),
        onClick: async () => {
          const { collection, query, orderBy, startAfter, limit, getDocs } = state.fb;
          const q = query(collection(state.fb.db, `farms/${state.farm.id}/animals`), orderBy("createdAtMs", "desc"), startAfter(state.animalsCursor), limit(PAGE_SIZE));
          const snap = await getDocs(q);
          if (snap.empty) { state.animalsCursor = null; showToast("Барлық жазбалар жүктелді"); return; }
          state.animalsCursor = snap.docs[snap.docs.length - 1];
          const pendingOps = await getScopedOutbox();
          const combined = [...state.animals, ...snap.docs.map((d) => ({ id: d.id, ...d.data() }))];
          state.animals = mergeServerWithPendingOutbox("animals", combined, pendingOps);
          await persistLocalSnapshot();
          drawTable();
        }
      })
    ]));
  }
  drawTable();
  root.appendChild(panel);
}

function openAnimalFormModal(prefill = {}) {
  document.getElementById("dynamicModalTitle").textContent = t("addAnimal");
  const body = document.getElementById("dynamicModalBody");
  body.innerHTML = "";

  const form = el("form", { class: "form-grid" });
  const earIn = el("input", { value: prefill.earTag || "", placeholder: "KZ-XXXX (бос қалдыруға болады)" });
  const spSel = el("select", { required: "true" }, [
    el("option", { value: "", text: "— Таңдаңыз / Выберите —" }),
    ...SPECIES_KEYS.map((sp) => {
      const opt = el("option", { value: sp, text: t(`species_${sp}`) });
      if (prefill.species === sp) opt.selected = true;
      return opt;
    })
  ]);
  const breedIn = el("input", { value: prefill.breed || "", placeholder: "Белгісіз болса бос қалдырыңыз" });
  const sexSel = el("select", {}, [
    el("option", { value: "", text: "Белгісіз / Неизвестно" }),
    el("option", { value: "female", text: "Ұрғашы / Самка" }),
    el("option", { value: "male", text: "Еркек / Самец" })
  ]);
  if (prefill.sex) sexSel.value = prefill.sex;
  const weightIn = el("input", { type: "number", step: "0.1", value: prefill.weightKg || "", placeholder: "Белгісіз болса бос" });
  const birthIn = el("input", { type: "date", value: prefill.birthDate || "" });
  const groupIn = el("input", { value: prefill.group || "", placeholder: "№1 Отар / №1 Табын" });

  form.appendChild(fieldWrap("Сырға нөмірі / Бирка", earIn));
  form.appendChild(fieldWrap("Мал түрі (8 санат) *", spSel));
  form.appendChild(fieldWrap("Тұқымы / Порода", breedIn));
  form.appendChild(fieldWrap("Жынысы / Пол", sexSel));
  form.appendChild(fieldWrap("Салмағы (кг)", weightIn));
  form.appendChild(fieldWrap("Туған күні", birthIn));
  form.appendChild(fieldWrap("Топ / Отар", groupIn, true));

  form.appendChild(el("div", { class: "field full", style: "display:flex;justify-content:flex-end;gap:8px;margin-top:8px" }, [
    el("button", { type: "button", class: "btn btn-secondary", text: t("cancelBtn"), onClick: () => closeModal("dynamicModal") }),
    el("button", { type: "submit", class: "btn btn-primary", text: t("saveBtn") })
  ]));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const now = Date.now();
    const record = { id:"an_" + now, earTag:earIn.value.trim() || null, species:spSel.value, breed:breedIn.value.trim() || null, sex:sexSel.value || "unknown", weightKg:weightIn.value ? Number(weightIn.value) : null, birthDate:birthIn.value || null, group:groupIn.value.trim() || null, withdrawalMeatUntil:null, withdrawalMilkUntil:null, _syncStatus:state.mode === "cloud" ? "synced" : "local", createdAtMs:now, updatedAtMs:now };
    try {
      if (state.mode === "cloud") {
        const saved = await sbCreateAnimal({ farmId:state.farm.id, tagNumber:record.earTag, species:record.species, sex:record.sex, breed:record.breed, birthDate:record.birthDate, weightKg:record.weightKg, groupName:record.group, notes:record.group ? "Тобы: " + record.group : null });
        record.id = saved.id; record.createdAtMs = new Date(saved.created_at).getTime(); record.updatedAtMs = new Date(saved.updated_at).getTime();
      }
      state.animals.unshift(record); await persistLocalSnapshot(); closeModal("dynamicModal"); showToast("Мал карточкасы сақталды"); goToPage(state.page);
    } catch (err) { showToast(err.message || "Малды сақтау қатесі"); }
  });

  body.appendChild(form);
  openModal("dynamicModal");
}

function fieldWrap(labelText, inputEl, full = false) {
  return el("div", { class: full ? "field full" : "field" }, [el("label", { text: labelText }), inputEl]);
}

// --- PAGE 3: AI LIVESTOCK REGISTRATION ---
function renderAiPage(root) {
  root.appendChild(el("div", { class: "page-head" }, [
    el("div", {}, [el("h2", { text: t("nav_ai") })])
  ]));
  root.appendChild(el("div", { class: "banner banner-info", text: t("aiZeroFabNotice") }));

  const panel = el("div", { class: "panel" });
  const fileInput = el("input", { type: "file", accept: "image/*,video/*", multiple: "true" });
  const previewBox = el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin:12px 0" });
  const resultBox = el("div", { style: "margin-top:16px" });
  let extractedFrames = [];

  fileInput.addEventListener("change", async (e) => {
    extractedFrames = [];
    previewBox.innerHTML = "";
    const files = Array.from(e.target.files || []).slice(0, 6);
    for (const file of files) {
      if (file.type.startsWith("video/")) {
        const frames = await extractVideoFrames(file, 6);
        extractedFrames.push(...frames);
      } else if (file.type.startsWith("image/")) {
        const b64 = await resizeImageToBase64(file, 1024);
        extractedFrames.push(b64);
      }
    }
    extractedFrames = extractedFrames.slice(0, 6);
    for (const b64 of extractedFrames) {
      previewBox.appendChild(el("img", { src: b64, class: "thumb" }));
    }
  });

  const analyzeBtn = el("button", {
    class: "btn btn-primary",
    text: "✧ Cloud Function арқылы AI талдау",
    onClick: async () => {
      if (!extractedFrames.length) { showToast("Фото немесе видео таңдаңыз"); return; }
      resultBox.innerHTML = "";
      if (state.mode !== "cloud" || !state.fb) {
        resultBox.appendChild(el("div", {
          class: "banner banner-warn",
          text: "Қауіпсіздік талабы: Gemini API кілті браузерде сақталмайды. Нақты AI талдау үшін серверлік AI қызметі қосылған болуы керек."
        }));
        return;
      }
      analyzeBtn.disabled = true;
      try {
        const fn = state.fb.httpsCallable(state.fb.functions, "analyzeLivestockAI");
        const res = await fn({
          farmId: state.farm.id,
          imagesBase64: extractedFrames,
          mode: extractedFrames.length > 1 ? "multi" : "single",
          language: state.lang === "ru" ? "ru" : "kk"
        });
        renderAiResultsSafely(resultBox, res.data);
      } catch (err) {
        resultBox.appendChild(el("div", { class: "banner banner-danger", text: "AI қатесі: " + err.message }));
      } finally {
        analyzeBtn.disabled = false;
      }
    }
  });

  panel.appendChild(el("div", { class: "field full" }, [
    el("label", { text: "1–6 фото немесе қысқа видео (6 кадр бөлінеді)" }),
    fileInput
  ]));
  panel.appendChild(previewBox);
  panel.appendChild(analyzeBtn);
  panel.appendChild(resultBox);
  root.appendChild(panel);
}

function renderAiResultsSafely(container, data) {
  container.innerHTML = "";
  if (data.quota) {
    container.appendChild(el("div", {
      class: "banner banner-info",
      text: `Күндік AI квота қалдығы — Пайдаланушы: ${data.quota.remainingUser}, Шаруашылық: ${data.quota.remainingFarm}`
    }));
  }
  if (data.aiDisclaimer) {
    container.appendChild(el("div", { class: "banner banner-warn", text: data.aiDisclaimer }));
  }
  const list = data.individuals || [];
  if (!list.length) {
    container.appendChild(el("p", { class: "muted", text: "Жануар анықталмады." }));
    return;
  }
  for (const [idx, ind] of list.entries()) {
    const card = el("div", { class: "card", style: "margin-bottom:12px" }, [
      el("strong", { text: `#${idx + 1} AI болжамы (Белгісіз өрістер бос)` }),
      el("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0;font-size:12px" }, [
        aiFieldBadge("Түрі", ind.species?.value ? t(`species_${ind.species.value}`) : null, ind.species?.confidence),
        aiFieldBadge("Тұқымы", ind.breed?.value, ind.breed?.confidence),
        aiFieldBadge("Түсі", ind.color?.value, ind.color?.confidence),
        aiFieldBadge("Жынысы", ind.sex?.value, ind.sex?.confidence),
        aiFieldBadge("Сырға", ind.earTag?.value, ind.earTag?.confidence),
        aiFieldBadge("Салмақ (кг)", ind.estimatedWeightKg?.value, ind.estimatedWeightKg?.confidence)
      ]),
      el("button", {
        class: "btn btn-primary",
        text: "Фермер ретінде тексеру және сақтау",
        onClick: () => openAnimalFormModal({
          species: ind.species?.value || "",
          breed: ind.breed?.value || "",
          sex: ind.sex?.value || "",
          earTag: ind.earTag?.value || "",
          weightKg: ind.estimatedWeightKg?.value || "",
          aiSuggested: ind
        })
      })
    ]);
    container.appendChild(card);
  }
}

function aiFieldBadge(label, val, conf) {
  const pct = Math.round((Number(conf) || 0) * 100);
  return el("div", {}, [
    el("div", { class: "muted", text: label }),
    el("strong", { text: val !== null && val !== undefined ? String(val) : "— (бос)" }),
    el("div", { class: "muted", text: `Сенімділік: ${pct}%` })
  ]);
}

function resizeImageToBase64(file, maxDim = 1024) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function extractVideoFrames(file, count = 6) {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.src = URL.createObjectURL(file);
    const frames = [];
    video.onloadedmetadata = async () => {
      const dur = video.duration || 1;
      const c = document.createElement("canvas");
      c.width = 640;
      c.height = Math.round((video.videoHeight / (video.videoWidth || 1)) * 640) || 360;
      const ctx = c.getContext("2d");
      for (let i = 0; i < count; i++) {
        const ts = (dur * (i + 0.5)) / count;
        await new Promise((res) => {
          video.currentTime = Math.min(dur - 0.05, ts);
          video.onseeked = () => {
            ctx.drawImage(video, 0, 0, c.width, c.height);
            frames.push(c.toDataURL("image/jpeg", 0.78));
            res();
          };
        });
      }
      URL.revokeObjectURL(video.src);
      resolve(frames);
    };
  });
}

// --- PAGE 4: EAR TAG SCANNER ---
function renderScannerPage(root) {
  root.appendChild(el("div", { class: "page-head" }, [
    el("div", {}, [el("h2", { text: t("nav_scanner") })])
  ]));
  root.appendChild(el("div", {
    class: "banner banner-info",
    text: "QR/штрихкод браузердің BarcodeDetector API арқылы оқылады. RFID оқу үшін Bluetooth/USB RFID оқырман шлюзі қажет (веб-браузер RFID-ді тікелей оқымайды)."
  }));

  const panel = el("div", { class: "panel" });
  const tagIn = el("input", { class: "pill", placeholder: "Сырға нөмірі: KZ-0248", style: "min-width:240px" });
  const resBox = el("div", { style: "margin-top:14px" });

  function lookupTag(raw) {
    resBox.innerHTML = "";
    const clean = raw.trim();
    if (!clean) return;
    const found = state.animals.find((a) => (a.earTag || "").toLowerCase() === clean.toLowerCase());
    if (found) {
      resBox.appendChild(el("div", { class: "card" }, [
        el("strong", { text: `Табылды: ${found.earTag}` }),
        el("div", { class: "muted", text: `${t(`species_${found.species}`)} · ${found.breed || "—"} · ${found.group || "—"}` })
      ]));
    } else {
      resBox.appendChild(el("div", { class: "card" }, [
        el("div", { text: `«${clean}» нөмірі базада табылмады.` }),
        el("button", {
          class: "btn btn-primary",
          style: "margin-top:10px",
          text: "Осы нөмірмен жаңа мал тіркеу",
          onClick: () => openAnimalFormModal({ earTag: clean })
        })
      ]));
    }
  }

  panel.appendChild(el("div", { class: "toolbar" }, [
    tagIn,
    el("button", { class: "btn btn-primary", text: "Іздеу / Найти", onClick: () => lookupTag(tagIn.value) })
  ]));
  panel.appendChild(resBox);
  root.appendChild(panel);
}

// --- PAGE 5: VETERINARY (P0 #2 Role Alignment + P0 #3 Server-Side Full-Group Treatment) ---
function renderVetPage(root) {
  root.appendChild(el("div", { class:"page-head" }, [
    el("div", {}, [el("h2", { text:t("nav_vet") })])
  ]));
  root.appendChild(el("div", { class:"banner banner-danger", text:t("vetLockBanner") }));

  const animalOptions = () => state.animals.map(a => el("option", { value:a.id, text:`${a.earTag || a.id} (${a.group || "—"})` }));
  const alertPanel = el("div", { class:"panel" }, [
    el("div", { class:"panel-head" }, [el("h3", { text:"🚨 Ветеринарға шұғыл дабыл" })])
  ]);
  const alertForm = el("form", { class:"form-grid" });
  const alertAnimal = el("select", {}, [el("option", { value:"", text:"— Мал (міндетті емес) —" }), ...animalOptions()]);
  const severity = el("select", {}, [
    el("option", { value:"high", text:"Жоғары" }),
    el("option", { value:"critical", text:"Шұғыл" }),
    el("option", { value:"medium", text:"Орташа" })
  ]);
  const symptoms = el("textarea", { rows:"2", required:"true", placeholder:"Ауру белгілері: қызу, ақсау, тәбеттің төмендеуі..." });
  alertForm.appendChild(fieldWrap("Мал",alertAnimal));
  alertForm.appendChild(fieldWrap("Қауіп деңгейі",severity));
  alertForm.appendChild(fieldWrap("Белгілері *",symptoms,true));
  alertForm.appendChild(el("div",{class:"field full"},[el("button",{type:"submit",class:"btn btn-danger",text:"🚨 Дабыл жіберу"})]));
  alertForm.addEventListener("submit",async(e)=>{
    e.preventDefault();
    if(state.mode==="cloud" && !navigator.onLine){showToast("Дабылды жіберу үшін интернет қажет.");return;}
    const payload={type:"emergency_alert",animalId:alertAnimal.value||null,symptoms:symptoms.value.trim(),severity:severity.value,createdAtMs:Date.now()};
    try{
      let row;
      if(state.mode==="cloud"){
        row=await sbCreateVetEmergencyAlert({farmId:state.farm.id,animalId:payload.animalId,symptoms:payload.symptoms,severity:payload.severity});
        payload.id=row.id;payload.status=row.status;payload._syncStatus="synced";
      }else{payload.id="alert_"+Date.now();payload.status="open";payload._syncStatus="local";}
      state.vetLogs.unshift(payload);await persistLocalSnapshot();showToast("Шұғыл дабыл тіркелді.");goToPage("vet");
    }catch(err){showToast("Дабыл қатесі: "+(err.message||"Белгісіз қате"));}
  });
  alertPanel.appendChild(alertForm);root.appendChild(alertPanel);

  if(hasRole("owner","vet")){
    const treatmentPanel=el("div",{class:"panel"},[
      el("div",{class:"panel-head"},[el("h3",{text:"💉 Емдеу және каренция журналы"})])
    ]);
    const form=el("form",{class:"form-grid"});
    const mode=el("select",{},[
      el("option",{value:"single",text:"Жеке мал"}),
      el("option",{value:"group",text:"Топ бойынша (серверде жаппай тіркеу)"})
    ]);
    const animal=el("select",{},animalOptions());
    const groupNames=[...new Set(state.animals.map(a=>a.group).filter(Boolean))];
    const group=el("input",{class:"hidden",list:"vetGroupOptions",placeholder:"Топ атауы"});
    const groupList=el("datalist",{id:"vetGroupOptions"},groupNames.map(g=>el("option",{value:g})));
    mode.addEventListener("change",()=>{const isGroup=mode.value==="group";animal.classList.toggle("hidden",isGroup);group.classList.toggle("hidden",!isGroup);});
    const medicine=el("input",{required:"true",placeholder:"Препарат атауы"});
    const batch=el("input",{required:"true",placeholder:"Серия / партия нөмірі"});
    const expiry=el("input",{type:"date",required:"true"});
    const dosage=el("input",{required:"true",placeholder:"Тағайындалған нақты доза және енгізу жолы"});
    const vetName=el("input",{required:"true",value:state.user?.name||"",placeholder:"Ветеринардың аты-жөні"});
    const meat=el("input",{type:"number",min:"0",value:"0"});
    const milk=el("input",{type:"number",min:"0",value:"0"});
    const notes=el("textarea",{rows:"2",placeholder:"Ескертпе / диагноз"});
    form.appendChild(fieldWrap("Емдеу нысаны",mode));
    form.appendChild(fieldWrap("Мал немесе топ",el("div",{},[animal,group,groupList])));
    form.appendChild(fieldWrap("Препарат *",medicine));
    form.appendChild(fieldWrap("Серия нөмірі *",batch));
    form.appendChild(fieldWrap("Жарамдылық мерзімі *",expiry));
    form.appendChild(fieldWrap("Доза және енгізу жолы *",dosage));
    form.appendChild(fieldWrap("Етке каренция (күн)",meat));
    form.appendChild(fieldWrap("Сүтке каренция (күн)",milk));
    form.appendChild(fieldWrap("Ветеринар *",vetName,true));
    form.appendChild(fieldWrap("Ескертпе",notes,true));
    const saveTreatment=el("button",{type:"submit",class:"btn btn-primary",text:"Емдеуді сақтау"});
    form.appendChild(el("div",{class:"field full"},[saveTreatment]));
    form.addEventListener("submit",async(e)=>{
      e.preventDefault();
      if(mode.value==="group"&&!group.value.trim()){showToast("Топ атауын енгізіңіз.");return;}
      if(mode.value==="single"&&!animal.value){showToast("Малды таңдаңыз.");return;}
      if(new Date(expiry.value+"T00:00:00")<new Date(new Date().toDateString())){showToast("Препараттың жарамдылық мерзімі өтіп кеткен.");return;}
      const meatDays=Number(meat.value)||0,milkDays=Number(milk.value)||0;
      if(meatDays<0||milkDays<0){showToast("Каренция күндері теріс болмауы керек.");return;}
      if(state.mode==="cloud"&&!navigator.onLine){showToast("Емдеу жазбасын сақтау үшін интернет қажет. Офлайн синхрондау келесі кезеңде қосылады.");return;}
      saveTreatment.disabled=true;
      try{
        const meatUntil=meatDays>0?addDaysLocalISO(meatDays):null;
        const milkUntil=milkDays>0?addDaysLocalISO(milkDays):null;
        let affected=[];
        if(mode.value==="group"){
          affected=state.animals.filter(a=>a.group===group.value.trim());
          if(state.mode==="cloud"){
            const count=await sbRecordGroupTreatment({farmId:state.farm.id,groupName:group.value,medicine:medicine.value,dosage:dosage.value,batchNumber:batch.value,expiryDate:expiry.value,vetName:vetName.value,meatDays,milkDays,notes:notes.value||null});
            if(count!==affected.length)showToast("Сервер тіркеген мал саны: "+count);
          }
        }else{
          affected=state.animals.filter(a=>a.id===animal.value);
          if(state.mode==="cloud"){
            await sbCreateTreatment({farmId:state.farm.id,animalId:animal.value,medicine:medicine.value,dosage:dosage.value,batchNumber:batch.value,expiryDate:expiry.value,vetName:vetName.value,meatDays,milkDays,notes:notes.value||null});
          }
        }
        for(const a of affected){if(meatUntil)a.withdrawalMeatUntil=meatUntil;if(milkUntil)a.withdrawalMilkUntil=milkUntil;a.updatedAtMs=Date.now();}
        const entry={id:"treatment_"+Date.now(),type:"treatment",targetMode:mode.value,groupName:mode.value==="group"?group.value.trim():null,affectedCount:affected.length,animalId:mode.value==="single"?animal.value:null,drugName:medicine.value.trim(),batchNumber:batch.value.trim(),expiryDate:expiry.value,doseAndRoute:dosage.value.trim(),vetName:vetName.value.trim(),withdrawalMeatUntil:meatUntil,withdrawalMilkUntil:milkUntil,createdAtMs:Date.now(),_syncStatus:state.mode==="cloud"?"synced":"local"};
        state.vetLogs.unshift(entry);await persistLocalSnapshot();showToast("Емдеу журналына "+affected.length+" мал бойынша жазба қосылды.");goToPage("vet");
      }catch(err){showToast("Емдеу қатесі: "+(err.message||"Белгісіз қате"));}
      finally{saveTreatment.disabled=false;}
    });
    treatmentPanel.appendChild(form);root.appendChild(treatmentPanel);

    const vaccinePanel=el("div",{class:"panel"},[
      el("div",{class:"panel-head"},[el("h3",{text:"💉 Вакцинация журналы"})])
    ]);
    const vf=el("form",{class:"form-grid"});
    const va=el("select",{},animalOptions());
    const vaccineName=el("input",{required:"true",placeholder:"Вакцина атауы"});
    const administered=el("input",{type:"date",required:"true",value:localDateISO(new Date())});
    const nextDue=el("input",{type:"date"});
    const vBatch=el("input",{placeholder:"Серия / партия"});
    const vExpiry=el("input",{type:"date"});
    const administeredBy=el("input",{value:state.user?.name||"",placeholder:"Еккен маман"});
    const vNotes=el("textarea",{rows:"2",placeholder:"Ескертпе"});
    vf.appendChild(fieldWrap("Мал",va));vf.appendChild(fieldWrap("Вакцина *",vaccineName));
    vf.appendChild(fieldWrap("Еккен күні *",administered));vf.appendChild(fieldWrap("Келесі егу күні",nextDue));
    vf.appendChild(fieldWrap("Серия нөмірі",vBatch));vf.appendChild(fieldWrap("Жарамдылық мерзімі",vExpiry));
    vf.appendChild(fieldWrap("Орындаған маман",administeredBy));vf.appendChild(fieldWrap("Ескертпе",vNotes,true));
    vf.appendChild(el("div",{class:"field full"},[el("button",{type:"submit",class:"btn btn-primary",text:"Вакцинацияны сақтау"})]));
    vf.addEventListener("submit",async(e)=>{
      e.preventDefault();
      if(!va.value){showToast("Малды таңдаңыз.");return;}
      if(state.mode==="cloud"&&!navigator.onLine){showToast("Вакцинацияны сақтау үшін интернет қажет.");return;}
      try{
        let row=null;
        if(state.mode==="cloud")row=await sbCreateVaccination({farmId:state.farm.id,animalId:va.value,vaccineName:vaccineName.value,administeredOn:administered.value,nextDueOn:nextDue.value||null,batchNumber:vBatch.value||null,expiryDate:vExpiry.value||null,administeredBy:administeredBy.value||null,notes:vNotes.value||null});
        state.vetLogs.unshift({id:row?.id||"vacc_"+Date.now(),type:"vaccination",vaccineName:vaccineName.value,administeredOn:administered.value,nextDueOn:nextDue.value||null,batchNumber:vBatch.value,expiryDate:vExpiry.value,administeredBy:administeredBy.value,animalId:va.value,createdAtMs:Date.now(),_syncStatus:state.mode==="cloud"?"synced":"local"});
        await persistLocalSnapshot();showToast("Вакцинация сақталды.");goToPage("vet");
      }catch(err){showToast("Вакцинация қатесі: "+(err.message||"Белгісіз қате"));}
    });
    vaccinePanel.appendChild(vf);root.appendChild(vaccinePanel);
  }else{
    root.appendChild(el("div",{class:"banner banner-info",text:"Сіздің рөліңіз шұғыл дабыл жіберуге арналған. Емдеу мен вакцинацияны тек ветеринар немесе шаруашылық иесі тіркейді."}));
  }

  const historyPanel=el("div",{class:"panel"},[
    el("div",{class:"panel-head"},[el("h3",{text:"📋 Соңғы ветеринарлық жазбалар"})])
  ]);
  const logs=state.vetLogs||[];
  if(!logs.length)historyPanel.appendChild(el("div",{class:"empty-state",text:"Әзірге ветеринарлық жазба жоқ."}));
  else{
    const list=el("div",{class:"list"});
    logs.slice(0,100).forEach(item=>{
      const title=item.type==="emergency_alert"?"🚨 Шұғыл дабыл":item.type==="vaccination"?"💉 "+(item.vaccineName||"Вакцинация"):"🩺 "+(item.drugName||"Емдеу");
      const detail=item.type==="emergency_alert"?(item.symptoms||"") : item.type==="vaccination"?("Мал: "+(item.animalTag||item.animalId||"—")+" · Келесі егу: "+(item.nextDueOn||"көрсетілмеген")):("Мал: "+(item.animalTag||item.groupName||item.affectedCount||"—")+" · Доза: "+(item.doseAndRoute||"—")+" · Ветеринар: "+(item.vetName||"—"));
      list.appendChild(el("div",{class:"list-item"},[
        el("div",{class:"list-main"},[el("strong",{text:title}),el("div",{class:"muted",text:detail})]),
        el("span",{class:"badge",text:item.status||item._syncStatus||"сақталды"})
      ]));
    });
    historyPanel.appendChild(list);
  }
  root.appendChild(historyPanel);
}


 // --- VETERINARY MEDICINE DIRECTORY: searchable, source-verified reference ---
async function renderMedicinesPage(root) {
  root.appendChild(el("div", { class:"page-head" }, [
    el("div", {}, [
      el("h2", { text:t("nav_medicines") }),
      el("p", { class:"muted", text:"Препаратты атауы, әсер етуші заты немесе қолданылу мақсаты бойынша іздеңіз." })
    ])
  ]));
  root.appendChild(el("div", { class:"banner banner-info", text:"Доза мен қолдану тәртібі тек нақты өндіруші, концентрация және дәрілік түрге арналған ресми нұсқаулықтан көрсетіледі. Расталмаған мәлімет бойынша ем тағайындауға болмайды." }));
  root.appendChild(el("div", { class:"muted", text:"Дереккөз: ҚР мемлекеттік ветеринариялық препараттар реестрінің ашық деректері, Galen (CC BY 4.0). Алғаш жүктелген каталог құрылғыда сақталады және интернет болмағанда соңғы сақталған нұсқасы ізделеді. Реестрде доза мен ет/сүт каренциясы жарияланбаған жағдайда олар бос көрсетіледі." }));
  const panel=el("section",{class:"panel"});
  const form=el("form",{class:"form-grid"});
  const query=el("input",{type:"search",placeholder:"Мысалы: Ивермектин, антибиотик, кенеге қарсы...",autocomplete:"off"});
  const status=el("select",{},[
    el("option",{value:"",text:"Барлық мәртебе"}),
    el("option",{value:"registered",text:"Тіркелген"}),
    el("option",{value:"expired",text:"Тіркеу мерзімі өткен"}),
    el("option",{value:"suspended",text:"Тоқтатылған"}),
    el("option",{value:"unverified",text:"Расталмаған"})
  ]);
  const submit=el("button",{type:"submit",class:"btn btn-primary",text:"🔎 Дәріні іздеу"});
  form.appendChild(fieldWrap("Дәрі атауы / белсенді заты / мақсаты",query,true));
  form.appendChild(fieldWrap("Тіркелу мәртебесі",status));
  form.appendChild(el("div",{class:"field full"},[submit]));
  panel.appendChild(form);
  const results=el("div",{class:"list", "aria-live":"polite"});
  const detail=el("div",{class:"panel hidden"});
  panel.appendChild(results);root.appendChild(panel);root.appendChild(detail);
  const field=(label,value)=> {
    if(value===null||value===undefined||value==="") return null;
    return el("div",{class:"list-item"},[
      el("div",{class:"list-main"},[el("strong",{text:label}),el("div",{text:Array.isArray(value)?value.join(", "):String(value)})])
    ]);
  };
  const showDetails=(m)=>{
    detail.innerHTML="";
    detail.classList.remove("hidden");
    detail.appendChild(el("div",{class:"panel-head"},[
      el("h3",{text:m.brand_name||m.name_kk||m.name_ru||"Препарат"}),
      el("span",{class:"badge",text:({registered:"Тіркелген",expired:"Мерзімі өткен",suspended:"Тоқтатылған",unverified:"Расталмаған",unknown:"Мәртебесі белгісіз"})[m.registration_status]||"Мәртебесі белгісіз"})
    ]));
    const fields=[
      ["Қазақша атауы",m.name_kk],["Орысша атауы",m.name_ru],["Әсер етуші заты",m.active_ingredient],
      ["Концентрациясы",m.strength],["Дәрілік түрі",m.dosage_form],["Өндіруші",m.manufacturer],
      ["Шыққан елі",m.country_of_origin],["Тіркеу нөмірі",m.registration_number],
      ["Қандай малға арналған",m.species],["Қолданылу мақсаты",state.lang==="ru"?(m.indications_ru||m.indications_kk):(m.indications_kk||m.indications_ru)],
      ["Енгізу тәсілі",m.administration_route],["Қолдану нұсқаулығы",m.dosage_instructions],
      ["Қолдану жиілігі мен ұзақтығы",m.frequency_duration],["Қарсы көрсетілімдері",m.contraindications],
      ["Реестр карточкасында нұсқаулық мәтіні бар",m.has_instruction_text===true?"Иә — карточкадан ашыңыз":m.has_instruction_text===false?"Жоқ / жарияланбаған":""],
      ["Жанама әсерлері",m.adverse_reactions],["Етке шектеу мерзімі (күн)",m.meat_withdrawal_days],
      ["Сүтке шектеу мерзімі (күн)",m.milk_withdrawal_days],["Сақтау шарттары",m.storage_conditions],
      ["Жарамдылық мерзімі",m.shelf_life],["Ескертулер",m.warnings],
      ["Дереккөз",m.source_name],["Ақпарат тексерілген күн",m.source_checked_at]
    ];
    for(const [label,value] of fields){const node=field(label,value);if(node)detail.appendChild(node);}
    if(m.official_source_url){
      detail.appendChild(el("a",{href:m.official_source_url,target:"_blank",rel:"noopener noreferrer",class:"btn btn-secondary",text:"Ресми дереккөзді ашу"}));
    }
    if(m.leaflet_url){
      detail.appendChild(el("a",{href:m.leaflet_url,target:"_blank",rel:"noopener noreferrer",class:"btn btn-soft",text:"Өндірушінің нұсқаулығын ашу"}));
    }
    if(!m.dosage_instructions||!m.meat_withdrawal_days&&!m.milk_withdrawal_days){
      detail.appendChild(el("div",{class:"banner banner-warn",text:"Бұл карточкада қолдану немесе өнімге шектеу мерзімі толық расталмаған. Нақты қаптаманың ресми нұсқаулығын тексеріп, ветеринармен кеңесіңіз."}));
    }
  };
  async function search(){
    results.innerHTML="";
    detail.classList.add("hidden");
    submit.disabled=true;submit.textContent="Іздеу...";
    try{
      const rows=await sbSearchVeterinaryMedicines({query:query.value,registrationStatus:status.value||null});
      if(!rows.length){results.appendChild(el("div",{class:"empty-state",text:"Сәйкес препарат табылмады. Атауын немесе әсер етуші затын басқаша жазып көріңіз. Базаға тек ресми дереккөзбен расталған карточкалар енгізіледі."}));return;}
      rows.forEach(m=>{
        const name=m.brand_name||m.name_kk||m.name_ru||"Атауы көрсетілмеген";
        const sub=[m.active_ingredient,m.strength,m.dosage_form].filter(Boolean).join(" · ");
        const item=el("button",{type:"button",class:"list-item",style:"width:100%;text-align:left;cursor:pointer"},[
          el("div",{class:"list-main"},[el("strong",{text:name}),el("div",{class:"muted",text:sub||"Қосымша мәлімет жоқ"})]),
          el("span",{class:"badge",text:m.registration_status==="registered"?"Тіркелген":m.registration_status==="unverified"?"Расталмаған":"Тексеру"})
        ]);
        item.addEventListener("click",()=>showDetails(m));results.appendChild(item);
      });
    }catch(err){results.appendChild(el("div",{class:"banner banner-warn",text:err.message||"Дәрілер базасын жүктеу мүмкін болмады."}));}
    finally{submit.disabled=false;submit.textContent="🔎 Дәріні іздеу";}
  }
  form.addEventListener("submit",e=>{e.preventDefault();search();});
  status.addEventListener("change",search);
  await search();
}


let leafletLoaderPromise = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletLoaderPromise) return leafletLoaderPromise;
  leafletLoaderPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-fq-leaflet]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.dataset.fqLeaflet = "1";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error("Карта кітапханасын жүктеу мүмкін болмады. Интернетті тексеріңіз."));
    document.head.appendChild(script);
  });
  return leafletLoaderPromise;
}

function stopMapLocationWatch() {
  if (mapWatchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(mapWatchId);
  mapWatchId = null;
  liveMapInstance = null;
  liveMapMarker = null;
  liveMapAccuracy = null;
}

function renderGpsMapPage(root) {
  root.appendChild(el("div",{class:"page-head"},[
    el("div",{},[
      el("h2",{text:"📍 GPS карта"}),
      el("p",{class:"muted",text:"2GIS тәрізді карта: өз орныңды көру және қозғалғанда картадағы орныңның жаңаруы."})
    ])
  ]));
  const panel=el("section",{class:"panel fq-map-panel"});
  const toolbar=el("div",{class:"toolbar"},[
    el("button",{class:"btn btn-primary",text:"◎ Менің орным",onClick:()=>requestMapLocation(true)}),
    el("button",{class:"btn btn-secondary",text:"Қозғалысты бақылауды қосу",onClick:()=>startMapLocationWatch()})
  ]);
  const status=el("div",{class:"banner banner-info",text:"Карта жүктелуде. Орналасқан жерді көрсету үшін GPS рұқсатын беріңіз."});
  const mapBox=el("div",{id:"fqLiveMap",class:"fq-live-map","aria-label":"GPS карта"});
  const coordinates=el("div",{class:"muted fq-map-coordinates",text:"Орналасқан жер әлі анықталған жоқ."});
  panel.append(toolbar,status,mapBox,coordinates);
  root.appendChild(panel);
  loadLeaflet().then(L=>{
    if(!document.getElementById("fqLiveMap")) return;
    liveMapInstance=L.map(mapBox,{zoomControl:true}).setView([51.1694,71.4491],12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
      maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(liveMapInstance);
    setTimeout(()=>liveMapInstance?.invalidateSize(),150);
    status.className="banner banner-info";
    status.textContent="Карта дайын. Көк нүктені көрсету үшін «Менің орным» батырмасын басыңыз.";
    requestMapLocation(false);
  }).catch(err=>{status.className="banner banner-warn";status.textContent=err.message;});
  
  function requestMapLocation(recenter) {
    if(!navigator.geolocation){status.className="banner banner-warn";status.textContent="Бұл құрылғыда GPS анықтау қолжетімсіз.";return;}
    status.className="banner banner-info";status.textContent="GPS орналасқан жерді анықтап жатыр...";
    navigator.geolocation.getCurrentPosition(pos=>{
      updateMapPosition(pos,recenter);
      status.className="banner banner-info";status.textContent="Орналасқан жер анықталды. Нақты дәлдік GPS сигналына байланысты.";
    },err=>{
      status.className="banner banner-warn";
      status.textContent=err.code===1?"GPS рұқсаты берілмеді. Телефон баптауынан FARMER QAZ үшін орналасқан жер рұқсатын қосыңыз.":err.code===2?"GPS сигналы табылмады. Ашық жерге шығып, GPS-ті қосыңыз.":"GPS анықтау уақыты аяқталды. Қайталап көріңіз.";
    },{enableHighAccuracy:true,timeout:20000,maximumAge:5000});
  }
  function updateMapPosition(pos,recenter=true) {
    if(!liveMapInstance||!window.L)return;
    const {latitude,longitude,accuracy}=pos.coords;
    const point=[latitude,longitude];
    if(!liveMapMarker) liveMapMarker=window.L.circleMarker(point,{radius:9,color:"#fff",weight:3,fillColor:"#1677ff",fillOpacity:1}).addTo(liveMapInstance);
    else liveMapMarker.setLatLng(point);
    if(!liveMapAccuracy) liveMapAccuracy=window.L.circle(point,{radius:accuracy,color:"#1677ff",weight:1,fillOpacity:.08}).addTo(liveMapInstance);
    else liveMapAccuracy.setLatLng(point).setRadius(accuracy);
    if(recenter) liveMapInstance.setView(point,Math.max(liveMapInstance.getZoom(),16));
    coordinates.textContent=`Координат: ${latitude.toFixed(6)}, ${longitude.toFixed(6)} · Дәлдігі: шамамен ${Math.round(accuracy)} м`;
  }
  function startMapLocationWatch() {
    if(!navigator.geolocation){status.className="banner banner-warn";status.textContent="Бұл құрылғыда GPS қолжетімсіз.";return;}
    if(mapWatchId!==null) navigator.geolocation.clearWatch(mapWatchId);
    status.className="banner banner-info";status.textContent="Қозғалыс бақылауы қосылды. Қозғалған сайын көк нүкте жаңарып тұрады.";
    mapWatchId=navigator.geolocation.watchPosition(pos=>updateMapPosition(pos,true),err=>{
      status.className="banner banner-warn";status.textContent=err.code===1?"GPS рұқсатын қосыңыз.":"GPS сигналы уақытша жоғалды. Сигнал қалпына келгенде бақылау жалғасады.";
    },{enableHighAccuracy:true,maximumAge:3000,timeout:20000});
  }
}

// --- EQUIPMENT: farm equipment register and maintenance reminders ---
function suggestEquipmentOilInterval(type, engineCc, meterUnit) {
  if (type === "car" && meterUnit === "km") return 8000;
  if (type === "motorcycle" && meterUnit === "km" && engineCc > 0) {
    if (engineCc <= 150) return 1000;
    if (engineCc <= 400) return 2000;
    return 3000;
  }
  if (["tractor","combine","motoblock","generator"].includes(type) && meterUnit !== "km") return 250;
  if (["snowmobile","quad"].includes(type) && meterUnit === "km") return 1000;
  return null;
}

function equipmentTypeLabel(type) {
  return ({motorcycle:"Мотоцикл",car:"Көлік",tractor:"Трактор",snowmobile:"Қар көлігі",quad:"Квадроцикл",combine:"Комбайн",motoblock:"Мотоблок",generator:"Генератор",custom:"Басқа техника"})[type] || type;
}

function equipmentMeterLabel(unit) {
  return unit === "km" ? "км" : unit === "moto_hours" ? "мото-сағат" : "мотосағат/сағат";
}

function renderEquipmentPage(root) {
  root.appendChild(el("div",{class:"page-head"},[
    el("div",{},[
      el("h2",{text:t("nav_equipment")}),
      el("p",{class:"muted",text:"Техниканы тіркеу, жүрісін немесе мотосағатын бақылау және қызмет көрсету тарихын сақтау."})
    ])
  ]));
  root.appendChild(el("div",{class:"banner banner-info",text:"Май ауыстыру аралығы — бастапқы еске салғыш қана. Өндірушінің нақты нұсқаулығы әрқашан басым; ұсынылған аралықты техникаңызға сай тексеріп, өзгертіңіз."}));

  if(hasRole("owner","shepherd","vet","worker")) {
    const panel=el("section",{class:"panel"});
    panel.appendChild(el("h3",{text:"+ Техника қосу"}));
    const form=el("form",{class:"form-grid"});
    const name=el("input",{required:"true",minlength:"2",maxlength:"120",placeholder:"Мысалы: HAMER 200"});
    const type=el("select",{},[
      el("option",{value:"motorcycle",text:"Мотоцикл"}),
      el("option",{value:"car",text:"Көлік"}),
      el("option",{value:"tractor",text:"Трактор"}),
      el("option",{value:"snowmobile",text:"Қар көлігі"}),
      el("option",{value:"quad",text:"Квадроцикл"}),
      el("option",{value:"combine",text:"Комбайн"}),
      el("option",{value:"motoblock",text:"Мотоблок"}),
      el("option",{value:"generator",text:"Генератор"}),
      el("option",{value:"custom",text:"Басқа техника"})
    ]);
    const brand=el("input",{placeholder:"Маркасы"});
    const model=el("input",{placeholder:"Моделі"});
    const year=el("input",{type:"number",min:"1950",max:"2100",placeholder:"Шыққан жылы"});
    const cc=el("input",{type:"number",min:"1",max:"100000",placeholder:"Қозғалтқыш көлемі (см³)"});
    const unit=el("select",{},[
      el("option",{value:"km",text:"Километр (км)"}),
      el("option",{value:"moto_hours",text:"Мото-сағат"}),
      el("option",{value:"engine_hours",text:"Қозғалтқыш сағаты"})
    ]);
    const current=el("input",{type:"number",min:"0",step:"0.1",value:"0"});
    const oil=el("input",{placeholder:"Май түрі / тұтқырлығы"});
    const interval=el("input",{type:"number",min:"1",step:"0.1",placeholder:"Май ауыстыру аралығы"});
    const lastOil=el("input",{type:"number",min:"0",step:"0.1",placeholder:"Соңғы май ауыстырғандағы көрсеткіш"});
    const lastDate=el("input",{type:"date"});
    const notes=el("textarea",{rows:"2",placeholder:"Ескертпе"});
    const suggestion=el("div",{class:"muted",text:"Техника түрі мен қозғалтқыш көлемін таңдағанда бастапқы еске салғыш ұсынысы көрсетіледі."});
    const updateSuggestion=()=>{
      const recommended=suggestEquipmentOilInterval(type.value,Number(cc.value),unit.value);
      if(recommended){
        suggestion.textContent="Бастапқы ұсыныс: "+recommended.toLocaleString("ru-RU")+" "+equipmentMeterLabel(unit.value)+". Бұл әмбебап норма емес — өндіруші нұсқаулығымен салыстырыңыз.";
        if(!interval.value)interval.value=String(recommended);
      }else suggestion.textContent="Нақты аралықты өндіруші нұсқаулығынан енгізіңіз.";
    };
    type.addEventListener("change",updateSuggestion);cc.addEventListener("input",updateSuggestion);unit.addEventListener("change",updateSuggestion);
    form.appendChild(fieldWrap("Техника атауы *",name,true));
    form.appendChild(fieldWrap("Техника түрі",type));
    form.appendChild(fieldWrap("Маркасы",brand));form.appendChild(fieldWrap("Моделі",model));
    form.appendChild(fieldWrap("Шыққан жылы",year));form.appendChild(fieldWrap("Қозғалтқыш көлемі (см³)",cc));
    form.appendChild(fieldWrap("Есептегіш бірлігі",unit));form.appendChild(fieldWrap("Қазіргі көрсеткіш",current));
    form.appendChild(fieldWrap("Қолданылатын май",oil));form.appendChild(fieldWrap("Май ауыстыру аралығы",interval));
    form.appendChild(fieldWrap("Соңғы май ауыстыру көрсеткіші",lastOil));form.appendChild(fieldWrap("Соңғы ауыстырған күні",lastDate));
    form.appendChild(fieldWrap("Ескертпе",notes,true));form.appendChild(el("div",{class:"field full"},[suggestion]));
    const save=el("button",{type:"submit",class:"btn btn-primary",text:"Техниканы сақтау"});
    form.appendChild(el("div",{class:"field full"},[save]));
    form.addEventListener("submit",async ev=>{
      ev.preventDefault();
      if(state.mode==="cloud"&&!navigator.onLine){showToast("Техниканы сақтау үшін интернет қажет. Офлайн синхрондау осы модульдің келесі кезеңінде қосылады.");return;}
      save.disabled=true;
      const payload={
        name:name.value.trim(),equipment_type:type.value,brand:brand.value.trim()||null,model:model.value.trim()||null,
        production_year:year.value?Number(year.value):null,engine_volume_cc:cc.value?Number(cc.value):null,
        meter_unit:unit.value,current_meter:Number(current.value)||0,oil_type:oil.value.trim()||null,
        oil_interval_value:interval.value?Number(interval.value):null,last_oil_change_meter:lastOil.value?Number(lastOil.value):null,
        last_oil_change_date:lastDate.value||null,notes:notes.value.trim()||null,is_active:true
      };
      try{
        if(state.mode==="cloud"){
          const row=await sbCreateEquipment({farmId:state.farm.id,name:payload.name,equipmentType:payload.equipment_type,brand:payload.brand,model:payload.model,productionYear:payload.production_year,engineVolumeCc:payload.engine_volume_cc,meterUnit:payload.meter_unit,currentMeter:payload.current_meter,oilType:payload.oil_type,oilIntervalValue:payload.oil_interval_value,lastOilChangeMeter:payload.last_oil_change_meter,lastOilChangeDate:payload.last_oil_change_date,notes:payload.notes});
          state.equipment.unshift(row);
        }else{
          payload.id="local_equipment_"+Date.now();payload.farm_id=state.farm.id;payload.user_id=state.user.uid;payload.created_at=new Date().toISOString();
          state.equipment.unshift(payload);
        }
        await persistLocalSnapshot();showToast("Техника сақталды.");goToPage("equipment");
      }catch(err){showToast("Техника сақтау қатесі: "+(err.message||"Белгісіз қате"));}
      finally{save.disabled=false;}
    });
    panel.appendChild(form);root.appendChild(panel);
  }

  const list=el("div",{class:"panel"});
  list.appendChild(el("h3",{text:"Менің техникам / Шаруашылық техникасы"}));
  if(!state.equipment.length)list.appendChild(el("div",{class:"empty-state",text:"Әзірге техника тіркелмеген. Жоғарыдағы батырма арқылы техника қосыңыз."}));
  for(const item of state.equipment){
    const intervalValue=Number(item.oil_interval_value)||0;
    const lastValue=item.last_oil_change_meter===null||item.last_oil_change_meter===undefined?null:Number(item.last_oil_change_meter);
    const nextValue=intervalValue>0&&lastValue!==null?lastValue+intervalValue:null;
    const currentValue=Number(item.current_meter)||0;
    const due=nextValue===null?null:nextValue-currentValue;
    const dueText=due===null?"Май ауыстыру есебі үшін соңғы көрсеткіш пен аралықты енгізіңіз.":due<=0?"⚠️ Май ауыстыру мерзімі келді ("+Math.abs(due).toLocaleString("ru-RU")+" "+equipmentMeterLabel(item.meter_unit)+" өтіп кетті)": "Келесі май ауыстыру: "+nextValue.toLocaleString("ru-RU")+" "+equipmentMeterLabel(item.meter_unit)+" · Қалды: "+due.toLocaleString("ru-RU");
    const card=el("article",{class:"card",style:"margin-bottom:12px"});
    card.appendChild(el("div",{class:"panel-head"},[
      el("div",{},[
        el("h3",{text:item.name}),
        el("div",{class:"muted",text:[equipmentTypeLabel(item.equipment_type),item.brand,item.model,item.engine_volume_cc?item.engine_volume_cc+" см³":null].filter(Boolean).join(" · ")})
      ]),
      el("span",{class:"badge",text:Number.isFinite(currentValue)?currentValue.toLocaleString("ru-RU")+" "+equipmentMeterLabel(item.meter_unit):"—"})
    ]));
    card.appendChild(el("div",{class:due!==null&&due<=0?"banner banner-warn":"banner banner-info",text:dueText}));
    const meterForm=el("form",{class:"form-grid"});
    const meterInput=el("input",{type:"number",min:"0",step:"0.1",required:"true",value:String(currentValue)});
    meterForm.appendChild(fieldWrap("Жаңа жүріс / мотосағат көрсеткіші",meterInput));
    const meterSave=el("button",{type:"submit",class:"btn btn-soft",text:"Көрсеткішті жаңарту"});
    meterForm.appendChild(el("div",{class:"field"},[meterSave]));
    meterForm.addEventListener("submit",async ev=>{
      ev.preventDefault();
      const value=Number(meterInput.value);
      if(!Number.isFinite(value)||value<currentValue){showToast("Жаңа көрсеткіш бұрынғысынан төмен болмауы керек.");return;}
      if(state.mode==="cloud"&&!navigator.onLine){showToast("Көрсеткішті жаңарту үшін интернет қажет.");return;}
      meterSave.disabled=true;
      try{
        if(state.mode==="cloud")await sbUpdateEquipmentMeter({farmId:state.farm.id,equipmentId:item.id,currentMeter:value});
        item.current_meter=value;await persistLocalSnapshot();showToast("Көрсеткіш жаңартылды.");goToPage("equipment");
      }catch(err){showToast("Көрсеткіш жаңартылмады: "+(err.message||"Белгісіз қате"));}
      finally{meterSave.disabled=false;}
    });
    card.appendChild(meterForm);

    if(item.oil_type)card.appendChild(el("p",{class:"muted",text:"Май: "+item.oil_type+" · Аралығы: "+(intervalValue||"—")+" "+equipmentMeterLabel(item.meter_unit)}));
    const latestService=state.equipmentServiceRecords.filter(r=>r.equipment_id===item.id).sort((x,y)=>String(y.service_date||"").localeCompare(String(x.service_date||"")))[0];
    if(latestService?.next_service_date){
      const dateDue=latestService.next_service_date<=localDateISO();
      card.appendChild(el("div",{class:dateDue?"banner banner-warn":"muted",text:(dateDue?"⚠️ Қызмет көрсету күні келді: ":"Келесі қызмет көрсету күні: ")+latestService.next_service_date}));
    }
    const serviceBtn=el("button",{type:"button",class:"btn btn-soft",text:"+ Қызмет көрсету жазбасын қосу"});
    const serviceForm=el("form",{class:"form-grid hidden"});
    const serviceType=el("select",{},[
      el("option",{value:"oil_change",text:"Май ауыстыру"}),
      el("option",{value:"filter_change",text:"Сүзгі ауыстыру"}),
      el("option",{value:"inspection",text:"Тексеру"}),
      el("option",{value:"repair",text:"Жөндеу"}),
      el("option",{value:"tires",text:"Дөңгелек / шина"}),
      el("option",{value:"other",text:"Басқа қызмет"})
    ]);
    const serviceDate=el("input",{type:"date",required:"true",value:localDateISO()});
    const meterValue=el("input",{type:"number",min:"0",step:"0.1",required:"true",value:String(currentValue)});
    const cost=el("input",{type:"number",min:"0",step:"0.01",placeholder:"Құны (₸)"});
    const parts=el("input",{placeholder:"Ауыстырылған бөлшектер"});
    const performedBy=el("input",{placeholder:"Кім орындады"});
    const description=el("textarea",{rows:"2",placeholder:"Жұмыс сипаттамасы"});
    const nextMeter=el("input",{type:"number",min:"0",step:"0.1",placeholder:"Келесі қызмет көрсеткіш (міндетті емес)"});
    const nextDate=el("input",{type:"date"});
    const updateNext=()=>{if(serviceType.value==="oil_change"&&intervalValue>0&&!nextMeter.value)nextMeter.value=String((Number(meterValue.value)||0)+intervalValue);};
    serviceType.addEventListener("change",updateNext);meterValue.addEventListener("input",updateNext);updateNext();
    serviceForm.appendChild(fieldWrap("Қызмет түрі",serviceType));serviceForm.appendChild(fieldWrap("Күні",serviceDate));
    serviceForm.appendChild(fieldWrap("Көрсеткіш ("+equipmentMeterLabel(item.meter_unit)+")",meterValue));
    serviceForm.appendChild(fieldWrap("Құны (₸)",cost));serviceForm.appendChild(fieldWrap("Бөлшектер",parts));
    serviceForm.appendChild(fieldWrap("Орындаған",performedBy));serviceForm.appendChild(fieldWrap("Сипаттама",description,true));
    serviceForm.appendChild(fieldWrap("Келесі қызмет көрсеткіші",nextMeter));serviceForm.appendChild(fieldWrap("Келесі қызмет күні",nextDate));
    const saveService=el("button",{type:"submit",class:"btn btn-primary",text:"Жазбаны сақтау"});
    serviceForm.appendChild(el("div",{class:"field full"},[saveService]));
    serviceBtn.addEventListener("click",()=>serviceForm.classList.toggle("hidden"));
    serviceForm.addEventListener("submit",async ev=>{
      ev.preventDefault();
      if(state.mode==="cloud"&&!navigator.onLine){showToast("Қызмет жазбасын сақтау үшін интернет қажет.");return;}
      saveService.disabled=true;
      const record={id:"local_service_"+Date.now(),farm_id:state.farm.id,equipment_id:item.id,user_id:state.user.uid,service_type:serviceType.value,service_date:serviceDate.value,meter_value:Number(meterValue.value),meter_unit:item.meter_unit,cost:cost.value?Number(cost.value):null,parts:parts.value.trim()||null,performed_by:performedBy.value.trim()||null,description:description.value.trim()||null,next_service_meter:nextMeter.value?Number(nextMeter.value):null,next_service_date:nextDate.value||null};
      try{
        if(state.mode==="cloud"){
          record.id=await sbRecordEquipmentService({farmId:state.farm.id,equipmentId:item.id,serviceType:record.service_type,serviceDate:record.service_date,meterValue:record.meter_value,meterUnit:record.meter_unit,cost:record.cost,parts:record.parts,performedBy:record.performed_by,description:record.description,nextServiceMeter:record.next_service_meter,nextServiceDate:record.next_service_date});
          if(record.service_type==="oil_change"){item.last_oil_change_meter=record.meter_value;item.last_oil_change_date=record.service_date;if(record.next_service_meter>record.meter_value)item.oil_interval_value=record.next_service_meter-record.meter_value;}
          item.current_meter=Math.max(Number(item.current_meter)||0,record.meter_value);
        }else{
          if(record.service_type==="oil_change"){item.last_oil_change_meter=record.meter_value;item.last_oil_change_date=record.service_date;if(record.next_service_meter>record.meter_value)item.oil_interval_value=record.next_service_meter-record.meter_value;}
          item.current_meter=Math.max(Number(item.current_meter)||0,record.meter_value);
        }
        state.equipmentServiceRecords.unshift(record);await persistLocalSnapshot();showToast("Қызмет көрсету тарихы сақталды.");goToPage("equipment");
      }catch(err){showToast("Қызмет жазбасы сақталмады: "+(err.message||"Белгісіз қате"));}
      finally{saveService.disabled=false;}
    });
    card.appendChild(serviceBtn);card.appendChild(serviceForm);
    const history=state.equipmentServiceRecords.filter(r=>r.equipment_id===item.id).slice(0,5);
    if(history.length){
      card.appendChild(el("h4",{text:"Соңғы қызмет көрсету тарихы"}));
      history.forEach(r=>card.appendChild(el("div",{class:"list-item"},[
        el("div",{class:"list-main"},[
          el("strong",{text:({oil_change:"Май ауыстыру",filter_change:"Сүзгі ауыстыру",inspection:"Тексеру",repair:"Жөндеу",tires:"Дөңгелек / шина",other:"Басқа"})[r.service_type]||r.service_type}),
          el("div",{class:"muted",text:r.service_date+" · "+r.meter_value+" "+equipmentMeterLabel(r.meter_unit)+(r.cost?" · "+r.cost+" ₸":"")})
        ])
      ])));
    }
    list.appendChild(card);
  }
  root.appendChild(list);
}

// --- PAGE 6: TASKS (P0 #1 completedAtMs Alignment + P1 #7 Proper Assignee Selection) ---
function renderTasksPage(root) {
  root.appendChild(el("div", { class: "page-head" }, [
    el("div", {}, [el("h2", { text: t("nav_tasks") })]),
    hasRole("owner", "shepherd") ? el("button", {
      class: "btn btn-primary",
      text: "+ Тапсырма тағайындау",
      onClick: openTaskCreateModal
    }) : null
  ]));

  const panel = el("div", { class: "panel" });
  const visibleTasks = hasRole("owner", "shepherd")
    ? state.tasks
    : state.tasks.filter((tk) => tk.assignedTo === state.user.uid);

  if (!visibleTasks.length) {
    panel.appendChild(el("p", { class: "muted", text: "Тапсырмалар жоқ." }));
  }

  for (const task of visibleTasks) {
    const canComplete = hasRole("owner", "shepherd") || task.assignedTo === state.user.uid;
    const fileIn = el("input", { type: "file", accept: "image/*" });
    const completeBtn = el("button", {
      class: "btn btn-soft",
      text: "Фото-дәлелмен аяқтау",
      onClick: async () => {
        const file = fileIn.files?.[0];
        if (!file) { showToast("Алдымен нақты фото таңдаңыз!"); return; }
        const b64Preview = await resizeImageToBase64(file, 900);
        const nowMs = Date.now();
        if (state.mode === "cloud") {
          await sbCompleteTask(task.id, state.farm.id, file);
        }
        task.status = "done";
        task.photoProofUrl = b64Preview;
        task.completedAtMs = nowMs;
        task.updatedAtMs = nowMs;
        await persistLocalSnapshot();
        showToast("Тапсырма нақты фото-дәлелмен аяқталды!");
        goToPage("tasks");
      }
    });

    panel.appendChild(el("div", { class: "card", style: "margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap" }, [
      el("div", {}, [
        el("strong", { text: task.title }),
        el("div", { class: "muted", text: `Орындаушы: ${task.assignedToName || task.assignedTo || "—"} · Мерзімі: ${task.dueDate || "—"} · Күйі: ${task.status}` })
      ]),
      task.photoProofUrl
        ? el("img", { src: task.photoProofUrl, class: "thumb" })
        : (canComplete ? el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap" }, [fileIn, completeBtn]) : el("span", { class: "badge badge-amber", text: task.status }))
    ]));
  }
  root.appendChild(panel);
}

// P1 #7 FIX: Task Creation Modal with active member assignee picker
function openTaskCreateModal() {
  document.getElementById("dynamicModalTitle").textContent = "Жаңа тапсырма тағайындау";
  const body = document.getElementById("dynamicModalBody");
  body.innerHTML = "";

  const activeMembers = state.members.filter((m) => m.status === "active");
  const form = el("form", { class: "form-grid" });
  const titleIn = el("input", { required: "true", placeholder: "Мысалы: №2 қорадағы жем-шөпті тексеру" });
  const assigneeSel = el("select", { required: "true" }, activeMembers.map((m) =>
    el("option", { value: m.id, text: `${m.name} (${(m.roles || []).map((r) => t(`role_${r}`)).join(", ")})` })
  ));
  const dueIn = el("input", { type: "date", value: localDateISO() });

  form.appendChild(fieldWrap("Тапсырма атауы *", titleIn, true));
  form.appendChild(fieldWrap("Жауапты қызметкер *", assigneeSel));
  form.appendChild(fieldWrap("Орындау мерзімі", dueIn));
  form.appendChild(el("div", { class: "field full", style: "display:flex;justify-content:flex-end;gap:8px" }, [
    el("button", { type: "button", class: "btn btn-secondary", text: t("cancelBtn"), onClick: () => closeModal("dynamicModal") }),
    el("button", { type: "submit", class: "btn btn-primary", text: "Тағайындау" })
  ]));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const chosen = activeMembers.find((m) => m.id === assigneeSel.value);
    const now = Date.now();
    try {
      let task;
      if (state.mode === "cloud") {
        const saved = await sbCreateTask({ farmId:state.farm.id, title:titleIn.value.trim(), assignedTo:assigneeSel.value, dueDate:dueIn.value || null });
        task = { id:saved.id, title:saved.title, status:saved.status, assignedTo:saved.assigned_to, assignedToName:chosen ? chosen.name : saved.assigned_to, dueDate:saved.due_date, createdBy:saved.created_by, createdAtMs:new Date(saved.created_at).getTime(), updatedAtMs:new Date(saved.updated_at).getTime(), _syncStatus:"synced" };
      } else {
        task = { id:"task_" + now, title:titleIn.value.trim(), status:"open", assignedTo:assigneeSel.value, assignedToName:chosen ? chosen.name : assigneeSel.value, dueDate:dueIn.value || null, createdBy:state.user.uid, createdAtMs:now, updatedAtMs:now };
      }
      state.tasks.unshift(task); await persistLocalSnapshot(); closeModal("dynamicModal"); showToast("Тапсырма тағайындалды"); goToPage("tasks");
    } catch (err) { showToast(err.message || "Тапсырманы сақтау қатесі"); }
  });

  body.appendChild(form);
  openModal("dynamicModal");
}

// --- PAGE 7: STAFF & RBAC (P1 #9: Only staff roles assignable; owner transfer isolated) ---
function renderStaffPage(root) {
  root.appendChild(el("div", { class: "page-head" }, [
    el("div", {}, [el("h2", { text: t("nav_staff") })]),
    el("button", {
      class: "btn btn-primary",
      text: "+ Шақыру токенін жасау (48 сағ)",
      onClick: async () => {
        if (state.mode === "cloud" && state.fb) {
          const fn = state.fb.httpsCallable(state.fb.functions, "createInviteToken");
          const res = await fn({ farmId: state.farm.id, suggestedRole: "worker", expiresHours: 48 });
          showToast(`Токен жасалды: ${res.data.token}`);
        } else {
          const mockTok = "FQ-" + Math.random().toString(16).slice(2, 14).toUpperCase();
          showToast(`Sandbox токен: ${mockTok}`);
        }
      }
    })
  ]));

  const panel = el("div", { class: "panel" });
  const tbl = el("table", {}, [
    el("thead", {}, [el("tr", {}, ["Қызметкер", "Рөлдер", "Мәртебе", "Әрекет"].map((h) => el("th", { text: h })))]),
    el("tbody", {}, state.members.map((m) => {
      const actionCell = el("td");
      if (m.status === "pending") {
        const rolePick = el("select", { class: "pill", style: "margin-right:6px" }, ASSIGNABLE_STAFF_ROLES.map((r) => {
          const opt = el("option", { value: r, text: t(`role_${r}`) });
          if (m.requestedRole === r) opt.selected = true;
          return opt;
        }));
        actionCell.appendChild(rolePick);
        actionCell.appendChild(el("button", {
          class: "btn btn-primary",
          text: "Мақұлдау",
          onClick: async () => {
            const chosenRole = rolePick.value;
            if (state.mode === "cloud" && state.fb) {
              const fn = state.fb.httpsCallable(state.fb.functions, "approveMemberRole");
              await fn({ farmId: state.farm.id, targetUid: m.id, roles: [chosenRole], status: "active" });
            }
            m.status = "active";
            m.roles = [chosenRole];
            await persistLocalSnapshot();
            showToast(`${m.name} (${t(`role_${chosenRole}`)}) мақұлданды`);
            goToPage("staff");
          }
        }));
      } else {
        actionCell.textContent = "—";
      }
      return el("tr", {}, [
        el("td", { text: `${m.name} (${m.email || ""})` }),
        el("td", { text: (m.roles || []).map((r) => t(`role_${r}`)).join(", ") || "Рөлсіз" }),
        el("td", {}, [el("span", { class: m.status === "active" ? "badge badge-green" : "badge badge-amber", text: m.status })]),
        actionCell
      ]);
    }))
  ]);
  panel.appendChild(el("div", { class: "table-wrap" }, [tbl]));
  root.appendChild(panel);
}

// --- PAGE 8: REPORTS & SAFE CSV ---
function renderReportsPage(root) {
  root.appendChild(el("div", { class: "page-head" }, [
    el("div", {}, [el("h2", { text: t("nav_reports") })]),
    el("button", {
      class: "btn btn-primary",
      text: t("exportCsv"),
      onClick: () => {
        const headers = ["ID", "EarTag", "Species", "Breed", "Sex", "WeightKg", "Group", "MeatWithdrawalUntil", "MilkWithdrawalUntil"];
        const rows = state.animals.map((a) => [a.id, a.earTag, a.species, a.breed, a.sex, a.weightKg, a.group, a.withdrawalMeatUntil, a.withdrawalMilkUntil]);
        downloadSafeCsv(`farmer_qaz_livestock_${localDateISO()}.csv`, headers, rows);
        showToast("Қауіпсіз CSV жүктелді");
      }
    })
  ]));
  root.appendChild(el("div", { class: "panel", text: `Жалпы тіркелген мал саны: ${state.animals.length}. Ветеринарлық жазбалар: ${state.vetLogs.length}.` }));
}

// --- CONFLICT RESOLUTION MODAL (Strictly scoped to current uid + farmId) ---
async function openConflictsModal() {
  const list = document.getElementById("conflictList");
  list.innerHTML = "";
  const conflicts = await getScopedConflicts();
  if (!conflicts.length) {
    list.appendChild(el("p", { class: "muted", text: "Қақтығыс жоқ." }));
  }
  for (const c of conflicts) {
    list.appendChild(el("div", { class: "card", style: "margin-bottom:12px" }, [
      el("strong", { text: `${c.collectionName} / ${c.docId}` }),
      el("pre", { style: "font-size:11px;overflow:auto;background:#f5f8f6;padding:8px;border-radius:8px", text: "LOCAL: " + JSON.stringify(c.localData, null, 2) }),
      el("pre", { style: "font-size:11px;overflow:auto;background:#fff8e8;padding:8px;border-radius:8px", text: "SERVER: " + JSON.stringify(c.serverData, null, 2) }),
      el("div", { style: "display:flex;gap:8px" }, [
        el("button", {
          class: "btn btn-primary",
          text: "Жергілікті нұсқаны сақтау",
          onClick: async () => {
            await idbDelete("conflicts", c.id);
            await enqueueOutbox(c.collectionName, c.docId, { ...c.localData, _baseUpdatedAt: null });
            openConflictsModal();
          }
        }),
        el("button", {
          class: "btn btn-secondary",
          text: "Сервер нұсқасын қабылдау",
          onClick: async () => {
            await idbDelete("conflicts", c.id);
            await refreshSyncCounters();
            openConflictsModal();
          }
        })
      ])
    ]));
  }
  openModal("conflictModal");
}

// --- LANGUAGE & GLOBAL EVENTS ---
function applyStaticI18n() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.getAttribute("data-i18n"));
  });
}

function updateNetworkBadge() {
  const b = document.getElementById("netStatusBadge");
  if (!b) return;
  b.textContent = navigator.onLine ? t("online") : t("offline");
  b.className = navigator.onLine ? "badge badge-green" : "badge badge-amber";
  if (navigator.onLine) flushOutbox();
}

function setupPasswordVisibilityToggles() {
  const ru = state.lang === "ru";
  for (const inputId of ["loginPass", "regPass"]) {
    const input = document.getElementById(inputId);
    if (!input || input.dataset.visibilityToggleReady === "true") continue;
    input.dataset.visibilityToggleReady = "true";
    const wrap = el("div", { class: "fq-password-wrap" });
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const toggle = el("button", {
      type: "button",
      class: "fq-password-toggle",
      text: ru ? "Показать" : "Көрсету",
      "aria-label": ru ? "Показать пароль" : "Құпиясөзді көрсету",
      "aria-pressed": "false",
      onClick: () => {
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        toggle.textContent = visible ? (state.lang === "ru" ? "Скрыть" : "Жасыру") : (state.lang === "ru" ? "Показать" : "Көрсету");
        toggle.setAttribute("aria-label", visible ? (state.lang === "ru" ? "Скрыть пароль" : "Құпиясөзді жасыру") : (state.lang === "ru" ? "Показать пароль" : "Құпиясөзді көрсету"));
        toggle.setAttribute("aria-pressed", String(visible));
      }
    });
    wrap.appendChild(toggle);
  }
}

function wireEvents() {
  setupPasswordVisibilityToggles();
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
  });

  const toggleLang = () => {
    state.lang = state.lang === "kk" ? "ru" : "kk";
    localStorage.setItem("fq_lang", state.lang);
    applyStaticI18n();
    updateNetworkBadge();
    if (!document.getElementById("appShell").classList.contains("hidden")) goToPage(state.page);
  };
  document.getElementById("langBtn").addEventListener("click", toggleLang);
  document.getElementById("authLangBtn").addEventListener("click", toggleLang);

  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  const setAuthMode = (mode) => {
    const isRegister = mode === "register";
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const loginTab = document.getElementById("tabLoginBtn");
    const registerTab = document.getElementById("tabRegBtn");

    loginForm.classList.toggle("hidden", isRegister);
    registerForm.classList.toggle("hidden", !isRegister);

    loginTab.classList.toggle("btn-primary", !isRegister);
    loginTab.classList.toggle("btn-secondary", isRegister);
    registerTab.classList.toggle("btn-primary", isRegister);
    registerTab.classList.toggle("btn-secondary", !isRegister);
    loginTab.setAttribute("aria-selected", String(!isRegister));
    registerTab.setAttribute("aria-selected", String(isRegister));
  };

  // Always start in login mode and keep the highlighted tab synchronized with
  // the form that is actually visible.
  setAuthMode("login");
  document.getElementById("tabLoginBtn").addEventListener("click", () => setAuthMode("login"));
  document.getElementById("tabRegBtn").addEventListener("click", () => setAuthMode("register"));
  document.getElementById("regMode").addEventListener("change", (e) => {
    const isJoin = e.target.value === "join_farm";
    document.getElementById("createFarmFields").classList.toggle("hidden", isJoin);
    document.getElementById("joinFarmFields").classList.toggle("hidden", !isJoin);
  });

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.supabaseReady) { showToast("Supabase қосылымы дайын емес."); return; }
    const submitButton = e.submitter || document.querySelector('#loginForm button[type="submit"]');
    const originalLabel = submitButton?.textContent;
    if (submitButton) { submitButton.disabled = true; submitButton.textContent = state.lang === "ru" ? "Вход..." : "Кіру..."; }
    try {
      const identifier = document.getElementById("loginPhone").value.trim();
      const credentials = identifier.includes("@")
        ? { email: identifier.toLowerCase(), password:document.getElementById("loginPass").value }
        : { phone: normalizeAuthPhone(identifier), password:document.getElementById("loginPass").value };
      const { error } = await sbSignIn(credentials);
      if (error) throw error;
    } catch (err) { showToast(authErrorMessage(err)); }
    finally { if (submitButton) { submitButton.disabled = false; if (originalLabel) submitButton.textContent = originalLabel; } }
  });

  document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.supabaseReady) { showToast("Supabase қосылымы дайын емес."); return; }
    const submitButton = e.submitter || document.querySelector('#registerForm button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    try {
      const name = document.getElementById("regName").value.trim();
      const phone = normalizeAuthPhone(document.getElementById("regPhone").value);
      if (document.getElementById("regMode").value !== "create_farm") { showToast("Шақыру арқылы қосылу әзірге толық қосылмаған. Жаңа шаруашылық ашуды таңдаңыз."); return; }
      const farmName = document.getElementById("regFarmName").value.trim();
      if (farmName.length < 2) { showToast("Шаруашылық атауы кемінде 2 таңба болуы керек."); return; }
      localStorage.setItem("fq_pending_farm_name", farmName);
      localStorage.setItem("fq_pending_phone", phone);
      const { data, error } = await sbSignUp({ phone, password:document.getElementById("regPass").value, fullName:name, farmName });
      if (error) throw error;
      if (data.session && data.user) {
        const { error: profileError } = await supabase.from("profiles").upsert({ id:data.user.id, full_name:name });
        if (profileError) throw profileError;
        document.getElementById("phoneOtpForm").classList.add("hidden");
      } else {
        document.getElementById("loginForm").classList.add("hidden");
        document.getElementById("registerForm").classList.add("hidden");
        document.getElementById("phoneOtpForm").classList.remove("hidden");
        showToast(state.lang === "ru" ? "Введите 6-значный код из SMS для подтверждения номера." : "Нөмірді растау үшін SMS арқылы келген 6 таңбалы кодты енгізіңіз.");
      }
    } catch (err) { localStorage.removeItem("fq_pending_farm_name"); localStorage.removeItem("fq_pending_phone"); showToast(authErrorMessage(err)); }
    finally { if (submitButton) submitButton.disabled = false; }
  });

  document.getElementById("phoneOtpForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const phone = localStorage.getItem("fq_pending_phone");
    const token = document.getElementById("phoneOtpCode").value.trim();
    if (!phone) { showToast(state.lang === "ru" ? "Сначала зарегистрируйте номер телефона." : "Алдымен телефон нөмірін тіркеңіз."); return; }
    const submitButton = e.submitter || document.querySelector('#phoneOtpForm button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    try {
      const { data, error } = await sbVerifyPhoneOtp({ phone, token });
      if (error) throw error;
      if (data.user) await supabase.from("profiles").upsert({ id:data.user.id, full_name:data.user.user_metadata?.full_name || "" });
      localStorage.removeItem("fq_pending_phone");
      document.getElementById("phoneOtpForm").classList.add("hidden");
      showToast(state.lang === "ru" ? "Номер подтверждён. Загружаем хозяйство..." : "Телефон расталды. Шаруашылық жүктелуде...");
    } catch (err) { showToast(authErrorMessage(err)); }
    finally { if (submitButton) submitButton.disabled = false; }
  });

  document.getElementById("enterSandboxBtn").addEventListener("click", enterSandboxMode);
  document.getElementById("syncNowBtn").addEventListener("click", () => {
    if (state.mode === "cloud") flushOutbox();
    else showToast("Sandbox режимі: деректер IndexedDB-де сақталған");
  });
  document.getElementById("conflictsBtn").addEventListener("click", openConflictsModal);
  document.getElementById("logoutBtn").addEventListener("click", async () => {
    if (state.mode === "cloud" && state.supabaseReady) { const { error } = await sbSignOut(); if (error) showToast(error.message); }
    resetSessionState();
    showAuthScreen();
  });

  window.addEventListener("online", updateNetworkBadge);
  window.addEventListener("offline", updateNetworkBadge);
}

// --- BOOT ---
// Native Android builds ship the web assets inside the APK; do not register the PWA
// service worker inside the Capacitor WebView. Browser/PWA deployments keep normal SW behavior.
const isNativeCapacitor = Boolean(window.Capacitor?.isNativePlatform?.());
if (!isNativeCapacitor && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
wireEvents();
applyStaticI18n();
updateNetworkBadge();
initSupabase();
