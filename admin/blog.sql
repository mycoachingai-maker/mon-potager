-- Blog Mon Potager Facile : à exécuter une seule fois dans Supabase (SQL Editor → coller → Run).
-- Sans danger s'il est relancé : rien d'existant n'est modifié ni supprimé.

-- 1. Les articles
create table if not exists public.blog_articles (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 90),
  titre       text not null check (length(trim(titre)) between 1 and 200),
  titre_seo   text not null default '',
  description text not null default '',
  emoji       text not null default '🌱',
  image       text not null default '',
  contenu     text not null default '',
  publie      boolean not null default false,
  publie_le   timestamptz,
  maj_le      timestamptz not null default now(),
  created_at  timestamptz not null default now()
);
alter table public.blog_articles enable row level security;
grant select on public.blog_articles to anon, authenticated;
grant insert, update, delete on public.blog_articles to authenticated;

-- 2. Tout le monde lit les articles publiés ; seul l'administrateur voit les brouillons et modifie
do $$ begin
  create policy "blog_lecture" on public.blog_articles for select to anon, authenticated using (publie);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "blog_admin" on public.blog_articles for all to authenticated
    using (public.is_admin()) with check (public.is_admin());
exception when duplicate_object then null; end $$;

-- 3. Les photos (5 Mo au maximum), envoyées par l'administrateur seulement
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog', 'blog', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
do $$ begin
  create policy "blog_photos_admin" on storage.objects for all to authenticated
    using (bucket_id = 'blog' and public.is_admin()) with check (bucket_id = 'blog' and public.is_admin());
exception when duplicate_object then null; end $$;

