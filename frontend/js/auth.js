// Page protection: who may open this page (task 237).
//
// Put it FIRST in the <head> of every protected page, with the roles that may open the page:
//   <script src="js/auth.js" data-roles="adopter"></script>          adopters only
//   <script src="js/auth.js" data-roles="shelter"></script>          shelters only
//   <script src="js/auth.js" data-roles="adopter,shelter"></script>  any logged-in user
// It runs before the page is drawn and decides:
//   - nobody logged in                  → login page, then back to this page after login
//   - login expired or token unreadable → the saved login is removed, login page
//   - logged in with another role       → the user's own dashboard (?denied=<this page>)
//   - allowed                           → the page loads; PetAuth.user / PetAuth.token are ready
// While the user is being sent away the page stays hidden, so no protected content is shown.
// The server checks every request again (middleware/authMiddleware.js): this file only keeps
// people from opening pages they cannot use.
(function () {
  const TOKEN_ISSUER = "pet-adoption-api";   // same "iss" as backend/utils/token.js
  const DASHBOARDS = { adopter: "adopter-dashboard.html", shelter: "shelter-dashboard.html" };
  const ROLE_LABELS = { adopter: "adopters", shelter: "shelters" };
  const SESSION_KEYS = ["token", "user", "role"];

  function readSession() {
    const token = localStorage.getItem("token");
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem("user"));
    } catch (e) {
      user = null;
    }
    if (!token || !user || !DASHBOARDS[user.role]) return null;
    return { token, user };
  }

  // "valid", "expired" or "invalid" (unreadable, or not made by our server)
  function tokenState(token) {
    try {
      const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload.iss !== TOKEN_ISSUER) return "invalid";
      if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) return "expired";
      return "valid";
    } catch (e) {
      return "invalid";
    }
  }

  function clearSession() {
    SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
  }

  function currentPage() {
    return window.location.pathname.split("/").pop() || "index.html";
  }

  function dashboardFor(role) {
    return DASHBOARDS[role] || "index.html";
  }

  // replace(): the Back button does not return to a page the user may not see
  function goToLogin(reason) {
    let url = "login.html?redirect=" + encodeURIComponent(currentPage());
    if (reason) url += "&reason=" + encodeURIComponent(reason);
    window.location.replace(url);
  }

  function logout() {
    clearSession();
    window.location.href = "login.html";
  }

  // 1. Decide at once, before the page is drawn
  const script = document.currentScript;
  const roles = ((script && script.dataset.roles) || "")
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean);

  const session = readSession();
  let allowed = false;

  if (!session) {
    clearSession();   // half-saved logins (e.g. a token without a user) are removed too
    goToLogin();
  } else if (tokenState(session.token) !== "valid") {
    clearSession();
    goToLogin("expired");
  } else if (roles.length > 0 && !roles.includes(session.user.role)) {
    window.location.replace(dashboardFor(session.user.role) + "?denied=" + encodeURIComponent(currentPage()));
  } else {
    allowed = true;
  }

  if (!allowed) {
    document.documentElement.style.display = "none";
  }

  // 2. Every "Logout" link on a protected page removes the whole saved login
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".btn-logout").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        logout();
      });
    });
  });

  window.PetAuth = {
    allowed,
    user: allowed ? session.user : null,
    token: allowed ? session.token : null,
    roles,
    ROLE_LABELS,
    dashboardFor,
    clearSession,
    goToLogin,
    logout
  };
})();
