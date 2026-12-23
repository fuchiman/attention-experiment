let questionsPerSet = 5;
const QUESTION_COUNT_KEY =
    "kobunQuizQuestionCount";

const questionCountSelect =
    document.getElementById("question-count");

questionCountSelect.value =
    loadQuestionCount();

questionsPerSet =
    Number(questionCountSelect.value);

let currentQuestions = [];
let currentQuestionIndex = 0;
let selectedChoice = null;
let currentQuestionAnswered = false;
let setResults = [];

// 現在表示している3つの選択肢
let currentChoices = [];

// 通常モード / 復習モード
let currentMode = "normal";

let currentFlashcardIndex = 0;
let flashcardMeaningShown = false;

const KOBUN_QUIZ_STATS_KEY =
    "kobunQuizStats";


// ==============================
// 成績データ
// ==============================

function loadStats() {
    const saved = localStorage.getItem(KOBUN_QUIZ_STATS_KEY);

    if (!saved) {
        return {};
    }

    try {
        return JSON.parse(saved);
    } catch {
        return {};
    }
}

function loadQuestionCount() {

    const saved =
        localStorage.getItem(
            QUESTION_COUNT_KEY
        );

    if (!saved) {
        return 5;
    }

    return Number(saved);
}

questionCountSelect.addEventListener("change", (event) => {
        questionsPerSet = Number(event.target.value);

        localStorage.setItem(
            QUESTION_COUNT_KEY,
            event.target.value
        );
    });

function saveStats(stats) {
    localStorage.setItem(KOBUN_QUIZ_STATS_KEY, JSON.stringify(stats));
}

let stats = loadStats();


// ==============================
// HTML要素
// ==============================

const startScreen =
    document.getElementById("start-screen");

const quizScreen =
    document.getElementById("quiz-screen");

const resultScreen =
    document.getElementById("set-result-screen");

const questionNumber =
    document.getElementById("question-number");

const wordElement =
    document.getElementById("word");

const choicesContainer =
    document.getElementById("choices");

const answerButton =
    document.getElementById("answer-button");

const answerResult =
    document.getElementById("answer-result");

const resultTitle =
    document.getElementById("result-title");

const resultMessage =
    document.getElementById("result-message");

const allMeanings =
    document.getElementById("all-meanings");

const flashcardScreen =
    document.getElementById("flashcard-screen");

const flashcard =
    document.getElementById("flashcard");

const flashcardNumber =
    document.getElementById("flashcard-number");

const flashcardSourceNumber =
    document.getElementById("flashcard-source-number");

const flashcardWord =
    document.getElementById("flashcard-word");

const flashcardMeaning =
    document.getElementById("flashcard-meaning");

const flashcardHint =
    document.getElementById("flashcard-hint");

const flashcardNextButton =
    document.getElementById("flashcard-next");

const flashcardSkipButton =
    document.getElementById("flashcard-skip");


// ==============================
// スタート
// ==============================

document
    .getElementById("start-button")
    .addEventListener("click", () => {
        startNormalSet();
    });


// ==============================
// 通常モード
// ==============================

function startNormalSet() {

    currentMode = "normal";

    currentQuestions =
        selectNormalQuestions();

    currentQuestionIndex = 0;
    setResults = [];

    showQuizScreen();
    showQuestion();
}


// ==============================
// 通常問題を5問選ぶ
// ==============================

function selectNormalQuestions() {

    const shuffled =
        shuffle([...words]);

    return shuffled.slice(
        0,
        Math.min(questionsPerSet, words.length)
    );
}


// ==============================
// 問題表示
// ==============================