-- 4. Reprise des articles déjà en ligne
insert into public.blog_articles (slug, titre, titre_seo, description, emoji, contenu, publie, publie_le, maj_le) values (
  $art$que-faire-decembre-potager$art$,
  $art$Que faire en décembre au potager ?$art$,
  $art$Que faire en décembre au potager ? Le calendrier des travaux$art$,
  $art$Découvrez que faire en décembre au potager : légumes à semer, plantations, récoltes, protection contre le gel et préparation du jardin pour le printemps.$art$,
  $art$🧤$art$,
  $art$Le mois de décembre marque l’arrivée de l’hiver et le ralentissement naturel de la végétation. Les températures diminuent, les journées raccourcissent et les gelées deviennent plus fréquentes. Pourtant, même si le jardin semble entrer en dormance, de nombreuses activités restent possibles au potager.

Entre les dernières récoltes de légumes d’hiver, les plantations adaptées aux basses températures, la protection des cultures et la préparation du sol, décembre est une période importante pour les jardiniers.

C’est également le moment idéal pour faire le bilan de ses cultures, organiser son futur potager et anticiper les premiers semis du printemps.

Alors, que faire en décembre au potager ? Découvrez les travaux de jardinage à réaliser pour entretenir vos cultures et préparer la prochaine saison.

## Quels légumes semer en décembre au potager ?

En décembre, les possibilités de semis sont relativement limitées en raison du froid et du manque de luminosité. Toutefois, certaines variétés peuvent être semées sous abri ou directement en pleine terre dans les régions bénéficiant d’un climat doux.

### Les légumes à semer en pleine terre

Si les températures restent clémentes et que votre sol n’est ni gelé ni détrempé, vous pouvez envisager de semer :

- Les fèves ;
- Les pois à grains ronds ;
- Certaines variétés d’épinards d’hiver.

Ces semis sont principalement adaptés aux régions méditerranéennes et océaniques les plus douces. Dans les régions où les gelées sont fréquentes, il est préférable d’attendre la fin de l’hiver.

### Les légumes à semer sous abri

Une serre, un tunnel de culture ou un châssis permettent de prolonger la saison du potager en protégeant les jeunes plants des intempéries.

Selon les températures et la luminosité disponibles, vous pouvez semer sous abri :

- Des laitues d’hiver ;
- De la mâche ;
- Des radis ;
- Des épinards ;
- Du cresson alénois.

La germination et la croissance seront généralement plus lentes qu’au printemps. Pensez à aérer régulièrement votre serre lorsque les températures le permettent afin de limiter la condensation et le développement des maladies.

## Quels légumes planter en décembre ?

Même si décembre n’est pas le mois le plus favorable aux plantations, certains légumes peuvent être installés au potager pendant cette période.

### Planter de l’ail

L’ail blanc et l’ail violet peuvent être plantés en décembre lorsque les conditions climatiques sont favorables.

Choisissez un emplacement ensoleillé et un sol bien drainé. L’ail supporte relativement bien le froid, mais il est particulièrement sensible aux excès d’humidité.

Plantez les caïeux pointe vers le haut, à environ 3 à 5 cm de profondeur, en respectant un espacement de 10 à 15 cm entre chaque plant.

Dans les terres lourdes et humides, une plantation sur butte permet d’améliorer le drainage et de limiter les risques de pourriture.

### Planter des échalotes et des oignons

Certaines variétés d’échalotes grises et d’oignons d’automne peuvent également être plantées en décembre dans les régions aux hivers doux.

Veillez toutefois à sélectionner des variétés adaptées aux plantations hivernales. Si votre terrain est régulièrement soumis au gel ou aux fortes pluies, mieux vaut reporter ces plantations.

### Planter des arbres fruitiers et des petits fruits

Décembre est une période favorable à la plantation des arbres fruitiers et des arbustes à racines nues, en dehors des périodes de gel.

Vous pouvez notamment planter des pommiers, des poiriers, des pruniers, des framboisiers, des cassissiers et des groseilliers.

La période de repos végétatif permet aux plantes de commencer leur installation avant la reprise de croissance au printemps.

## Quels légumes récolter en décembre au potager ?

Le potager peut continuer à produire de nombreux légumes pendant l’hiver. Certaines variétés supportent particulièrement bien les températures négatives et développent même une saveur plus douce après les premières gelées.

| Légume | Récolte en décembre | Résistance au froid |
| Poireau d’hiver | Oui | Très bonne |
| Chou de Bruxelles | Oui | Très bonne |
| Chou kale | Oui | Très bonne |
| Mâche | Oui | Bonne |
| Épinard d’hiver | Oui | Bonne |
| Panais | Oui | Très bonne |
| Topinambour | Oui | Très bonne |
| Carotte | Selon la région | Moyenne |
| Navet | Selon la variété | Moyenne |
| Chicorée | Selon la variété | Variable |
| Salsifis | Oui | Bonne |

La résistance au froid dépend notamment de la variété, du stade de développement et des conditions météorologiques.

Les panais et les topinambours peuvent rester en terre pendant une partie de l’hiver et être récoltés progressivement. Un paillage épais facilite leur extraction lorsque les températures diminuent.

Évitez de manipuler les légumes-feuilles lorsqu’ils sont gelés. Attendez leur dégel naturel pour limiter les dommages sur les tissus végétaux.

## Comment protéger son potager du froid en décembre ?

Les gelées, les vents froids et les précipitations importantes peuvent fragiliser les cultures. Il est donc essentiel d’adapter la protection du potager aux conditions climatiques de votre région.

### Installer un paillage hivernal

Le paillage constitue une solution naturelle pour protéger le sol et les racines des variations de température.

Vous pouvez utiliser de la paille, des feuilles mortes, du broyat de branches ou du foin non monté en graines.

Une couche de 5 à 15 cm, selon le matériau utilisé, permet de limiter le refroidissement du sol, de réduire l’érosion et de favoriser l’activité des organismes qui participent à sa fertilité.

Évitez cependant d’accumuler des matières humides directement contre le collet des plantes, car cela peut favoriser leur pourriture.

### Utiliser un voile d’hivernage

Le voile d’hivernage protège les légumes sensibles contre les gelées modérées tout en laissant passer une partie de la lumière, de l’air et de l’eau.

Il peut notamment être utilisé pour protéger les salades, les épinards, les jeunes plants et certaines plantes aromatiques.

En cas de froid important, un tunnel associé à un voile peut apporter une protection supplémentaire, sans toutefois garantir une protection totale contre le gel.

### Entretenir sa serre de jardin

Si vous disposez d’une serre, profitez du mois de décembre pour vérifier son état général. Nettoyez les parois afin de maximiser la luminosité, contrôlez les ouvertures et retirez les végétaux malades.

Même en hiver, une bonne ventilation reste indispensable pour éviter une humidité excessive.

## Préparer et enrichir le sol du potager en décembre

L’hiver est une période particulièrement intéressante pour améliorer la fertilité de la terre. Les parcelles libérées peuvent être préparées progressivement pour accueillir les prochaines cultures.

### Apporter du compost au potager

Le compost apporte de la matière organique et contribue à améliorer la structure du sol.

Répartissez du compost mûr à la surface des parcelles qui accueilleront des légumes gourmands en nutriments, comme les tomates, les courgettes, les aubergines ou les courges.

Les vers de terre et les micro-organismes participeront progressivement à son incorporation dans le sol.

Adaptez cependant les apports aux besoins des futures cultures. L’ail, les oignons et les échalotes apprécient notamment les terres qui n’ont pas reçu récemment de fumure fraîche.

### Éviter de laisser la terre à nu

Un sol nu est davantage exposé au lessivage des nutriments, à l’érosion et au tassement provoqué par les précipitations.

Recouvrir les parcelles inutilisées avec des matières organiques permet de préserver leur structure et de favoriser la biodiversité du sol.

Si vous avez semé des engrais verts à l’automne, vous pouvez généralement les laisser en place pendant l’hiver, selon les espèces choisies.

Évitez également de travailler une terre gelée ou gorgée d’eau. Vous risqueriez de dégrader sa structure et de provoquer un tassement durable.

## Faut-il arroser son potager en décembre ?

Les besoins en eau des légumes diminuent fortement pendant l’hiver. Les températures basses et la réduction de l’ensoleillement limitent l’évaporation et ralentissent la croissance des plantes.

Dans la plupart des régions françaises, les précipitations naturelles suffisent à alimenter les cultures en pleine terre.

En revanche, les légumes cultivés sous serre, sous tunnel ou en pot peuvent nécessiter des arrosages occasionnels.

Vérifiez l’humidité de la terre avant chaque arrosage et privilégiez la fin de matinée, lorsque les températures sont positives. Évitez les arrosages avant une période de gel.

Un excès d’eau en hiver peut être plus problématique qu’un léger manque, notamment dans les sols argileux et mal drainés.

## Entretenir ses outils et équipements de jardinage

Décembre est également l’occasion de réaliser les travaux d’entretien que l’on reporte souvent pendant la saison de culture.

Nettoyez vos outils de jardinage, retirez les résidus de terre, affûtez les lames des sécateurs et protégez les parties métalliques contre la rouille.

Pensez également à vidanger les tuyaux d’arrosage exposés au gel, à protéger les robinets extérieurs et à vérifier l’état de vos bacs potagers.

Un matériel correctement entretenu facilite les travaux du printemps et prolonge sa durée de vie.

## Préparer son calendrier du potager pour l’année suivante

Le mois de décembre est idéal pour prendre du recul sur la saison écoulée et organiser les prochaines cultures.

Identifiez les légumes qui ont bien poussé, les variétés les plus productives, les maladies rencontrées et les périodes de semis qui ont donné les meilleurs résultats.

Vous pouvez ensuite préparer votre calendrier de plantation en tenant compte de votre climat, de votre surface disponible et de vos habitudes alimentaires.

### Organiser la rotation des cultures

La rotation des cultures consiste à éviter de cultiver chaque année des légumes de la même famille botanique au même endroit.

Cette méthode contribue à limiter l’accumulation de certains agents pathogènes et ravageurs dans le sol.

Alternez notamment les cultures de solanacées, de brassicacées, de fabacées et d’autres familles de légumes.

### Anticiper les associations de légumes

Profitez de cette période pour réfléchir à l’organisation de vos parcelles en tenant compte de la hauteur des plantes, de leurs besoins en lumière, de leur espacement et de leurs besoins en eau.

Une bonne planification permet d'optimiser l’espace disponible, notamment dans les petits potagers.

C’est aussi le moment de vérifier vos stocks de graines et de commander les variétés que vous souhaitez cultiver au printemps.

## Que faire en décembre au potager selon sa région ?

Les travaux de jardinage doivent être adaptés aux conditions climatiques locales.

| Climat | Travaux à privilégier |
| Méditerranéen | Semis de fèves, plantations d’ail, récoltes |
| Océanique | Protection des cultures, paillage, plantations selon les conditions |
| Continental | Récoltes hivernales, protection contre le gel |
| Montagnard | Protection du sol, entretien et planification |
| Tropical ou subtropical | Semis et plantations adaptés aux températures locales |

Le calendrier du potager ne doit jamais être considéré comme une règle absolue. La température du sol, l’exposition du jardin, l’altitude et les prévisions météorologiques sont autant de facteurs à prendre en compte.

## Le calendrier des travaux du potager en décembre

### Ma checklist du potager en décembre

[ ] Récolter les légumes d’hiver
[ ] Planter l’ail si les conditions le permettent
[ ] Semer les légumes adaptés sous abri
[ ] Installer un paillage hivernal
[ ] Protéger les cultures sensibles au gel
[ ] Apporter du compost mûr
[ ] Aérer et entretenir la serre
[ ] Nettoyer les outils de jardinage
[ ] Protéger les équipements d’arrosage
[ ] Vérifier les stocks de graines
[ ] Organiser la rotation des cultures
[ ] Préparer le calendrier des prochains semis

## FAQ : le potager en décembre

### Peut-on faire un potager en décembre ?

Oui, il est possible de continuer à cultiver des légumes en décembre. Les légumes d’hiver, les cultures sous abri et certaines plantations adaptées au froid permettent de maintenir un potager productif.

### Peut-on planter des tomates en décembre ?

En France métropolitaine, décembre n’est pas une période adaptée à la plantation des tomates en extérieur. Leur culture nécessite des températures suffisamment élevées et une luminosité importante. Une serre chauffée et équipée d’un éclairage adapté peut toutefois permettre une culture hivernale.

### Quand mettre du compost dans son potager ?

Le compost mûr peut être apporté en automne, en hiver ou au printemps, selon les besoins du sol et des cultures. Décembre constitue une période intéressante pour enrichir les parcelles disponibles.

### Quels légumes ne craignent pas le gel ?

Les poireaux d’hiver, les choux de Bruxelles, les choux kale, les panais et certaines variétés de mâche présentent une bonne résistance au froid. Aucun légume n’est toutefois totalement insensible aux gelées extrêmes.

## Décembre au potager : préparer dès maintenant la prochaine saison

Même si l’activité du jardin ralentit en décembre, ce mois reste essentiel pour entretenir un potager productif. Les récoltes hivernales, la protection des cultures, l’enrichissement du sol et la préparation des futures plantations permettent de profiter pleinement de cette période.

Pour simplifier l’organisation de votre jardin, Mon Potager Facile vous accompagne dans la planification de vos cultures, le choix de vos légumes et l'identification des travaux à réaliser au fil des saisons.

En anticipant dès maintenant vos prochaines plantations, vous pourrez aborder le printemps avec un potager mieux organisé et une terre prête à accueillir de nouvelles cultures.$art$,
  true,
  '2026-12-29T12:00:00+01:00',
  '2026-12-29T12:00:00+01:00'
) on conflict (slug) do nothing;

