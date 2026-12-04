/* ==========================================================================
   ui.js - small helpers shared by all pages:
   formatting (₹, dates), HTML escaping, toast messages, confirm popup,
   loading / empty states and the sidebar + top bar.
   ========================================================================== */

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const $ = function (id) { return document.getElementById(id); };

/* ---------- safety ---------- */
/** Always escape text that came from the database before putting it in innerHTML (stops XSS). */
function esc(value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* ---------- formatting ---------- */
const inrWhole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inrPaise = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1860 -> "₹1,860"   321.5 -> "₹321.50"   (Indian digit grouping) */
function money(n) {
  const v = Number(n) || 0;
  return "₹" + (Number.isInteger(v) ? inrWhole.format(v) : inrPaise.format(v));
}
/** "-₹1,860" for expenses and "+₹12,000" for income */
function signedMoney(n, isIncome) { return (isIncome ? "+" : "−") + money(n); }

function pad(n) { return String(n).padStart(2, "0"); }
function todayISO() { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

/** "2026-11-28" -> "28 Nov" (adds the year when it is not this year) */
function fmtDate(iso) {
  const p = String(iso || "").split("-");
  if (p.length !== 3) return iso || "";
  const label = Number(p[2]) + " " + MONTH_SHORT[Number(p[1]) - 1];
  return Number(p[0]) === new Date().getFullYear() ? label : label + " " + p[0];
}

/** First and last day of a month as "YYYY-MM-DD" (m is 1 to 12) */
function monthRange(y, m) {
  const last = new Date(y, m, 0).getDate();
  return { from: y + "-" + pad(m) + "-01", to: y + "-" + pad(m) + "-" + pad(last) };
}

/** The last `count` months, newest first, for <select> boxes: [{value:"2026-11", label:"November 2026"}] */
function monthOptions(count) {
  const out = [], now = new Date();
  for (let i = 0; i < (count || 12); i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ value: d.getFullYear() + "-" + pad(d.getMonth() + 1), label: MONTH_NAMES[d.getMonth()] + " " + d.getFullYear() });
  }
  return out;
}

function debounce(fn, ms) {
  let t;
  return function () { const a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); };
}

/* ---------- category colours (same palette as the design prototype) ---------- */
const CAT_COLORS = {
  Food: "#2563EB", Rent: "#0E7490", Travel: "#D97706", Shopping: "#9333EA",
  Bills: "#BE185D", Health: "#64748B", Entertainment: "#65A30D", Other: "#78716C"
};
const FALLBACK_COLORS = ["#0891B2", "#DC2626", "#7C3AED", "#CA8A04", "#059669", "#DB2777"];

function catColor(name) {
  if (CAT_COLORS[name]) return CAT_COLORS[name];
  let h = 0;
  String(name).split("").forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
}

/* ---------- loading / empty / error states ---------- */
function loadingHTML(text) {
  return '<div class="state" role="status"><div class="spinner"></div><span>' + esc(text || "Loading...") + "</span></div>";
}
function emptyHTML(title, text, actionHtml) {
  return '<div class="state"><strong>' + esc(title) + "</strong><span>" + esc(text || "") + "</span>" + (actionHtml || "") + "</div>";
}
function errorHTML(message, retryId) {
  return '<div class="state" role="alert"><strong>Something went wrong</strong><span>' + esc(message) +
    "</span>" + (retryId ? '<button type="button" class="btn btn-outline btn-sm" id="' + retryId + '">Try again</button>' : "") + "</div>";
}

/** Returns the first failed response (so a page can show its message), or null if all are fine. */
function firstError(list) {
  for (let i = 0; i < list.length; i++) if (!list[i] || list[i].success === false) return list[i] || { message: "No response" };
  return null;
}

/* ---------- toast ---------- */
function toast(message, type) {
  let stack = $("toasts");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "toasts"; stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = "toast" + (type === "error" ? " error" : "");
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(function () { el.remove(); }, 3500);
}

/* ---------- confirm popup (used before every delete) ---------- */
function confirmDialog(message, opts) {
  opts = opts || {};
  return new Promise(function (resolve) {
    const d = document.createElement("dialog");
    d.className = "modal";
    d.setAttribute("aria-labelledby", "cd-title");
    d.innerHTML = '<h2 id="cd-title">' + esc(opts.title || "Are you sure?") + "</h2><p>" + esc(message) + "</p>" +
      '<div class="modal-actions"><button type="button" class="btn btn-outline" data-v="0" autofocus>Cancel</button>' +
      '<button type="button" class="btn btn-danger" data-v="1">' + esc(opts.confirmText || "Delete") + "</button></div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) {
      const b = e.target.closest("button[data-v]");
      if (b) d.close(b.dataset.v);
    });
    d.addEventListener("close", function () { resolve(d.returnValue === "1"); d.remove(); });
    d.showModal();
  });
}