function showQuestion() {

    const question =
        currentQuestions[currentQuestionIndex];

    // 念のため、問題が存在しなければ終了
    if (!question) {
        showSetResult();
        return;
    }

    selectedChoice = null;
    currentQuestionAnswered = false;

    // ==============================
    // 問題番号
    // ==============================

    questionNumber.textContent =
        `${currentQuestionIndex + 1} / ${currentQuestions.length}`;


    // ==============================
    // 問題文
    // ==============================

    // 例：
    // 「退出する、出かけます」
    wordElement.textContent =
        question.meanings.join("、");


    // ==============================
    // 3択を作成
    // ==============================

    currentChoices =
        createChoices(question);

    choicesContainer.innerHTML = "";


    // ==============================
    // 選択肢を表示
    // ==============================

    currentChoices.forEach(choice => {

        const button =
            document.createElement("button");

        button.className = "choice";

        // 古文単語を表示
        button.textContent =
            choice.word;

        button.addEventListener("click", () => {
            selectChoice(button, choice);
        });

        choicesContainer.appendChild(button);
    });


    // ==============================
    // 回答ボタン
    // ==============================

    answerButton.textContent =
        "回答する";

    answerButton.disabled = true;

    answerButton.onclick =
        answerQuestion;


    // ==============================
    // 回答結果を隠す
    // ==============================

    answerResult.classList.add("hidden");

    allMeanings.innerHTML = "";
}


// ==============================
// 選択肢を作る
// ==============================

function createChoices(question) {

    /*
     * 正解1つ
     * ＋
     * 不正解2つ
     */

    const candidates =
        words.filter(
            word => word.id !== question.id
        );

    shuffle(candidates);

    const choices = [
        question,
        candidates[0],
        candidates[1]
    ];

    return shuffle(choices);
}


// ==============================
// 選択肢を選択
// ==============================

function selectChoice(button, choice) {

    if (currentQuestionAnswered) {
        return;
    }

    // 他の選択を解除
    document
        .querySelectorAll(".choice")
        .forEach(button => {
            button.classList.remove("selected");
        });

    // 選択したものを強調
    button.classList.add("selected");

    selectedChoice = choice;

    answerButton.disabled = false;
}


// ==============================
// 回答
// ==============================

function answerQuestion() {

    if (
        currentQuestionAnswered ||
        selectedChoice === null
    ) {
        return;
    }

    currentQuestionAnswered = true;

    const question =
        currentQuestions[currentQuestionIndex];


    // ==============================
    // 正解判定
    // ==============================

    const isCorrect =
        selectedChoice.id === question.id;


    // ==============================
    // 成績保存
    // ==============================

    updateStats(
        question.id,
        isCorrect
    );


    // ==============================
    // 今回の結果を保存
    // ==============================

    setResults.push({
        question: question,
        choices: [...currentChoices],
        selected: selectedChoice,
        correct: isCorrect
    });


    // ==============================
    // 回答結果を表示
    // ==============================

    showAnswer(
        question,
        selectedChoice,
        isCorrect
    );


    // ==============================
    // 次のボタン
    // ==============================

    const isLastQuestion =
        currentQuestionIndex >=
        currentQuestions.length - 1;

    if (isLastQuestion) {

        answerButton.textContent =
            "フラッシュカードへ";

        answerButton.onclick =
            startFlashcards;

    } else {

        answerButton.textContent =
            "次へ";

        answerButton.onclick =
            nextQuestion;
    }
}


// ==============================
// 回答後の表示
// ==============================