insert into public.blog_articles (slug, titre, titre_seo, description, emoji, contenu, publie, publie_le, maj_le) values (
  $art$que-faire-au-potager-en-janvier$art$,
  $art$Que faire au potager en janvier ?$art$,
  $art$$art$,
  $art$Récoltes d’hiver, tri des graines, premiers semis au chaud : les gestes utiles en janvier pour bien préparer la saison au potager.$art$,
  $art$❄️$art$,
  $art$En janvier, le potager tourne au ralenti. C'est le bon moment pour récolter les derniers légumes d'hiver et préparer la saison, sans se presser de semer.

## Ce qui se récolte encore

Plusieurs légumes supportent le froid et se cueillent au fur et à mesure des besoins :

- **Poireau, panais et salsifis** : ils patientent en terre. Arrachez-les quand le sol n'est pas gelé.
- **Chou kale et chou de Bruxelles** : le froid adoucit leur goût.
- **Topinambour (artichaut de Jérusalem) et crosne du Japon** : ils se conservent mal une fois sortis de terre, n'en déterrez que la quantité du repas.
- **Thym, romarin et laurier sauce** : quelques brins suffisent, sans tailler court en plein hiver.

## Ce qui se sème

Presque rien, et c'est normal : la lumière manque. Seul le **piment**, lent à démarrer, peut se semer dès janvier, au chaud et bien éclairé. Pour les tomates, les poivrons et les aubergines, attendez au moins février.

## Préparer la saison

- **Triez vos graines** et notez ce qui manque. Une vieille graine n'est pas forcément perdue : semez-en dix sur un papier absorbant humide, au chaud, et comptez celles qui germent.
- **Dessinez votre plan** en évitant de remettre la même famille de légumes au même endroit que l'an dernier.
- **Protégez le sol nu** avec des feuilles mortes ou de la paille.
- **Nettoyez les outils, les pots et les godets** avant les semis.

## L'erreur à éviter

Ne travaillez pas et ne piétinez pas une terre gelée ou gorgée d'eau : elle se tasse, et les racines auront plus de mal à s'y installer au printemps.$art$,
  true,
  '2026-12-28T11:00:00+01:00',
  '2026-12-28T11:00:00+01:00'
) on conflict (slug) do nothing;

