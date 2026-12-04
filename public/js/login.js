/* ==========================================================================
   login.js - the login.html AND register.html forms.
   Checks the input in the browser first (empty fields, email format,
   password length), then sends it to the API and shows any error message
   the server returns (for example "Email already registered").
   ========================================================================== */

(function () {
  const loginForm = $("login-form");
  const registerForm = $("register-form");
  const form = loginForm || registerForm;
  const msgBox = $("form-msg");
  const MIN_PASSWORD = 6;

  /* ---------- small helpers ---------- */
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function fieldError(id, message) {
    const input = $(id), err = $(id + "-error");
    if (err) err.textContent = message || "";
    if (input) {
      input.classList.toggle("invalid", !!message);
      if (message) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    }
    return !message;
  }

  function showMessage(text, type) {
    msgBox.hidden = !text;
    msgBox.className = "form-msg " + (type || "error");
    msgBox.textContent = text || "";
  }

  // Already logged in? Skip this page.
  api("auth/check.php").then(function (res) {
    if (res && res.logged_in) location.replace("dashboard.html");
  });

  // Clear a field's error as soon as the user edits it
  Array.prototype.forEach.call(form.querySelectorAll("input"), function (input) {
    input.addEventListener("input", function () { fieldError(input.id, ""); showMessage(""); });
  });

  /* ---------- LOGIN ---------- */
  if (loginForm) {
    const email = $("email"), password = $("password"), remember = $("remember");

    try {
      const savedEmail = localStorage.getItem("et_email");
      if (savedEmail) { email.value = savedEmail; remember.checked = true; }
    } catch (e) { /* ignore */ }

    if (/registered=1/.test(location.search)) showMessage("Account created. Please sign in.", "success");

    if (typeof USE_FAKE_DATA !== "undefined" && USE_FAKE_DATA) {
      $("demo-hint").hidden = false;
      $("reset-demo").addEventListener("click", function () { mockReset(); showMessage("Demo data reset.", "success"); });
    }

    loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      showMessage("");
      const em = email.value.trim(), pw = password.value;

      let ok = true;
      ok = fieldError("email", !em ? "Please enter your email." : (!isEmail(em) ? "That email does not look right." : "")) && ok;
      ok = fieldError("password", !pw ? "Please enter your password." : (pw.length < MIN_PASSWORD ? "Password must be at least " + MIN_PASSWORD + " characters." : "")) && ok;
      if (!ok) { (form.querySelector(".invalid") || email).focus(); return; }

      const btn = $("submit-btn");
      setBusy(btn, true, "Signing in...");
      const res = await api("auth/login.php", "POST", { email: em, password: pw });
      setBusy(btn, false);

      if (!res.success) { showMessage(res.message || "Could not sign in."); return; }

      try {
        if (remember.checked) localStorage.setItem("et_email", em); else localStorage.removeItem("et_email");
      } catch (err) { /* ignore */ }
      location.href = "dashboard.html";
    });
  }

  /* ---------- REGISTER ---------- */
  if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      showMessage("");
      const name = $("name").value.trim(), em = $("email").value.trim(), pw = $("password").value, confirm = $("confirm").value;

      let ok = true;
      ok = fieldError("name", !name ? "Please enter your name." : "") && ok;
      ok = fieldError("email", !em ? "Please enter your email." : (!isEmail(em) ? "That email does not look right." : "")) && ok;
      ok = fieldError("password", !pw ? "Please choose a password." : (pw.length < MIN_PASSWORD ? "Password must be at least " + MIN_PASSWORD + " characters." : "")) && ok;
      ok = fieldError("confirm", !confirm ? "Please type the password again." : (confirm !== pw ? "The two passwords do not match." : "")) && ok;
      if (!ok) { (form.querySelector(".invalid") || $("name")).focus(); return; }

      const btn = $("submit-btn");
      setBusy(btn, true, "Creating account...");
      const res = await api("auth/register.php", "POST", { name: name, email: em, password: pw });
      setBusy(btn, false);

      if (!res.success) { showMessage(res.message || "Could not create the account."); return; }
      location.href = "login.html?registered=1";
    });
  }
})();
