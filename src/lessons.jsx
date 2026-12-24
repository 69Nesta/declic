// Contenu des leçons. `stage` relie une leçon à une étape du solveur ; `groups` est une démonstration écrite à la main.
import { solved, apply } from './lib/cube.js';

const S = solved();
const SIX = "R U R' U'".split(' ');
export const LESSONS = [
  {
    id: 'pieces', title: 'Un cube, ce sont des pièces', sub: 'Centres, arêtes, coins',
    text: <><p>On croit devoir ranger 54 couleurs. En fait, on range <b>20 pièces</b>.</p>
      <p><b>Les 6 centres</b> ne changent jamais de place entre eux. Le blanc est toujours à l'opposé du jaune. C'est le centre qui donne la couleur de sa face.</p>
      <p><b>Les 12 arêtes</b> ont deux couleurs, <b>les 8 coins</b> en ont trois. Une arête ne prend jamais la place d'un coin.</p>
      <p>Donc une pièce blanc-vert n'a qu'<b>une seule</b> bonne place : entre le centre blanc et le centre vert. Toute la méthode part de là.</p></>,
    show: [['Centres', 1], ['Arêtes', 2], ['Coins', 3]],
  },
  {
    id: 'gestes', title: 'Nommer les gestes', sub: 'R, U, F et les autres', pad: true,
    text: <><p>Chaque face a une lettre, tirée de l'anglais : <b>R</b> droite, <b>L</b> gauche, <b>U</b> haut, <b>D</b> bas, <b>F</b> avant, <b>B</b> arrière.</p>
      <p>La lettre seule veut dire un quart de tour dans le sens des aiguilles d'une montre, <b>comme si tu regardais cette face de front</b>. Avec une apostrophe (R'), c'est l'inverse. Avec un 2, un demi-tour.</p>
      <p>Essaie-les. Les faces cachées sont dessinées derrière le cube, comme dans un miroir.</p></>,
  },
  {
    id: 'ouvrir', title: 'Ouvrir, changer, refermer', sub: 'L\'idée derrière toutes les formules',
    text: <><p>Si tu fais un geste puis son contraire, rien n'a changé. Mais si tu glisses <b>autre chose entre les deux</b>, presque tout revient, sauf une petite zone.</p>
      <p>C'est comme ouvrir un tiroir, échanger un objet, puis refermer. Toutes les formules du cube sont construites comme ça : si tu vois le tiroir, tu n'as plus besoin de les apprendre par cœur.</p></>,
    groups: [
      { title: 'Ouvrir, refermer', see: 'Le cube est résolu.', idea: 'Un geste puis son contraire : il ne se passe rien.', start: S,
        moves: [{ m: 'R', why: 'On ouvre le tiroir : la face droite monte.' }, { m: "R'", why: 'On le referme. Tout est comme avant.' }] },
      { title: 'Changer quelque chose au milieu', see: 'Le cube est de nouveau résolu.', idea: 'Même tiroir, mais on tourne le haut pendant qu\'il est ouvert.', start: S,
        moves: [{ m: 'R', why: 'On ouvre : le coin et l\'arête de devant à droite montent.' }, { m: 'U', why: 'Le haut les emporte et met autre chose à leur place.' }, { m: "R'", why: 'On referme. Regarde les deux étages du bas : un seul coin et une seule arête ont changé.' }] },
      { title: 'Défaire aussi le changement', see: 'La case de devant à droite est vide de ses pièces.', idea: 'On ramène le haut. On obtient R U R\' U\', la brique la plus utile du cube.', start: apply(S, "R U R'"),
        moves: [{ m: "U'", why: 'Chaque geste a été défait, mais dans un ordre croisé. Seules 7 pièces sur 20 ont bougé.' }] },
      { title: 'Le répéter jusqu\'au retour', see: 'On a fait R U R\' U\' une fois.', idea: 'En le répétant, chaque pièce suit une petite boucle. Au bout de six fois, toutes les boucles sont fermées.', start: apply(S, SIX),
        moves: Array.from({ length: 5 }, (_, k) => SIX.map((m, i) => ({ m, why: i === 3 && k === 4 ? 'Sixième fois terminée : le cube est résolu, sans aucune chance là-dedans.' : ['On ouvre.', 'On change.', 'On referme.', 'On ramène.'][i] + ` Répétition ${k + 2} sur 6.` }))).flat() },
    ],
  },
  {
    id: 'croix', stage: 0, title: 'La croix blanche', sub: 'Quatre arêtes, un peu de logique',
    text: <><p>On tient le blanc <b>en bas</b> : le haut reste libre pour travailler, et on voit ce qu'on fait.</p>
      <p>Chaque arête blanche doit toucher le centre blanc <b>et</b> son centre de côté. Une croix blanche dont les côtés ne correspondent pas ne sert à rien.</p>
      <p>L'étage du haut est une salle d'attente : on y monte une arête, on la met au-dessus de son centre, on la descend.</p></>,
  },
  {
    id: 'coins', stage: 1, title: 'Les coins blancs', sub: 'Le premier vrai tiroir',
    text: <><p>Le coin attend au-dessus de sa case. Si on tourne juste la face droite, la case monte mais le coin s'en va avec.</p>
      <p>On fait donc : <b>ouvrir</b> la case, <b>glisser</b> le coin avec le haut, <b>refermer</b>. Trois gestes.</p>
      <p>Repère le blanc du coin : à droite, c'est la droite qui ouvre. Devant, c'est l'avant. En haut, il faut d'abord le basculer.</p></>,
  },
  {
    id: 'milieu', stage: 2, title: 'La couche du milieu', sub: 'Former une paire et la ranger',
    text: <><p>Une arête sans jaune va au milieu. Mais pour ouvrir sa case, on fait forcément sortir le coin blanc d'à côté.</p>
      <p>Plutôt que de lutter, on s'en sert : on sort le coin, on le <b>colle à l'arête</b>, et on range la <b>paire</b> d'un coup.</p>
      <p>Les huit gestes sont donc deux tiroirs à la suite : le premier forme la paire, le second la range.</p></>,
  },
  {
    id: 'croixjaune', stage: 3, title: 'La croix jaune', sub: 'Pourquoi F change tout',
    text: <><p>Avec cette façon de compter, tourner R, L, U ou D ne retourne <b>jamais</b> une arête. Seuls F et B le font.</p>
      <p>D'où la formule : <b>F</b>, puis la brique R U R' U', puis <b>F'</b>. On entre avec F, on mélange un peu, on ressort. Deux arêtes sont retournées à chaque fois.</p>
      <p>Il y en a donc toujours 0, 2 ou 4 à l'endroit, jamais 1 ni 3. Un point devient un angle, un angle devient une barre, une barre devient une croix.</p></>,
  },
  {
    id: 'aretes', stage: 4, title: 'Les arêtes du haut', sub: 'Un tour complet, en trois morceaux',
    text: <><p>Dans R U R' U R U2 R', ne regarde que le haut : U, U, U2. Cela fait quatre quarts, donc <b>un tour complet</b>.</p>
      <p>Mais comme la droite s'ouvre et se ferme entre les morceaux, certaines pièces ratent une partie du trajet. C'est ce décalage qui les échange.</p>
      <p>On garde les deux bonnes arêtes <b>derrière et à droite</b> : ce sont celles qui reviennent chez elles.</p></>,
  },
  {
    id: 'coinsplace', stage: 5, title: 'Placer les derniers coins', sub: 'Deux manœuvres qui se croisent',
    text: <><p>On prend deux manœuvres. <b>A</b> : U R U'. <b>B</b> : L'. On fait A, B, puis on défait A, puis on défait B.</p>
      <p>Une pièce touchée par A seule revient. Une pièce touchée par B seule revient aussi. Ne restent changés que les coins pris dans <b>les deux</b> : ils sont trois, et ils tournent entre eux.</p>
      <p>Les mathématiciens appellent ça un commutateur. C'est l'outil qui permet de ne toucher qu'à trois pièces à la fois.</p></>,
  },
  {
    id: 'coinstour', stage: 6, title: 'Tourner les derniers coins', sub: 'Garder son calme quand tout semble cassé',
    text: <><p>R' D' R D, fait deux fois, tourne le coin de devant à droite d'un tiers de tour. Il <b>dérange le bas</b>, mais presque rien en haut.</p>
      <p>Refait six fois en tout, ce geste revient au point de départ. Or les coins à tourner demandent toujours, ensemble, un nombre de répétitions multiple de six. Le bas finit donc par se réparer <b>tout seul</b>.</p>
      <p>La seule règle : entre deux coins, tourne <b>le haut</b>, jamais le cube entier.</p></>,
  },
];
