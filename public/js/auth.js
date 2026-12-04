/* ==========================================================================
   auth.js - runs on EVERY page that needs a login.

   How a logged-out user is kept out of the dashboard (viva question):
   1. The page loads with body hidden (CSS: body.app-body:not(.ready)).
   2. This file calls  api/auth/check.php  - PHP looks at the session on the
      server and answers {logged_in: true/false}.
   3. If false  -> we redirect to login.html and the page never becomes visible.
      If true   -> we build the sidebar, show the page, and resolve authReady.
   NOTE: this only improves the experience. The REAL protection is in PHP:
   every API file returns 401 when there is no session, so data can never be
   read without logging in, whatever the browser does.

   Page scripts wait for it:   authReady.then(function (user) { ... });
   ========================================================================== */

const authReady = (async function () {
  const res = await api("auth/check.php");

  if (!res || !res.logged_in) {
    location.replace("login.html");
    return new Promise(function () { /* never resolves: stay hidden while redirecting */ });
  }

  const user = res.user || {};
  renderShell(user);
  document.body.classList.add("ready");
  return user;
})();
