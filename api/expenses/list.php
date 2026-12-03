<?php
require_once __DIR__ . '/../../config/conn.php';
require_once __DIR__ . '/../auth/guard.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    $sql = 'SELECT e.id, e.category_id, c.name AS category_name, e.amount, e.description, e.expense_date, e.created_at
            FROM expenses e
            LEFT JOIN categories c ON e.category_id = c.id
            WHERE e.user_id = :user_id';
    $params = ['user_id' => $currentUserId];

    if (!empty($_GET['category_id'])) {
        $sql .= ' AND e.category_id = :category_id';
        $params['category_id'] = (int) $_GET['category_id'];
    }

    if (!empty($_GET['month']) && preg_match('/^\d{4}-\d{2}$/', $_GET['month'])) {
        $sql .= ' AND DATE_FORMAT(e.expense_date, "%Y-%m") = :month';
        $params['month'] = $_GET['month'];
    }

    $sql .= ' ORDER BY e.expense_date DESC, e.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $expenses = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'data' => $expenses,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to fetch expenses']);
}
