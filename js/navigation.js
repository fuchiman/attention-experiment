
/* =========================
   共通ナビゲーション
========================= */

const AppNavigation = {

  render() {
    const header =
      document.getElementById("site-header");

    if (!header) return;

    let username = "";

    try {
      const data = getAppData();

      if (data.profile.hasVisited) {
        username = data.profile.username;
      }
    } catch (error) {
      console.error(error);
    }

    header.className = "site-header";

    header.innerHTML = `
      <div class="header-inner">

        <a href="index.html" class="logo">
          集中力測定実験
        </a>

        <nav class="nav-links">
          <a href="index.html">ホーム</a>
          <a href="dashboard.html">おまけ</a>
          <a href="benefits.html">特典</a>
          <a href="experiment.html">実験</a>
        </nav>

        <div class="header-user">
          ${this.escapeHTML(username)}
        </div>

      </div>
    `;
  },


  /* HTMLとして解釈されないようにする */
  escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      };

      return entities[char];
    });
  }

};
