<?php
require_once __DIR__ . '/../../config/conn.php';
require_once __DIR__ . '/../auth/guard.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $_SERVER['REQUEST_METHOD'] !== 'PUT') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
if (!is_array($input)) {
    $input = $_POST;
}

$id = isset($input['id']) ? (int) $input['id'] : (isset($_GET['id']) ? (int) $_GET['id'] : 0);
$categoryId = isset($input['category_id']) ? (int) $input['category_id'] : 0;
$amount = isset($input['amount']) ? (float) $input['amount'] : 0;
$description = trim($input['description'] ?? $input['note'] ?? '');
$expenseDate = trim($input['expense_date'] ?? $input['date'] ?? '');

if ($id <= 0 || $categoryId <= 0 || $amount <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Valid id, category_id, and amount greater than 0 are required']);
    exit;
}

if ($expenseDate === '') {
    $expenseDate = date('Y-m-d');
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
        'UPDATE expenses
         SET category_id = :category_id,
             amount = :amount,
             description = :description,
             expense_date = :expense_date
         WHERE id = :id AND user_id = :user_id'
    );
    $stmt->execute([
        'category_id' => $categoryId,
        'amount' => $amount,
        'description' => $description,
        'expense_date' => $expenseDate,
        'id' => $id,
        'user_id' => $currentUserId,
    ]);

    if ($stmt->rowCount() === 0) {
        $checkStmt = $pdo->prepare('SELECT id FROM expenses WHERE id = :id AND user_id = :user_id LIMIT 1');
        $checkStmt->execute(['id' => $id, 'user_id' => $currentUserId]);
        if (!$checkStmt->fetch()) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Expense not found']);
            exit;
        }
    }

    echo json_encode([
        'success' => true,
        'message' => 'Expense updated successfully',
        'data' => [
            'id' => $id,
            'category_id' => $categoryId,
            'amount' => $amount,
            'description' => $description,
            'expense_date' => $expenseDate,
        ],
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to update expense']);
}
