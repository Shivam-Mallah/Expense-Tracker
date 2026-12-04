/* ==========================================================================
   expenses.js - add, list, edit, delete expenses + filters + paging.

   CRUD = Create (add.php), Read (list.php), Update (update.php), Delete (delete.php)
   Filters are sent to list.php as query parameters: from, to, category_id, min, max, search.
   ========================================================================== */

const PAGE_SIZE = 10;
let categories = [];   // [{id, name}]
let rows = [];         // everything the last list.php call returned
let page = 1;
let editingId = null;
let defaultRange = { from: "", to: "" }; // this month: the filter the page starts with

authReady.then(init);

async function init() {
  // Default filter = this month (the same range the dashboard shows)
  const now = new Date(), range = monthRange(now.getFullYear(), now.getMonth() + 1);
  defaultRange = range;
  $("f-from").value = range.from;
  $("f-to").value = range.to;
  $("date").value = todayISO();

  $("list-body").innerHTML = loadingHTML("Loading expenses...");

  const res = await api("categories/list.php");
  if (!res.success) { $("list-body").innerHTML = errorHTML(res.message, "retry"); $("retry").addEventListener("click", init); return; }
  categories = (res.data || []).filter(function (c) { return !c.type || c.type === "expense"; });

  const options = categories.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + "</option>"; }).join("");
  $("category").innerHTML = options;
  $("e-category").innerHTML = options;
  $("f-cat").innerHTML = '<option value="">All categories</option>' + options;

  $("add-form").addEventListener("submit", addExpense);
  $("filter-form").addEventListener("submit", function (e) { e.preventDefault(); applyFilters(); });
  $("f-reset").addEventListener("click", resetFilters);
  $("f-search").addEventListener("input", debounce(applyFilters, 300));
  $("f-cat").addEventListener("change", applyFilters);
  $("prev").addEventListener("click", function () { page--; render(); });
  $("next").addEventListener("click", function () { page++; render(); });
  $("edit-form").addEventListener("submit", saveEdit);
  $("edit-cancel").addEventListener("click", function () { $("edit-dialog").close(); });

  // One click handler for all Edit/Delete buttons in the table (event delegation)
  $("list-body").addEventListener("click", onTableClick);

  loadList();
}

function showMsg(id, text, type) {
  const box = $(id);
  box.hidden = !text;
  box.className = "form-msg " + (type || "error");
  box.textContent = text || "";
}

/* ---------- READ ---------- */
function currentFilters() {
  return {
    search: $("f-search").value.trim(), category_id: $("f-cat").value,
    from: $("f-from").value, to: $("f-to").value,
    min: $("f-min").value, max: $("f-max").value
  };
}

/* True only when the user changed something from the starting view (this month, nothing else). */
function filtersActive() {
  const f = currentFilters();
  return !!(f.search || f.category_id || f.min || f.max || f.from !== defaultRange.from || f.to !== defaultRange.to);
}

function applyFilters() {
  const f = currentFilters();
  if (f.from && f.to && f.from > f.to) { showMsg("filter-msg", "The 'From' date must be before the 'To' date."); return; }
  if (f.min !== "" && f.max !== "" && Number(f.min) > Number(f.max)) { showMsg("filter-msg", "Min amount cannot be more than Max amount."); return; }
  showMsg("filter-msg", "");
  page = 1;
  loadList();
}

function resetFilters() {
  ["f-search", "f-cat", "f-from", "f-to", "f-min", "f-max"].forEach(function (id) { $(id).value = ""; });
  showMsg("filter-msg", "");
  page = 1;
  loadList();
}

async function loadList() {
  $("list-body").innerHTML = loadingHTML("Loading expenses...");
  $("list-foot").hidden = true;
  const res = await api("expenses/list.php", "GET", currentFilters());
  if (!res.success) {
    $("list-body").innerHTML = errorHTML(res.message || "Could not load expenses.", "retry");
    $("retry").addEventListener("click", loadList);
    return;
  }
  rows = res.data || [];
  render();
}