function showAnswer(
    question,
    selectedChoice,
    isCorrect
) {

    // ==============================
    // 正誤
    // ==============================

    if (isCorrect) {

        resultTitle.textContent =
            "正解！";

        resultTitle.className =
            "result-correct";

        resultMessage.textContent =
            `「${question.word}」です。`;

    } else {

        resultTitle.textContent =
            "不正解";

        resultTitle.className =
            "result-wrong";

        resultMessage.textContent =
            `正解は「${question.word}」です。`;
    }


    // ==============================
    // 選択肢をクリックできなくする
    // ==============================

    document
        .querySelectorAll(".choice")
        .forEach(button => {
            button.disabled = true;
        });


    // ==============================
    // 3つの選択肢＋意味を表示
    // ==============================

    allMeanings.innerHTML = "";


    currentChoices.forEach((choice, index) => {

        const item =
            document.createElement("div");

        item.className =
            "answer-choice-item";


        // ------------------------------
        // 単語
        // ------------------------------

        const word =
            document.createElement("div");

        word.className =
            "answer-choice-word";


        const label =
            String.fromCharCode(65 + index);


        const isSelected =
            choice.id === selectedChoice.id;

        const isAnswer =
            choice.id === question.id;


        if (isAnswer) {

            word.textContent =
                `${label}. ${choice.word}　○`;

        } else if (isSelected) {

            word.textContent =
                `${label}. ${choice.word}　×`;

        } else {

            word.textContent =
                `${label}. ${choice.word}　`;
        }


        // ------------------------------
        // 意味
        // ------------------------------

        const meanings =
            document.createElement("div");

        meanings.className =
            "answer-choice-meanings";

        meanings.textContent =
            `→ ${choice.meanings.join("、")}`;


        // ------------------------------
        // 追加
        // ------------------------------

        item.appendChild(word);
        item.appendChild(meanings);

        allMeanings.appendChild(item);
    });


    answerResult.classList.remove("hidden");
}


// ==============================
// 次の問題
// ==============================

function nextQuestion() {

    currentQuestionIndex++;

    /*
     * 次の問題が存在するか確認
     *
     * 例えば復習対象が2問なら
     *
     * 0 → 1問目
     * 1 → 2問目
     * 2 → 問題なし
     *
     * なので2には進まない。
     */

    if (
        currentQuestionIndex >=
        currentQuestions.length
    ) {
        showSetResult();
        return;
    }

    showQuestion();
}


// ==============================
// 成績を更新
// ==============================

function updateStats(
    wordId,
    isCorrect
) {

    if (!stats[wordId]) {

        stats[wordId] = {
            correct: 0,
            wrong: 0
        };
    }


    if (isCorrect) {

        stats[wordId].correct++;

    } else {

        stats[wordId].wrong++;
    }


    saveStats(stats);
}


// ==============================
// 結果画面
// ==============================

function showSetResult() {

    quizScreen.classList.add("hidden");
    resultScreen.classList.remove("hidden");
    flashcardScreen.classList.add("hidden");


    // ==============================
    // 正解数
    // ==============================

    const correctCount =
        setResults.filter(
            result => result.correct
        ).length;


    document.getElementById("score").textContent =
        `${correctCount} / ${setResults.length} 問正解`;


    // ==============================
    // 結果タイトル
    // ==============================

    const resultHeading =
        resultScreen.querySelector("h1");

    if (currentMode === "review") {

        resultHeading.textContent =
            "復習終了！";

    } else {

        resultHeading.textContent =
            "終了！";
    }


    // ==============================
    // 結果一覧
    // ==============================

    const list =
        document.getElementById("result-list");

    list.innerHTML = "";


    setResults.forEach(result => {

        const item =
            document.createElement("div");

        item.className =
            "result-item";


        // ------------------------------
        // 古文単語
        // ------------------------------

        const word =
            document.createElement("div");

        word.className =
            "result-word";

        word.textContent =
            result.question.word;


        // ------------------------------
        // 正誤
        // ------------------------------

        const answer =
            document.createElement("div");

        answer.className =
            result.correct
                ? "result-correct"
                : "result-wrong";

        answer.textContent =
            result.correct
                ? "○ 正解"
                : "× 不正解";


        // ------------------------------
        // 問題の意味
        // ------------------------------

        const meaning =
            document.createElement("div");

        meaning.textContent =
            `意味：${result.question.meanings.join("、")}`;


        // ------------------------------
        // 追加
        // ------------------------------

        item.appendChild(word);
        item.appendChild(answer);
        item.appendChild(meaning);

        list.appendChild(item);
    });


    // ==============================
    // 復習ボタンの状態
    // ==============================

    updateReviewButton();
}


