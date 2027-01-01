# EasySprite.js — Documentation

**Version 2.1.0** · par falsam · licence MIT · [English version](documentation-en.md)

EasySprite.js est un framework JavaScript léger pour créer des jeux et des animations 2D dans un canvas HTML5 : écrans, sprites, animations de feuilles de sprites, texte, son, clavier, souris, tactile et manette. Il ne demande aucune installation ni étape de compilation : un seul fichier, chargé par une balise `<script>`.

Depuis la version 2.1.0, **plusieurs écrans indépendants peuvent coexister sur la même page** — par exemple plusieurs animations dans le flux d'un blog — chacun avec son canvas, ses sprites et sa boucle, sans se gêner.

Un add-on séparé, `EasySpriteParticles.js` (version 1.0.0), ajoute un **système de particules** : chargez-le après `EasySprite.js` pour disposer des fonctions `emitterCreate()`, `particleRate()`, `emitterPlay()` et leurs compagnes, documentées à la fin de la référence des fonctions.

## Installation

Copiez `EasySprite.js` à côté de votre page et chargez-le avant votre code :

```html
<canvas id="game" width="800" height="600"></canvas>
<script src="EasySprite.js"></script>
<script>
  // votre code ici
</script>
```

Le canvas peut aussi être créé par `openScreen()` s'il n'existe pas dans la page.

## Démarrage rapide

```html
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Mon jeu</title>
<script src="EasySprite.js"></script>
</head>
<body>
<canvas id="game" width="800" height="600"></canvas>
<script>
  openScreen("game", 0, 0, 800, 600);
  initKeyboard();

  var joueur = loadSprite("assets/image/joueur.png", function () {
    boucle();   // on démarre quand l'image est chargée
  });
  var x = 380, y = 280;

  function boucle() {
    clearScreen("#101820");

    if (keyboardPushed(KEY_LEFT))  { x -= 4; }
    if (keyboardPushed(KEY_RIGHT)) { x += 4; }
    if (keyboardPushed(KEY_UP))    { y -= 4; }
    if (keyboardPushed(KEY_DOWN))  { y += 4; }

    displaySprite(joueur, x, y);
    displayText("Flèches pour déplacer le joueur", 10, 30, "Arial", 18, "#ffffff");

    requestAnimationFrame(boucle);
  }
</script>
</body>
</html>
```

## Concepts

### Écran courant et écrans multiples

Chaque `openScreen(id, …)` crée (ou réutilise) une **instance d'écran** indépendante, associée à ce canvas, et la rend **courante**. Les fonctions globales (`clearScreen()`, `displayText()`, `screenWidth()`, `mouseX()`…) agissent sur l'écran courant.

Trois mécanismes font que du code écrit pour un seul écran continue de fonctionner quand plusieurs écrans cohabitent, sans modification :

- un **sprite appartient à l'écran où il a été créé** et y est toujours dessiné, quel que soit l'écran courant ;
- le callback **`onReady`** s'exécute dans le contexte de l'écran du sprite, même si un autre écran a été ouvert entre-temps ;
- une **boucle qui se réenregistre avec `requestAnimationFrame(boucle)`** retrouve son écran à chaque frame : ses appels globaux visent le bon canvas.

Vous pouvez aussi travailler explicitement avec les instances, ce qui est recommandé pour du nouveau code multi-écran :

```js
var ecran1 = openScreen("canvas1", 0, 0, 320, 200);
var ecran2 = openScreen("canvas2", 0, 0, 320, 200);

ecran1.clearScreen("#1a2530");
ecran2.clearScreen("#10202e");
```

`useScreen(id)` ou `ecran.activate()` rend un écran courant pour les fonctions globales. Le clavier et la manette sont partagés par tous les écrans ; la souris, les sprites cliquables et le compteur FPS sont propres à chaque écran.

Limite connue : une boucle pilotée par `setInterval` plutôt que `requestAnimationFrame` ne retrouve pas automatiquement son écran pour les fonctions globales (`clearScreen()`, `displayText()`…). Les sprites, eux, sont toujours dessinés sur leur écran. Dans ce cas, utilisez les méthodes de l'instance ou `useScreen()`.

### Chargement asynchrone

`loadSprite()` et `createSprite()` renvoient le sprite immédiatement, mais son image se charge de façon asynchrone : `sprite.width` et `sprite.height` valent 0 jusqu'au callback `onReady`. Démarrez votre boucle depuis `onReady`, ou comptez les sprites prêts avant de démarrer.

### Coordonnées et ancre

L'origine (0, 0) est le coin supérieur gauche du canvas, `x` croît vers la droite et `y` vers le bas, en pixels de la résolution interne du canvas. La position d'un sprite désigne son **point d'ancrage** : par défaut son coin supérieur gauche, `anchorSprite(sprite, 0.5, 0.5)` pour son centre.

### Conventions

Les identifiants sont en **camelCase**. Dans les signatures ci-dessous, les paramètres entre crochets `[…]` sont optionnels. Les couleurs sont des couleurs CSS (`"red"`, `"#e74c3c"`, `"rgba(255, 255, 255, 1)"`…).

## Référence des fonctions


### Écran


