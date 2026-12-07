<?php
// Приём заявок с формы сайта и отправка в Telegram.
header('Content-Type: application/json; charset=utf-8');

function reply($code, $data) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reply(405, ['ok' => false]);
}

$config = require __DIR__ . '/lead-config.php';
$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) {
    reply(400, ['ok' => false, 'error' => 'Bad request']);
}

function clean($v) {
    $v = trim((string)($v ?? ''));
    return function_exists('mb_substr') ? mb_substr($v, 0, 500) : substr($v, 0, 500);
}

$lead = [
    'car' => clean($body['car'] ?? ''),
    'destination' => clean($body['destination'] ?? ''),
    'name' => clean($body['name'] ?? ''),
    'contact' => clean($body['contact'] ?? ''),
];
foreach ($lead as $v) {
    if ($v === '') reply(400, ['ok' => false, 'error' => 'Заполните все поля']);
}

$text = implode("\n", [
    '🚘 Новая заявка с autoferma',
    '',
    'Автомобиль: ' . $lead['car'],
    'Страна доставки: ' . $lead['destination'],
    'Имя: ' . $lead['name'],
    'Телефон: ' . $lead['contact'],
]);

$payload = json_encode([
    'chat_id' => $config['telegram_chat_id'],
    'text' => $text,
    'reply_markup' => ['inline_keyboard' => [[['text' => 'Взять в работу', 'callback_data' => 'take_lead']]]],
], JSON_UNESCAPED_UNICODE);

$url = 'https://api.telegram.org/bot' . $config['telegram_bot_token'] . '/sendMessage';
$status = 0;

if (function_exists('curl_init')) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
    ]);
    curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
} else {
    $ctx = stream_context_create(['http' => [
        'method' => 'POST',
        'header' => "Content-Type: application/json\r\n",
        'content' => $payload,
        'timeout' => 15,
        'ignore_errors' => true,
    ]]);
    @file_get_contents($url, false, $ctx);
    if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
        $status = (int)$m[1];
    }
}

if ($status !== 200) {
    reply(502, ['ok' => false, 'error' => 'Delivery failed']);
}
reply(200, ['ok' => true]);
