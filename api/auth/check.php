<?php
session_start();
require_once __DIR__ . '/../../config/conn.php';

if (!empty($_SESSION['user_id'])) {
    echo json_encode([
        'success' => true,
        'logged_in' => true,
        'user' => [
            'id' => (int) $_SESSION['user_id'],
            'name' => $_SESSION['user_name'] ?? '',
            'role' => $_SESSION['user_role'] ?? 'user',
        ],
    ]);
} else {
    echo json_encode([
        'success' => true,
        'logged_in' => false,
        'user' => null,
    ]);
}