#### `openScreen(id, x, y, width, height)`

Ouvre l'écran associé au canvas d'identifiant `id` et le rend courant. Si le canvas existe dans la page, il est redimensionné à `width` × `height` (une valeur de `0` conserve la dimension actuelle du canvas). S'il n'existe pas, il est créé, positionné en absolu et ajouté au corps de la page. Renvoie l'instance d'écran (voir « Instance d'écran »). Rouvrir le même `id` réutilise la même instance. Note : dans la version 2.1.0, pour un canvas créé par le code, `x` est appliqué à `style.top` et `y` à `style.left`.

```js
var ecran = openScreen("game", 0, 0, 800, 600);
```


#### `useScreen(screenOrId)`

Rend courant un écran déjà ouvert, désigné par son instance ou par l'identifiant de son canvas. Les fonctions globales agissent ensuite sur cet écran. Renvoie l'écran courant.

```js
useScreen("game");
```


#### `clearScreen(color)`

Efface tout l'écran courant en le remplissant de `color` (toute couleur CSS : nom, hexadécimal, `rgb()`, `rgba()`…). À appeler en début de frame, avant de redessiner la scène.

```js
clearScreen("#101820");
```


#### `screenWidth()`

Renvoie la largeur, en pixels, de l'écran courant.

```js
var largeur = screenWidth();
```


#### `screenHeight()`

Renvoie la hauteur, en pixels, de l'écran courant.

```js
var hauteur = screenHeight();
```


#### `centerScreen()`

Centre horizontalement le canvas de l'écran courant dans son conteneur (`display: block` et marges automatiques).

```js
centerScreen();
```


#### `resizeScreen([center])`

Redimensionne l'affichage du canvas pour remplir la fenêtre en conservant ses proportions. Si `center` vaut `true`, le canvas est aussi centré. Un écouteur de redimensionnement de la fenêtre est installé une seule fois par écran : l'affichage suit ensuite automatiquement la taille de la fenêtre. La résolution interne du canvas ne change pas.

```js
resizeScreen(true);
```


#### `FPS()`

À appeler à chaque frame : renvoie le nombre d'images par seconde mesuré sur la dernière seconde écoulée, pour l'écran courant.

```js
displayText("FPS : " + FPS(), 10, 25);
```


#### `debugScreen([x], [y])`

Affiche en rouge, aux coordonnées `x`, `y` (20, 40 par défaut), la position et les dimensions de l'écran courant. Outil de débogage.

```js
debugScreen();
```


### Sprites : création


#### `createSprite(width, height, color, [onReady], [onClick])`

Crée un sprite rectangulaire uni de `width` × `height` pixels, rempli de `color`. Le sprite appartient à l'écran courant au moment de l'appel. `onReady(sprite)` est appelé quand le sprite est prêt (chargement asynchrone : ses dimensions ne sont connues qu'à ce moment-là). `onClick(sprite)` est appelé quand on clique sur le sprite, si `initMouse()` a été appelé sur son écran et que le curseur n'est pas masqué. Renvoie le sprite.

```js
var carre = createSprite(40, 40, "#e74c3c", function () { boucle(); });
```


#### `loadSprite(fileName, [onReady], [onClick])`

Charge l'image `fileName` (chemin relatif, URL ou data-URL) comme sprite, rattaché à l'écran courant. `onReady(sprite)` est appelé une fois l'image chargée et ses dimensions connues : démarrez votre boucle de jeu depuis ce callback, ou attendez qu'il ait été appelé pour tous vos sprites. `onClick(sprite)` : voir `createSprite()`. En cas d'échec de chargement, une alerte nomme le fichier. Renvoie le sprite immédiatement, avant la fin du chargement.

```js
var logo = loadSprite("assets/image/logo.png", function () { boucle(); });
```


#### `copySprite(sprite)`

Renvoie une copie indépendante du sprite : position, clip, échelle, rotation, animations… peuvent ensuite évoluer séparément. La copie appartient au même écran et partage la même image.

```js
var copie = copySprite(logo);
```


#### `isSprite(sprite)`

Renvoie `true` si la valeur passée est un objet (un sprite), `false` sinon.

```js
if (isSprite(logo)) { /* … */ }
```


#### `removeSprite(sprite)`

Marque le sprite comme retiré : il ne participe plus aux collisions. Il n'est pas effacé de l'écran par cette fonction : cessez simplement de l'afficher dans votre boucle (l'écran est de toute façon effacé à chaque frame). Afficher à nouveau le sprite annule le retrait.

```js
removeSprite(ennemi);
```


#### `spriteWidth(sprite)`

Renvoie la largeur d'origine du sprite, en pixels (0 tant que l'image n'est pas chargée).

```js
var w = spriteWidth(logo);
```


#### `spriteHeight(sprite)`

Renvoie la hauteur d'origine du sprite, en pixels (0 tant que l'image n'est pas chargée).

```js
var h = spriteHeight(logo);
```


### Sprites : transformation et affichage


#### `displaySprite(sprite, [x], [y], [width], [height])`

Affiche le sprite sur l'écran où il a été créé, aux coordonnées `x`, `y`. Sans `x`/`y`, le sprite avance de sa vélocité à chaque appel et s'affiche à sa nouvelle position. `width`/`height`, s'ils sont fournis, fixent sa taille d'affichage. L'ancre, la rotation, le retournement, l'opacité et le clip du sprite sont appliqués.

```js
displaySprite(logo, 300, 200);
displaySprite(fond, 0, 0, screenWidth(), screenHeight());
```


#### `spritePosition(sprite, x, [y])`

Place le sprite aux coordonnées `x`, `y` (`y` vaut 0 par défaut).

```js
spritePosition(joueur, 100, 250);
```


#### `spriteVelocity(sprite, x, [y])`

Définit la vélocité du sprite, en pixels par frame (`y` vaut 0 par défaut). Elle s'applique quand `displaySprite()` est appelé sans coordonnées.

```js
spriteVelocity(balle, 3, 2);
// dans la boucle : displaySprite(balle);
```


#### `anchorSprite(sprite, x, y)`

Définit le point d'ancrage du sprite, en fractions de sa taille : `0, 0` = coin supérieur gauche (défaut), `0.5, 0.5` = centre, `1, 1` = coin inférieur droit. La position du sprite désigne ce point, et la rotation se fait autour de lui.

```js
anchorSprite(logo, 0.5, 0.5);
```


#### `scaleSprite(sprite, width, height)`

Fixe la taille d'affichage du sprite à `width` × `height` pixels, indépendamment de sa taille d'origine.

```js
scaleSprite(logo, 200, 100);
```


#### `clipSprite(sprite, x, y, width, height)`

Ne montre qu'une portion rectangulaire de l'image du sprite : le rectangle de coin `x`, `y` et de taille `width` × `height` dans l'image source. La taille d'affichage devient celle du clip. C'est la base des feuilles de sprites (sprite sheets).

```js
clipSprite(personnage, 0, 0, 64, 64);
```


#### `rotateSprite(sprite, angle, [loop])`

Définit la rotation du sprite, en degrés. Sans `loop` (ou `loop` faux) : rotation absolue, le sprite est affiché à cet angle. Avec `loop = true` : rotation relative, `angle` degrés sont ajoutés à chaque affichage — pratique pour une rotation continue.

```js
rotateSprite(logo, 45);        // angle fixe
rotateSprite(logo, 1, true);   // +1 degré par frame
```


#### `flipSprite(sprite, flipH, [flipV])`

Retourne le sprite : `flipH = -1` pour un miroir horizontal, `flipV = -1` pour un miroir vertical (`1` = pas de retournement, valeur par défaut de `flipV`). Le retournement se fait autour du point d'ancrage.

```js
flipSprite(personnage, -1);  // regarde vers la gauche
```


#### `opacitySprite(sprite, opacity)`

Définit l'opacité du sprite, de `0.0` (transparent) à `1.0` (opaque, défaut).

```js
opacitySprite(logo, 0.5);
```


#### `scrollSprite(sprite, x, y, stepX, stepY, [width], [height])`

Affiche le sprite en défilement (scrolling) à la position `x`, `y`, en avançant de `stepX`, `stepY` pixels à chaque appel. Le sprite est tuilé horizontalement (deux copies côte à côte) pour un fond qui défile sans couture ; `width`/`height` donnent la taille d'une tuile (taille d'affichage du sprite par défaut).

