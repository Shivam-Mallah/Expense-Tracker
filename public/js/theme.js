/* ==========================================================================
   theme.js - dark mode toggle, remembered in localStorage.
   Load this file in <head> (without defer) so the right theme is applied
   before the page paints. Otherwise you would see a white flash.

   localStorage vs session (viva question):
   - localStorage lives in the browser, stays after closing it, and only the
     browser can read it. Good for a harmless preference like dark mode.
   - A PHP session lives on the server and identifies the logged-in user.
     The browser only holds a small session id cookie.
   ========================================================================== */
(function () {
  var KEY = "et_theme";

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function apply(mode) {
    if (mode === "dark") document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
  }

  // Use the saved choice, otherwise follow the computer's own setting.
  var start = saved();
  if (!start && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) start = "dark";
  apply(start);

  window.Theme = {
    isDark: function () { return document.documentElement.getAttribute("data-theme") === "dark"; },
    set: function (mode) {
      apply(mode);
      try { localStorage.setItem(KEY, mode); } catch (e) { /* private mode: ignore */ }
      window.dispatchEvent(new Event("themechange")); // charts listen to this
    },
    toggle: function () { this.set(this.isDark() ? "light" : "dark"); }
  };
})();