/** Disable a button while a request is running so it cannot be double-clicked. */
function setBusy(btn, busy, busyText) {
  if (!btn) return;
  if (busy) { btn.dataset.label = btn.textContent; btn.textContent = busyText || "Saving..."; btn.disabled = true; }
  else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}

/* ---------- chart colours that follow light / dark mode ---------- */
function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

function chartMissing(el) {
  if (typeof Chart !== "undefined") return false;
  el.innerHTML = errorHTML("The chart library could not load. Check your internet connection and refresh.");
  return true;
}

/* ==========================================================================
   Sidebar + top bar (same on every logged-in page)
   ========================================================================== */
const ICONS = {
  dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  expenses: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  income: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6 11l6 6 6-6M5 21h14"/></svg>',
  budgets: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>',
  reports: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  admin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2.2.6 3.5 2.6 3.5 5.6"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  edit: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>',
  warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.5"/></svg>'
};

const LOGO_SVG = '<svg width="32" height="32" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" style="fill:var(--primary)"/><rect x="9" y="19" width="4" height="8" rx="1" fill="#fff"/><rect x="16" y="13" width="4" height="14" rx="1" fill="#fff"/><rect x="23" y="8" width="4" height="19" rx="1" fill="#fff"/></svg>';

const NAV_ITEMS = [
  { page: "dashboard", href: "dashboard.html", label: "Dashboard" },
  { page: "expenses", href: "expenses.html", label: "Expenses" },
  { page: "income", href: "income.html", label: "Income" },
  { page: "budgets", href: "budgets.html", label: "Budgets" },
  { page: "reports", href: "reports.html", label: "Reports" },
  { page: "admin", href: "admin.html", label: "Admin", adminOnly: true }
];

function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0] || "?")[0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function themeButtonHTML() {
  return Theme.isDark()
    ? ICONS.sun + " Light mode"
    : ICONS.moon + " Dark mode";
}

function renderShell(user) {
  const current = document.body.dataset.page;
  const nav = $("sidebar"), top = $("topbar");
  if (!nav) return;

  nav.innerHTML =
    '<a class="brand" href="dashboard.html">' + LOGO_SVG + "<span>Expense Tracker</span></a>" +
    NAV_ITEMS.filter(function (i) { return !i.adminOnly || user.role === "admin"; }).map(function (i) {
      return '<a class="nav-link" href="' + i.href + '"' + (i.page === current ? ' aria-current="page"' : "") + ">" + ICONS[i.page] + i.label + "</a>";
    }).join("") +
    '<div class="sidebar-foot">' +
      '<div class="user-box"><div class="avatar" aria-hidden="true">' + esc(initials(user.name)) + "</div>" +
      '<div class="user-text"><strong>' + esc(user.name) + "</strong><span>" + esc(user.email || user.role) + "</span></div></div>" +
      (typeof USE_FAKE_DATA !== "undefined" && USE_FAKE_DATA ? '<span class="demo-chip" title="Using fake data from js/mock.js">Demo data mode</span>' : "") +
      '<div class="foot-actions"><button type="button" class="link-btn" id="theme-btn">' + themeButtonHTML() + "</button>" +
      '<button type="button" class="link-btn" id="logout-btn">Sign out</button></div>' +
    "</div>";

  if (top) {
    top.innerHTML = '<button type="button" class="icon-btn" id="menu-btn" aria-label="Open menu" aria-expanded="false">' + ICONS.menu + "</button>" +
      '<a class="brand" href="dashboard.html">' + LOGO_SVG + "<span>Expense Tracker</span></a>";
  }

  const scrim = document.createElement("div");
  scrim.className = "scrim";
  document.body.appendChild(scrim);

  function setMenu(open) {
    document.body.classList.toggle("nav-open", open);
    const b = $("menu-btn"); if (b) { b.setAttribute("aria-expanded", String(open)); }
  }
  if ($("menu-btn")) $("menu-btn").addEventListener("click", function () { setMenu(!document.body.classList.contains("nav-open")); });
  scrim.addEventListener("click", function () { setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  $("theme-btn").addEventListener("click", function () { Theme.toggle(); });
  window.addEventListener("themechange", function () { $("theme-btn").innerHTML = themeButtonHTML(); });

  $("logout-btn").addEventListener("click", async function () {
    await api("auth/logout.php", "POST");
    location.href = "login.html";
  });
}
