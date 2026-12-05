<?php
require_once __DIR__ . '/../../config/conn.php';
require_once __DIR__ . '/../auth/guard.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    $sql = 'SELECT id, source, amount, income_date
            FROM income
            WHERE user_id = :user_id';
    $params = ['user_id' => $currentUserId];

    if (!empty($_GET['month']) && preg_match('/^\d{4}-\d{2}$/', $_GET['month'])) {
        $sql .= ' AND DATE_FORMAT(income_date, "%Y-%m") = :month';
        $params['month'] = $_GET['month'];
    }

    $sql .= ' ORDER BY income_date DESC, id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'data' => $rows,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to fetch income']);
}
