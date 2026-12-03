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
$source = trim($input['source'] ?? '');
$amount = isset($input['amount']) ? (float) $input['amount'] : 0;
$incomeDate = trim($input['income_date'] ?? $input['date'] ?? '');

if ($id <= 0 || $source === '' || mb_strlen($source) > 100 || $amount <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Valid id, source (max 100 chars), and amount greater than 0 are required']);
    exit;
}

if ($incomeDate === '') {
    $incomeDate = date('Y-m-d');
}

$dt = DateTime::createFromFormat('Y-m-d', $incomeDate);
if (!$dt || $dt->format('Y-m-d') !== $incomeDate) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'income_date must be in YYYY-MM-DD format']);
    exit;
}

try {
    $stmt = $pdo->prepare(
        'UPDATE income
         SET source = :source,
             amount = :amount,
             income_date = :income_date
         WHERE id = :id AND user_id = :user_id'
    );
    $stmt->execute([
        'source' => $source,
        'amount' => $amount,
        'income_date' => $incomeDate,
        'id' => $id,
        'user_id' => $currentUserId,
    ]);

    if ($stmt->rowCount() === 0) {
        $checkStmt = $pdo->prepare('SELECT id FROM income WHERE id = :id AND user_id = :user_id LIMIT 1');
        $checkStmt->execute(['id' => $id, 'user_id' => $currentUserId]);
        if (!$checkStmt->fetch()) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Income record not found']);
            exit;
        }
    }

    echo json_encode([
        'success' => true,
        'message' => 'Income updated successfully',
        'data' => [
            'id' => $id,
            'source' => $source,
            'amount' => $amount,
            'income_date' => $incomeDate,
        ],
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to update income']);
}
