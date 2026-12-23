// ========================================
// 特典ページ
// ========================================

const BenefitsPage = {
  timerId: null,

  elements: {},

  initialize() {
    if (typeof AppNavigation !== "undefined") {
      AppNavigation.render();
    }

    this.elements = {
      badge: document.getElementById("benefits-status-badge"),
      activeContent: document.getElementById("benefits-active-content"),
      inactiveContent: document.getElementById("benefits-inactive-content"),
      countdown: document.getElementById("benefits-countdown")
    };

    this.update();

    // 1秒ごとに残り時間を更新
    this.timerId = setInterval(() => {
      this.update();
    }, 1000);

    // 別タブでlocalStorageが変更された場合
    window.addEventListener("storage", (event) => {
      if (event.key === "studentApp_data") {
        this.update();
      }
    });

    // ページに戻ってきたとき
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        this.update();
      }
    });
  },

  getRemainingMs() {
    const data = getAppData();
    const expiresAt = data?.benefits?.bonusExpiresAt;

    if (
      typeof expiresAt !== "number" ||
      !Number.isFinite(expiresAt)
    ) {
      return 0;
    }

    return Math.max(0, expiresAt - Date.now());
  },

  formatTime(milliseconds) {
    const totalSeconds = Math.ceil(milliseconds / 1000);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
      String(hours).padStart(2, "0"),
      String(minutes).padStart(2, "0"),
      String(seconds).padStart(2, "0")
    ].join(":");
  },

  update() {
    const remainingMs = this.getRemainingMs();
    const isActive = remainingMs > 0;

    this.elements.activeContent.hidden = !isActive;
    this.elements.inactiveContent.hidden = isActive;

    this.elements.badge.classList.toggle("active", isActive);
    this.elements.badge.textContent = isActive
      ? "利用可能"
      : "利用不可";

    if (isActive) {
      this.elements.countdown.textContent =
        this.formatTime(remainingMs);
    }
  }
};


document.addEventListener("DOMContentLoaded", () => {
  BenefitsPage.initialize();
});