```js
scrollSprite(fond, 0, 0, 2, 0, screenWidth(), screenHeight());
```


#### `spriteCollision(sprite1, sprite2)`

Renvoie `true` si les rectangles des deux sprites se chevauchent (en tenant compte de leur clip et de leur ancre), `undefined` sinon. Un sprite retiré par `removeSprite()` ne collisionne plus.

```js
if (spriteCollision(balle, raquette)) { /* rebond */ }
```


### Dessin direct sur un sprite


#### `startDrawing(sprite)`

Commence un dessin direct sur le sprite : renvoie un contexte 2D de canvas, copie de l'image du sprite, sur lequel dessiner avec l'API Canvas native (`fillRect`, `arc`, `fillText`…). Terminez par `stopDrawing()`.

```js
var ctx = startDrawing(logo);
ctx.fillStyle = "red";
ctx.fillRect(0, 0, 20, 20);
stopDrawing();
```


#### `stopDrawing([sprite])`

Termine le dessin commencé par `startDrawing()` : le dessin devient la nouvelle image du sprite. Sans argument, s'applique au dernier sprite dessiné.

```js
stopDrawing();
```


### Animation


#### `addAnimation(sprite, name, frames, frameWidth, frameHeight, frameRate)`

Ajoute une animation nommée `name` à un sprite feuille (sprite sheet). `frames` est le tableau des indices d'images à enchaîner, numérotées de gauche à droite puis de haut en bas dans la feuille. `frameWidth`/`frameHeight` donnent la taille d'une image, `frameRate` sa durée d'affichage en millisecondes. Le clip et la taille d'affichage du sprite sont réglés sur la taille d'une image.

```js
addAnimation(piece, "tourne", [0, 1, 2, 3, 4, 5, 6, 7, 8], 100, 100, 50);
```


#### `playAnimation(sprite, name)`