// ==============================
// 次の5問
// ==============================

document
    .getElementById("next-set-button")
    .addEventListener("click", () => {

        startNormalSet();

    });


// ==============================
// 復習
// ==============================

document
    .getElementById("review-button")
    .addEventListener("click", () => {

        startReviewSet();

    });


// ==============================
// 復習セット開始
// ==============================

function startReviewSet() {

    const reviewWords =
        getReviewWords();


    if (reviewWords.length === 0) {

        alert(
            "まだ復習する単語がありません。"
        );

        return;
    }


    currentMode = "review";


    /*
     * 最大5問。
     *
     * 例えば復習対象が2問なら
     * → 2問だけ。
     *
     * 7問なら
     * → 5問。
     */

    currentQuestions =
        reviewWords.slice(
            0,
            questionsPerSet
        );


    currentQuestionIndex = 0;

    setResults = [];


    showQuizScreen();
    showQuestion();
}


// ==============================
// 復習対象を取得
// ==============================

function getReviewWords() {

    return [...words]

        .filter(word => {

            const record =
                stats[word.id];

            return record &&
                record.wrong > 0;
        })

        .sort((a, b) => {

            const aWrong =
                stats[a.id].wrong;

            const bWrong =
                stats[b.id].wrong;

            return bWrong - aWrong;
        });
}


// ==============================
// 復習ボタンの状態を更新
// ==============================

function updateReviewButton() {

    const reviewButton =
        document.getElementById("review-button");

    const reviewWords =
        getReviewWords();

    if (reviewWords.length === 0) {
        reviewButton.style.display = "none";
    } else {
        reviewButton.style.display = "";
    }
}


// ==============================
// クイズ画面表示
// ==============================

function showQuizScreen() {

    startScreen.classList.add("hidden");

    resultScreen.classList.add("hidden");

    flashcardScreen.classList.add("hidden");

    quizScreen.classList.remove("hidden");
}

function startFlashcards() {

    currentFlashcardIndex = 0;
    flashcardMeaningShown = false;

    quizScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");
    flashcardScreen.classList.remove("hidden");

    showFlashcard();
}

function showFlashcard() {

    const word =
        currentQuestions[currentFlashcardIndex];

    if (!word) {
        showSetResult();
        return;
    }

    flashcardMeaningShown = false;

    flashcardNumber.textContent =
        `${currentFlashcardIndex + 1} / ${currentQuestions.length}`;

    flashcardWord.textContent =
        word.word;

    flashcardMeaning.textContent =
        word.meanings.join("、");

    flashcardMeaning.classList.add("hidden");

    flashcardHint.classList.remove("hidden");

    flashcardNextButton.textContent =
        currentFlashcardIndex >= currentQuestions.length - 1
            ? "結果を見る"
            : "次のカード";
}

flashcard.addEventListener("click", () => {

    if (flashcardMeaningShown) {
        return;
    }

    flashcardMeaningShown = true;

    flashcardMeaning.classList.remove("hidden");

    flashcardHint.classList.add("hidden");
});

flashcardNextButton.addEventListener(
    "click",
    () => {

        currentFlashcardIndex++;

        if (
            currentFlashcardIndex >=
            currentQuestions.length
        ) {

            showSetResult();
            return;
        }

        showFlashcard();
    }
);

flashcardSkipButton.addEventListener(
    "click",
    () => {

        showSetResult();

    }
);

// ==============================
// 配列をシャッフル
// ==============================

function shuffle(array) {

    for (
        let i = array.length - 1;
        i > 0;
        i--
    ) {

        const j =
            Math.floor(
                Math.random() * (i + 1)
            );


        [
            array[i],
            array[j]
        ] = [
            array[j],
            array[i]
        ];
    }


    return array;
}