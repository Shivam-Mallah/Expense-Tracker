/* ==========================================================================
   mock.js - a PRETEND backend that lives in the browser (localStorage).

   It answers the same URLs, with the same JSON shapes, as the PHP API in the
   API contract (docs/API_CONTRACT.md). That lets you build and test every page
   before Shivam's PHP is finished. It is only used while USE_FAKE_DATA = true
   in api.js. When the real backend is ready you can delete this file.

   Demo logins:   demo@expensetracker.com / password123   (normal user)
                  admin@expensetracker.com / admin123      (admin)
   Reset all demo data: click "Reset demo data" on the login page.
   ========================================================================== */

const MOCK_KEY = "et_mock_db_v1";
let mockMemoryDb = null; // fallback if localStorage is blocked

/* ---------- tiny helpers ---------- */
function pad2(n) { return String(n).padStart(2, "0"); }
function isoDate(y, m, d) { return y + "-" + pad2(m) + "-" + pad2(d); }
function money2(n) { return Number(n).toFixed(2); } // PHP returns DECIMAL as "1860.00" (a string)

/* ---------- seed data ---------- */
function mockSeed() {
  const now = new Date();
  const todayDay = now.getDate();
  const db = {
    session: null,
    nextId: { users: 7, expenses: 1, income: 1, categories: 9, budgets: 1 },
    users: [
      { id: 1, name: "Demo User", email: "demo@expensetracker.com", password: "password123", role: "user", created_at: "2026-08-02 10:15:00" },
      { id: 2, name: "Admin", email: "admin@expensetracker.com", password: "admin123", role: "admin", created_at: "2026-08-01 09:00:00" },
      { id: 3, name: "Riya Sharma", email: "riya@example.com", password: "password123", role: "user", created_at: "2026-09-12 18:40:00" },
      { id: 4, name: "Aman Verma", email: "aman@example.com", password: "password123", role: "user", created_at: "2026-10-03 11:05:00" },
      { id: 5, name: "Neha Singh", email: "neha@example.com", password: "password123", role: "user", created_at: "2026-10-21 16:22:00" },
      { id: 6, name: "Karan Patel", email: "karan@example.com", password: "password123", role: "user", created_at: "2026-11-09 08:30:00" }
    ],
    categories: [
      { id: 1, user_id: null, name: "Food", type: "expense" },
      { id: 2, user_id: null, name: "Travel", type: "expense" },
      { id: 3, user_id: null, name: "Rent", type: "expense" },
      { id: 4, user_id: null, name: "Shopping", type: "expense" },
      { id: 5, user_id: null, name: "Bills", type: "expense" },
      { id: 6, user_id: null, name: "Health", type: "expense" },
      { id: 7, user_id: null, name: "Entertainment", type: "expense" },
      { id: 8, user_id: null, name: "Other", type: "expense" }
    ],
    expenses: [],
    income: [],
    budgets: []
  };

  // [day of month, category_id, amount, description] for the current month.
  // Totals: Food 13,200 | Rent 11,500 | Travel 5,800 | Shopping 5,100 | Bills 3,760 | Health 1,900 = 41,260
  const template = [
    [1, 3, 11500, "Room rent"],
    [3, 1, 2700, "Monthly groceries"],
    [5, 5, 599, "Mobile recharge"],
    [6, 1, 1560, "Restaurant dinner"],
    [7, 5, 1921, "Broadband bill"],
    [8, 4, 1650, "Headphones"],
    [9, 1, 2150, "Vegetables and fruit"],
    [10, 2, 2400, "Train tickets home"],
    [11, 6, 1260, "Doctor consultation"],
    [12, 1, 450, "Lunch at canteen"],
    [14, 4, 1000, "Books"],
    [15, 2, 1350, "Cab to airport"],
    [15, 1, 980, "Snacks"],
    [18, 1, 1180, "Dinner with friends"],
    [20, 4, 2450, "Winter jacket"],
    [20, 2, 1550, "Fuel"],
    [21, 1, 2320, "Groceries"],
    [22, 6, 640, "Pharmacy"],
    [25, 5, 1240, "Electricity bill"],
    [27, 2, 500, "Metro card recharge"],
    [28, 1, 1860, "Grocery shopping"]
  ];

  // Total spend we want for each of the last 5 months (offset 1 = last month).
  const targets = { 1: 38900, 2: 42100, 3: 34800, 4: 39200, 5: 36400 };

  for (let offset = 0; offset <= 5; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const y = d.getFullYear(), m = d.getMonth() + 1;
    const maxDay = new Date(y, m, 0).getDate();
    const scale = offset === 0 ? 1 : (targets[offset] - 11500) / (41260 - 11500);

    template.forEach(function (row) {
      let day = Math.min(row[0], maxDay);
      if (offset === 0) day = Math.min(day, todayDay); // no expenses in the future
      const amount = row[1] === 3 ? row[2] : Math.round(row[2] * scale / 10) * 10;
      db.expenses.push({
        id: db.nextId.expenses++, user_id: 1, category_id: row[1],
        amount: amount, description: row[3], expense_date: isoDate(y, m, day)
      });
    });

    // Income: salary every month, freelance in some months
    db.income.push({ id: db.nextId.income++, user_id: 1, source: "Salary", amount: 56000, income_date: isoDate(y, m, 1) });
    if (offset === 0 || offset % 2 === 1) {
      db.income.push({ id: db.nextId.income++, user_id: 1, source: "Freelance payment", amount: 12000, income_date: isoDate(y, m, Math.min(24, offset === 0 ? todayDay : 24)) });
    }
  }

  [[2, 5000], [3, 12000], [1, 15000], [4, 6000], [5, 5000], [6, 3000]].forEach(function (b) {
    db.budgets.push({ id: db.nextId.budgets++, user_id: 1, category_id: b[0], monthly_limit: b[1] });
  });

  return db;
}