Fait avancer l'animation `name` du sprite selon le temps écoulé. À appeler à chaque frame, avant `displaySprite()`. L'animation boucle sur son tableau d'images.

```js
playAnimation(joueur, "marche");
displaySprite(joueur, x, y);
```


#### `animationActive(sprite, name)`

Renvoie `true` si l'animation `name` est en cours de lecture, `false` quand elle vient de boucler sur sa première image. L'animation doit exister (voir `addAnimation()`).

```js
if (!animationActive(joueur, "saut")) { /* saut terminé */ }
```


### Texte et débogage


#### `displayText(text, x, y, [font], [size], [color])`

Affiche `text` sur l'écran courant aux coordonnées `x`, `y` (la ligne de base du texte). Valeurs par défaut : police `Arial`, taille `20`, couleur `red`.

```js
displayText("Score : 1200", 10, 30, "Arial", 24, "#ffffff");
```


#### `debugSprite(sprite, [x], [y])`

Affiche en rouge, aux coordonnées `x`, `y` (20, 40 par défaut), les informations du sprite : position, taille, échelle, clip, rotation et animation en cours. Le texte est dessiné sur l'écran du sprite. Outil de débogage.

```js
debugSprite(joueur);
```


### Son


#### `loadSound(fileName)`

Charge un son (mp3, wav, ogg… selon le navigateur) et renvoie l'objet son à passer aux autres fonctions sonores. Le moteur audio est Howler.js, intégré au fichier. Note : les navigateurs exigent en général un geste de l'utilisateur (clic, touche) avant de jouer un son.

```js
var son = loadSound("assets/sound/yeah.mp3");
```


#### `playSound(sound, [loop])`

Joue le son. Avec `loop = true`, il se répète en boucle.

```js
playSound(son);
playSound(musique, true);
```


#### `pauseSound(sound)`

Met le son en pause, à sa position actuelle.

```js
pauseSound(musique);
```


#### `resumeSound(sound)`

Redémarre le son depuis le début (arrêt puis lecture).

```js
resumeSound(musique);
```


#### `soundVolume(sound, [volume])`

Règle le volume du son, de `0.0` (muet) à `1.0` (maximum, valeur par défaut).

```js
soundVolume(musique, 0.8);
```


#### `fadeSound(sound, fromVolume, toVolume, time)`

Fait glisser le volume du son de `fromVolume` à `toVolume` en `time` millisecondes (fondu entrant ou sortant).

```js
fadeSound(musique, 1, 0, 2000);  // fondu sortant en 2 s
```


#### `soundLength(sound)`

Renvoie la durée du son, en secondes.

```js
var duree = soundLength(musique);
```


#### `soundPosition(sound, [position])`

Sans `position` : renvoie la position de lecture actuelle, en secondes (0 si le son ne joue pas). Avec `position` : déplace la lecture à cette position, en secondes, pendant que le son joue.

```js
var pos = soundPosition(musique);
soundPosition(musique, 30);
```


### Clavier


#### `initKeyboard()`

Initialise le clavier. À appeler une fois, après `openScreen()`. Le clavier est partagé par tous les écrans de la page, et les écouteurs ne sont installés qu'une fois, même si plusieurs écrans appellent cette fonction.

```js
initKeyboard();
```


#### `keyboardPushed(key)`

Renvoie `true` si la touche `key` est actuellement enfoncée, `undefined` sinon. `key` est une constante `KEY_…` (voir « Constantes ») ou un code de touche numérique. À tester à chaque frame dans la boucle.

```js
if (keyboardPushed(KEY_LEFT))  { x -= 4; }
if (keyboardPushed(KEY_RIGHT)) { x += 4; }
```


#### `keyboardReleased(key)`

Renvoie `true` une seule fois quand la touche `key` vient d'être relâchée (l'événement est consommé), `undefined` sinon. Pratique pour une action unique par appui, comme un saut ou un tir.

```js
if (keyboardReleased(KEY_SPACE)) { sauter(); }
```


### Souris et tactile


#### `initMouse([hide])`

Initialise la souris (et le tactile) sur l'écran courant. À appeler après `openScreen()`, une fois par écran. Avec `hide = true`, le curseur est masqué sur ce canvas — les clics sur les sprites (`onClick`) sont alors désactivés. Chaque écran suit sa propre souris.

```js
initMouse();
initMouse(true);  // curseur masqué
```


#### `mouseX()`

Renvoie la position horizontale de la souris sur l'écran courant, en pixels dans la résolution interne du canvas (même si le canvas est affiché à une autre taille). Vaut `-1` quand la souris est hors du canvas.

```js
var mx = mouseX();
```


#### `mouseY()`

Renvoie la position verticale de la souris sur l'écran courant, en pixels dans la résolution interne du canvas. Vaut `-1` quand la souris est hors du canvas.

```js
var my = mouseY();
```


#### `mouseButton()`

Renvoie `true` si un clic vient d'avoir lieu sur l'écran courant. Le clic est consommé : l'appel suivant renvoie une valeur fausse jusqu'au prochain clic.

```js
if (mouseButton()) { tirer(); }
```


#### `mouseState()`

