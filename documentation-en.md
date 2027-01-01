# EasySprite.js — Documentation

**Version 2.1.0** · by falsam · MIT licence · [Version française](documentation-fr.md)

EasySprite.js is a lightweight JavaScript framework for creating 2D games and animations in an HTML5 canvas: screens, sprites, sprite-sheet animations, text, sound, keyboard, mouse, touch and gamepad. It needs no installation and no build step: a single file, loaded with a `<script>` tag.

Since version 2.1.0, **several independent screens can live on the same page** — for example several animations in a blog feed — each with its own canvas, sprites and loop, without interfering with each other.

A separate add-on, `EasySpriteParticles.js` (version 1.0.0), adds a **particle system**: load it after `EasySprite.js` to get `emitterCreate()`, `particleRate()`, `emitterPlay()` and their companions, documented at the end of the function reference.

## Installation

Copy `EasySprite.js` next to your page and load it before your code:

```html
<canvas id="game" width="800" height="600"></canvas>
<script src="EasySprite.js"></script>
<script>
  // your code here
</script>
```

The canvas can also be created by `openScreen()` if it does not exist in the page.

## Quick start

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>My game</title>
<script src="EasySprite.js"></script>
</head>
<body>
<canvas id="game" width="800" height="600"></canvas>
<script>
  openScreen("game", 0, 0, 800, 600);
  initKeyboard();

  var player = loadSprite("assets/image/player.png", function () {
    loop();   // start once the image has loaded
  });
  var x = 380, y = 280;

  function loop() {
    clearScreen("#101820");

    if (keyboardPushed(KEY_LEFT))  { x -= 4; }
    if (keyboardPushed(KEY_RIGHT)) { x += 4; }
    if (keyboardPushed(KEY_UP))    { y -= 4; }
    if (keyboardPushed(KEY_DOWN))  { y += 4; }

    displaySprite(player, x, y);
    displayText("Arrow keys move the player", 10, 30, "Arial", 18, "#ffffff");

    requestAnimationFrame(loop);
  }
</script>
</body>
</html>
```

## Concepts

### Current screen and multiple screens

Each `openScreen(id, …)` creates (or reuses) an independent **screen instance** bound to that canvas, and makes it the **current** screen. Global functions (`clearScreen()`, `displayText()`, `screenWidth()`, `mouseX()`…) act on the current screen.

Three mechanisms make code written for a single screen keep working, unchanged, when several screens share a page:

- a **sprite belongs to the screen where it was created** and is always drawn there, whatever the current screen is;
- the **`onReady`** callback runs in the context of the sprite's screen, even if another screen was opened in the meantime;
- a **loop that re-registers itself with `requestAnimationFrame(loop)`** gets its screen back on every frame: its global calls target the right canvas.

You can also work explicitly with instances, which is recommended for new multi-screen code:

```js
var screen1 = openScreen("canvas1", 0, 0, 320, 200);
var screen2 = openScreen("canvas2", 0, 0, 320, 200);

