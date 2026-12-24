
/* =========================
   localStorage管理
========================= */

const STORAGE_KEY = "studentApp_data";
const LEGACY_DEVICE_ID_KEY = "deviceId";

const DEFAULT_APP_DATA = {
  schemaVersion: 1,

  profile: {
    deviceId: "",
    hasVisited: false,
    username: "",
    cohort: "",
    gender: "",
    userCategory: ""
  },

  experiment: {
    practiceCompleted: false,

    conditionOrder: [],
    conditionIndex: 0,

    setNumber: 0,
    totalExperimentCount: 0
  },

  survey: {
    completed: false
  },

  kobuntango: {},

  benefits: {
    unlockedBenefits: [],
    countdownSettings: {},
    bonusExpiresAt: null
  }
};


/* =========================
   ID生成
========================= */

function generateDeviceId() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

  const length = 16;
  let result = "";

  // 暗号学的に安全な乱数を使用
  const randomValues = new Uint32Array(length);
  crypto.getRandomValues(randomValues);

  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length];
  }

  return result;
}


/* =========================
   初期データ作成
========================= */

function createDefaultAppData() {
  return JSON.parse(JSON.stringify(DEFAULT_APP_DATA));
}


/* =========================
   保存データの読み込み
========================= */

function getAppData() {
  const rawData = localStorage.getItem(STORAGE_KEY);

  if (!rawData) {
    return initializeAppData();
  }

  try {
    const data = JSON.parse(rawData);

    if (
      !data ||
      typeof data !== "object" ||
      !data.profile ||
      !data.experiment
    ) {
      throw new Error("保存データの形式が不正です");
    }

    let dataChanged = false;


    // ==============================
    // プロフィールデータの補完
    // ==============================

    if (
      !Object.prototype.hasOwnProperty.call(
        data.profile,
        "cohort"
      )
    ) {
      data.profile.cohort = "";
      dataChanged = true;
    }

    // 旧データの生まれた年を削除
    if (
      Object.prototype.hasOwnProperty.call(
        data.profile,
        "birthYear"
      )
    ) {
      delete data.profile.birthYear;
      dataChanged = true;
    }


    // ==============================
    // 特典データの補完
    // ==============================

    if (
      !data.benefits ||
      typeof data.benefits !== "object"
    ) {
      data.benefits = {
        unlockedBenefits: [],
        countdownSettings: {},
        bonusExpiresAt: null
      };

      dataChanged = true;
    }

    if (!Array.isArray(data.benefits.unlockedBenefits)) {
      data.benefits.unlockedBenefits = [];
      dataChanged = true;
    }

    if (
      !data.benefits.countdownSettings ||
      typeof data.benefits.countdownSettings !== "object"
    ) {
      data.benefits.countdownSettings = {};
      dataChanged = true;
    }

    if (
      !Object.prototype.hasOwnProperty.call(
        data.benefits,
        "bonusExpiresAt"
      )
    ) {
      data.benefits.bonusExpiresAt = null;
      dataChanged = true;
    }


    // ==============================
    // 旧deviceIdとの同期
    // ==============================

    const legacyId = localStorage.getItem(
      LEGACY_DEVICE_ID_KEY
    );

    const deviceId =
      legacyId ||
      data.profile.deviceId ||
      generateDeviceId();

    // 旧キーがなければ作成
    if (!legacyId) {
      localStorage.setItem(
        LEGACY_DEVICE_ID_KEY,
        deviceId
      );
    }

    // 新アプリ側にも保存
    if (data.profile.deviceId !== deviceId) {
      data.profile.deviceId = deviceId;
      dataChanged = true;
    }


    // ==============================
    // 変更があれば保存
    // ==============================

    if (dataChanged) {
      saveAppData(data);
    }

    return data;

  } catch (error) {
    console.error(error);

    throw new Error(
      "保存データを読み込めません。"
    );
  }
}


/* =========================
   初回データ作成
========================= */

function initializeAppData() {
  const data = createDefaultAppData();

  // 既存のdeviceIdを優先
  let deviceId = localStorage.getItem(
    LEGACY_DEVICE_ID_KEY
  );

  // 旧IDがなければ新規生成
  if (!deviceId) {
    deviceId = generateDeviceId();
  }

  // 新アプリのデータに保存
  data.profile.deviceId = deviceId;

  // 旧実験ページとの互換性を維持
  localStorage.setItem(
    LEGACY_DEVICE_ID_KEY,
    deviceId
  );

  saveAppData(data);

  return data;
}


/* =========================
   保存
========================= */

function saveAppData(data) {
  if (!data || typeof data !== "object") {
    throw new Error("保存するデータが不正です");
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );
}


/* =========================
   データの更新
========================= */

function updateAppData(callback) {
  const data = getAppData();

  callback(data);

  saveAppData(data);

  return data;
}


/* =========================
   特典の有効期限管理
========================= */

const STUDENT_APP_BONUS_DURATION =
  8 * 60 * 60 * 1000;


/*
 * 特典を取得したときに呼び出す。
 * 取得時点から8時間有効。
 */
function activateBonusPeriod() {

  const expiresAt =
    Date.now() + STUDENT_APP_BONUS_DURATION;

  updateAppData(data => {

    data.benefits.bonusExpiresAt =
      expiresAt;

  });

  return expiresAt;
}


/*
 * 特典が現在有効かどうか
 */
function isBonusActive() {

  const data = getAppData();

  const expiresAt =
    data.benefits.bonusExpiresAt;

  return (
    typeof expiresAt === "number" &&
    Number.isFinite(expiresAt) &&
    Date.now() < expiresAt
  );
}


/*
 * 残り時間をミリ秒で取得
 */
function getBonusRemainingMs() {

  const data = getAppData();

  const expiresAt =
    data.benefits.bonusExpiresAt;

  if (
    typeof expiresAt !== "number" ||
    !Number.isFinite(expiresAt)
  ) {
    return 0;
  }

  return Math.max(
    0,
    expiresAt - Date.now()
  );
}


/* =========================
   ID取得
========================= */

function getDeviceId() {
  const data = getAppData();

  return data.profile.deviceId;
}
