
"use strict";

/* =========================================================
   実験条件
   基本的に変更するのはこの SETTINGS のみ
========================================================= */

const SETTINGS = {
  // 問題の設定
  TOTAL_QUESTIONS: 24,
  WARMUP_QUESTIONS: 5,
  LETTERS_PER_OPTION: 3,
  QUESTION_DURATION_SEC: 3,

  // 使用するアルファベット
  LETTER_POOL: ["C", "G", "N", "P", "S", "U"],

  // 選択肢の並び方を調整する試行回数
  ORDER_ATTEMPTS: 500,

  // 音源
  // srcを実際の音源URLに変更する
  MUSIC_TRACKS: [
    {
      id: "music_A",
      name: "音源A",
      src: "./audio/musicca-A.mp3"
    },
    {
      id: "music_B",
      name: "音源B",
      src: "./audio/musicca-B.mp3"
    },
    {
      id: "music_C",
      name: "音源C",
      src: "./audio/musicca-C.mp3"
    },
    {
      id: "music_D",
      name: "音源D",
      src: "./audio/musicca-D.mp3"
    }
  ],

  // GASウェブアプリURL
  GAS_URL:
    "https://script.google.com/macros/s/AKfycbyqo0ZHs1NCdz1Gcla5HLWs5M0TVZ259kjxSl8jV9ewV1fq9W5MF60Cqylfruuojuor-g/exec"
};


/* =========================================================
   実験プログラム
========================================================= */

