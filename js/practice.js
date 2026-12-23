
"use strict";

/* =====================================================
   練習条件
   本番の experiment.js と同じ条件にする
===================================================== */

const PRACTICE_SETTINGS = {
  TOTAL_QUESTIONS: 10,
  LETTERS_PER_OPTION: 3,
  QUESTION_DURATION_SEC: 3,

  LETTER_POOL: ["C", "G", "N", "P", "S", "U"],

  ORDER_ATTEMPTS: 500
};


/* =====================================================
   練習プログラム
===================================================== */

(() => {
  const $ = id => document.getElementById(id);

  const N = PRACTICE_SETTINGS.TOTAL_QUESTIONS;
  const K = PRACTICE_SETTINGS.LETTERS_PER_OPTION;
  const MS = PRACTICE_SETTINGS.QUESTION_DURATION_SEC * 1000;
  const POOL = PRACTICE_SETTINGS.LETTER_POOL;

  let questions = [];
  let results = [];

  let currentIndex = 0;
  let answered = false;

  let questionStart = 0;
  let questionTimer = null;
  let animationFrame = null;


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

      validateSettings();
      updateSummary();
      bindEvents();

    } catch (error) {
      console.error(error);

      document.body.innerHTML = `
        <main style="max-width:600px;margin:60px auto;padding:20px;">
          <h1>ページを読み込めません</h1>
          <p>保存データまたは練習条件を確認してください。</p>
          <a href="index.html">ホームへ戻る</a>
        </main>
      `;
    }
  }


  function validateSettings() {
    if (
      !Number.isInteger(N) ||
      N < 1 ||
      !Number.isInteger(K) ||
      K < 1 ||
      POOL.length < K ||
      new Set(POOL).size !== POOL.length ||
      MS <= 0
    ) {
      throw new Error("練習条件の設定が正しくありません。");
    }
  }
  function updateSummary() {
  $("summary-questions").textContent = `${N}問`;

  $("summary-duration").textContent =
    `${PRACTICE_SETTINGS.QUESTION_DURATION_SEC}秒`;

  $("summary-total").textContent =
    `約${N * PRACTICE_SETTINGS.QUESTION_DURATION_SEC}秒`;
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

    // 練習開始
    $("start-practice").addEventListener("click", startPractice);

    // もう一度練習
    $("repeat-practice").addEventListener("click", startPractice);

  }


  /* -----------------------------------------------------
     4. 問題生成
  ----------------------------------------------------- */

  function shuffle(array) {
    const result = array.slice();

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }


  function sample(count, excluded = []) {
    return shuffle(
      POOL.filter(letter => !excluded.includes(letter))
    ).slice(0, count);
  }


  // 2つの選択肢の文字の並び方の類似度
  function compareOrder(a, b) {
    let score = 0;

    for (let i = 0; i < K; i++) {
      if (a[i] === b[i]) {
        score += 10;
      }
    }

    for (let i = 0; i < K - 1; i++) {
      for (let j = 0; j < K - 1; j++) {
        if (
          a[i] === b[j] &&
          a[i + 1] === b[j + 1]
        ) {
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


  // 文字の並び方ができるだけ似ないように配置
  function arrangeOptions(sets) {
    let bestScore = Infinity;
    let candidates = [];

    for (
      let attempt = 0;
      attempt < PRACTICE_SETTINGS.ORDER_ATTEMPTS;
      attempt++
    ) {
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


  function makeQuestion(number, oddPosition) {
    const common = sample(K);
    const oddSet = common.slice();

    // 共通の文字のうち1文字だけを別の文字に置き換える
    const replaceIndex = Math.floor(Math.random() * K);
    oddSet[replaceIndex] = sample(1, common)[0];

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
      correct: oddPosition
    };
  }


  function buildQuestions() {
    // 正解位置をできるだけ均等にする
    const positions = shuffle(
      Array.from({ length: N }, (_, i) => i % 3)
    );

    return positions.map((position, index) => {
      return makeQuestion(index + 1, position);
    });
  }


  /* -----------------------------------------------------
     5. 問題画面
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
    if (currentIndex >= N) {
      finishPractice();
      return;
    }

    answered = false;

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

    label.textContent = `${question.number} / ${N}`;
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

    $("task-status").textContent =
      `問題 ${question.number} / ${N}`;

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
      recordAnswer();
      currentIndex++;
      showQuestion();
    }, MS);
  }


  function chooseAnswer(selectedIndex, button) {
    if (answered) return;

    answered = true;

    const reaction = Math.round(
      performance.now() - questionStart
    );

    results[currentIndex] = {
      selected: selectedIndex,
      correct: selectedIndex === questions[currentIndex].correct,
      reaction
    };

    button.classList.add("selected");

    const question = questions[currentIndex];

    const box = $(
      question.side === "L"
        ? "left-choices"
        : "right-choices"
    );

    // 一度選択したら変更できない
    box.querySelectorAll("button").forEach(item => {
      item.disabled = true;
    });
  }


  function recordAnswer() {
    // 未回答の場合は null のまま
    if (!answered) {
      results[currentIndex] = null;
    }

    clearTimeout(questionTimer);
    cancelAnimationFrame(animationFrame);
  }


  /* -----------------------------------------------------
     6. 練習開始
  ----------------------------------------------------- */

  function startPractice() {
    clearTimeout(questionTimer);
    cancelAnimationFrame(animationFrame);

    questions = buildQuestions();
    results = [];

    currentIndex = 0;
    answered = false;

    $("task-hint").textContent =
      "ほかの2つと文字の組み合わせが異なるものを選んでください。";

    showScreen("task-screen");
    showQuestion();
  }


  /* -----------------------------------------------------
     7. 練習終了・結果表示
  ----------------------------------------------------- */

  function finishPractice() {
    clearTimeout(questionTimer);
    cancelAnimationFrame(animationFrame);

    clearAreas();

    const correct = results.filter(
      item => item !== null && item.correct
    ).length;

    const wrong = results.filter(
      item => item !== null && !item.correct
    ).length;

    const omitted = results.filter(
      item => item === null
    ).length;

    const answeredCount = correct + wrong;

    const accuracy = answeredCount > 0
      ? (correct / answeredCount * 100).toFixed(1)
      : "0.0";

    $("result-correct").textContent = correct;
    $("result-wrong").textContent = wrong;
    $("result-omitted").textContent = omitted;

    $("result-accuracy").textContent =
      `回答した問題の正答率：${accuracy}%（${answeredCount}問中${correct}問正解）`;

    // 練習完了フラグだけを保存する
    // 練習の回答内容は保存・送信しない
    try {
      const data = getAppData();

      if (!data.experiment) {
        throw new Error("実験データが見つかりません。");
      }

      data.experiment.practiceCompleted = true;
      saveAppData(data);

    } catch (error) {
      console.error(error);

      alert(
        "練習は終了しましたが、完了状態を保存できませんでした。"
        + "本番に進む前に、ページを再読み込みして確認してください。"
      );
    }

    showScreen("result-screen");
  }


  // 起動
  document.addEventListener("DOMContentLoaded", initialize);

})();