/* ---------- storage ---------- */
function mockLoad() {
  if (mockMemoryDb) return mockMemoryDb;
  try {
    const raw = localStorage.getItem(MOCK_KEY);
    if (raw) { mockMemoryDb = JSON.parse(raw); return mockMemoryDb; }
  } catch (e) { /* ignore */ }
  mockMemoryDb = mockSeed();
  mockSave();
  return mockMemoryDb;
}
function mockSave() {
  try { localStorage.setItem(MOCK_KEY, JSON.stringify(mockMemoryDb)); } catch (e) { /* ignore */ }
}
function mockReset() {
  mockMemoryDb = null;
  try { localStorage.removeItem(MOCK_KEY); } catch (e) { /* ignore */ }
}

/* ---------- query helpers ---------- */
function mockCategoryName(db, id) {
  const c = db.categories.find(function (x) { return x.id === Number(id); });
  return c ? c.name : "Unknown";
}
function mockMonthBounds(q) {
  const now = new Date();
  const y = Number(q.year) || now.getFullYear();
  const m = Number(q.month) || (now.getMonth() + 1);
  return { y: y, m: m, from: isoDate(y, m, 1), to: isoDate(y, m, new Date(y, m, 0).getDate()) };
}
function mockSum(list, key) {
  return list.reduce(function (t, r) { return t + Number(r[key]); }, 0);
}
function mockFilterExpenses(db, uid, q) {
  return db.expenses.filter(function (e) {
    if (e.user_id !== uid) return false;
    if (q.from && e.expense_date < q.from) return false;
    if (q.to && e.expense_date > q.to) return false;
    if (q.category_id && e.category_id !== Number(q.category_id)) return false;
    if (q.min !== undefined && q.min !== "" && Number(e.amount) < Number(q.min)) return false;
    if (q.max !== undefined && q.max !== "" && Number(e.amount) > Number(q.max)) return false;
    if (q.search && (e.description || "").toLowerCase().indexOf(String(q.search).toLowerCase()) === -1) return false;
    return true;
  });
}
function mockSortNewest(a, b, key) {
  if (a[key] !== b[key]) return a[key] < b[key] ? 1 : -1;
  return b.id - a.id;
}
function mockExpenseRow(db, e) {
  return {
    id: e.id, category_id: e.category_id, category: mockCategoryName(db, e.category_id),
    amount: money2(e.amount), description: e.description, expense_date: e.expense_date
  };
}

function fail(message) { return { success: false, message: message }; }
function validDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")); }

