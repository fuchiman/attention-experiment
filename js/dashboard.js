
/* =========================
   特典ホーム
========================= */

const kobuntangoLink =
  document.getElementById("kobuntango-link");

const bonusStatusBadge =
  document.getElementById("bonus-status-badge");

const bonusStatusMessage =
  document.getElementById("bonus-status-message");

const bonusTimerArea =
  document.getElementById("bonus-timer-area");

const bonusTimer =
  document.getElementById("bonus-timer");

const kobuntangoStatus =
  document.getElementById("kobuntango-status");


/* =========================
   初期化
========================= */

AppNavigation.render();

updateBonusDisplay();


/* =========================
   特典状態の表示
========================= */

function updateBonusDisplay() {

  const active = isBonusActive();

  if (active) {

    const remaining =
      getBonusRemainingMs();

    bonusStatusBadge.textContent =
      "利用可能";

    bonusStatusBadge.className =
      "bonus-status-badge active";

    bonusStatusMessage.textContent =
      "現在、特典サービスを利用できます。";

    bonusTimerArea.hidden = false;

    bonusTimer.textContent =
      formatRemainingTime(remaining);

    kobuntangoStatus.textContent =
      "利用可能";

    kobuntangoStatus.className =
      "service-status";

    kobuntangoLink.classList.remove("is-locked");
    kobuntangoLink.setAttribute(
      "aria-disabled",
      "false"
    );

    kobuntangoLink.tabIndex = 0;

  } else {

    bonusStatusBadge.textContent =
      "利用不可";

    bonusStatusBadge.className =
      "bonus-status-badge inactive";

    bonusStatusMessage.textContent =
      "現在、有効な特典はありません。特典を取得すると、8時間利用できます。";

    bonusTimerArea.hidden = true;

    bonusTimer.textContent =
      "00:00:00";

    kobuntangoStatus.textContent =
      "利用不可";

    kobuntangoStatus.className =
      "service-status locked";

    kobuntangoLink.classList.add("is-locked");

    kobuntangoLink.setAttribute(
      "aria-disabled",
      "true"
    );

    kobuntangoLink.tabIndex = -1;
  }
}


/* =========================
   残り時間の表示
========================= */

function formatRemainingTime(ms) {

  const totalSeconds =
    Math.ceil(ms / 1000);

  const hours =
    Math.floor(totalSeconds / 3600);

  const minutes =
    Math.floor((totalSeconds % 3600) / 60);

  const seconds =
    totalSeconds % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(seconds).padStart(2, "0")
  ].join(":");
}


/* =========================
   サービスへのアクセス制限
========================= */

kobuntangoLink.addEventListener(
  "click",
  (event) => {

    if (!isBonusActive()) {

      event.preventDefault();

      updateBonusDisplay();

      alert(
        "特典の有効期限が切れています。"
      );
    }

  }
);


/* =========================
   定期更新
========================= */

setInterval(() => {

  updateBonusDisplay();

}, 1000);


/* 別タブで特典を取得・更新した場合にも反映 */

window.addEventListener(
  "storage",
  (event) => {

    if (event.key === "studentApp_data") {
      updateBonusDisplay();
    }

  }
);


/* タブに戻ってきたときにも再確認 */

document.addEventListener(
  "visibilitychange",
  () => {

    if (!document.hidden) {
      updateBonusDisplay();
    }

  }
);
