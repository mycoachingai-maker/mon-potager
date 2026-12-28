<?php
// Servi à l'adresse /sitemap.xml
require __DIR__ . '/moteur.php';
header('Content-Type: application/xml; charset=utf-8');
$tous = articles(); $jour = function ($a) { return date('Y-m-d', max(strtotime((string)$a['publie_le']) ?: 0, strtotime((string)$a['maj_le']) ?: 0)); };
echo '<?xml version="1.0" encoding="UTF-8"?>', "\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
echo '  <url><loc>' . SITE . '</loc><lastmod>' . date('Y-m-d', filemtime(dirname(__DIR__) . '/index.html')) . "</lastmod></url>\n";
echo '  <url><loc>' . SITE . 'blog/</loc>' . ($tous ? '<lastmod>' . max(array_map($jour, $tous)) . '</lastmod>' : '') . "</url>\n";
foreach ($tous as $a) echo '  <url><loc>' . SITE . 'blog/' . e($a['slug']) . '/</loc><lastmod>' . $jour($a) . "</lastmod></url>\n";
foreach (['mentions-legales', 'donnees-personnelles', 'cgv', 'contact'] as $p) echo '  <url><loc>' . SITE . "$p/</loc></url>\n";
echo "</urlset>\n";
