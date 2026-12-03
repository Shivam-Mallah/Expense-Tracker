<?php
require_once __DIR__ . '/../../config/conn.php';
require_once __DIR__ . '/../auth/guard.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    $sql = 'SELECT id, user_id, name, type
            FROM categories
            WHERE (user_id IS NULL OR user_id = :user_id)';
    $params = ['user_id' => $currentUserId];

    if (!empty($_GET['type']) && in_array($_GET['type'], ['expense', 'income'], true)) {
        $sql .= ' AND type = :type';
        $params['type'] = $_GET['type'];
    }

    $sql .= ' ORDER BY name ASC, id ASC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $categories = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'data' => $categories,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to fetch categories']);
}