(() => {
  const $ = id => document.getElementById(id);

  const N = SETTINGS.TOTAL_QUESTIONS;
  const K = SETTINGS.LETTERS_PER_OPTION;
  const MS = SETTINGS.QUESTION_DURATION_SEC * 1000;
  const POOL = SETTINGS.LETTER_POOL;
  const TRACKS = SETTINGS.MUSIC_TRACKS;

  const audio = $("experiment-audio");

  let questions = [];
  let records = [];

  let currentIndex = 0;
  let currentMusic = null;

  let currentConditionIndex = 0;
  let currentConditionOrder = [];

  let answered = false;
  let response = null;

  let questionStart = 0;
  let experimentStart = 0;

  let questionTimer = null;
  let animationFrame = null;

  let experimentRunning = false;
  let uploadBusy = false;

  let activeQuestionCount = N;
  let isWarmup = false;


  /* -----------------------------------------------------
     1. 初期化
  ----------------------------------------------------- */

function initialize() {
  try {
    const data = getAppData();

    if (!data.profile.hasVisited) {
      location.replace("index.html");
      return;
    }

    if (!data.profile.deviceId) {
      throw new Error("参加者IDが見つかりません。");
    }

    $("participant-id").textContent = data.profile.deviceId;

    validateSettings();
    prepareCondition();
    updateExperimentSummary();
    bindEvents();
    updatePracticeScreen();

  } catch (error) {
    console.error(error);

    document.body.innerHTML = `
      <main style="max-width:600px;margin:60px auto;padding:20px;">
        <h1>ページを読み込めません</h1>
        <p>保存データまたは実験条件を確認してください。</p>
        <p>${escapeHTML(error.message)}</p>
        <a href="index.html">ホームへ戻る</a>
      </main>
    `;
  }
}



function validateSettings() {
  if (
    !Number.isInteger(N) ||
    N < 1 ||
    !Number.isInteger(SETTINGS.WARMUP_QUESTIONS) ||
    SETTINGS.WARMUP_QUESTIONS < 1 ||
    !Number.isInteger(K) ||
    K < 1 ||
    !Array.isArray(POOL) ||
    POOL.length < K + 2 ||
    POOL.some(letter =>
      typeof letter !== "string" || letter.length !== 1
    ) ||
    new Set(POOL).size !== POOL.length ||
    !Number.isFinite(MS) ||
    MS <= 0 ||
    !Number.isInteger(SETTINGS.ORDER_ATTEMPTS) ||
    SETTINGS.ORDER_ATTEMPTS < 1
  ) {
    throw new Error("SETTINGSの実験条件が正しくありません。");
  }

  if (
    !Array.isArray(TRACKS) ||
    TRACKS.length === 0 ||
    TRACKS.some(track =>
      !track ||
      typeof track.id !== "string" ||
      !track.id ||
      typeof track.src !== "string" ||
      !track.src
    )
  ) {
    throw new Error("音源の設定を確認してください。");
  }

  if (
    new Set(TRACKS.map(track => track.id)).size !== TRACKS.length
  ) {
    throw new Error("音源IDが重複しています。");
  }

  if (
    !SETTINGS.GAS_URL ||
    typeof SETTINGS.GAS_URL !== "string"
  ) {
    throw new Error("GASのURLを確認してください。");
  }
}


  /* -----------------------------------------------------
     2. 画面切り替え
  ----------------------------------------------------- */

  function showScreen(screenId) {
    document.querySelectorAll(".experiment-screen").forEach(screen => {
      screen.hidden = true;
    });

    $(screenId).hidden = false;

    window.scrollTo({
      top: 0,
      behavior: "auto"
    });
  }


  /* -----------------------------------------------------
     3. イベント設定
  ----------------------------------------------------- */

function bindEvents() {

  // 参加者IDのコピー
  $("copy-id").addEventListener("click", async () => {
    const id = getAppData().profile.deviceId;

    try {
      await navigator.clipboard.writeText(id);
      $("copy-id").textContent = "コピーしました";
    } catch {
      window.prompt("参加者IDをコピーしてください", id);
    }
  });


  // 最初の確認項目
  const prechecks = [
    ...document.querySelectorAll(".precheck")
  ];

  function updatePrecheckButton() {
    const ready = prechecks.every(item => item.checked);

    $("to-rules").disabled = !ready;

    const remaining =
      prechecks.filter(item => !item.checked).length;

    $("to-rules-guidance").textContent = ready
      ? "確認が完了しました。次へ進めます。"
      : `あと${remaining}項目の確認が必要です。`;

    $("to-rules-guidance").classList.toggle("ready", ready);
  }

  prechecks.forEach(check => {
    check.addEventListener("change", updatePrecheckButton);
  });

  updatePrecheckButton();


  // 課題説明へ
  $("to-rules").addEventListener("click", () => {
    showScreen("rules-screen");
  });


  // 課題説明の確認
  $("rules-confirm").addEventListener("change", event => {
    const ready = event.target.checked;

    $("to-practice").disabled = !ready;

    $("to-practice-guidance").textContent = ready
      ? "確認が完了しました。次へ進めます。"
      : "課題のルールを確認してチェックしてください。";

    $("to-practice-guidance").classList.toggle("ready", ready);
  });


  // 戻る
  $("back-to-entry").addEventListener("click", () => {
    showScreen("entry-screen");
  });


  // 練習画面へ
  $("to-practice").addEventListener("click", () => {
    updatePracticeScreen();
    showScreen("practice-screen");
  });


  // 練習画面から戻る
  $("back-to-rules").addEventListener("click", () => {
    showScreen("rules-screen");
  });


  // 練習画面から次へ
  $("to-start").addEventListener("click", () => {
    const data = getAppData();

    if (data.experiment.practiceCompleted !== true) {
      location.href = "practice.html";
      return;
    }

    showScreen("start-screen");
  });


  // 本番開始前から戻る
  $("back-to-practice").addEventListener("click", () => {
    updatePracticeScreen();
    showScreen("practice-screen");
  });


  // 最終確認
  $("final-confirm").addEventListener("change", event => {
    const ready = event.target.checked;

    $("start-experiment").disabled = !ready;

    $("start-guidance").textContent = ready
      ? "準備ができました。実験を開始できます。"
      : "最終確認にチェックを入れると開始できます。";

    $("start-guidance").classList.toggle("ready", ready);
  });


  // ウォーミングアップ開始
  $("start-experiment").addEventListener("click", startWarmup);


  // ウォーミングアップ終了後、本番開始
  $("start-real-experiment").addEventListener(
    "click",
    startExperiment
  );
  // 中断画面から最初に戻る
    $("interrupted-return").addEventListener("click", () => {
    showScreen("entry-screen");
    });
}

function updatePracticeScreen() {
  const data = getAppData();

  const done =
    data.experiment.practiceCompleted === true;

  $("practice-not-done").hidden = done;
  $("practice-done").hidden = !done;

  const button = $("to-start");

  button.disabled = false;

  button.textContent = done
    ? "本番の準備へ進む"
    : "練習ページへ進む";
}


  /* -----------------------------------------------------
     4. 音源の順番・実験進捗
  ----------------------------------------------------- */

  function shuffle(array) {
    const result = array.slice();

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }


  function prepareCondition() {
    const data = getAppData();
    const exp = data.experiment;

    const ids = TRACKS.map(track => track.id);

    const validOrder =
      Array.isArray(exp.conditionOrder) &&
      exp.conditionOrder.length === ids.length &&
      new Set(exp.conditionOrder).size === ids.length &&
      ids.every(id => exp.conditionOrder.includes(id));

    const validIndex =
      Number.isInteger(exp.conditionIndex) &&
      exp.conditionIndex >= 0 &&
      exp.conditionIndex < ids.length;

    if (!validOrder || !validIndex) {
      exp.conditionOrder = shuffle(ids);
      exp.conditionIndex = 0;
      saveAppData(data);
    }

    currentConditionOrder = exp.conditionOrder.slice();
    currentConditionIndex = exp.conditionIndex;

    const selectedId =
      currentConditionOrder[currentConditionIndex];

    currentMusic = TRACKS.find(track => track.id === selectedId);

    if (!currentMusic) {
      throw new Error("今回の音源を決定できませんでした。");
    }
  }


function updateProgressAfterSuccess() {
  const data = getAppData();
  const exp = data.experiment;

  // 送信開始後に別の進捗変更があった場合は更新しない
  if (
    exp.conditionIndex !== currentConditionIndex ||
    exp.conditionOrder[currentConditionIndex] !== currentMusic.id
  ) {
    throw new Error("実験の進捗が一致しません。");
  }

  // 実験回数を加算
  exp.totalExperimentCount =
    (Number(exp.totalExperimentCount) || 0) + 1;

  // 8時間の特典を付与
  // すでに特典が有効な場合も、今回の取得時点から8時間に更新する
  data.benefits.bonusExpiresAt =
    Date.now() + STUDENT_APP_BONUS_DURATION;

  // 次の音源へ進む
  const nextIndex = currentConditionIndex + 1;

  if (nextIndex >= currentConditionOrder.length) {
    // 全音源を1回ずつ実施した
    exp.setNumber = (Number(exp.setNumber) || 0) + 1;
    exp.conditionOrder = shuffle(TRACKS.map(track => track.id));
    exp.conditionIndex = 0;
  } else {
    exp.conditionIndex = nextIndex;
  }

  // 進捗と特典をまとめて保存
  saveAppData(data);
}


  /* -----------------------------------------------------
     5. 問題生成
  ----------------------------------------------------- */

  function sample(count, excluded = []) {
    return shuffle(
      POOL.filter(letter => !excluded.includes(letter))
    ).slice(0, count);
  }


  // 2つの選択肢の文字の並び方の類似度
  function compareOrder(a, b) {
    let score = 0;

    for (let i = 0; i < K; i++) {
      if (a[i] === b[i]) score += 10;
    }

    for (let i = 0; i < K - 1; i++) {
      for (let j = 0; j < K - 1; j++) {
        if (a[i] === b[j] && a[i + 1] === b[j + 1]) {
          score += 3;
        }
      }
    }

    return score;
  }


  function orderScore(options) {
    return (
      compareOrder(options[0], options[1]) +
      compareOrder(options[0], options[2]) +
      compareOrder(options[1], options[2])
    );
  }


  // 文字の並び方ができるだけ似ないように配置する
  function arrangeOptions(sets) {
    let bestScore = Infinity;
    let candidates = [];

    for (let attempt = 0; attempt < SETTINGS.ORDER_ATTEMPTS; attempt++) {
      const options = sets.map(set => shuffle(set));
      const score = orderScore(options);

      if (score < bestScore) {
        bestScore = score;
        candidates = [options];
      } else if (score === bestScore) {
        candidates.push(options);
      }
    }

    return shuffle(candidates)[0];
  }




function makeQuestion(number, oddPosition, previousDifference = []) {
  // 共通する文字を選ぶ
  const common = sample(K);

  // 直前の問題で比較対象になった文字は使わない
  const validPairs = [];

  common.forEach((original, index) => {
    if (previousDifference.includes(original)) return;

    POOL.forEach(replacement => {
      if (common.includes(replacement)) return;
      if (previousDifference.includes(replacement)) return;

      validPairs.push({
        original,
        replacement,
        index
      });
    });
  });

  if (validPairs.length === 0) {
    throw new Error("問題を生成できませんでした。");
  }

  const difference =
    validPairs[Math.floor(Math.random() * validPairs.length)];

  const oddSet = common.slice();
  oddSet[difference.index] = difference.replacement;

  const sets = [
    common.slice(),
    common.slice(),
    common.slice()
  ];

  sets[oddPosition] = oddSet;

  return {
    number,
    side: number % 2 === 1 ? "L" : "R",
    options: arrangeOptions(sets),
    correct: oddPosition,

    // 次の問題の生成に使う
    difference: [
      difference.original,
      difference.replacement
    ]
  };
}


function buildQuestions(questionCount = N) {
  // 正解位置をできるだけ均等にする
  const positions = shuffle(
    Array.from({ length: questionCount }, (_, i) => i % 3)
  );

  const questions = [];
  let previousDifference = [];

  for (let i = 0; i < questionCount; i++) {
    const question = makeQuestion(
      i + 1,
      positions[i],
      previousDifference
    );

    questions.push(question);

    // 今回の比較対象を次の問題に引き継ぐ
    previousDifference = question.difference;
  }

  return questions;
}


function updateExperimentSummary() {
  const setText = (id, value) => {
    const element = $(id);
    if (element) {
      element.textContent = value;
    }
  };

  // 実験内容の概要
  setText("summary-questions", `${N}問`);
  setText("summary-duration", `${SETTINGS.QUESTION_DURATION_SEC}秒`);
  setText(
    "summary-total",
    `約${Math.round(N * SETTINGS.QUESTION_DURATION_SEC)}秒`
  );

  // 本番開始前の確認画面
  setText("final-question-count", N);
  setText("final-question-duration", SETTINGS.QUESTION_DURATION_SEC);
  setText("warmup-question-count", SETTINGS.WARMUP_QUESTIONS);
}

  /* -----------------------------------------------------
     6. 問題画面
  ----------------------------------------------------- */

  function clearAreas() {
    ["left-half", "right-half"].forEach(id => {
      $(id).classList.remove("active");
      $(id).classList.add("inactive");
    });

    ["left-choices", "right-choices"].forEach(id => {
      $(id).replaceChildren();
    });

    [
      "left-label",
      "right-label",
      "left-prompt",
      "right-prompt"
    ].forEach(id => {
      $(id).textContent = "";
    });

    $("left-progress").style.width = "0%";
    $("right-progress").style.width = "0%";
  }


function showQuestion() {
  if (currentIndex >= activeQuestionCount) {
    if (isWarmup) {
      finishWarmup();
    } else {
      finishExperiment();
    }
    return;
  }

  answered = false;
  response = null;

  const question = questions[currentIndex];
  const isLeft = question.side === "L";

  const half = $(isLeft ? "left-half" : "right-half");
  const choices = $(isLeft ? "left-choices" : "right-choices");
  const label = $(isLeft ? "left-label" : "right-label");
  const prompt = $(isLeft ? "left-prompt" : "right-prompt");
  const progress = $(isLeft ? "left-progress" : "right-progress");

  clearAreas();

  half.classList.remove("inactive");
  half.classList.add("active");

  label.textContent =
    `${question.number} / ${activeQuestionCount}`;

  prompt.textContent = "ほかの2つと異なるものは？";

  question.options.forEach((letters, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "task-choice";

    const number = document.createElement("span");
    number.className = "task-choice-number";
    number.textContent = `選択肢 ${index + 1}`;

    const text = document.createElement("span");
    text.className = "task-choice-letters";
    text.textContent = letters.join("");

    button.append(number, text);

    button.addEventListener("click", () => {
      chooseAnswer(index, button);
    });

    choices.append(button);
  });

  $("task-status").textContent = isWarmup
    ? `ウォーミングアップ ${question.number} / ${activeQuestionCount}`
    : `本番 ${question.number} / ${activeQuestionCount}`;

  questionStart = performance.now();

  const endTime = questionStart + MS;

  function animateProgress() {
    const remaining = Math.max(
      0,
      endTime - performance.now()
    );

    progress.style.width =
      `${(1 - remaining / MS) * 100}%`;

    if (remaining > 0) {
      animationFrame = requestAnimationFrame(animateProgress);
    }
  }

  animateProgress();

  questionTimer = setTimeout(() => {

    // 本番だけデータを記録
    if (!isWarmup) {
      recordQuestion();
    }

    currentIndex++;
    showQuestion();

  }, MS);
}


  function chooseAnswer(selectedIndex, button) {
    if (answered) return;

    answered = true;

    const answeredAt = performance.now();
    const now = new Date();

    response = {
      selected: selectedIndex,
      reaction: Math.round(answeredAt - questionStart),
      elapsed: answeredAt - experimentStart,
      wallTime: now
    };

    button.classList.add("selected");

    const question = questions[currentIndex];
    const box = $(question.side === "L" ? "left-choices" : "right-choices");

    box.querySelectorAll("button").forEach(item => {
      item.disabled = true;
    });
  }


  function formatDate(date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }


  function formatTime(date) {
    return [
      String(date.getHours()).padStart(2, "0"),
      String(date.getMinutes()).padStart(2, "0"),
      String(date.getSeconds()).padStart(2, "0")
    ].join(":");
  }


  function recordQuestion() {
    const question = questions[currentIndex];

    if (!question) return;

    const data = getAppData();

    const selected =
      response ? response.selected : null;

    const eventTime = response
      ? response.elapsed
      : performance.now() - experimentStart;

    const now = response
      ? response.wallTime
      : new Date();

    records.push({
      deviceId: data.profile.deviceId,

      musicId: currentMusic.id,

      setNumber: data.experiment.setNumber || 0,
      conditionNumber: currentConditionIndex + 1,

      trial: question.number,
      questionId: `Q${String(question.number).padStart(3, "0")}`,

      option1: question.options[0].join(""),
      option2: question.options[1].join(""),
      option3: question.options[2].join(""),

      correctOption: String(question.correct + 1),

      selectedOption:
        selected === null ? "" : String(selected + 1),

      isCorrect:
        selected === null ? false : selected === question.correct,

      reactionTime:
        response ? response.reaction : "",

      timestamp: Number((eventTime / 1000).toFixed(3)),

      date: formatDate(now),
      time: formatTime(now)
    });

    clearTimeout(questionTimer);
    cancelAnimationFrame(animationFrame);
  }

  /* -----------------------------------------------------
   ウォーミングアップ
----------------------------------------------------- */
function startWarmup() {
  if (experimentRunning || uploadBusy) return;

  const data = getAppData();

  // 練習未完了なら練習画面へ戻す
  if (data.experiment.practiceCompleted !== true) {
    updatePracticeScreen();
    showScreen("practice-screen");
    return;
  }

  experimentRunning = true;
  isWarmup = true;

  // 音楽は流さない
  audio.pause();
  audio.currentTime = 0;

  questions = buildQuestions(SETTINGS.WARMUP_QUESTIONS);

  records = [];
  currentIndex = 0;

  activeQuestionCount = SETTINGS.WARMUP_QUESTIONS;

  $("task-hint").textContent =
    "ウォーミングアップです。本番と同じように回答してください。";

  showScreen("task-screen");
  showQuestion();
}


function finishWarmup() {
  clearTimeout(questionTimer);
  cancelAnimationFrame(animationFrame);

  experimentRunning = false;
  isWarmup = false;

  clearAreas();

  showScreen("warmup-ready-screen");
}

  /* -----------------------------------------------------
     7. 実験開始
  ----------------------------------------------------- */


async function startExperiment() {
  if (experimentRunning || uploadBusy) return;

  // 練習未完了なら開始させない
  const data = getAppData();

  if (data.experiment.practiceCompleted !== true) {
    updatePracticeScreen();
    showScreen("practice-screen");
    return;
  }

  if (!currentMusic || !currentMusic.src) {
    alert("音源URLが設定されていません。");
    return;
  }

  if (!SETTINGS.GAS_URL) {
    alert("GASのURLが設定されていません。");
    return;
  }

  const startButton = $("start-real-experiment");
  startButton.disabled = true;

  audio.src = currentMusic.src;
  audio.loop = true;
  audio.volume = 1;

  try {
    await audio.play();

  } catch (error) {
    console.error(error);

    alert(
      "音楽を再生できませんでした。音源URLやブラウザーの設定を確認してください。"
    );

    startButton.disabled = false;
    return;
  }

  experimentRunning = true;

  isWarmup = false;
  activeQuestionCount = N;

  questions = buildQuestions(N);

  records = [];
  currentIndex = 0;

  experimentStart = performance.now();

  $("task-hint").textContent =
    "ほかの2つと文字の組み合わせが異なるものを選んでください。";

  showScreen("task-screen");
  showQuestion();
}



  /* -----------------------------------------------------
     8. 実験終了
  ----------------------------------------------------- */

function finishExperiment() {
  clearTimeout(questionTimer);
  cancelAnimationFrame(animationFrame);

  experimentRunning = false;

  audio.pause();
  audio.currentTime = 0;

  clearAreas();

  // 結果の数値は表示しない
  showScreen("result-screen");

  sendResults();
}


  /* -----------------------------------------------------
     9. データ送信
  ----------------------------------------------------- */

  async function sendResults() {
    if (uploadBusy) return;

    uploadBusy = true;

    $("upload-waiting").hidden = false;
    $("upload-success").hidden = true;
    $("upload-failure").hidden = true;

    try {
      const response = await fetch(SETTINGS.GAS_URL, {
        method: "POST",
        body: JSON.stringify({
          records: records
        })
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(
          result.error || "GASへの保存に失敗しました。"
        );
      }

      // GASへの送信成功後にのみ進捗を更新
      updateProgressAfterSuccess();

      $("upload-waiting").hidden = true;
      $("upload-success").hidden = false;

    } catch (error) {
      console.error(error);

      $("upload-waiting").hidden = true;
      $("upload-failure").hidden = false;

      // 進捗は更新しない
      // 自動再送信もしない
    } finally {
      uploadBusy = false;
    }
  }


/* -----------------------------------------------------
   10. ページ離脱の警告・中断処理
----------------------------------------------------- */

// データ送信中だけ、ブラウザ標準の離脱確認を表示
window.addEventListener("beforeunload", event => {
  if (!uploadBusy) return;

  event.preventDefault();
  event.returnValue = "";
});

// 実験中にページを離れた場合
window.addEventListener("pagehide", () => {
  if (!experimentRunning || uploadBusy) return;

  // 中断したことを保存
  sessionStorage.setItem("experimentInterrupted", "true");

  // 実験を停止
  clearTimeout(questionTimer);
  cancelAnimationFrame(animationFrame);

  audio.pause();
  audio.currentTime = 0;

  // 今回の実験データを破棄
  records = [];
  questions = [];

  experimentRunning = false;
  isWarmup = false;
});

// 中断したページに戻ってきた場合
window.addEventListener("pageshow", () => {
  if (sessionStorage.getItem("experimentInterrupted") !== "true") {
    return;
  }

  sessionStorage.removeItem("experimentInterrupted");

  // 念のため停止状態にする
  clearTimeout(questionTimer);
  cancelAnimationFrame(animationFrame);

  audio.pause();
  audio.currentTime = 0;

  records = [];
  questions = [];

  experimentRunning = false;
  isWarmup = false;

  // 中断画面を表示
  showScreen("interrupted-screen");
});


  /* -----------------------------------------------------
     11. HTMLエスケープ
  ----------------------------------------------------- */

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => {
      const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };

      return map[char];
    });
  }


  // 起動
  initialize();

})();
