<?php
// Moteur du blog : lit les articles publiés dans Supabase et les met en page.
// Si la base ne répond pas, on garde la dernière copie, sinon les articles de départ.
date_default_timezone_set('Europe/Paris');
const SITE = 'https://monpotagerfacile.fr/';
const BASE_URL = 'https://eqlfwyjiivmluqawftyk.supabase.co/rest/v1/blog_articles';
const BASE_CLE = 'sb_publishable_tspSXklIt1xrPpd0tUFMCw_81G-xfL9'; // clé publique, la même que dans l'application
const CSS_V = 5;

function e($t) { return htmlspecialchars((string)$t, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function articles() {
  $dossier = __DIR__ . '/.cache'; $cache = "$dossier/articles.json"; $echec = "$dossier/echec";
  clearstatcache();
  $copie = is_file($cache) ? json_decode((string)file_get_contents($cache), true) : null;
  if (is_array($copie) && time() - filemtime($cache) < 20) return $copie;
  if (!is_file($echec) || time() - filemtime($echec) > 30) {
    $c = curl_init((getenv('BLOG_BASE_TEST') ?: BASE_URL) . '?select=slug,titre,titre_seo,description,emoji,image,contenu,publie_le,maj_le&publie=is.true&order=publie_le.desc');
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => 5, CURLOPT_HTTPHEADER => ['apikey: ' . BASE_CLE]]);
    $r = curl_exec($c); $ok = curl_getinfo($c, CURLINFO_HTTP_CODE) === 200;
    $l = $ok ? json_decode((string)$r, true) : null;
    @mkdir($dossier);
    if (is_array($l)) {
      $tmp = "$cache." . bin2hex(random_bytes(4));
      if (@file_put_contents($tmp, $r) !== false) @rename($tmp, $cache);
      @unlink($echec);
      return $l;
    }
    @touch($echec);
  }
  if (is_array($copie)) return $copie;
  return json_decode((string)file_get_contents(__DIR__ . '/articles-base.json'), true) ?: [];
}

