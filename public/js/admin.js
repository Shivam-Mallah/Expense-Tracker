/* ==========================================================================
   admin.js - table of all users + basic stats. Admin accounts only.
   The page checks the role to be friendly, but the REAL check is in PHP:
   admin/users.php and admin/stats.php refuse anyone whose role is not 'admin'.
   ========================================================================== */

authReady.then(function (user) {
  if (user.role !== "admin") { location.replace("dashboard.html"); return; }
  load();
});

async function load() {
  $("stats").innerHTML = "";
  $("users-body").innerHTML = loadingHTML("Loading users...");

  const results = await Promise.all([api("admin/stats.php"), api("admin/users.php")]);
  const err = firstError(results);
  if (err) {
    $("users-body").innerHTML = errorHTML(err.message || "Could not load admin data.", "retry");
    $("retry").addEventListener("click", load);
    return;
  }

  const s = payload(results[0]), users = results[1].data || [];
  const stat = function (label, value, note) {
    return '<div class="card stat"><span class="label">' + label + '</span><span class="value">' + value + '</span><span class="note">' + (note || "") + "</span></div>";
  };
  const has = function (v) { return v !== undefined && v !== null; };

  $("stats").innerHTML =
    stat("Registered users", has(s.total_users) ? s.total_users : users.length) +
    stat("Expense entries", has(s.total_expenses) ? s.total_expenses : "—", "across all users") +
    stat("Total spent", has(s.total_expense_amount) ? money(s.total_expense_amount) : "—", "all time") +
    stat("Total income", has(s.total_income_amount) ? money(s.total_income_amount) : "—", "all time");

  if (!users.length) { $("users-body").innerHTML = emptyHTML("No users yet", ""); return; }

  $("users-body").innerHTML = '<div class="table-wrap"><table class="table stack"><thead><tr>' +
    "<th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead><tbody>" +
    users.map(function (u) {
      return "<tr>" +
        '<td class="date" data-label="ID">' + esc(u.id) + "</td>" +
        '<td class="desc" data-label="Name">' + esc(u.name) + "</td>" +
        '<td data-label="Email">' + esc(u.email) + "</td>" +
        '<td data-label="Role"><span class="badge ' + (u.role === "admin" ? "admin" : "") + '">' + esc(u.role) + "</span></td>" +
        '<td class="date" data-label="Joined">' + esc(fmtDate(String(u.created_at || "").slice(0, 10))) + "</td></tr>";
    }).join("") + "</tbody></table></div>";
}