screen1.clearScreen("#1a2530");
screen2.clearScreen("#10202e");
```

`useScreen(id)` or `screen.activate()` makes a screen current for the global functions. Keyboard and gamepad are shared by all screens; mouse, clickable sprites and the FPS counter are per screen.

Known limit: a loop driven by `setInterval` instead of `requestAnimationFrame` does not automatically get its screen back for global functions (`clearScreen()`, `displayText()`…). Sprites are still always drawn on their own screen. In that case, use the instance methods or `useScreen()`.

### Asynchronous loading

`loadSprite()` and `createSprite()` return the sprite immediately, but its image loads asynchronously: `sprite.width` and `sprite.height` are 0 until the `onReady` callback. Start your loop from `onReady`, or count ready sprites before starting.

### Coordinates and anchor

The origin (0, 0) is the canvas's top-left corner, `x` grows to the right and `y` downwards, in pixels of the canvas's internal resolution. A sprite's position refers to its **anchor point**: its top-left corner by default, `anchorSprite(sprite, 0.5, 0.5)` for its centre.

### Conventions

Identifiers use **camelCase**. In the signatures below, parameters in brackets `[…]` are optional. Colours are CSS colours (`"red"`, `"#e74c3c"`, `"rgba(255, 255, 255, 1)"`…).

## Function reference


### Screen


#### `openScreen(id, x, y, width, height)`

Opens the screen bound to the canvas whose id is `id` and makes it the current screen. If the canvas exists in the page, it is resized to `width` × `height` (a value of `0` keeps the canvas's current dimension). If it does not exist, it is created, absolutely positioned and appended to the page body. Returns the screen instance (see “Screen instance”). Reopening the same `id` reuses the same instance. Note: in version 2.1.0, for a canvas created by code, `x` is applied to `style.top` and `y` to `style.left`.

```js
var ecran = openScreen("game", 0, 0, 800, 600);
```


#### `useScreen(screenOrId)`

Makes an already opened screen the current screen, given either its instance or its canvas id. Global functions then act on that screen. Returns the current screen.

```js
useScreen("game");
```


#### `clearScreen(color)`

Clears the whole current screen by filling it with `color` (any CSS colour: name, hexadecimal, `rgb()`, `rgba()`…). Call it at the start of each frame, before redrawing the scene.

```js
clearScreen("#101820");
```


#### `screenWidth()`

Returns the width, in pixels, of the current screen.

```js
var largeur = screenWidth();
```


#### `screenHeight()`

Returns the height, in pixels, of the current screen.

```js
var hauteur = screenHeight();
```


#### `centerScreen()`

Horizontally centres the current screen's canvas inside its container (`display: block` and automatic margins).

```js
centerScreen();
```


#### `resizeScreen([center])`

Resizes the canvas display to fill the window while keeping its aspect ratio. If `center` is `true`, the canvas is also centred. A window resize listener is installed once per screen: the display then automatically follows the window size. The canvas's internal resolution does not change.

```js
resizeScreen(true);
```


#### `FPS()`

Call it every frame: returns the frames per second measured over the last elapsed second, for the current screen.

```js
displayText("FPS : " + FPS(), 10, 25);
```


#### `debugScreen([x], [y])`

Draws in red, at coordinates `x`, `y` (20, 40 by default), the position and size of the current screen. Debugging aid.

```js
debugScreen();
```


### Sprites: creation


#### `createSprite(width, height, color, [onReady], [onClick])`

Creates a solid rectangular sprite, `width` × `height` pixels, filled with `color`. The sprite belongs to the screen that is current at call time. `onReady(sprite)` is called when the sprite is ready (asynchronous loading: its size is only known then). `onClick(sprite)` is called when the sprite is clicked, provided `initMouse()` was called on its screen and the cursor is not hidden. Returns the sprite.

```js
var carre = createSprite(40, 40, "#e74c3c", function () { boucle(); });
```


#### `loadSprite(fileName, [onReady], [onClick])`

Loads the image `fileName` (relative path, URL or data URL) as a sprite, bound to the current screen. `onReady(sprite)` is called once the image is loaded and its size is known: start your game loop from that callback, or wait until it has fired for all your sprites. `onClick(sprite)`: see `createSprite()`. If loading fails, an alert names the file. Returns the sprite immediately, before loading completes.

```js
var logo = loadSprite("assets/image/logo.png", function () { boucle(); });
```


#### `copySprite(sprite)`

Returns an independent copy of the sprite: position, clip, scale, rotation, animations… can then evolve separately. The copy belongs to the same screen and shares the same image.

```js
var copie = copySprite(logo);
```


#### `isSprite(sprite)`

Returns `true` if the value passed is an object (a sprite), `false` otherwise.

```js
if (isSprite(logo)) { /* … */ }
```


#### `removeSprite(sprite)`

Marks the sprite as removed: it no longer takes part in collisions. This function does not erase it from the screen: simply stop displaying it in your loop (the screen is cleared every frame anyway). Displaying the sprite again cancels the removal.

```js
removeSprite(ennemi);
```


#### `spriteWidth(sprite)`

Returns the sprite's original width, in pixels (0 until the image has loaded).

```js
var w = spriteWidth(logo);
```


#### `spriteHeight(sprite)`

Returns the sprite's original height, in pixels (0 until the image has loaded).

```js
var h = spriteHeight(logo);
```


### Sprites: transform and display


#### `displaySprite(sprite, [x], [y], [width], [height])`

Displays the sprite on the screen where it was created, at coordinates `x`, `y`. Without `x`/`y`, the sprite moves by its velocity on every call and is displayed at its new position. `width`/`height`, when given, set its display size. The sprite's anchor, rotation, flip, opacity and clip are applied.

```js
displaySprite(logo, 300, 200);
displaySprite(fond, 0, 0, screenWidth(), screenHeight());
```


#### `spritePosition(sprite, x, [y])`

Moves the sprite to coordinates `x`, `y` (`y` defaults to 0).

```js
spritePosition(joueur, 100, 250);
```


#### `spriteVelocity(sprite, x, [y])`

Sets the sprite's velocity, in pixels per frame (`y` defaults to 0). It applies when `displaySprite()` is called without coordinates.

```js
spriteVelocity(balle, 3, 2);
// dans la boucle : displaySprite(balle);
```


#### `anchorSprite(sprite, x, y)`

Sets the sprite's anchor point, as fractions of its size: `0, 0` = top-left corner (default), `0.5, 0.5` = centre, `1, 1` = bottom-right corner. The sprite's position refers to this point, and rotation happens around it.

```js
anchorSprite(logo, 0.5, 0.5);
```


#### `scaleSprite(sprite, width, height)`

Sets the sprite's display size to `width` × `height` pixels, independently of its original size.

```js
scaleSprite(logo, 200, 100);
```


#### `clipSprite(sprite, x, y, width, height)`

Shows only a rectangular portion of the sprite's image: the rectangle at `x`, `y` with size `width` × `height` in the source image. The display size becomes the clip size. This is the basis of sprite sheets.

```js
clipSprite(personnage, 0, 0, 64, 64);
```


#### `rotateSprite(sprite, angle, [loop])`

Sets the sprite's rotation, in degrees. Without `loop` (or `loop` false): absolute rotation, the sprite is displayed at that angle. With `loop = true`: relative rotation, `angle` degrees are added on every display — handy for continuous spinning.

```js
rotateSprite(logo, 45);        // angle fixe
rotateSprite(logo, 1, true);   // +1 degré par frame
```


#### `flipSprite(sprite, flipH, [flipV])`

Flips the sprite: `flipH = -1` for a horizontal mirror, `flipV = -1` for a vertical mirror (`1` = no flip, the default for `flipV`). Flipping happens around the anchor point.

```js
flipSprite(personnage, -1);  // regarde vers la gauche
```


#### `opacitySprite(sprite, opacity)`

Sets the sprite's opacity, from `0.0` (transparent) to `1.0` (opaque, default).

```js
opacitySprite(logo, 0.5);
```


#### `scrollSprite(sprite, x, y, stepX, stepY, [width], [height])`

Displays the sprite scrolling at position `x`, `y`, advancing by `stepX`, `stepY` pixels on every call. The sprite is tiled horizontally (two copies side by side) for a seamless scrolling background; `width`/`height` give the tile size (the sprite's display size by default).

```js
scrollSprite(fond, 0, 0, 2, 0, screenWidth(), screenHeight());
```


#### `spriteCollision(sprite1, sprite2)`

Returns `true` if the two sprites' rectangles overlap (taking their clip and anchor into account), `undefined` otherwise. A sprite removed with `removeSprite()` no longer collides.

```js
if (spriteCollision(balle, raquette)) { /* rebond */ }
```


### Drawing directly on a sprite


#### `startDrawing(sprite)`

Starts drawing directly on the sprite: returns a canvas 2D context, a copy of the sprite's image, to draw on with the native Canvas API (`fillRect`, `arc`, `fillText`…). Finish with `stopDrawing()`.

```js
var ctx = startDrawing(logo);
ctx.fillStyle = "red";
ctx.fillRect(0, 0, 20, 20);
stopDrawing();
```


#### `stopDrawing([sprite])`

Finishes the drawing started with `startDrawing()`: the drawing becomes the sprite's new image. Without an argument, it applies to the last sprite drawn on.

```js
stopDrawing();
```


### Animation


#### `addAnimation(sprite, name, frames, frameWidth, frameHeight, frameRate)`

Adds an animation named `name` to a sprite-sheet sprite. `frames` is the array of frame indices to play in sequence, numbered left to right then top to bottom in the sheet. `frameWidth`/`frameHeight` give one frame's size, `frameRate` its display duration in milliseconds. The sprite's clip and display size are set to one frame's size.

```js
addAnimation(piece, "tourne", [0, 1, 2, 3, 4, 5, 6, 7, 8], 100, 100, 50);
```


#### `playAnimation(sprite, name)`

Advances the sprite's `name` animation according to elapsed time. Call it every frame, before `displaySprite()`. The animation loops over its frame array.

```js
playAnimation(joueur, "marche");
displaySprite(joueur, x, y);
```


#### `animationActive(sprite, name)`

Returns `true` while the `name` animation is playing, `false` when it has just looped back to its first frame. The animation must exist (see `addAnimation()`).

```js
if (!animationActive(joueur, "saut")) { /* saut terminé */ }
```


### Text and debugging


#### `displayText(text, x, y, [font], [size], [color])`

Displays `text` on the current screen at coordinates `x`, `y` (the text baseline). Defaults: font `Arial`, size `20`, colour `red`.

```js
displayText("Score : 1200", 10, 30, "Arial", 24, "#ffffff");
```


#### `debugSprite(sprite, [x], [y])`

Draws in red, at coordinates `x`, `y` (20, 40 by default), the sprite's information: position, size, scale, clip, rotation and current animation. The text is drawn on the sprite's screen. Debugging aid.

```js
debugSprite(joueur);
```


### Sound


#### `loadSound(fileName)`

Loads a sound (mp3, wav, ogg… depending on the browser) and returns the sound object to pass to the other sound functions. The audio engine is Howler.js, embedded in the file. Note: browsers generally require a user gesture (click, key press) before playing sound.

```js
var son = loadSound("assets/sound/yeah.mp3");
```


#### `playSound(sound, [loop])`

Plays the sound. With `loop = true`, it repeats in a loop.

```js
playSound(son);
playSound(musique, true);
```


#### `pauseSound(sound)`

Pauses the sound at its current position.

```js
pauseSound(musique);
```


#### `resumeSound(sound)`

Restarts the sound from the beginning (stop then play).

```js
resumeSound(musique);
```


#### `soundVolume(sound, [volume])`

Sets the sound's volume, from `0.0` (muted) to `1.0` (maximum, the default).

```js
soundVolume(musique, 0.8);
```


#### `fadeSound(sound, fromVolume, toVolume, time)`

Fades the sound's volume from `fromVolume` to `toVolume` over `time` milliseconds (fade in or out).

```js
fadeSound(musique, 1, 0, 2000);  // fondu sortant en 2 s
```


#### `soundLength(sound)`

Returns the sound's duration, in seconds.

```js
var duree = soundLength(musique);
```


#### `soundPosition(sound, [position])`

Without `position`: returns the current playback position, in seconds (0 if the sound is not playing). With `position`: moves playback to that position, in seconds, while the sound is playing.

```js
var pos = soundPosition(musique);
soundPosition(musique, 30);
```


### Keyboard


#### `initKeyboard()`

Initialises the keyboard. Call it once, after `openScreen()`. The keyboard is shared by every screen on the page, and the listeners are installed only once, even if several screens call this function.

```js
initKeyboard();
```


#### `keyboardPushed(key)`

Returns `true` if the `key` key is currently held down, `undefined` otherwise. `key` is a `KEY_…` constant (see “Constants”) or a numeric key code. Test it every frame in your loop.

```js
if (keyboardPushed(KEY_LEFT))  { x -= 4; }
if (keyboardPushed(KEY_RIGHT)) { x += 4; }
```


#### `keyboardReleased(key)`

Returns `true` exactly once when the `key` key has just been released (the event is consumed), `undefined` otherwise. Handy for one action per press, such as jumping or firing.

```js
if (keyboardReleased(KEY_SPACE)) { sauter(); }
```


### Mouse and touch


#### `initMouse([hide])`

Initialises the mouse (and touch) on the current screen. Call it after `openScreen()`, once per screen. With `hide = true`, the cursor is hidden over this canvas — sprite clicks (`onClick`) are then disabled. Each screen tracks its own mouse.

```js
initMouse();
initMouse(true);  // curseur masqué
```


#### `mouseX()`

Returns the mouse's horizontal position on the current screen, in pixels in the canvas's internal resolution (even if the canvas is displayed at another size). It is `-1` while the mouse is outside the canvas.

```js
var mx = mouseX();
```


#### `mouseY()`

Returns the mouse's vertical position on the current screen, in pixels in the canvas's internal resolution. It is `-1` while the mouse is outside the canvas.

```js
var my = mouseY();
```


#### `mouseButton()`

Returns `true` if a click has just happened on the current screen. The click is consumed: the next call returns a falsy value until the next click.

```js
if (mouseButton()) { tirer(); }
```


#### `mouseState()`

Returns `true` while a mouse button (or a finger, on touch screens) is held down on the current screen.

```js
if (mouseState()) { displaySprite(joueur, mouseX(), mouseY()); }
```


### Gamepad


#### `initGamepad()`

Initialises the gamepad (first detected gamepad, Xbox-style layout). Call it once. The gamepad is shared by every screen on the page.

```js
initGamepad();
```


#### `keypadPushed(button)`

Returns `true` exactly once when the gamepad `button` has just been pressed (the event is consumed), `undefined` otherwise. `button` is a `KEYPAD_…` constant (see “Constants”; note that the RB button is spelled `Keypad_RB`).

```js
if (keypadPushed(KEYPAD_A)) { sauter(); }
```


### Window and utilities


#### `windowWidth()`

Returns the browser window's width, in pixels.

```js
var w = windowWidth();
```


#### `windowHeight()`

Returns the browser window's height, in pixels.

```js
var h = windowHeight();
```


#### `random(min, max)`

Returns a random integer between `min` and `max`, both included.

```js
var de = random(1, 6);
```


#### `randomFloat(min, max)`

Returns a random floating-point number between `min` included and `max` excluded.

```js
var vitesse = randomFloat(0.5, 2.5);
```


#### `rPad(value, width, [char])`

Pads `value` on the right with the `char` character (`0` by default) until it reaches `width` characters. Returns the resulting string. Handy for displaying an aligned score.

```js
displayText(rPad(score, 6), 10, 30);  // "1200" -> "120000"
```


### Particle add-on (EasySpriteParticles.js)


#### `emitterCreate(emitter, [type], [sprite], [width], [height])`

Creates a particle emitter named `emitter` on the current screen, in its emitter map. `type` defaults to `"box"`: particles spawn at random inside a `width` × `height` pixel rectangle centred on the play position; with `"point"`, they spawn exactly at that position. `sprite` is a sprite object, an image file name (transparent PNG recommended), or `""` for coloured circles. Creating an existing name replaces the emitter. Returns the emitter. This function and the following ones belong to the `EasySpriteParticles.js` add-on, loaded after `EasySprite.js`.

```js
emitterCreate("feu", "point");
emitterCreate("neige", "box", "", 800, 6);
emitterCreate("etoiles", "box", "assets/image/star_particle.png", 800, 6);
```


#### `particleRate(emitter, rate)`

Sets the emitter's emission rate, in particles per second. `0` stops new particles from spawning without killing the living ones.

```js
particleRate("feu", 220);
```


#### `particleTimeToLife(emitter, lifeTime)`

Sets each particle's life time, in milliseconds. At the end of its life, the particle is removed from the list; the emitter creates new ones according to its emission rate.

```js
particleTimeToLife("feu", 1400);
```


#### `particleSpeedRange(emitter, vxMin, vyMin, [vxMax], [vyMax])`

Each particle gets a random velocity between `vxMin` and `vxMax` horizontally and between `vyMin` and `vyMax` vertically, in pixels per second. Without `vxMax`/`vyMax`, the velocity is fixed. Negative velocities go left and up.

```js
particleSpeedRange("feu", -25, -150, 25, -70);
```


#### `particleSizeRange(emitter, minimum, [maximum])`

Each particle gets a random size between `minimum` and `maximum` pixels (`maximum` defaults to `minimum`). For a circle, this is its diameter; for a sprite, its width, with the height keeping the image's proportions.

```js
particleSizeRange("feu", 3, 11);
```


#### `particleRotateRange(emitter, minimum, [maximum])`

Each particle gets a random rotation between `minimum` and `maximum` degrees (`maximum` defaults to `minimum`). Mostly visible with sprite particles.

```js
particleRotateRange("etoiles", 0, 360);
```


#### `particleColorsRange(emitter, color1, [color2], [numberOfcolor])`

Builds the emitter's colour sample: `numberOfcolor` colours (1 by default) spread evenly between `color1` and `color2` (`color1` by default), in `rgba()` format. Each particle picks one colour from the sample and fades out over its life. For a sprite particle, only the alpha channel matters: the image keeps its colours and its transparent pixels stay invisible.

```js
particleColorsRange("feu", "rgba(255,200,60,0.9)", "rgba(200,30,0,0)", 8);
```


#### `particleGravity(emitter, gravity)`

Applies gravity to the emitter, in pixels per second squared. Positive values pull particles down; negative values accelerate them up, like flames.

```js
particleGravity("fontaine", 520);
```


#### `emitterPlay(emitter, [x], [y])`

Call it every frame, inside the loop: spawns new particles at position `x`, `y` (0, 0 by default), updates the living particles (age, gravity, movement) and draws them on the current screen. Returns the number of living particles, or `false` if the emitter is unknown. The system is frame-rate independent: rate, life times and velocities are in seconds and milliseconds.

```js
emitterPlay("feu", 400, 560);
```


#### `emitterScroll(emitter, x, y)`

Shifts all the emitter's living particles by `x`, `y` pixels, for example when the camera scrolls. Returns the emitter, or `false` if it is unknown.

```js
emitterScroll("neige", -2, 0);
```


#### `emitterRemove(emitter)`

Removes the emitter from the current screen's map, together with its living particles. Returns `true` if the emitter existed, `false` otherwise. The name can be created again later. For a smooth stop, first set `particleRate(emitter, 0)` and remove the emitter once `emitterPlay()` returns 0.

```js
emitterRemove("explosion");
```


## Sprite properties

Besides the functions, a sprite exposes these properties, readable and mostly writable directly:

| Property | Description |
|---|---|
| `sprite.x / sprite.y` | Sprite position (anchor point). |
| `sprite.z` | Depth, free for your own use (not used by display). |
| `sprite.width / sprite.height` | Original image size, in pixels. |
| `sprite.scale.width / sprite.scale.height` | Display size, in pixels. |
| `sprite.anchor.x / sprite.anchor.y` | Anchor point, as fractions of the size (0 to 1). |
| `sprite.clip.x / sprite.clip.y` | Corner of the displayed image portion. |
| `sprite.clip.width / sprite.clip.height` | Size of the displayed image portion. |
| `sprite.rotate.angle` | Requested rotation angle, in degrees. |
| `sprite.rotate.vAngle` | Current effective rotation angle, in degrees. |
| `sprite.rotate.relatif` | `true` if rotation is relative (see `rotateSprite()`). |
| `sprite.flip.h / sprite.flip.v` | Horizontal / vertical flip (1 or -1). |
| `sprite.opacity` | Opacity (0.0 to 1.0). |
| `sprite.velocity.x / sprite.velocity.y` | Velocity, in pixels per frame. |
| `sprite.scroll.x / sprite.scroll.y` | Scrolling (see `scrollSprite()`). |
| `sprite.animations` | Animations added by `addAnimation()`, by name. |
| `sprite.currentAnimation` | Name of the last animation played. |
| `sprite.image` | The sprite's HTML image. |
| `sprite.screen` | Instance of the screen the sprite belongs to. |
| `sprite.load` | `true` once the image is loaded and its size known. |
| `sprite.remove` | `true` if the sprite is removed (see `removeSprite()`). |
| `sprite.data / sprite.n` | Free fields for your own data. |

## Screen instance

`openScreen()` returns the screen instance. It carries, as methods bound to that screen, the functions that depend on a screen:

`FPS()`, `clearScreen()`, `screenWidth()`, `screenHeight()`, `centerScreen()`, `resizeScreen()`, `debugScreen()`, `createSprite()`, `loadSprite()`, `displaySprite()`, `scrollSprite()`, `debugSprite()`, `startDrawing()`, `stopDrawing()`, `displayText()`, `initMouse()`, `mouseButton()`, `mouseState()`, `mouseX()`, `mouseY()`, `initKeyboard()`, `keyboardPushed()`, `keyboardReleased()`, `initGamepad()`, `keypadPushed()`, `emitterCreate()`, `particleRate()`, `particleTimeToLife()`, `particleSpeedRange()`, `particleSizeRange()`, `particleRotateRange()`, `particleColorsRange()`, `particleGravity()`, `emitterPlay()`, `emitterScroll()`, `emitterRemove()`.

The particle methods (`emitterCreate()`, `emitterPlay()`…) only exist on the instance when the `EasySpriteParticles.js` add-on is loaded.

Plus `screen.activate()`, which makes that screen current for the global functions. Functions that only concern a sprite (`anchorSprite()`, `clipSprite()`, `rotateSprite()`…) remain global, as do sound and utilities.

Readable instance properties: `screen.canvas` (id), `screen.element` (the HTML canvas), `screen.context` (its 2D context), `screen.x`, `screen.y`, `screen.width`, `screen.height`, `screen.inputs` (this screen's clickable sprites) and, with the particle add-on, `screen.emitters` (its emitter map, by name).

## Constants

### Keyboard

Pass them to `keyboardPushed()` and `keyboardReleased()`.

| Constant | Value | Constante | Valeur | Constant | Value |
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

### Gamepad

Pass them to `keypadPushed()`. Note the exact spelling of `Keypad_RB`.

| Constant | Value | Constante | Valeur | Constant | Value |
|---|---|---|---|---|---|
| `KEYPAD_LT` | 6 | `KEYPAD_LB` | 4 | `KEYPAD_RT` | 7 |
| `Keypad_RB` | 5 | `KEYPAD_Y` | 3 | `KEYPAD_X` | 2 |
| `KEYPAD_B` | 1 | `KEYPAD_A` | 0 | `KEYPAD_START` | 9 |
| `KEYPAD_SELECT` | 8 | `KEYPAD_UP` | 12 | `KEYPAD_DOWN` | 13 |
| `KEYPAD_LEFT` | 14 | `KEYPAD_RIGHT` | 15 |  |  |

## Complete examples

### Two independent animations on the same page

```html
<canvas id="screen1" width="320" height="200"></canvas>
<canvas id="screen2" width="320" height="200"></canvas>
<script src="EasySprite.js"></script>
<script>
  // Screen 1: historical code, global functions
  (function () {
    openScreen("screen1", 0, 0, 320, 200);
    var square = createSprite(40, 40, "#e74c3c", function () { loop(); });
    var x = 0, dir = 2;
    function loop() {
      clearScreen("#1a2530");
      x += dir;
      if (x > screenWidth() - 40 || x < 0) { dir = -dir; }
      displaySprite(square, x, 80);
      requestAnimationFrame(loop);
    }
  })();

  // Screen 2: explicit instance
  (function () {
    var screen = openScreen("screen2", 0, 0, 320, 200);
    var square = screen.createSprite(40, 40, "#3498db", function () { loop(); });
    var y = 0, dir = 2;
    function loop() {
      screen.clearScreen("#10202e");
      y += dir;
      if (y > screen.screenHeight() - 40 || y < 0) { dir = -dir; }
      screen.displaySprite(square, 140, y);
      requestAnimationFrame(loop);
    }
  })();