/* ---------- the pretend API ---------- */
function mockHandle(path, method, body) {
  const db = mockLoad();
  const q = body || {};

  /* --- auth (no login needed) --- */
  if (path === "auth/register") {
    const name = String(q.name || "").trim(), email = String(q.email || "").trim().toLowerCase(), password = String(q.password || "");
    if (!name || !email || !password) return fail("Name, email and password are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Please enter a valid email address.");
    if (password.length < 6) return fail("Password must be at least 6 characters.");
    if (db.users.some(function (u) { return u.email === email; })) return fail("Email already registered.");
    db.users.push({ id: db.nextId.users++, name: name, email: email, password: password, role: "user", created_at: new Date().toISOString().slice(0, 19).replace("T", " ") });
    mockSave();
    return { success: true, message: "Account created. You can log in now." };
  }
  if (path === "auth/login") {
    const email = String(q.email || "").trim().toLowerCase();
    const user = db.users.find(function (u) { return u.email === email && u.password === q.password; });
    if (!user) return fail("Invalid email or password.");
    db.session = user.id; mockSave();
    return { success: true, message: "Welcome back!", user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }
  if (path === "auth/logout") { db.session = null; mockSave(); return { success: true, message: "Logged out." }; }
  if (path === "auth/check") {
    const user = db.users.find(function (u) { return u.id === db.session; });
    return user
      ? { logged_in: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } }
      : { logged_in: false, user: null };
  }

  /* --- everything below needs a session (real PHP returns HTTP 401) --- */
  const me = db.users.find(function (u) { return u.id === db.session; });
  if (!me) return fail("Not logged in.");
  const uid = me.id;

  /* --- categories --- */
  if (path === "categories/list") {
    return { success: true, data: db.categories.filter(function (c) { return c.user_id === null || c.user_id === uid; }).map(function (c) { return { id: c.id, name: c.name, type: c.type }; }) };
  }
  if (path === "categories/add") {
    const name = String(q.name || "").trim();
    if (!name) return fail("Category name is required.");
    const id = db.nextId.categories++;
    db.categories.push({ id: id, user_id: uid, name: name, type: q.type === "income" ? "income" : "expense" });
    mockSave(); return { success: true, id: id };
  }
  if (path === "categories/delete") {
    db.categories = db.categories.filter(function (c) { return !(c.id === Number(q.id) && c.user_id === uid); });
    mockSave(); return { success: true };
  }

  /* --- expenses --- */
  if (path === "expenses/list") {
    const rows = mockFilterExpenses(db, uid, q).sort(function (a, b) { return mockSortNewest(a, b, "expense_date"); });
    return { success: true, data: rows.map(function (e) { return mockExpenseRow(db, e); }) };
  }
  if (path === "expenses/add" || path === "expenses/update") {
    const isUpdate = path === "expenses/update";
    const amount = Number(q.amount);
    if (!q.category_id) return fail("Please choose a category.");
    if (!(amount > 0)) return fail("Amount must be greater than 0.");
    if (!validDate(q.expense_date)) return fail("Please choose a valid date.");
    if (String(q.description || "").length > 255) return fail("Description is too long (max 255 characters).");
    if (isUpdate) {
      const row = db.expenses.find(function (e) { return e.id === Number(q.id) && e.user_id === uid; });
      if (!row) return fail("Expense not found.");
      row.category_id = Number(q.category_id); row.amount = amount;
      row.description = String(q.description || "").trim(); row.expense_date = q.expense_date;
      mockSave(); return { success: true, message: "Expense updated." };
    }
    const id = db.nextId.expenses++;
    db.expenses.push({ id: id, user_id: uid, category_id: Number(q.category_id), amount: amount, description: String(q.description || "").trim(), expense_date: q.expense_date });
    mockSave(); return { success: true, id: id, message: "Expense added." };
  }
  if (path === "expenses/delete") {
    const before = db.expenses.length;
    db.expenses = db.expenses.filter(function (e) { return !(e.id === Number(q.id) && e.user_id === uid); });
    if (db.expenses.length === before) return fail("Expense not found.");
    mockSave(); return { success: true, message: "Expense deleted." };
  }

  /* --- income --- */
  if (path === "income/list") {
    const rows = db.income.filter(function (r) {
      return r.user_id === uid && (!q.from || r.income_date >= q.from) && (!q.to || r.income_date <= q.to);
    }).sort(function (a, b) { return mockSortNewest(a, b, "income_date"); });
    return { success: true, data: rows.map(function (r) { return { id: r.id, source: r.source, amount: money2(r.amount), income_date: r.income_date }; }) };
  }
  if (path === "income/add") {
    const amount = Number(q.amount), source = String(q.source || "").trim();
    if (!source) return fail("Please enter the income source.");
    if (!(amount > 0)) return fail("Amount must be greater than 0.");
    if (!validDate(q.income_date)) return fail("Please choose a valid date.");
    const id = db.nextId.income++;
    db.income.push({ id: id, user_id: uid, source: source, amount: amount, income_date: q.income_date });
    mockSave(); return { success: true, id: id, message: "Income added." };
  }
  if (path === "income/delete") {
    const before = db.income.length;
    db.income = db.income.filter(function (r) { return !(r.id === Number(q.id) && r.user_id === uid); });
    if (db.income.length === before) return fail("Income entry not found.");
    mockSave(); return { success: true, message: "Income deleted." };
  }

  /* --- budgets --- */
  if (path === "budgets/set") {
    const limit = Number(q.monthly_limit);
    if (!q.category_id) return fail("Please choose a category.");
    if (!(limit > 0)) return fail("Monthly limit must be greater than 0.");
    const existing = db.budgets.find(function (b) { return b.user_id === uid && b.category_id === Number(q.category_id); });
    if (existing) existing.monthly_limit = limit;
    else db.budgets.push({ id: db.nextId.budgets++, user_id: uid, category_id: Number(q.category_id), monthly_limit: limit });
    mockSave(); return { success: true, message: "Budget saved." };
  }
  if (path === "budgets/list") {
    return { success: true, data: db.budgets.filter(function (b) { return b.user_id === uid; }).map(function (b) {
      return { id: b.id, category_id: b.category_id, category: mockCategoryName(db, b.category_id), monthly_limit: money2(b.monthly_limit) };
    }) };
  }
  if (path === "budgets/status") {
    const mb = mockMonthBounds(q);
    const data = db.budgets.filter(function (b) { return b.user_id === uid; }).map(function (b) {
      const spent = mockSum(mockFilterExpenses(db, uid, { from: mb.from, to: mb.to, category_id: b.category_id }), "amount");
      return { category_id: b.category_id, category: mockCategoryName(db, b.category_id), limit: money2(b.monthly_limit), spent: money2(spent), exceeded: spent > b.monthly_limit };
    });
    return { success: true, data: data };
  }

  /* --- reports --- */
  if (path === "reports/summary") {
    const mb = mockMonthBounds(q);
    const expense = mockSum(mockFilterExpenses(db, uid, { from: mb.from, to: mb.to }), "amount");
    const income = mockSum(db.income.filter(function (r) { return r.user_id === uid && r.income_date >= mb.from && r.income_date <= mb.to; }), "amount");
    return { success: true, income: money2(income), expense: money2(expense), balance: money2(income - expense) };
  }
  if (path === "reports/monthly") {
    const mb = mockMonthBounds(q);
    const byCat = {};
    mockFilterExpenses(db, uid, { from: mb.from, to: mb.to }).forEach(function (e) {
      const n = mockCategoryName(db, e.category_id); byCat[n] = (byCat[n] || 0) + Number(e.amount);
    });
    const by_category = Object.keys(byCat).map(function (n) { return { category: n, total: money2(byCat[n]) }; })
      .sort(function (a, b) { return b.total - a.total; });
    const by_month = [];
    for (let m = 1; m <= 12; m++) {
      const t = mockSum(mockFilterExpenses(db, uid, { from: isoDate(mb.y, m, 1), to: isoDate(mb.y, m, 31) }), "amount");
      by_month.push({ month: m, total: money2(t) });
    }
    return { success: true, by_category: by_category, by_month: by_month };
  }

  /* --- admin --- */
  if (path === "admin/users" || path === "admin/stats") {
    if (me.role !== "admin") return fail("Admin access only.");
    if (path === "admin/users") {
      return { success: true, data: db.users.map(function (u) { return { id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at }; }) };
    }
    return { success: true, data: {
      total_users: db.users.length,
      total_expenses: db.expenses.length,
      total_expense_amount: money2(mockSum(db.expenses, "amount")),
      total_income_amount: money2(mockSum(db.income, "amount"))
    } };
  }

  return fail("Unknown endpoint: " + path);
}

/** Same signature as the real fetch call, so pages cannot tell the difference. */
function mockApi(url, method, data) {
  const path = String(url).split("?")[0].replace(/\.php$/, "");
  return new Promise(function (resolve) {
    // small delay so the "Loading..." states are visible, like a real server
    setTimeout(function () {
      try { resolve(JSON.parse(JSON.stringify(mockHandle(path, method, data)))); }
      catch (e) { console.error(e); resolve(fail("Demo backend error: " + e.message)); }
    }, 180);
  });
}

/** Builds the CSV in the browser (the real backend does this in export_csv.php). */
function mockCsvDownload(from, to) {
  const db = mockLoad();
  const me = db.users.find(function (u) { return u.id === db.session; });
  if (!me) return;
  const rows = mockFilterExpenses(db, me.id, { from: from, to: to }).sort(function (a, b) { return a.expense_date < b.expense_date ? -1 : 1; });
  const lines = ["Date,Category,Description,Amount"].concat(rows.map(function (e) {
    return [e.expense_date, mockCategoryName(db, e.category_id), '"' + String(e.description || "").replace(/"/g, '""') + '"', money2(e.amount)].join(",");
  }));
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "expense-report-" + from + "-to-" + to + ".csv";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
}
