# Expense Tracker: YOUR TASKS (Backend + Database + Documentation)

**Stack:** PHP, MySQL (XAMPP), plus the shared HTML/CSS/JS frontend built by Deepak
**Your role:** Backend developer, database designer, tester, report writer (Chapters 1 to 3)
**Partner:** Deepak (Frontend), see `DEEPAK_TASKS_Frontend.md`

---

## 1. Setup (Week 1)

- [ ] Install XAMPP (Apache + MySQL + PHP) and phpMyAdmin
- [ ] Create a GitHub repo `expense-tracker` and add Deepak as collaborator
- [ ] Create this folder structure and push it:

```
expense-tracker/
  config/db.php
  database/schema.sql
  api/
    auth/        register.php, login.php, logout.php, check.php
    expenses/    add.php, list.php, update.php, delete.php
    income/      add.php, list.php, delete.php
    categories/  list.php, add.php, delete.php
    budgets/     set.php, list.php, status.php
    reports/     summary.php, monthly.php, export_csv.php
    admin/       users.php, stats.php
  public/        (Deepak's files: html, css, js)
  docs/          (ER diagram, SRS, screenshots)
```

- [ ] Agree on the **API contract** (section 4) with Deepak before coding

---

## 2. Database (Weeks 1 to 2): save as `database/schema.sql`

```sql
CREATE DATABASE IF NOT EXISTS expense_tracker;
USE expense_tracker;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('user','admin') DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,                -- NULL = default category for everyone
  name VARCHAR(50) NOT NULL,
  type ENUM('expense','income') DEFAULT 'expense',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description VARCHAR(255),
  expense_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE income (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  source VARCHAR(100) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  income_date DATE NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE budgets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT NOT NULL,
  monthly_limit DECIMAL(10,2) NOT NULL,
  UNIQUE KEY (user_id, category_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE recurring_expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description VARCHAR(255),
  day_of_month TINYINT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

INSERT INTO categories (user_id, name, type) VALUES
(NULL,'Food','expense'),(NULL,'Travel','expense'),(NULL,'Rent','expense'),
(NULL,'Shopping','expense'),(NULL,'Bills','expense'),(NULL,'Health','expense'),
(NULL,'Entertainment','expense'),(NULL,'Other','expense');
```

---

## 3. Backend tasks

### Phase A: Core (Weeks 3 to 4)
- [ ] `config/db.php`: PDO connection to MySQL
- [ ] `register.php`: validate input, `password_hash()`, insert user
- [ ] `login.php`: `password_verify()`, start session, return JSON
- [ ] `logout.php` and `check.php` (tells frontend if user is logged in)
- [ ] Protect every API file: return 401 if no session
- [ ] `expenses/add, list, update, delete.php` using **prepared statements** (prevents SQL injection)
- [ ] `income/add, list, delete.php`
- [ ] `categories/list, add, delete.php`

### Phase B: Features (Weeks 5 to 8)
- [ ] `list.php` filters: `from`, `to`, `category_id`, `min`, `max`, `search`
- [ ] `budgets/set.php`, `list.php`, `status.php` (returns spent vs limit, plus `exceeded: true/false`)
- [ ] `reports/summary.php`: total income, total expense, balance for a month
- [ ] `reports/monthly.php`: totals per category (for pie chart) and per month (for bar chart)
- [ ] `reports/export_csv.php`: downloadable CSV report
- [ ] Recurring expenses: PHP script that adds entries on the chosen day
- [ ] Admin: `admin/users.php`, `admin/stats.php` (check `role = 'admin'`)

### Phase C: Polish (Weeks 9 to 11)
- [ ] Input validation and clear error messages in every API
- [ ] Test every API with Postman or browser
- [ ] Fix bugs reported by Deepak
- [ ] Add 30 to 40 sample records for the demo account

---

## 4. API contract (agree with Deepak, all responses are JSON)

| Endpoint | Method | Input | Output |
|---|---|---|---|
| `/api/auth/register.php` | POST | name, email, password | `{success, message}` |
| `/api/auth/login.php` | POST | email, password | `{success, user:{id,name,role}}` |
| `/api/auth/logout.php` | POST | none | `{success}` |
| `/api/auth/check.php` | GET | none | `{logged_in, user}` |
| `/api/expenses/add.php` | POST | category_id, amount, description, expense_date | `{success, id}` |
| `/api/expenses/list.php` | GET | optional filters | `{success, data:[...]}` |
| `/api/expenses/update.php` | POST | id + fields | `{success}` |
| `/api/expenses/delete.php` | POST | id | `{success}` |
| `/api/income/add.php` | POST | source, amount, income_date | `{success}` |
| `/api/categories/list.php` | GET | none | `{success, data:[...]}` |
| `/api/budgets/set.php` | POST | category_id, monthly_limit | `{success}` |
| `/api/budgets/status.php` | GET | month | `{data:[{category, limit, spent, exceeded}]}` |
| `/api/reports/summary.php` | GET | month, year | `{income, expense, balance}` |
| `/api/reports/monthly.php` | GET | year | `{by_category:[...], by_month:[...]}` |
| `/api/reports/export_csv.php` | GET | from, to | CSV file download |

Error format everywhere: `{"success": false, "message": "Reason here"}`

---

## 5. Documentation tasks (yours)

- [ ] ER diagram (draw.io), save in `docs/`
- [ ] Data flow diagrams (Level 0 and Level 1)
- [ ] SRS: functional and non-functional requirements
- [ ] Test cases table (at least 20 cases: test id, input, expected, actual, pass/fail)
- [ ] **Project report Chapters 1 to 3:** Introduction, Literature/Existing System, System Analysis and Design

---

## 6. Weekly checklist

| Week | Your goal |
|---|---|
| 1 | Setup, GitHub, folder structure, API contract |
| 2 | Database + ER diagram + SRS |
| 3 to 4 | Auth + expenses CRUD + categories |
| 5 to 6 | Income, filters, budgets |
| 7 to 8 | Reports APIs, CSV export, recurring, admin |
| 9 to 10 | Testing, bug fixes, security check |
| 11 | Test cases document, Chapters 1 to 3 final |
| 12 | Viva practice, demo with Deepak |

## 7. Git rules
- Work on branch `backend`, Deepak on `frontend`; merge into `main` every Sunday
- Commit small and often with clear messages (`added login api`)
- Never commit real passwords; keep DB credentials only in `config/db.php`

## 8. Viva questions to prepare
- Why prepared statements? What is SQL injection?
- How do sessions work? Why `password_hash` instead of storing plain passwords?
- Explain your ER diagram and normalization
- What happens if a user exceeds a budget?
