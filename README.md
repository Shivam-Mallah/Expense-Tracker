# Expense Tracker

A web app to record income and expenses, set monthly budgets per category and see simple reports and charts.
Final year BCA project.

## Features

- Register and login (sessions), with an admin role
- Add, edit, delete and filter expenses (date range, category, amount range, search)
- Income tracking
- Monthly budgets per category with progress bars and a warning when a limit is crossed
- Dashboard with totals, spending-by-category chart, monthly trend chart and recent transactions
- Reports by month and year, CSV download and PDF export
- Dark mode, mobile friendly layout, loading and empty states
- Admin page with the list of users and basic statistics

## Screenshots

| Dashboard | Expenses |
|---|---|
| ![Dashboard](docs/screenshots/04-dashboard.png) | ![Expenses](docs/screenshots/05-expenses.png) |

| Budgets | Reports |
|---|---|
| ![Budgets](docs/screenshots/07-budgets.png) | ![Reports](docs/screenshots/08-reports.png) |

## Tech stack

| Part | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript (fetch API), Chart.js |
| Backend | PHP |
| Database | MySQL |
| Local server | XAMPP (Apache + MySQL) |

## Project structure

```
Expense-Tracker/
  api/        PHP backend (JSON API)
  config/     database settings (db.example.php)
  database/   schema.sql
  docs/       task files, API contract, frontend guide, screenshots
  public/     frontend pages, css and js
```

## How to run

1. Install [XAMPP](https://www.apachefriends.org) and start **Apache** and **MySQL**.
2. Put this project folder in `C:\xampp\htdocs\`.
3. Open phpMyAdmin (`http://localhost/phpmyadmin`) and import `database/schema.sql`.
4. Copy `config/db.example.php` to `config/db.php` and enter your MySQL details.
5. Open `http://localhost/Expense-Tracker/public/login.html`.

### Frontend only (demo mode)

The frontend can run without the backend using fake data stored in the browser.
In `public/js/api.js` set `USE_FAKE_DATA = true`, then open `public/login.html` with the VS Code Live Server extension.
Demo login: `demo@expensetracker.com` / `password123`.

For the real backend set `USE_FAKE_DATA = false` and open the site through Apache (not Live Server), because the login session is a cookie.

## Documentation

- [API contract](docs/API_CONTRACT.md): every endpoint, what the frontend sends and the JSON it expects
- [Frontend guide](docs/FRONTEND_GUIDE.md): how the frontend is organised
- [Frontend tasks](docs/DEEPAK_TASKS_Frontend.md) and [backend tasks](docs/YOUR_TASKS_Backend.md)

## Team

| Name | Role |
|---|---|
| Deepak Gupta | Frontend, UI, charts, documentation |
| Shivam Mallah | Backend (PHP), database |
