/* ==========================================================================
   reports.js - month + year selector, totals, category breakdown,
   month-by-month bar chart, CSV download and "Export PDF" (print).
   ========================================================================== */

let trendChart = null;
let lastMonthly = null;

authReady.then(init);

function init() {
  const now = new Date();
  $("rmonth").innerHTML = MONTH_NAMES.map(function (n, i) { return '<option value="' + (i + 1) + '">' + n + "</option>"; }).join("");
  $("rmonth").value = now.getMonth() + 1;

  let years = "";
  for (let y = now.getFullYear(); y >= now.getFullYear() - 3; y--) years += '<option value="' + y + '">' + y + "</option>";
  $("ryear").innerHTML = years;

  $("rmonth").addEventListener("change", load);
  $("ryear").addEventListener("change", load);
  $("csv-btn").addEventListener("click", function () {
    const r = selectedRange();
    downloadCsv(r.from, r.to);
  });
  $("pdf-btn").addEventListener("click", function () { window.print(); }); // choose "Save as PDF" in the print window
  window.addEventListener("themechange", function () { if (lastMonthly) drawTrend(lastMonthly.rows, lastMonthly.month, lastMonthly.year); });

  load();
}

function selectedRange() {
  return monthRange(Number($("ryear").value), Number($("rmonth").value));
}

async function load() {
  const m = Number($("rmonth").value), y = Number($("ryear").value);
  $("subtitle").textContent = "Summary for " + MONTH_NAMES[m - 1] + " " + y;
  $("cat-body").innerHTML = loadingHTML("Loading report...");
  $("trend-body").innerHTML = loadingHTML("Loading report...");

  const results = await Promise.all([
    api("reports/summary.php", "GET", { month: m, year: y }),
    api("reports/monthly.php", "GET", { month: m, year: y })
  ]);

  const err = firstError(results);
  if (err) {
    ["cat-body", "trend-body"].forEach(function (id) { $(id).innerHTML = errorHTML(err.message || "Could not load the report.", id + "-retry"); const b = $(id + "-retry"); if (b) b.addEventListener("click", load); });
    return;
  }

  const summary = payload(results[0]), monthly = payload(results[1]);
  const inc = Number(summary.income) || 0, exp = Number(summary.expense) || 0;
  $("v-income").textContent = money(inc);
  $("v-expense").textContent = money(exp);
  $("v-rate").textContent = inc > 0 ? Math.round((inc - exp) / inc * 100) + "%" : "—";

  drawCategories(monthly.by_category || []);
  lastMonthly = { rows: monthly.by_month || [], month: m, year: y };
  drawTrend(lastMonthly.rows, m, y);
}

function drawCategories(rows) {
  const data = rows.map(function (r) { return { name: r.category, total: Number(r.total) || 0 }; })
    .filter(function (r) { return r.total > 0; })
    .sort(function (a, b) { return b.total - a.total; });

  if (!data.length) {
    $("cat-body").innerHTML = emptyHTML("No spending in this month", "Pick another month, or add an expense first.");
    return;
  }
  const total = data.reduce(function (t, r) { return t + r.total; }, 0), max = data[0].total;

  $("cat-body").innerHTML = data.map(function (r) {
    return '<div class="cat-row"><span class="name"><span class="dot" style="background:' + catColor(r.name) + '"></span>' + esc(r.name) + "</span>" +
      '<span class="progress"><span style="width:' + (r.total / max * 100) + "%;background:" + catColor(r.name) + '"></span></span>' +
      '<span class="amt">' + money(r.total) + '</span><span class="pct">' + Math.round(r.total / total * 100) + "%</span></div>";
  }).join("");
}

function drawTrend(rows, selectedMonth, year) {
  const body = $("trend-body");
  if (trendChart) { trendChart.destroy(); trendChart = null; }

  const totals = [];
  for (let i = 0; i < 12; i++) totals.push(0);
  rows.forEach(function (r) { totals[Number(r.month) - 1] = Number(r.total) || 0; });

  if (!totals.some(function (t) { return t > 0; })) {
    body.innerHTML = emptyHTML("No data for " + year, "Add expenses to see your month-by-month trend.");
    return;
  }
  if (typeof Chart === "undefined") { chartMissing(body); return; }

  body.innerHTML = '<div class="chart-box"><canvas id="trend-canvas" role="img" aria-label="Bar chart of expenses per month in ' + year + '"></canvas></div>';
  const soft = Theme.isDark() ? "#3a4f86" : "#a9bdf7", strong = cssVar("--primary");

  trendChart = new Chart($("trend-canvas"), {
    type: "bar",
    data: {
      labels: MONTH_SHORT,
      datasets: [{
        data: totals,
        backgroundColor: totals.map(function (t, i) { return i === selectedMonth - 1 ? strong : soft; }),
        borderRadius: 6, maxBarThickness: 56
      }]
    },
    options: {
      maintainAspectRatio: false, animation: false, // no animation, so printing to PDF shows the finished chart
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: function (c) { return " " + money(c.parsed.y); } } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: cssVar("--muted") }, border: { color: cssVar("--line-strong") } },
        y: {
          beginAtZero: true, border: { display: false }, grid: { color: cssVar("--line") },
          ticks: { color: cssVar("--muted"), callback: function (v) { return v >= 1000 ? v / 1000 + "k" : v; } }
        }
      }
    }
  });
}
