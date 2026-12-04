/* ==========================================================================
   dashboard.js - totals, budget warning, charts and recent transactions.

   How Chart.js gets its data (viva question):
   1. We call the API with fetch (through api()) and get JSON.
   2. We pick the numbers out of the JSON: labels = category names,
      data = totals.
   3. We hand those two arrays to  new Chart(canvas, { type, data, options }).
   Chart.js only draws; it never talks to the server itself.
   ========================================================================== */

let catChart = null, trendChart = null;
let lastData = null; // kept so the charts can be redrawn when dark mode is toggled

authReady.then(init);

function init() {
  const select = $("month");
  select.innerHTML = monthOptions(12).map(function (o) { return '<option value="' + o.value + '">' + o.label + "</option>"; }).join("");
  select.addEventListener("change", load);
  window.addEventListener("themechange", function () { if (lastData) drawCharts(lastData); });
  load();
}

async function load() {
  const parts = $("month").value.split("-"), y = Number(parts[0]), m = Number(parts[1]);
  const range = monthRange(y, m);
  $("subtitle").textContent = "Your money at a glance for " + MONTH_NAMES[m - 1] + " " + y;

  // Show loading messages while we wait
  ["cat-body", "trend-body", "recent-body"].forEach(function (id) { $(id).innerHTML = loadingHTML("Loading..."); });
  $("banners").innerHTML = "";

  // 5 requests at the same time (faster than one after another)
  const results = await Promise.all([
    api("reports/summary.php", "GET", { month: m, year: y }),
    api("reports/monthly.php", "GET", { month: m, year: y }),
    api("budgets/status.php", "GET", { month: m, year: y }),
    api("expenses/list.php", "GET", { from: range.from, to: range.to }),
    api("income/list.php", "GET", { from: range.from, to: range.to })
  ]);

  const err = firstError(results);
  if (err) {
    ["cat-body", "trend-body", "recent-body"].forEach(function (id) { $(id).innerHTML = errorHTML(err.message || "Could not load data.", id + "-retry"); });
    ["cat-body", "trend-body", "recent-body"].forEach(function (id) { const b = $(id + "-retry"); if (b) b.addEventListener("click", load); });
    return;
  }

  const summary = payload(results[0]), monthly = payload(results[1]), budgets = results[2].data || [];
  const expenses = results[3].data || [], income = results[4].data || [];

  lastData = { m: m, y: y, monthly: monthly };

  renderCards(summary, monthly, income);
  renderBanners(budgets);
  drawCharts(lastData);
  renderRecent(expenses, income);
}

function renderCards(summary, monthly, income) {
  const inc = Number(summary.income) || 0, exp = Number(summary.expense) || 0;
  const bal = summary.balance !== undefined ? Number(summary.balance) : inc - exp;
  $("v-income").textContent = money(inc);
  $("v-expense").textContent = money(exp);
  $("v-balance").textContent = money(bal);
  $("v-balance").style.color = bal < 0 ? "var(--expense)" : "";
  $("n-income").textContent = income.length + (income.length === 1 ? " entry" : " entries") + " this month";
  const cats = (monthly.by_category || []).length;
  $("n-expense").textContent = cats + (cats === 1 ? " category" : " categories");
}

/* Warning banner(s) when a budget is exceeded */
function renderBanners(budgets) {
  const over = budgets.filter(function (b) { return b.exceeded === true || b.exceeded === 1 || b.exceeded === "1"; });
  $("banners").innerHTML = over.slice(0, 3).map(function (b) {
    return '<div class="banner" role="alert" style="margin-bottom:12px">' + ICONS.warn +
      "<span><strong>" + esc(b.category) + " budget exceeded:</strong> " + money(b.spent) + " spent against a limit of " + money(b.limit) + ".</span>" +
      '<a href="budgets.html">View budgets</a></div>';
  }).join("") + (over.length > 3 ? '<p style="color:var(--muted);font-size:14px">+ ' + (over.length - 3) + ' more over budget.</p>' : "");
}

function drawCharts(d) {
  drawCategory(d.monthly.by_category || []);
  drawTrend(d.monthly.by_month || [], d.m, d.y);
}