Renvoie `true` tant qu'un bouton de la souris (ou un doigt, au tactile) est maintenu enfoncé sur l'écran courant.

```js
if (mouseState()) { displaySprite(joueur, mouseX(), mouseY()); }
```


### Manette de jeu


#### `initGamepad()`

Initialise la manette de jeu (première manette détectée, disposition type Xbox). À appeler une fois. La manette est partagée par tous les écrans de la page.

```js
initGamepad();
```


#### `keypadPushed(button)`

Renvoie `true` une seule fois quand le bouton `button` de la manette vient d'être pressé (l'événement est consommé), `undefined` sinon. `button` est une constante `KEYPAD_…` (voir « Constantes » ; attention, le bouton RB s'écrit `Keypad_RB`).

```js
if (keypadPushed(KEYPAD_A)) { sauter(); }
```


### Fenêtre et utilitaires


#### `windowWidth()`

Renvoie la largeur de la fenêtre du navigateur, en pixels.

```js
var w = windowWidth();
```


#### `windowHeight()`

Renvoie la hauteur de la fenêtre du navigateur, en pixels.

```js
var h = windowHeight();
```


#### `random(min, max)`

Renvoie un entier aléatoire entre `min` et `max` inclus.

```js
var de = random(1, 6);
```


#### `randomFloat(min, max)`

Renvoie un nombre aléatoire à virgule entre `min` inclus et `max` exclu.

```js
var vitesse = randomFloat(0.5, 2.5);
```


#### `rPad(value, width, [char])`

Complète `value` à droite avec le caractère `char` (`0` par défaut) jusqu'à atteindre `width` caractères. Renvoie la chaîne résultante. Utile pour afficher un score aligné.

```js
displayText(rPad(score, 6), 10, 30);  // "1200" -> "120000"
```


### Add-on particules (EasySpriteParticles.js)


#### `emitterCreate(emitter, [type], [sprite], [width], [height])`

Crée un émetteur de particules nommé `emitter` sur l'écran courant, dans sa map d'émetteurs. `type` vaut `"box"` par défaut : les particules naissent au hasard dans un rectangle de `width` × `height` pixels centré sur la position de jeu ; avec `"point"`, elles naissent exactement à cette position. `sprite` est un objet sprite, un nom de fichier image (PNG transparent recommandé), ou `""` pour des cercles colorés. Recréer un nom existant remplace l'émetteur. Renvoie l'émetteur. Cette fonction et les suivantes appartiennent à l'add-on `EasySpriteParticles.js`, à charger après `EasySprite.js`.

```js
emitterCreate("feu", "point");
emitterCreate("neige", "box", "", 800, 6);
emitterCreate("etoiles", "box", "assets/image/star_particle.png", 800, 6);
```


#### `particleRate(emitter, rate)`

Règle le taux d'émission de l'émetteur, en particules par seconde. `0` arrête les naissances sans tuer les particules vivantes.

```js
particleRate("feu", 220);
```


#### `particleTimeToLife(emitter, lifeTime)`

Règle la durée de vie de chaque particule, en millisecondes. En fin de vie, la particule est supprimée de la liste ; l'émetteur en crée de nouvelles selon son taux d'émission.

```js
particleTimeToLife("feu", 1400);
```


#### `particleSpeedRange(emitter, vxMin, vyMin, [vxMax], [vyMax])`

Chaque particule reçoit une vitesse aléatoire entre `vxMin` et `vxMax` horizontalement et entre `vyMin` et `vyMax` verticalement, en pixels par seconde. Sans `vxMax`/`vyMax`, la vitesse est fixe. Les vitesses négatives vont vers la gauche et vers le haut.

```js
particleSpeedRange("feu", -25, -150, 25, -70);
```


#### `particleSizeRange(emitter, minimum, [maximum])`

Chaque particule reçoit une taille aléatoire entre `minimum` et `maximum` pixels (`maximum` vaut `minimum` par défaut). Pour un cercle, c'est son diamètre ; pour un sprite, sa largeur, la hauteur gardant les proportions de l'image.

```js
particleSizeRange("feu", 3, 11);
```


#### `particleRotateRange(emitter, minimum, [maximum])`

Chaque particule reçoit une rotation aléatoire entre `minimum` et `maximum` degrés (`maximum` vaut `minimum` par défaut). Visible surtout avec des particules sprite.

```js
particleRotateRange("etoiles", 0, 360);
```


#### `particleColorsRange(emitter, color1, [color2], [numberOfcolor])`

Construit l'échantillon de couleurs de l'émetteur : `numberOfcolor` couleurs (1 par défaut) réparties régulièrement entre `color1` et `color2` (`color1` par défaut), au format `rgba()`. Chaque particule tire une couleur de l'échantillon et s'estompe progressivement jusqu'à la fin de sa vie. Pour une particule sprite, seul le canal alpha compte : l'image garde ses couleurs, ses pixels transparents restent invisibles.

```js
particleColorsRange("feu", "rgba(255,200,60,0.9)", "rgba(200,30,0,0)", 8);
```


#### `particleGravity(emitter, gravity)`

Applique une gravité à l'émetteur, en pixels par seconde carrée. Positive, elle tire les particules vers le bas ; négative, elle les accélère vers le haut, comme des flammes.

```js
particleGravity("fontaine", 520);
```


#### `emitterPlay(emitter, [x], [y])`

À appeler à chaque frame, dans la boucle : émet les nouvelles particules à la position `x`, `y` (0, 0 par défaut), met à jour les particules vivantes (âge, gravité, déplacement) et les dessine sur l'écran courant. Renvoie le nombre de particules vivantes, ou `false` si l'émetteur est inconnu. Le système est indépendant du framerate : taux, durées et vitesses sont en secondes et millisecondes.

```js
emitterPlay("feu", 400, 560);
```


#### `emitterScroll(emitter, x, y)`

Décale toutes les particules vivantes de l'émetteur de `x`, `y` pixels, par exemple quand la caméra défile. Renvoie l'émetteur, ou `false` s'il est inconnu.

```js
emitterScroll("neige", -2, 0);
```


#### `emitterRemove(emitter)`

Supprime l'émetteur de la map de l'écran courant, avec ses particules vivantes. Renvoie `true` si l'émetteur existait, `false` sinon. Le nom peut être recréé ensuite. Pour un arrêt en douceur, réglez d'abord `particleRate(emitter, 0)` et supprimez l'émetteur quand `emitterPlay()` renvoie 0.

```js
emitterRemove("explosion");
```


## Propriétés d'un sprite

En plus des fonctions, un sprite expose ces propriétés, lisibles et pour la plupart modifiables directement :

| Propriété | Description |
|---|---|
| `sprite.x / sprite.y` | Position du sprite (point d'ancrage). |
| `sprite.z` | Profondeur, libre d'usage (non utilisée par l'affichage). |
| `sprite.width / sprite.height` | Taille d'origine de l'image, en pixels. |
| `sprite.scale.width / sprite.scale.height` | Taille d'affichage, en pixels. |
| `sprite.anchor.x / sprite.anchor.y` | Point d'ancrage, en fractions de la taille (0 à 1). |
| `sprite.clip.x / sprite.clip.y` | Coin de la portion d'image affichée. |
| `sprite.clip.width / sprite.clip.height` | Taille de la portion d'image affichée. |
| `sprite.rotate.angle` | Angle de rotation demandé, en degrés. |
| `sprite.rotate.vAngle` | Angle de rotation effectif courant, en degrés. |
| `sprite.rotate.relatif` | `true` si la rotation est relative (voir `rotateSprite()`). |
| `sprite.flip.h / sprite.flip.v` | Retournement horizontal / vertical (1 ou -1). |
| `sprite.opacity` | Opacité (0.0 à 1.0). |
| `sprite.velocity.x / sprite.velocity.y` | Vélocité, en pixels par frame. |
| `sprite.scroll.x / sprite.scroll.y` | Défilement (voir `scrollSprite()`). |
| `sprite.animations` | Animations ajoutées par `addAnimation()`, par nom. |
| `sprite.currentAnimation` | Nom de la dernière animation jouée. |
| `sprite.image` | L'image HTML du sprite. |
| `sprite.screen` | Instance de l'écran auquel le sprite appartient. |
| `sprite.load` | `true` quand l'image est chargée et ses dimensions connues. |
| `sprite.remove` | `true` si le sprite est retiré (voir `removeSprite()`). |
| `sprite.data / sprite.n` | Champs libres pour vos données. |

## Instance d'écran

`openScreen()` renvoie l'instance de l'écran. Elle porte, en méthodes liées à cet écran, les fonctions qui dépendent d'un écran :

`FPS()`, `clearScreen()`, `screenWidth()`, `screenHeight()`, `centerScreen()`, `resizeScreen()`, `debugScreen()`, `createSprite()`, `loadSprite()`, `displaySprite()`, `scrollSprite()`, `debugSprite()`, `startDrawing()`, `stopDrawing()`, `displayText()`, `initMouse()`, `mouseButton()`, `mouseState()`, `mouseX()`, `mouseY()`, `initKeyboard()`, `keyboardPushed()`, `keyboardReleased()`, `initGamepad()`, `keypadPushed()`, `emitterCreate()`, `particleRate()`, `particleTimeToLife()`, `particleSpeedRange()`, `particleSizeRange()`, `particleRotateRange()`, `particleColorsRange()`, `particleGravity()`, `emitterPlay()`, `emitterScroll()`, `emitterRemove()`.

Les méthodes de particules (`emitterCreate()`, `emitterPlay()`…) n'existent sur l'instance que si l'add-on `EasySpriteParticles.js` est chargé.

Plus `ecran.activate()`, qui rend cet écran courant pour les fonctions globales. Les fonctions qui ne concernent qu'un sprite (`anchorSprite()`, `clipSprite()`, `rotateSprite()`…) restent globales, de même que le son et les utilitaires.

Propriétés lisibles de l'instance : `ecran.canvas` (identifiant), `ecran.element` (le canvas HTML), `ecran.context` (son contexte 2D), `ecran.x`, `ecran.y`, `ecran.width`, `ecran.height`, `ecran.inputs` (sprites cliquables de cet écran) et, avec l'add-on particules, `ecran.emitters` (sa map d'émetteurs, par nom).

## Constantes

### Clavier

À passer à `keyboardPushed()` et `keyboardReleased()`.

| Constante | Valeur | Constante | Valeur | Constante | Valeur |
|---|---|---|---|---|---|
| `KEY_BACKSPACE` | 8 | `KEY_TAB` | 9 | `KEY_ENTER` | 13 |
| `KEY_SHIFT` | 16 | `KEY_CTRL` | 17 | `KEY_ALT` | 18 |
| `KEY_PAUSE` | 19 | `KEY_CAPSLOCK` | 20 | `KEY_ESCAPE` | 27 |
| `KEY_SPACE` | 32 | `KEY_PAGEUP` | 33 | `KEY_PAGEDOWN` | 34 |
| `KEY_END` | 35 | `KEY_HOME` | 36 | `KEY_LEFT` | 37 |
| `KEY_UP` | 38 | `KEY_RIGHT` | 39 | `KEY_DOWN` | 40 |
| `KEY_INSERT` | 45 | `KEY_DELETE` | 46 | `KEY_0` | 48 |
| `KEY_1` | 49 | `KEY_2` | 50 | `KEY_3` | 51 |
| `KEY_4` | 52 | `KEY_5` | 53 | `KEY_6` | 54 |
| `KEY_7` | 55 | `KEY_8` | 56 | `KEY_9` | 57 |
| `KEY_A` | 65 | `KEY_B` | 66 | `KEY_C` | 67 |
| `KEY_D` | 68 | `KEY_E` | 69 | `KEY_F` | 70 |
| `KEY_G` | 71 | `KEY_H` | 72 | `KEY_I` | 73 |
| `KEY_J` | 74 | `KEY_K` | 75 | `KEY_L` | 76 |
| `KEY_M` | 77 | `KEY_N` | 78 | `KEY_O` | 79 |
| `KEY_P` | 80 | `KEY_Q` | 81 | `KEY_R` | 82 |
| `KEY_S` | 83 | `KEY_T` | 84 | `KEY_U` | 85 |
| `KEY_V` | 86 | `KEY_W` | 87 | `KEY_X` | 88 |
| `KEY_Y` | 89 | `KEY_Z` | 90 | `KEY_LEFTWINDOW` | 91 |
| `KEY_RIGHTWINDOW` | 92 | `KEY_SELECT` | 93 | `KEY_NUMPAD0` | 96 |
| `KEY_NUMPAD1` | 97 | `KEY_NUMPAD2` | 98 | `KEY_NUMPAD3` | 99 |
| `KEY_NUMPAD4` | 100 | `KEY_NUMPAD5` | 101 | `KEY_NUMPAD6` | 102 |
| `KEY_NUMPAD7` | 103 | `KEY_NUMPAD8` | 104 | `KEY_NUMPAD9` | 105 |
| `KEY_MULTIPLY` | 106 | `KEY_ADD` | 107 | `KEY_SUBTRACT` | 109 |
| `KEY_DECIMALPOINT` | 110 | `KEY_DIVIDE` | 111 | `KEY_F1` | 112 |
| `KEY_F2` | 113 | `KEY_F3` | 114 | `KEY_F4` | 115 |
| `KEY_F5` | 116 | `KEY_F6` | 117 | `KEY_F7` | 118 |
| `KEY_F8` | 119 | `KEY_F9` | 120 | `KEY_F10` | 121 |
| `KEY_F11` | 122 | `KEY_F12` | 123 | `KEY_NUMLOCK` | 144 |

### Manette

À passer à `keypadPushed()`. Attention à l'orthographe exacte de `Keypad_RB`.

| Constante | Valeur | Constante | Valeur | Constante | Valeur |
|---|---|---|---|---|---|
| `KEYPAD_LT` | 6 | `KEYPAD_LB` | 4 | `KEYPAD_RT` | 7 |
| `Keypad_RB` | 5 | `KEYPAD_Y` | 3 | `KEYPAD_X` | 2 |
| `KEYPAD_B` | 1 | `KEYPAD_A` | 0 | `KEYPAD_START` | 9 |
| `KEYPAD_SELECT` | 8 | `KEYPAD_UP` | 12 | `KEYPAD_DOWN` | 13 |
| `KEYPAD_LEFT` | 14 | `KEYPAD_RIGHT` | 15 |  |  |

## Exemples complets

### Deux animations indépendantes sur la même page

```html
<canvas id="ecran1" width="320" height="200"></canvas>
<canvas id="ecran2" width="320" height="200"></canvas>
<script src="EasySprite.js"></script>
<script>
  // Écran 1 : code historique, fonctions globales
  (function () {
    openScreen("ecran1", 0, 0, 320, 200);
    var carre = createSprite(40, 40, "#e74c3c", function () { boucle(); });
    var x = 0, sens = 2;
    function boucle() {
      clearScreen("#1a2530");
      x += sens;
      if (x > screenWidth() - 40 || x < 0) { sens = -sens; }
      displaySprite(carre, x, 80);
      requestAnimationFrame(boucle);
    }
  })();

  // Écran 2 : instance explicite
  (function () {
    var ecran = openScreen("ecran2", 0, 0, 320, 200);
    var carre = ecran.createSprite(40, 40, "#3498db", function () { boucle(); });
    var y = 0, sens = 2;
    function boucle() {
      ecran.clearScreen("#10202e");
      y += sens;
      if (y > ecran.screenHeight() - 40 || y < 0) { sens = -sens; }
      ecran.displaySprite(carre, 140, y);
      requestAnimationFrame(boucle);
    }
  })();
</script>
```

### Animation de feuille de sprites et son

```js
openScreen("game", 0, 0, 800, 600);
initKeyboard();

var musique = loadSound("assets/sound/musique.mp3");
var joueur = loadSprite("assets/image/personnage.png", function () {
  // Feuille de 8 images de 64x64 : marche = images 0 à 7
  addAnimation(joueur, "marche", [0, 1, 2, 3, 4, 5, 6, 7], 64, 64, 90);
  boucle();
});
var x = 100;

function boucle() {
  clearScreen("#101820");

  if (keyboardPushed(KEY_RIGHT)) {
    x += 3;
    flipSprite(joueur, 1);
    playAnimation(joueur, "marche");
  }
  if (keyboardPushed(KEY_LEFT)) {
    x -= 3;
    flipSprite(joueur, -1);
    playAnimation(joueur, "marche");
  }
  if (keyboardReleased(KEY_SPACE)) {
    playSound(musique, true);
  }

  displaySprite(joueur, x, 400);
  requestAnimationFrame(boucle);
}
```

### Sprite cliquable et souris

```js
openScreen("game", 0, 0, 800, 600);
initMouse();

var score = 0;
var cible = createSprite(60, 60, "#2ecc71", function () { boucle(); }, function () {
  score++;
  spritePosition(cible, random(0, 740), random(0, 540));
});
spritePosition(cible, 370, 270);

function boucle() {
  clearScreen("#101820");
  displaySprite(cible, cible.x, cible.y);
  displayText("Score : " + score, 10, 30, "Arial", 24, "#ffffff");
  displayText("Souris : " + mouseX() + ", " + mouseY(), 10, 60, "Arial", 16, "#aaaaaa");
  requestAnimationFrame(boucle);
}
```

### Particules : pluie d'étoiles et feu

Avec l'add-on `EasySpriteParticles.js` chargé après `EasySprite.js`. L'exemple complet est le fichier `13 - Particle System.html` du dépôt.

```js
openScreen("game", 0, 0, 800, 600);
initMouse();

// Pluie d'étoiles : émetteur boîte sur toute la largeur, image PNG transparente
emitterCreate("etoiles", "box", "assets/image/star_particle.png", 800, 6);
particleRate("etoiles", 70);
particleTimeToLife("etoiles", 5200);
particleSpeedRange("etoiles", -20, 30, 20, 80);
particleSizeRange("etoiles", 10, 34);
particleRotateRange("etoiles", 0, 360);
particleColorsRange("etoiles", "rgba(255,255,255,1)", "rgba(255,255,255,0.25)", 4);

// Feu : émetteur point, cercles colorés
emitterCreate("feu", "point");
particleRate("feu", 220);
particleTimeToLife("feu", 1400);
particleSpeedRange("feu", -25, -150, 25, -70);
particleSizeRange("feu", 3, 11);
particleColorsRange("feu", "rgba(255,200,60,0.9)", "rgba(200,30,0,0)", 8);
particleGravity("feu", -60);

function boucle() {
  clearScreen("#0b1020");
  emitterPlay("etoiles", 400, -6);
  emitterPlay("feu", 400, 575);
  requestAnimationFrame(boucle);
}
boucle();
```

## Notes et limites

- `displaySprite(sprite)` sans coordonnées applique la vélocité à chaque appel ; avec des coordonnées, la vélocité n'est pas appliquée.
- `removeSprite()` ne fait que marquer le sprite : c'est votre boucle qui cesse de l'afficher.
- `spriteCollision()`, `keyboardPushed()`, `keyboardReleased()` et `keypadPushed()` renvoient `true` ou `undefined` : testez-les dans un `if`, pas avec `=== false`.
- La zone cliquable d'un sprite est son rectangle d'affichage depuis son coin supérieur gauche, sans tenir compte de l'ancre ni de la rotation.
- `resumeSound()` redémarre le son depuis le début ; pour reprendre après `pauseSound()` à la même position, utilisez `playSound()`.
- Le son repose sur Howler.js, intégré au fichier ; l'objet renvoyé par `loadSound()` est un objet Howl de Howler, dont l'API complète n'est pas documentée ici.
- Les codes de touches sont les `keyCode` historiques du navigateur.
- Add-on particules : chaque écran possède sa propre map d'émetteurs, le même nom peut donc exister sur plusieurs canvas. Un émetteur inconnu fait renvoyer `false` aux fonctions de réglage et d'exécution, sans erreur. Plafond de sécurité : 10 000 particules vivantes par émetteur.

## Licence

EasySprite.js et son add-on EasySpriteParticles.js sont distribués sous licence MIT. EasySprite.js intègre Howler.js (GoldFire Studios), également sous licence MIT.