// ── Texte → page. Tout est échappé : aucun code HTML du texte n'est exécuté. ──
function lienSur($u) { return preg_match('~^(https?://|mailto:|/(?!/)|#)~i', $u) ? $u : ''; }
function enligne($t) {
  $h = e($t);
  $h = preg_replace_callback('~\[([^\]]+)\]\(([^)\s]+)\)~u', function ($m) {
    $u = lienSur(html_entity_decode($m[2], ENT_QUOTES, 'UTF-8'));
    return $u === '' ? $m[1] : '<a href="' . e($u) . '">' . $m[1] . '</a>';
  }, $h);
  $h = preg_replace('~\*\*(.+?)\*\*~u', '<b>$1</b>', $h);
  return preg_replace('~(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])~u', '<i>$1</i>', $h);
}
function typeLigne($l) {
  if ($l === '') return 'vide';
  if (preg_match('~^#{1,2}\s+~', $l)) return 'h2';
  if (preg_match('~^#{3,6}\s+~', $l)) return 'h3';
  if (preg_match('~^([-*]\s+)?\[[ xX]?\]\s+~', $l)) return 'case';
  if (preg_match('~^[-*•]\s+~u', $l)) return 'ul';
  if (preg_match('~^\d{1,2}[.)]\s+~', $l)) return 'ol';
  if ($l[0] === '|' || strpos($l, "\t") !== false) return 'table';
  if (preg_match('~^>\s?~', $l)) return 'cit';
  if (preg_match('~^!\[([^\]]*)\]\((https://[^)\s]+)\)$~', $l)) return 'img';
  return 'p';
}
function rendu($texte, &$faq = null) {
  $L = array_map(function ($x) { return trim($x, " \r\n\0\x0B"); }, explode("\n", str_replace("\u{00A0}", ' ', (string)$texte)));
  $out = []; $faq = []; $dansFaq = false; $q = -1; $n = count($L);
  for ($i = 0; $i < $n;) {
    $t = typeLigne($L[$i]);
    if ($t === 'vide') { $i++; continue; }
    if ($t === 'h2' || $t === 'h3') {
      $x = trim(preg_replace('~^#+\s+~', '', $L[$i])); $x = trim($x, '*');
      if ($t === 'h2') { $dansFaq = (bool)preg_match('~^(FAQ\b|Questions fréquentes)~iu', $x); $q = -1; }
      elseif ($dansFaq) { $faq[] = [$x, '']; $q = count($faq) - 1; }
      $out[] = "<$t>" . enligne($x) . "</$t>"; $i++; continue;
    }
    if ($t === 'p') {
      if ($q >= 0) $faq[$q][1] = trim($faq[$q][1] . ' ' . strip_tags(html_entity_decode(enligne($L[$i]), ENT_QUOTES, 'UTF-8')));
      $out[] = '<p>' . enligne($L[$i]) . '</p>'; $i++; continue;
    }
    if ($t === 'img') {
      preg_match('~^!\[([^\]]*)\]\((https://[^)\s]+)\)$~', $L[$i], $m);
      $out[] = '<figure><img src="' . e($m[2]) . '" alt="' . e($m[1]) . '" loading="lazy">' . ($m[1] !== '' ? '<figcaption>' . e($m[1]) . '</figcaption>' : '') . '</figure>'; $i++; continue;
    }
    $bloc = []; // lignes qui se suivent et de même nature (une ligne vide est tolérée dans une liste)
    while ($i < $n) {
      if (typeLigne($L[$i]) === $t) { $bloc[] = $L[$i++]; continue; }
      if ($L[$i] === '' && $t !== 'table' && $t !== 'cit' && $i + 1 < $n && typeLigne($L[$i + 1]) === $t) { $i++; continue; }
      break;
    }
    if ($t === 'ul' || $t === 'ol') {
      $re = $t === 'ul' ? '~^[-*•]\s+~u' : '~^\d{1,2}[.)]\s+~';
      $out[] = "<$t>" . implode('', array_map(function ($x) use ($re) { return '<li>' . enligne(preg_replace($re, '', $x)) . '</li>'; }, $bloc)) . "</$t>";
    } elseif ($t === 'case') {
      $out[] = '<div class="checklist"><p class="date" aria-live="polite"><span class="cl-n">0</span>/' . count($bloc) . '</p><ul>' . implode('', array_map(function ($x) {
        return '<li><label><input type="checkbox"> <span>' . enligne(preg_replace('~^([-*]\s+)?\[[ xX]?\]\s+~', '', $x)) . '</span></label></li>'; }, $bloc)) . '</ul><button type="button" class="btn cl-copie">Copier la checklist</button></div>';
    } elseif ($t === 'cit') {
      $out[] = '<blockquote>' . implode('<br>', array_map(function ($x) { return enligne(preg_replace('~^>\s?~', '', $x)); }, $bloc)) . '</blockquote>';
    } else {
      $lignes = [];
      foreach ($bloc as $x) {
        if (preg_match('~^\|?[\s:|-]+\|?$~', $x) && strpos($x, '-') !== false) continue; // ligne de séparation
        $lignes[] = array_map('trim', $x[0] === '|' ? explode('|', trim($x, '| ')) : explode("\t", $x));
      }
      if (!$lignes) continue;
      $tete = array_shift($lignes);
      $cel = function ($r, $b) { return '<tr>' . implode('', array_map(function ($c) use ($b) { return "<$b>" . enligne($c) . "</$b>"; }, $r)) . '</tr>'; };
      $out[] = '<div class="tableau"><table><thead>' . $cel($tete, 'th') . '</thead><tbody>' . implode("\n", array_map(function ($r) use ($cel) { return $cel($r, 'td'); }, $lignes)) . '</tbody></table></div>';
    }
  }
  return implode("\n", $out);
}

function dateFr($iso) {
  $m = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  $t = strtotime((string)$iso) ?: time(); $j = (int)date('j', $t);
  return ($j === 1 ? '1er' : $j) . ' ' . $m[date('n', $t) - 1] . ' ' . date('Y', $t);
}
function resume($a) {
  if (trim((string)$a['description']) !== '') return trim($a['description']);
  $t = trim(preg_replace('~\s+~u', ' ', strip_tags(html_entity_decode(preg_match('~<p>(.*?)</p>~su', rendu($a['contenu']), $m) ? $m[1] : '', ENT_QUOTES, 'UTF-8'))));
  return mb_strlen($t) > 155 ? preg_replace('~\s+\S*$~u', '', mb_substr($t, 0, 152)) . '…' : $t;
}
function jsonLd($d) { return '<script type="application/ld+json">' . json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_INVALID_UTF8_SUBSTITUTE) . "</script>\n"; }
function imageDe($a) { return preg_match('~^https://~', (string)($a['image'] ?? '')) ? $a['image'] : ''; }