/* ---------- doughnut: spending by category ---------- */
function drawCategory(rows) {
  const body = $("cat-body");
  if (catChart) { catChart.destroy(); catChart = null; }

  const data = rows.map(function (r) { return { name: r.category, total: Number(r.total) || 0 }; })
    .filter(function (r) { return r.total > 0; });
  const total = data.reduce(function (t, r) { return t + r.total; }, 0);

  if (!data.length) {
    body.innerHTML = emptyHTML("No spending this month", "Add an expense and your category chart will appear here.",
      '<a class="btn btn-primary btn-sm" href="expenses.html">Add your first expense</a>');
    return;
  }
  if (typeof Chart === "undefined") { chartMissing(body); return; }

  body.innerHTML =
    '<div class="donut-wrap"><div class="donut"><canvas id="cat-canvas" role="img" aria-label="Doughnut chart of spending by category"></canvas>' +
    '<div class="donut-center"><strong>' + money(total) + "</strong><span>spent</span></div></div>" +
    '<ul class="legend">' + data.map(function (r) {
      return '<li><span class="dot" style="background:' + catColor(r.name) + '"></span><span class="l-name">' + esc(r.name) +
        '</span><span class="l-amt">' + money(r.total) + '</span><span class="l-pct">' + Math.round(r.total / total * 100) + "%</span></li>";
    }).join("") + "</ul></div>";

  catChart = new Chart($("cat-canvas"), {
    type: "doughnut",
    data: {
      labels: data.map(function (r) { return r.name; }),
      datasets: [{
        data: data.map(function (r) { return r.total; }),
        backgroundColor: data.map(function (r) { return catColor(r.name); }),
        borderColor: cssVar("--surface"), borderWidth: 3
      }]
    },
    options: {
      maintainAspectRatio: false, cutout: "66%",
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: function (c) { return " " + c.label + ": " + money(c.parsed); } } }
      }
    }
  });
}

/* ---------- bar chart: expenses per month of the year ---------- */
function drawTrend(rows, selectedMonth, year) {
  const body = $("trend-body");
  if (trendChart) { trendChart.destroy(); trendChart = null; }

  const totals = [];
  for (let i = 0; i < 12; i++) totals.push(0);
  rows.forEach(function (r) { totals[Number(r.month) - 1] = Number(r.total) || 0; });

  if (!totals.some(function (t) { return t > 0; })) {
    body.innerHTML = emptyHTML("No data for " + year, "Your month-by-month trend will show up once you add expenses.");
    return;
  }
  if (typeof Chart === "undefined") { chartMissing(body); return; }

  body.innerHTML = '<div class="chart-box"><canvas id="trend-canvas" role="img" aria-label="Bar chart of expenses per month in ' + year + '"></canvas></div>';

  const dark = Theme.isDark();
  const soft = dark ? "#3a4f86" : "#a9bdf7";
  const strong = cssVar("--primary");

  trendChart = new Chart($("trend-canvas"), {
    type: "bar",
    data: {
      labels: MONTH_SHORT,
      datasets: [{
        data: totals,
        backgroundColor: totals.map(function (t, i) { return i === selectedMonth - 1 ? strong : soft; }),
        borderRadius: 6, maxBarThickness: 40
      }]
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: function (c) { return " " + money(c.parsed.y); } } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: cssVar("--muted") }, border: { color: cssVar("--line-strong") } },
        y: {
          beginAtZero: true, border: { display: false },
          grid: { color: cssVar("--line") },
          ticks: { color: cssVar("--muted"), callback: function (v) { return v >= 1000 ? v / 1000 + "k" : v; } }
        }
      }
    }
  });
}

/* ---------- recent 5 transactions (expenses and income together) ---------- */
function renderRecent(expenses, income) {
  const all = expenses.map(function (e) {
    return { id: e.id, date: e.expense_date, desc: e.description || e.category, cat: e.category, amount: e.amount, isIncome: false, key: "e" + e.id };
  }).concat(income.map(function (i) {
    return { id: i.id, date: i.income_date, desc: i.source, cat: "Income", amount: i.amount, isIncome: true, key: "i" + i.id };
  }));

  all.sort(function (a, b) { return a.date === b.date ? b.id - a.id : (a.date < b.date ? 1 : -1); });
  const recent = all.slice(0, 5);

  if (!recent.length) {
    $("recent-body").innerHTML = emptyHTML("No transactions yet", "Add your first expense or income to see it here.",
      '<a class="btn btn-primary btn-sm" href="expenses.html">Add your first expense</a>');
    return;
  }

  $("recent-body").innerHTML = '<div class="tx-list">' + recent.map(function (t) {
    const color = t.isIncome ? "var(--income)" : catColor(t.cat);
    return '<div class="tx"><span class="date">' + esc(fmtDate(t.date)) + '</span><span class="desc">' + esc(t.desc) + "</span>" +
      '<span class="cat"><span class="dot" style="background:' + color + '"></span>' + esc(t.cat) + "</span>" +
      '<span class="amt ' + (t.isIncome ? "text-income" : "text-expense") + '">' + signedMoney(t.amount, t.isIncome) + "</span></div>";
  }).join("") + "</div>";
}
