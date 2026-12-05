<?php
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

if (empty($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Unauthorized. Please log in first.',
    ]);
    exit;
}

$currentUserId = (int) $_SESSION['user_id'];
$currentUserRole = $_SESSION['user_role'] ?? 'user';