function entete($titre, $desc, $url, $retour, $texteRetour, $plus = '', $image = '', $type = 'website') {
  $image = $image ?: SITE . 'img/partage.png';
  return '<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>' . e($titre) . '</title>
<meta name="description" content="' . e($desc) . '">
' . ($url ? '<meta name="robots" content="index, follow">
<link rel="canonical" href="' . e($url) . '">
<meta property="og:url" content="' . e($url) . '">
' : '<meta name="robots" content="noindex">
') . '<meta property="og:type" content="' . $type . '">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Mon Potager Facile">
<meta property="og:title" content="' . e($titre) . '">
<meta property="og:description" content="' . e($desc) . '">
<meta property="og:image" content="' . e($image) . '">
<link rel="icon" type="image/png" href="/img/icone.png">
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/pages.css?v=' . CSS_V . '">
' . $plus . '</head>
<body>
<header class="haut"><div class="wrap"><a href="/" aria-label="Mon Potager Facile, accueil"><img src="/img/logo.png" alt="" width="800" height="239"></a><a class="btn" href="' . $retour . '">← ' . $texteRetour . '</a></div></header>
<main><div class="wrap">
';
}
function pied($ici = false) {
  return '</div></main>
<footer><div class="wrap"><nav aria-label="Informations"><a href="/blog/"' . ($ici ? ' aria-current=page' : '') . '>Blog</a><a href="/mentions-legales/">Mentions légales</a><a href="/donnees-personnelles/">Données personnelles</a><a href="/cgv/">Conditions générales de vente</a><a href="/contact/">Contact</a></nav>© ' . date('Y') . ' Mon Potager Facile</div></footer>
</body>
</html>
';
}
function pageArticle($a, $autres = [], $apercu = false) {
  $url = SITE . 'blog/' . $a['slug'] . '/'; $img = imageDe($a); $desc = resume($a); $corps = rendu($a['contenu'], $faq);
  $iso = date('c', strtotime((string)($a['publie_le'] ?? '')) ?: time()); $maj = date('c', max(strtotime($iso), strtotime((string)($a['maj_le'] ?? '')) ?: 0));
  $seo = trim((string)$a['titre_seo']) ?: $a['titre'] . ' — Mon Potager Facile';
  $ld = jsonLd(['@context' => 'https://schema.org', '@type' => 'BlogPosting', 'headline' => $a['titre'], 'description' => $desc, 'datePublished' => $iso, 'dateModified' => $maj, 'inLanguage' => 'fr', 'mainEntityOfPage' => $url, 'image' => $img ?: SITE . 'img/partage.png',
    'author' => ['@type' => 'Organization', 'name' => 'Mon Potager Facile', 'url' => SITE], 'publisher' => ['@type' => 'Organization', 'name' => 'Mon Potager Facile', 'logo' => ['@type' => 'ImageObject', 'url' => SITE . 'img/logo.png']]]);
  $faq = array_values(array_filter($faq, function ($x) { return $x[1] !== ''; }));
  if ($faq) $ld .= jsonLd(['@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => array_map(function ($x) { return ['@type' => 'Question', 'name' => $x[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $x[1]]]; }, $faq)]);
  $h = entete($seo, $desc, $apercu ? '' : $url, '/blog/', 'Blog', $apercu ? '' : $ld, $img, 'article');
  $h .= '<article class="a-' . e($a['slug']) . '">
<h1>' . e($a['titre']) . '</h1>
<p class="maj">Publié le <time datetime="' . substr($iso, 0, 10) . '">' . dateFr($iso) . '</time></p>
' . ($img ? '<figure class="couverture"><img src="' . e($img) . '" alt=""></figure>
' : '') . $corps . '
</article>
<div class="appel"><p><b>Et dans votre région ?</b> Mon Potager Facile adapte les dates de semis, de plantation et de récolte à votre climat. La formule Débutant est gratuite.</p><p><a class="btn btn-vert" href="/app/?inscription">Créer mon potager</a></p></div>
';
  if ($autres) $h .= "<h2>À lire aussi</h2>\n<ul>" . implode('', array_map(function ($x) { return '<li><a href="/blog/' . e($x['slug']) . '/">' . e($x['titre']) . '</a></li>'; }, $autres)) . "</ul>\n";
  if (!$apercu && strpos($corps, 'class="checklist"') !== false) $h .= '<script src="/blog/checklist.js?v=1" defer></script>' . "\n";
  return $h . pied();
}
