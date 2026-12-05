<?php
require_once __DIR__ . '/../config/conn.php';
require_once __DIR__ . '/auth/guard.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$month = (!empty($_GET['month']) && preg_match('/^\d{4}-\d{2}$/', $_GET['month']))
    ? $_GET['month']
    : null;

try {
    $incSql = 'SELECT COALESCE(SUM(amount), 0) AS total_income FROM income WHERE user_id = :user_id';
    $incParams = ['user_id' => $currentUserId];
    if ($month !== null) {
        $incSql .= ' AND DATE_FORMAT(income_date, "%Y-%m") = :month';
        $incParams['month'] = $month;
    }
    $incStmt = $pdo->prepare($incSql);
    $incStmt->execute($incParams);
    $totalIncome = (float) $incStmt->fetchColumn();

    $expSql = 'SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses WHERE user_id = :user_id';
    $expParams = ['user_id' => $currentUserId];
    if ($month !== null) {
        $expSql .= ' AND DATE_FORMAT(expense_date, "%Y-%m") = :month';
        $expParams['month'] = $month;
    }
    $expStmt = $pdo->prepare($expSql);
    $expStmt->execute($expParams);
    $totalExpenses = (float) $expStmt->fetchColumn();

    $catSql = 'SELECT c.id AS category_id, c.name AS category_name, COALESCE(SUM(e.amount), 0) AS total
               FROM expenses e
               LEFT JOIN categories c ON e.category_id = c.id
               WHERE e.user_id = :user_id';
    $catParams = ['user_id' => $currentUserId];
    if ($month !== null) {
        $catSql .= ' AND DATE_FORMAT(e.expense_date, "%Y-%m") = :month';
        $catParams['month'] = $month;
    }
    $catSql .= ' GROUP BY c.id, c.name ORDER BY total DESC';
    $catStmt = $pdo->prepare($catSql);
    $catStmt->execute($catParams);
    $byCategory = $catStmt->fetchAll();

    echo json_encode([
        'success' => true,
        'data' => [
            'month' => $month,
            'total_income' => $totalIncome,
            'total_expenses' => $totalExpenses,
            'net_balance' => $totalIncome - $totalExpenses,
            'expenses_by_category' => $byCategory,
        ],
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to load summary']);
}
