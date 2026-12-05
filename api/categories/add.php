<?php
require_once __DIR__ . '/../../config/conn.php';
require_once __DIR__ . '/../auth/guard.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
if (!is_array($input)) {
    $input = $_POST;
}

$name = trim($input['name'] ?? '');
$type = trim($input['type'] ?? 'expense');

if ($name === '' || mb_strlen($name) > 50) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Category name is required and must be 50 characters or fewer']);
    exit;
}

if (!in_array($type, ['expense', 'income'], true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Type must be either expense or income']);
    exit;
}

try {
    $dupStmt = $pdo->prepare(
        'SELECT id FROM categories
         WHERE name = :name AND type = :type AND (user_id = :user_id OR user_id IS NULL)
         LIMIT 1'
    );
    $dupStmt->execute([
        'name' => $name,
        'type' => $type,
        'user_id' => $currentUserId,
    ]);
    if ($dupStmt->fetch()) {
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => 'Category already exists']);
        exit;
    }

    $stmt = $pdo->prepare(
        'INSERT INTO categories (user_id, name, type)
         VALUES (:user_id, :name, :type)'
    );
    $stmt->execute([
        'user_id' => $currentUserId,
        'name' => $name,
        'type' => $type,
    ]);

    $newId = (int) $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'message' => 'Category added successfully',
        'data' => [
            'id' => $newId,
            'user_id' => $currentUserId,
            'name' => $name,
            'type' => $type,
        ],
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to add category']);
}
