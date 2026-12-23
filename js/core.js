
/* =========================
   アプリ全体の初期処理
========================= */

document.addEventListener("DOMContentLoaded", () => {

  try {

    // localStorageの初期化・確認
    const data = getAppData();

    console.log("Student App initialized");

    console.log(
      "Device ID:",
      data.profile.deviceId
    );

    // 共通ヘッダー
    AppNavigation.render();

    // 初回登録画面
    AppAccount.initialize();

  } catch (error) {

    console.error("初期化エラー:", error);

    document.body.innerHTML = `
      <main class="container">
        <section class="panel">
          <h1>データを読み込めません</h1>

          <p>
            保存されたデータを正常に読み込めませんでした。
          </p>

          <p>
            データ保護のため、初期化を中止しました。
          </p>

          <p>
            ブラウザの保存領域を削除せず、
            管理者にお問い合わせください。
          </p>
        </section>
      </main>
    `;

  }

});
