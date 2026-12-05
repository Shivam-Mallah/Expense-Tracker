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

$source = trim($input['source'] ?? '');
$amount = isset($input['amount']) ? (float) $input['amount'] : 0;
$incomeDate = trim($input['income_date'] ?? $input['date'] ?? date('Y-m-d'));

if ($source === '' || mb_strlen($source) > 100 || $amount <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Source (max 100 chars) and amount greater than 0 are required']);
    exit;
}

$dt = DateTime::createFromFormat('Y-m-d', $incomeDate);
if (!$dt || $dt->format('Y-m-d') !== $incomeDate) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'income_date must be in YYYY-MM-DD format']);
    exit;
}

try {
    $stmt = $pdo->prepare(
        'INSERT INTO income (user_id, source, amount, income_date)
         VALUES (:user_id, :source, :amount, :income_date)'
    );
    $stmt->execute([
        'user_id' => $currentUserId,
        'source' => $source,
        'amount' => $amount,
        'income_date' => $incomeDate,
    ]);

    $newId = (int) $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'message' => 'Income added successfully',
        'data' => [
            'id' => $newId,
            'source' => $source,
            'amount' => $amount,
            'income_date' => $incomeDate,
        ],
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to add income']);
}