</script>
```

### Sprite-sheet animation and sound

```js
openScreen("game", 0, 0, 800, 600);
initKeyboard();

var music = loadSound("assets/sound/music.mp3");
var player = loadSprite("assets/image/character.png", function () {
  // Sheet of 8 frames, 64x64 each: walk = frames 0 to 7
  addAnimation(player, "walk", [0, 1, 2, 3, 4, 5, 6, 7], 64, 64, 90);
  loop();
});
var x = 100;

function loop() {
  clearScreen("#101820");

  if (keyboardPushed(KEY_RIGHT)) {
    x += 3;
    flipSprite(player, 1);
    playAnimation(player, "walk");
  }
  if (keyboardPushed(KEY_LEFT)) {
    x -= 3;
    flipSprite(player, -1);
    playAnimation(player, "walk");
  }
  if (keyboardReleased(KEY_SPACE)) {
    playSound(music, true);
  }

  displaySprite(player, x, 400);
  requestAnimationFrame(loop);
}
```

### Clickable sprite and mouse

```js
openScreen("game", 0, 0, 800, 600);
initMouse();

var score = 0;
var target = createSprite(60, 60, "#2ecc71", function () { loop(); }, function () {
  score++;
  spritePosition(target, random(0, 740), random(0, 540));
});
spritePosition(target, 370, 270);

