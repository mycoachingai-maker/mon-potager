<?php
// Aperçu d'un article depuis l'admin. Le type JSON est exigé : une page d'un autre site ne peut pas l'envoyer ici.
require __DIR__ . '/moteur.php';
header('X-Robots-Tag: noindex'); header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || strpos((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) { http_response_code(405); exit; }
$d = json_decode((string)file_get_contents('php://input', false, null, 0, 400000), true);
if (!is_array($d)) { http_response_code(400); exit; }
$a = [];
foreach (['slug', 'titre', 'titre_seo', 'description', 'emoji', 'image', 'contenu', 'publie_le', 'maj_le'] as $k) $a[$k] = isset($d[$k]) && is_string($d[$k]) ? $d[$k] : '';
header('Content-Type: text/plain; charset=utf-8'); header('X-Content-Type-Options: nosniff');
echo pageArticle($a, [], true);
