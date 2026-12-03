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

$categoryId = isset($input['category_id']) ? (int) $input['category_id'] : 0;
$amount = isset($input['amount']) ? (float) $input['amount'] : 0;
$description = trim($input['description'] ?? $input['note'] ?? '');
$expenseDate = trim($input['expense_date'] ?? $input['date'] ?? date('Y-m-d'));

if ($categoryId <= 0 || $amount <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Valid category_id and amount greater than 0 are required']);
    exit;
}

$dt = DateTime::createFromFormat('Y-m-d', $expenseDate);
if (!$dt || $dt->format('Y-m-d') !== $expenseDate) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'expense_date must be in YYYY-MM-DD format']);
    exit;
}

try {
    $catStmt = $pdo->prepare('SELECT id FROM categories WHERE id = :id LIMIT 1');
    $catStmt->execute(['id' => $categoryId]);
    if (!$catStmt->fetch()) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Selected category does not exist']);
        exit;
    }

    $stmt = $pdo->prepare(
        'INSERT INTO expenses (user_id, category_id, amount, description, expense_date)
         VALUES (:user_id, :category_id, :amount, :description, :expense_date)'
    );
    $stmt->execute([
        'user_id' => $currentUserId,
        'category_id' => $categoryId,
        'amount' => $amount,
        'description' => $description,
        'expense_date' => $expenseDate,
    ]);

    $newId = (int) $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'message' => 'Expense added successfully',
        'data' => [
            'id' => $newId,
            'category_id' => $categoryId,
            'amount' => $amount,
            'description' => $description,
            'expense_date' => $expenseDate,
        ],
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to add expense']);
}
