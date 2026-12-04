/* ==========================================================================
   budgets.js - set a monthly limit per category and show progress bars.
   Bar colour: green (under 80%), orange (80% to 100%), red (over the limit).
   ========================================================================== */

let categories = [];
let statusRows = [];

authReady.then(init);

async function init() {
  $("month").innerHTML = monthOptions(12).map(function (o) { return '<option value="' + o.value + '">' + o.label + "</option>"; }).join("");
  $("month").addEventListener("change", loadStatus);
  $("set-form").addEventListener("submit", saveBudget);
  $("budget-body").addEventListener("click", onCardClick);

  $("budget-body").innerHTML = loadingHTML("Loading budgets...");
  const res = await api("categories/list.php");
  if (!res.success) { $("budget-body").innerHTML = errorHTML(res.message, "retry"); $("retry").addEventListener("click", init); return; }
  categories = (res.data || []).filter(function (c) { return !c.type || c.type === "expense"; });
  $("bcat").innerHTML = categories.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + "</option>"; }).join("");

  loadStatus();
}

function showMsg(text, type) {
  const box = $("set-msg");
  box.hidden = !text;
  box.className = "form-msg " + (type || "error");
  box.textContent = text || "";
}

async function loadStatus() {
  const parts = $("month").value.split("-"), y = Number(parts[0]), m = Number(parts[1]);
  $("subtitle").textContent = "Monthly limits per category for " + MONTH_NAMES[m - 1] + " " + y;
  $("budget-body").innerHTML = loadingHTML("Loading budgets...");

  const res = await api("budgets/status.php", "GET", { month: m, year: y });
  if (!res.success) {
    $("budget-body").innerHTML = '<section class="card">' + errorHTML(res.message || "Could not load budgets.", "retry") + "</section>";
    $("retry").addEventListener("click", loadStatus);
    return;
  }
  statusRows = res.data || [];
  render();
}

function level(b) {
  const limit = Number(b.limit) || 0, spent = Number(b.spent) || 0;
  const pct = limit > 0 ? spent / limit * 100 : 0;
  const exceeded = b.exceeded === true || b.exceeded === 1 || b.exceeded === "1" || spent > limit;
  if (exceeded) return { cls: "over", text: "Exceeded", pct: pct, note: money(spent - limit) + " over budget" };
  if (pct >= 80) return { cls: "near", text: "Near limit", pct: pct, note: money(limit - spent) + " left" };
  return { cls: "ok", text: "On track", pct: pct, note: money(limit - spent) + " left" };
}

function render() {
  if (!statusRows.length) {
    $("budget-body").innerHTML = '<section class="card">' + emptyHTML("No budgets yet", "Pick a category above and set your first monthly limit.") + "</section>";
    return;
  }

  const sorted = statusRows.slice().sort(function (a, b) { return level(b).pct - level(a).pct; });
  $("budget-body").innerHTML = '<div class="grid">' + sorted.map(function (b) {
    const lv = level(b);
    return '<section class="card budget-card">' +
      '<div class="card-head"><h2>' + esc(b.category) + '</h2><span class="pill ' + lv.cls + '">' + lv.text + "</span></div>" +
      '<div class="budget-amounts"><strong>' + money(b.spent) + "</strong><span>of " + money(b.limit) + "</span></div>" +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.min(100, Math.round(lv.pct)) + '" aria-label="' + esc(b.category) + ' budget used">' +
        '<span class="bar-' + lv.cls + '" style="width:' + Math.min(100, lv.pct) + '%"></span></div>' +
      '<div class="budget-foot"><span>' + Math.round(lv.pct) + "% used</span><strong>" + lv.note + "</strong>" +
        '<button type="button" class="link-btn" data-edit="' + esc(b.category) + '" data-id="' + (b.category_id || "") + '" data-limit="' + Number(b.limit) + '">Edit limit</button></div>' +
      "</section>";
  }).join("") + "</div>";
}

/* "Edit limit" fills the form above with that category */
function onCardClick(e) {
  const btn = e.target.closest("button[data-edit]");
  if (!btn) return;
  let id = btn.dataset.id;
  if (!id) { const c = categories.find(function (x) { return x.name === btn.dataset.edit; }); id = c ? c.id : ""; }
  $("bcat").value = id;
  $("limit").value = btn.dataset.limit;
  $("limit").focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function saveBudget(e) {
  e.preventDefault();
  const category_id = $("bcat").value, limit = Number($("limit").value);
  if (!category_id) { showMsg("Please choose a category."); return; }
  if (!(limit > 0)) { showMsg("Please enter a limit greater than 0."); $("limit").focus(); return; }
  showMsg("");

  const btn = $("set-btn");
  setBusy(btn, true);
  const res = await api("budgets/set.php", "POST", { category_id: category_id, monthly_limit: limit });
  setBusy(btn, false);

  if (!res.success) { showMsg(res.message || "Could not save the budget."); return; }
  toast("Budget saved");
  $("limit").value = "";
  loadStatus();
}