insert into public.blog_articles (slug, titre, titre_seo, description, emoji, contenu, publie, publie_le, maj_le) values (
  $art$legumes-faciles-pour-debuter$art$,
  $art$6 légumes faciles pour débuter au potager$art$,
  $art$$art$,
  $art$Radis, laitue, pois, blette, courgette, haricot vert : six légumes faciles à réussir la première année, avec leurs dates de semis et les distances à respecter.$art$,
  $art$🥕$art$,
  $art$Pour une première année, mieux vaut réussir quelques légumes que d'en rater quinze. Ces six-là demandent peu de matériel et pardonnent beaucoup d'erreurs.

| Légume | Semis en pleine terre | Profondeur | Distance entre les plants | Récolte |
| Radis | Mars à septembre | 1–2 cm | 5 cm | Avril à octobre |
| Laitue | Mars à août | 0,5 cm | 25–30 cm | Avril à octobre |
| Pois | Février à mai | 3–4 cm | 5–8 cm | Mai à juillet |
| Blette | Avril à août | 2 cm | 30–40 cm | Mai à novembre |
| Courgette | Mai et juin | 2–3 cm | 80–100 cm | Juin à octobre |
| Haricot vert | Mai à juillet | 3–5 cm | 8–10 cm | Juillet à octobre |

Ces dates valent pour un climat tempéré. Elles sont plus précoces dans le Midi et plus tardives en montagne.

## Le conseil qui compte pour chacun

- **Radis** : semez peu, mais toutes les deux à trois semaines, et arrosez régulièrement. Oublié en terre, il devient creux.
- **Laitue** : échelonnez aussi les semis, et surveillez les limaces. Elle monte en graine quand il fait très chaud.
- **Pois** : installez les rames ou le filet dès le semis. Il préfère la fraîcheur, ne tardez pas.
- **Blette** : coupez les feuilles extérieures, le cœur en produira d'autres.
- **Courgette** : un ou deux pieds suffisent souvent à une famille. Attendez la fin des gelées.
- **Haricot vert** : il lui faut une terre réchauffée. Cueillez souvent, il produira plus longtemps.

## Par quelle surface commencer ?

Quelques mètres carrés bien suivis valent mieux qu'un grand terrain envahi d'herbes. Choisissez un endroit ensoleillé et proche d'un point d'eau : vous y passerez plus souvent.$art$,
  true,
  '2026-12-28T10:00:00+01:00',
  '2026-12-28T10:00:00+01:00'
) on conflict (slug) do nothing;

