// Listes à cocher des articles : compteur, mémoire dans le navigateur, copie
document.querySelectorAll('.checklist').forEach(function (c, n) {
  var b = c.querySelectorAll('input'), k = 'potager_checklist:' + location.pathname + ':' + n, s = [], bt = c.querySelector('.cl-copie');
  try { s = JSON.parse(localStorage.getItem(k)) || []; } catch (e) {}
  function compter() { c.querySelector('.cl-n').textContent = [].filter.call(b, function (x) { return x.checked; }).length; }
  b.forEach(function (x, i) { x.checked = !!s[i]; x.addEventListener('change', function () {
    compter(); try { localStorage.setItem(k, JSON.stringify([].map.call(b, function (y) { return y.checked; }))); } catch (e) {} }); });
  compter();
  bt.addEventListener('click', function () {
    var t = [].map.call(b, function (x) { return (x.checked ? '[x] ' : '[ ] ') + x.nextElementSibling.textContent; }).join('\n');
    var fin = function (m) { bt.textContent = m; setTimeout(function () { bt.textContent = 'Copier la checklist'; }, 2000); };
    if (!navigator.clipboard) return fin('Copie impossible');
    navigator.clipboard.writeText(t).then(function () { fin('Copié ✓'); }, function () { fin('Copie impossible'); });
  });
});