function loop() {
  clearScreen("#101820");
  displaySprite(target, target.x, target.y);
  displayText("Score: " + score, 10, 30, "Arial", 24, "#ffffff");
  displayText("Mouse: " + mouseX() + ", " + mouseY(), 10, 60, "Arial", 16, "#aaaaaa");
  requestAnimationFrame(loop);
}
```

### Particles: star rain and fire

With the `EasySpriteParticles.js` add-on loaded after `EasySprite.js`. The complete example is the repository's `13 - Particle System.html` file.

```js
openScreen("game", 0, 0, 800, 600);
initMouse();

// Star rain: box emitter across the whole width, transparent PNG image
emitterCreate("stars", "box", "assets/image/star_particle.png", 800, 6);
particleRate("stars", 70);
particleTimeToLife("stars", 5200);
particleSpeedRange("stars", -20, 30, 20, 80);
particleSizeRange("stars", 10, 34);
particleRotateRange("stars", 0, 360);
particleColorsRange("stars", "rgba(255,255,255,1)", "rgba(255,255,255,0.25)", 4);

// Fire: point emitter, coloured circles
emitterCreate("fire", "point");
particleRate("fire", 220);
particleTimeToLife("fire", 1400);
particleSpeedRange("fire", -25, -150, 25, -70);
particleSizeRange("fire", 3, 11);
particleColorsRange("fire", "rgba(255,200,60,0.9)", "rgba(200,30,0,0)", 8);
particleGravity("fire", -60);

