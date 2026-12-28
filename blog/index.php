<?php
require __DIR__ . '/moteur.php';
header('Content-Type: text/html; charset=utf-8');
$tous = articles();
$slug = isset($_GET['a']) && is_string($_GET['a']) ? $_GET['a'] : '';
if ($slug !== '') {
  foreach ($tous as $a) if ($a['slug'] === $slug) {
    // Adresse unique, avec la barre finale
    if (substr((string)parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), -1) !== '/') { header('Location: /blog/' . $slug . '/', true, 301); exit; }
    echo pageArticle($a, array_slice(array_values(array_filter($tous, function ($x) use ($slug) { return $x['slug'] !== $slug; })), 0, 4)); exit;
  }
  http_response_code(404);
  echo entete('Article introuvable — Mon Potager Facile', '', '', '/blog/', 'Blog') . "<h1>Article introuvable</h1>\n<p class=\"blog-intro\">Cet article n'existe pas ou n'est plus en ligne.</p>\n<p><a class=\"btn btn-vert\" href=\"/blog/\">Voir tous les articles</a></p>\n" . pied();
  exit;
}
$li = '';
foreach ($tous as $a) {
  $img = imageDe($a);
  $li .= '<li>' . ($img ? '<div class="vignette photo"><img src="' . e($img) . '" alt="" loading="lazy"></div>' : '<div class="vignette" aria-hidden="true">' . e($a['emoji'] ?: '🌱') . '</div>')
    . '<div class="txt"><span class="date">' . dateFr($a['publie_le']) . '</span><h2><a href="/blog/' . e($a['slug']) . '/">' . e($a['titre']) . '</a></h2><p>' . e(resume($a)) . "</p></div></li>\n";
}
echo entete('Blog du potager — Mon Potager Facile', 'Conseils de saison, semis et légumes faciles : les articles de Mon Potager Facile pour réussir votre potager.', SITE . 'blog/', '/', 'Accueil')
  . "<h1>Le blog du potager</h1>\n<p class=\"blog-intro\">Des conseils simples, saison après saison, pour semer, planter et récolter au bon moment.</p>\n"
  . ($li ? "<ul class=\"articles\">\n$li</ul>\n" : "<p>Les prochains articles arrivent bientôt.</p>\n") . pied(true);
