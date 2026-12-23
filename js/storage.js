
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
    birthYear: null,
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
    countdownSettings: {}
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

    // 旧deviceIdとの同期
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
   ID取得
========================= */

function getDeviceId() {
  const data = getAppData();

  return data.profile.deviceId;
}