function loop() {
  clearScreen("#0b1020");
  emitterPlay("stars", 400, -6);
  emitterPlay("fire", 400, 575);
  requestAnimationFrame(loop);
}
loop();
```

## Notes and limits

- `displaySprite(sprite)` without coordinates applies the velocity on every call; with coordinates, velocity is not applied.
- `removeSprite()` only marks the sprite: your loop is what stops displaying it.
- `spriteCollision()`, `keyboardPushed()`, `keyboardReleased()` and `keypadPushed()` return `true` or `undefined`: test them in an `if`, not with `=== false`.
- A sprite's clickable area is its display rectangle from its top-left corner, ignoring anchor and rotation.
- `resumeSound()` restarts the sound from the beginning; to resume after `pauseSound()` at the same position, use `playSound()`.
- Sound is powered by Howler.js, embedded in the file; the object returned by `loadSound()` is a Howler Howl object, whose full API is not documented here.
- Key codes are the browser's historical `keyCode` values.
- Particle add-on: each screen owns its emitter map, so the same name can exist on several canvases. An unknown emitter makes the setting and execution functions return `false`, without an error. Safety cap: 10,000 living particles per emitter.

## Licence

EasySprite.js and its EasySpriteParticles.js add-on are distributed under the MIT licence. EasySprite.js embeds Howler.js (GoldFire Studios), also under the MIT licence.