insert into public.blog_articles (slug, titre, titre_seo, description, emoji, contenu, publie, publie_le, maj_le) values (
  $art$reussir-ses-semis-en-interieur$art$,
  $art$Réussir ses semis en intérieur$art$,
  $art$$art$,
  $art$Quand semer tomates, poivrons et aubergines à l’intérieur, à quelle température, et comment éviter les plants qui filent.$art$,
  $art$🌱$art$,
  $art$Tomates, poivrons et aubergines ont besoin de chaleur et d'une longue saison. On les démarre donc à l'intérieur, puis on les plante dehors quand le gel n'est plus à craindre.

## Quand et à quelle température

| Légume | Semis au chaud | Température de levée | Levée | Plantation dehors |
| Tomate | Février à avril | 20–25 °C | 6–12 jours | Mai et juin |
| Poivron | Février à avril | 24–28 °C | 14–21 jours | Mai et juin |
| Aubergine | Février à avril | 25–30 °C | 10–20 jours | Mai et juin |
| Basilic | Mars à mai | 20–25 °C | 5–10 jours | Mai et juin |

Ces dates valent pour un climat tempéré. Sans lampe ni pièce très lumineuse, attendez plutôt mars : un semis tardif mais bien éclairé rattrape souvent un semis trop précoce.

## Les étapes

- **Remplissez** des pots percés de terreau fin, et humidifiez-le avant de semer.
- **Semez peu profond** : environ 0,5 cm pour la tomate, à peine plus pour le poivron et l'aubergine.
- **Gardez au chaud et humide**, sans détremper. Un couvercle transparent aide, retirez-le dès la levée.
- **Donnez de la lumière** dès que les pousses apparaissent, dans une pièce un peu moins chaude.
- **Repiquez** en godet individuel quand les plants ont deux vraies feuilles, après les deux premières, plus rondes.

## Pourquoi mes plants sont-ils longs et fins ?

Ils « filent » : ils cherchent la lumière. Rapprochez-les de la fenêtre, tournez les pots régulièrement et baissez un peu la température. Une tomate qui a filé se rattrape en enterrant une partie de la tige au repiquage.

## Avant de planter dehors

Habituez les plants à l'extérieur pendant une à deux semaines : quelques heures à l'ombre d'abord, puis de plus en plus longtemps. Plantez une fois les gelées passées, souvent après la mi-mai.$art$,
  true,
  '2026-12-28T09:00:00+01:00',
  '2026-12-28T09:00:00+01:00'
) on conflict (slug) do nothing;

notify pgrst, 'reload schema';
select count(*) as articles_du_blog from public.blog_articles;
