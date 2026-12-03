# Expense Tracker: DEEPAK'S TASKS (Frontend + UI + Charts + Documentation)

**Stack:** HTML, CSS, JavaScript (fetch API), Chart.js, talking to the PHP/MySQL backend
**Your role:** Frontend developer, UI designer, chart builder, report writer (Chapters 4 to 6)
**Partner:** Your friend (Backend), see `YOUR_TASKS_Backend.md`

---

## 1. Setup (Week 1)

- [ ] Install VS Code and the Live Server extension, plus XAMPP to run the full project
- [ ] Clone the GitHub repo `expense-tracker`, work on branch `frontend`
- [ ] All your files go inside the `public/` folder:

```
public/
  index.html          (landing page)
  login.html
  register.html
  dashboard.html
  expenses.html       (add, list, edit, delete, filters)
  income.html
  budgets.html
  reports.html
  admin.html
  css/   style.css, dark.css
  js/    api.js, auth.js, dashboard.js, expenses.js, budgets.js, reports.js, theme.js
  img/
```

- [ ] Agree on the **API contract** with your partner before coding (section 4)
- [ ] Until the backend is ready, test your pages using fake data (dummy JSON in your JS file)

---

## 2. Frontend tasks

### Phase A: Design and base (Weeks 1 to 3)
- [ ] Sketch screens on paper or Figma: login, dashboard, expenses list, reports
- [ ] Pick a colour palette and font (keep it simple and clean)
- [ ] `style.css`: common navbar, sidebar, buttons, cards, forms, tables
- [ ] Make it **responsive** (works on mobile screen width using media queries)
- [ ] `api.js`: one helper function for all fetch calls, for example:

```javascript
async function api(url, method = "GET", data = null) {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (data) options.body = JSON.stringify(data);
  const res = await fetch("/expense-tracker/api/" + url, options);
  return res.json();
}
```

### Phase B: Pages (Weeks 4 to 7)
- [ ] `login.html` + `register.html` with JavaScript validation (empty fields, email format, password length)
- [ ] `auth.js`: call `check.php` on every page load; redirect to login if not logged in
- [ ] `dashboard.html`: cards for Total Income, Total Expense, Balance, plus recent 5 transactions
- [ ] `expenses.html`: add-expense form, table of expenses, edit and delete buttons, confirm popup before delete
- [ ] Filters: date range, category dropdown, amount range, search box
- [ ] `income.html`: add and list income
- [ ] `budgets.html`: set a limit per category, with progress bars (green, then orange, then red when exceeded)

### Phase C: Charts and extras (Weeks 7 to 10)
- [ ] Add Chart.js via CDN: `<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>`
- [ ] **Pie chart:** category-wise spending (data from `reports/monthly.php`)
- [ ] **Bar or line chart:** month-wise expense trend
- [ ] `reports.html`: month and year selector, download CSV button
- [ ] **Dark mode** toggle, saved in `localStorage`
- [ ] Warning banner on the dashboard when a budget is exceeded
- [ ] `admin.html`: table of users and basic stats (only for admin login)
- [ ] Friendly empty states ("No expenses yet, add your first one") and loading messages

### Phase D: Polish (Weeks 10 to 11)
- [ ] Test on Chrome, Edge, and a phone
- [ ] Fix alignment and spacing issues, make buttons and labels consistent
- [ ] Show clear error messages from the API (for example "Email already registered")

---

## 3. What you need from your partner (backend)

| You need | Endpoint |
|---|---|
| Login / register | `/api/auth/login.php`, `register.php` |
| Add / list / edit / delete expense | `/api/expenses/...` |
| Categories for dropdown | `/api/categories/list.php` |
| Budget status | `/api/budgets/status.php` |
| Dashboard numbers | `/api/reports/summary.php` |
| Chart data | `/api/reports/monthly.php` |
| CSV download | `/api/reports/export_csv.php` |

Every response is JSON in this form: `{"success": true/false, "message": "...", "data": ...}`

---

## 4. Documentation tasks (yours)

- [ ] Take clean screenshots of every page (with sample data) into `docs/screenshots/`
- [ ] **User manual:** step-by-step guide with screenshots (register, add expense, view charts, set budget)
- [ ] **Project report Chapters 4 to 6:** Implementation, Testing and Results, Conclusion and Future Scope
- [ ] Final **PPT** (10 to 12 slides): problem, solution, tech stack, ER diagram, screenshots, live demo, future scope
- [ ] Prepare the demo script (which pages to show, in what order)

---

## 5. Weekly checklist

| Week | Your goal |
|---|---|
| 1 | Setup, UI sketches, API contract |
| 2 to 3 | CSS base, navbar, login and register pages (with fake data) |
| 4 to 5 | Connect login to real API, dashboard cards |
| 6 to 7 | Expenses page with CRUD, filters, income page |
| 8 to 9 | Charts, budgets page, reports page |
| 10 | Dark mode, admin page, responsive fixes |
| 11 | Screenshots, user manual, Chapters 4 to 6 |
| 12 | PPT, demo practice with your partner |

## 6. Git rules
- Work on branch `frontend`, partner on `backend`; merge into `main` every Sunday
- Commit small and often (`added expense table`)
- Do not edit files inside `api/` or `config/`; ask your partner instead

## 7. Viva questions to prepare
- What is the fetch API and how does your page talk to PHP?
- How does Chart.js get its data?
- How did you make the site responsive?
- How do you stop a logged-out user from opening the dashboard?
- Difference between `localStorage` and sessions?
