
/* =========================
   アカウント管理
========================= */

const AppAccount = {

  /* 初期表示 */
  initialize() {
    const data = getAppData();

    const setupSection =
      document.getElementById("account-setup");

    const homeSection =
      document.getElementById("home-content");

    if (!setupSection || !homeSection) {
      return;
    }

    if (data.profile.hasVisited) {
      setupSection.hidden = true;
      homeSection.hidden = false;
    } else {
      setupSection.hidden = false;
      homeSection.hidden = true;
    }

    this.bindForm();
  },


  /* 登録フォームの処理 */
  bindForm() {
    const form =
      document.getElementById("account-form");

    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      this.register();
    });
  },


  /* 登録 */
  register() {
    const username =
      document.getElementById("username").value.trim();

    const userCategory =
      document.getElementById("user-category").value;

    const birthYearInput =
      document.getElementById("birth-year").value;

    const gender =
      document.getElementById("gender").value;

    // 入力確認
    if (!username) {
      alert("ユーザー名を入力してください。");
      return;
    }

    if (!userCategory) {
      alert("あなたの属性を選択してください。");
      return;
    }

    // 生まれた年
    let birthYear = null;

    if (birthYearInput !== "") {
      birthYear = Number(birthYearInput);

      if (
        !Number.isInteger(birthYear) ||
        birthYear < 1900 ||
        birthYear > new Date().getFullYear()
      ) {
        alert("生まれた年を正しく入力してください。");
        return;
      }
    }

    try {
      const data = getAppData();

      // 登録済みなら上書きしない
      if (data.profile.hasVisited) {
        alert("すでに登録されています。");
        return;
      }

      data.profile.username = username;
      data.profile.userCategory = userCategory;
      data.profile.birthYear = birthYear;
      data.profile.gender = gender;

      data.profile.hasVisited = true;

      saveAppData(data);

      alert("登録が完了しました。");

      // 表示を切り替える
      this.initialize();

      // ヘッダーを更新
      AppNavigation.render();

    } catch (error) {
      console.error(error);

      alert(
        "登録情報を保存できませんでした。" +
        "ブラウザの設定を確認してください。"
      );
    }
  },


  /* ユーザー名取得 */
  getUsername() {
    return getAppData().profile.username;
  }

};
