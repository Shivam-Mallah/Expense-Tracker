/* ==========================================================================
   income.js - add, list and delete income entries (salary, freelance...).
   ========================================================================== */

let rows = [];

authReady.then(init);

function init() {
  const now = new Date(), range = monthRange(now.getFullYear(), now.getMonth() + 1);
  $("f-from").value = range.from;
  $("f-to").value = range.to;
  $("date").value = todayISO();

  $("add-form").addEventListener("submit", addIncome);
  $("filter-form").addEventListener("submit", function (e) { e.preventDefault(); applyFilters(); });
  $("f-reset").addEventListener("click", function () { $("f-from").value = ""; $("f-to").value = ""; applyFilters(); });
  $("list-body").addEventListener("click", onTableClick);
  loadList();
}

function showMsg(id, text, type) {
  const box = $(id);
  box.hidden = !text;
  box.className = "form-msg " + (type || "error");
  box.textContent = text || "";
}

function applyFilters() {
  if ($("f-from").value && $("f-to").value && $("f-from").value > $("f-to").value) {
    showMsg("filter-msg", "The 'From' date must be before the 'To' date."); return;
  }
  showMsg("filter-msg", "");
  loadList();
}

async function loadList() {
  $("list-body").innerHTML = loadingHTML("Loading income...");
  const res = await api("income/list.php", "GET", { from: $("f-from").value, to: $("f-to").value });
  if (!res.success) {
    $("list-body").innerHTML = errorHTML(res.message || "Could not load income.", "retry");
    $("retry").addEventListener("click", loadList);
    return;
  }
  rows = res.data || [];
  render();
}

function render() {
  const total = rows.reduce(function (t, r) { return t + Number(r.amount); }, 0);
  $("total").textContent = rows.length ? "Total " + money(total) : "";

  if (!rows.length) {
    $("list-body").innerHTML = emptyHTML("No income recorded", "Add your salary or any other income using the form above.");
    return;
  }

  $("list-body").innerHTML = '<div class="table-wrap"><table class="table stack"><thead><tr>' +
    '<th>Date</th><th>Source</th><th class="num">Amount</th><th class="actions">Actions</th></tr></thead><tbody>' +
    rows.map(function (r) {
      return '<tr data-id="' + r.id + '">' +
        '<td class="date" data-label="Date">' + esc(fmtDate(r.income_date)) + "</td>" +
        '<td class="desc" data-label="Source">' + esc(r.source) + "</td>" +
        '<td class="num text-income" data-label="Amount">' + signedMoney(r.amount, true) + "</td>" +
        '<td class="actions"><button type="button" class="icon-btn danger" data-act="delete" aria-label="Delete ' + esc(r.source) + '">' + ICONS.trash + "</button></td></tr>";
    }).join("") + "</tbody></table></div>";
}

async function addIncome(e) {
  e.preventDefault();
  const source = $("source").value.trim(), amount = Number($("amount").value), income_date = $("date").value;

  if (!source) { showMsg("add-msg", "Please enter where the money came from."); $("source").focus(); return; }
  if (!(amount > 0)) { showMsg("add-msg", "Please enter an amount greater than 0."); $("amount").focus(); return; }
  if (!income_date) { showMsg("add-msg", "Please choose a date."); $("date").focus(); return; }
  showMsg("add-msg", "");

  const btn = $("add-btn");
  setBusy(btn, true);
  const res = await api("income/add.php", "POST", { source: source, amount: amount, income_date: income_date });
  setBusy(btn, false);

  if (!res.success) { showMsg("add-msg", res.message || "Could not save income."); return; }
  toast("Income saved");
  $("source").value = ""; $("amount").value = "";
  $("source").focus();
  loadList();
}

async function onTableClick(e) {
  const btn = e.target.closest("button[data-act='delete']");
  if (!btn) return;
  const id = Number(btn.closest("tr").dataset.id);
  const row = rows.find(function (r) { return Number(r.id) === id; });
  if (!row) return;

  const ok = await confirmDialog('Delete "' + row.source + '" (' + money(row.amount) + ")? This cannot be undone.", { title: "Delete this income?" });
  if (!ok) return;
  const res = await api("income/delete.php", "POST", { id: id });
  if (!res.success) { toast(res.message || "Could not delete.", "error"); return; }
  toast("Income deleted");
  loadList();
}