function render() {
  const body = $("list-body");

  if (!rows.length) {
    $("list-foot").hidden = true;
    body.innerHTML = filtersActive()
      ? emptyHTML("No expenses match your filters", "Try a different date range or clear the filters.", '<button type="button" class="btn btn-outline btn-sm" id="empty-reset">Clear filters</button>')
      : emptyHTML("No expenses yet", "Nothing recorded for this month. Add your first one using the form above.");
    const b = $("empty-reset"); if (b) b.addEventListener("click", resetFilters);
    return;
  }

  const pages = Math.ceil(rows.length / PAGE_SIZE);
  page = Math.min(Math.max(page, 1), pages);
  const start = (page - 1) * PAGE_SIZE, slice = rows.slice(start, start + PAGE_SIZE);

  body.innerHTML = '<div class="table-wrap"><table class="table stack"><thead><tr>' +
    '<th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th class="actions">Actions</th></tr></thead><tbody>' +
    slice.map(function (r) {
      const label = r.description || r.category;
      return '<tr data-id="' + r.id + '">' +
        '<td class="date" data-label="Date">' + esc(fmtDate(r.expense_date)) + "</td>" +
        '<td class="desc" data-label="Description">' + esc(r.description || "-") + "</td>" +
        '<td data-label="Category"><span class="cat"><span class="dot" style="background:' + catColor(r.category) + '"></span>' + esc(r.category) + "</span></td>" +
        '<td class="num text-expense" data-label="Amount">' + signedMoney(r.amount, false) + "</td>" +
        '<td class="actions">' +
          '<button type="button" class="icon-btn" data-act="edit" aria-label="Edit ' + esc(label) + '">' + ICONS.edit + "</button>" +
          '<button type="button" class="icon-btn danger" data-act="delete" aria-label="Delete ' + esc(label) + '">' + ICONS.trash + "</button>" +
        "</td></tr>";
    }).join("") + "</tbody></table></div>";

  $("list-foot").hidden = false;
  $("count-text").textContent = "Showing " + (start + 1) + "-" + (start + slice.length) + " of " + rows.length + (rows.length === 1 ? " entry" : " entries");
  $("prev").disabled = page <= 1;
  $("next").disabled = page >= pages;
}

/* ---------- CREATE ---------- */
async function addExpense(e) {
  e.preventDefault();
  const amount = Number($("amount").value), category_id = $("category").value, expense_date = $("date").value, description = $("desc").value.trim();

  if (!(amount > 0)) { showMsg("add-msg", "Please enter an amount greater than 0."); $("amount").focus(); return; }
  if (!category_id) { showMsg("add-msg", "Please choose a category."); return; }
  if (!expense_date) { showMsg("add-msg", "Please choose a date."); $("date").focus(); return; }
  showMsg("add-msg", "");

  const btn = $("add-btn");
  setBusy(btn, true);
  const res = await api("expenses/add.php", "POST", { category_id: category_id, amount: amount, description: description, expense_date: expense_date });
  setBusy(btn, false);

  if (!res.success) { showMsg("add-msg", res.message || "Could not save the expense."); return; }
  toast("Expense saved");
  $("amount").value = ""; $("desc").value = "";
  $("amount").focus();
  loadList();
}

/* ---------- UPDATE + DELETE ---------- */
async function onTableClick(e) {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const id = Number(btn.closest("tr").dataset.id);
  const row = rows.find(function (r) { return Number(r.id) === id; });
  if (!row) return;

  if (btn.dataset.act === "edit") openEdit(row);
  if (btn.dataset.act === "delete") {
    const ok = await confirmDialog('Delete "' + (row.description || row.category) + '" (' + money(row.amount) + ")? This cannot be undone.", { title: "Delete this expense?" });
    if (!ok) return;
    const res = await api("expenses/delete.php", "POST", { id: id });
    if (!res.success) { toast(res.message || "Could not delete.", "error"); return; }
    toast("Expense deleted");
    loadList();
  }
}

function openEdit(row) {
  editingId = row.id;
  $("e-amount").value = Number(row.amount);
  $("e-category").value = row.category_id;
  $("e-date").value = row.expense_date;
  $("e-desc").value = row.description || "";
  showMsg("edit-msg", "");
  $("edit-dialog").showModal();
}

async function saveEdit(e) {
  e.preventDefault();
  const amount = Number($("e-amount").value), date = $("e-date").value;
  if (!(amount > 0)) { showMsg("edit-msg", "Please enter an amount greater than 0."); return; }
  if (!date) { showMsg("edit-msg", "Please choose a date."); return; }

  const btn = $("edit-save");
  setBusy(btn, true);
  const res = await api("expenses/update.php", "POST", {
    id: editingId, category_id: $("e-category").value, amount: amount,
    description: $("e-desc").value.trim(), expense_date: date
  });
  setBusy(btn, false);

  if (!res.success) { showMsg("edit-msg", res.message || "Could not save changes."); return; }
  $("edit-dialog").close();
  toast("Expense updated");
  loadList();
}
