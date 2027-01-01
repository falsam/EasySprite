/**
*EasySpriteParticles.js by falsam
*
* Version 	: 1.0.0
*
* Released under The MIT License (MIT)
*
* Create	: 01 Janvier 2027
*
* Add-on systeme de particules pour EasySprite.js (2.1.0 ou plus).
* A charger APRES EasySprite.js, dans une seconde balise script.
*
* Chaque ecran possede sa propre map d'emetteurs (screen.emitters) :
* les cles sont les noms des emetteurs, chaque emetteur contient sa
* liste de particules. Le meme nom peut exister independamment sur
* plusieurs canvas.
*
* Fonctions declaratives :
*   emitterCreate(emitter, type = "box", sprite = "", width, height)
*   particleRate(emitter, rate)
*   particleTimeToLife(emitter, lifeTime)
*   particleSpeedRange(emitter, vxMin, vyMin, vxMax, vyMax)
*   particleSizeRange(emitter, minimum, maximum)
*   particleRotateRange(emitter, minimum, maximum)
*   particleColorsRange(emitter, color1, color2, numberOfcolor)
*   particleGravity(emitter, gravity)
* Fonctions d'execution, dans la boucle :
*   emitterPlay(emitter, x, y)
*   emitterScroll(emitter, x, y)
*   emitterRemove(emitter)
* Les memes fonctions existent en methodes d'instance d'ecran.
*
* Unites : rate en particules par seconde, lifeTime en
* millisecondes, vitesses en pixels par seconde, gravite en
* pixels par seconde carree, taille en pixels, rotation en degres.
*/
(function () {
	"use strict";

	if (!window.openScreen || !window.useScreen) {
		if (window.console && console.error) {
			console.error("EasySpriteParticles : chargez EasySprite.js avant cet add-on.");
		}
		return;
	}
	if (window.emitterCreate) { return; } // add-on deja charge

	// The add-on tracks the current screen itself, by wrapping
	// openScreen(), useScreen(), screen.activate() and
	// requestAnimationFrame() the same way EasySprite does, so the
	// global particle functions act on the screen of the running
	// loop and the same emitter name stays independent per canvas.
	var currentScreen = null;
	var pendingEmitters = {}; // emitters created before any openScreen()

	function currentEmitters() {
		return currentScreen ? currentScreen.emitters : pendingEmitters;
	}

	function loadSpriteOnCurrentScreen(fileName) {
		if (currentScreen) { window.useScreen(currentScreen); }
		return window.loadSprite(fileName);
	}

	function attachToScreen(screen) {
		if (!screen || screen.emitters) { return screen; }
		screen.emitters = {};
		var methods = {
			emitterCreate: emitterCreate,
			particleRate: particleRate,
			particleTimeToLife: particleTimeToLife,
			particleSpeedRange: particleSpeedRange,
			particleSizeRange: particleSizeRange,
			particleRotateRange: particleRotateRange,
			particleColorsRange: particleColorsRange,
			particleGravity: particleGravity,
			emitterPlay: emitterPlay,
			emitterScroll: emitterScroll,
			emitterRemove: emitterRemove
		};
		Object.keys(methods).forEach(function (name) {
			screen[name] = function () {
				var previous = currentScreen;
				currentScreen = screen;
				window.useScreen(screen);
				try {
					return methods[name].apply(null, arguments);
				} finally {
					currentScreen = previous;
					if (previous) { window.useScreen(previous); }
				}
			};
		});
		var activate = screen.activate;
		screen.activate = function () {
			var result = activate.call(screen);
			currentScreen = screen;
			return result;
		};
		return screen;
	}

	var nativeOpenScreen = window.openScreen;
	window.openScreen = function () {
		var screen = nativeOpenScreen.apply(null, arguments);
		var firstScreen = !currentScreen;
		attachToScreen(screen);
		if (firstScreen && Object.keys(pendingEmitters).length > 0 &&
			Object.keys(screen.emitters).length === 0) {
			screen.emitters = pendingEmitters;
			pendingEmitters = {};
		}
		currentScreen = screen;
		return screen;
	};

	var nativeUseScreen = window.useScreen;
	window.useScreen = function (screen) {
		var result = nativeUseScreen(screen);
		if (result) {
			attachToScreen(result);
			currentScreen = result;
		}
		return result;
	};

	var nativeRequestAnimationFrame = window.requestAnimationFrame;
	if (nativeRequestAnimationFrame) {
		window.requestAnimationFrame = function (callback) {
			var screen = currentScreen;
			return nativeRequestAnimationFrame.call(window, function (timestamp) {
				var previous = currentScreen;
				if (screen) { currentScreen = screen; }
				try {
					return callback(timestamp);
				} finally {
					currentScreen = previous;
				}
			});
		};
	}


	var PARTICLE_MAX = 10000;

	function particleRandom(min, max) {
		return min + Math.random() * (max - min);
	}

	// Parse "rgba(r, g, b, a)", "rgb(r, g, b)", "#rgb", "#rrggbb" and
	// "#rrggbbaa" into { r, g, b, a }. Anything else returns null.
	function parseParticleColor(color) {
		if (typeof color !== "string") { return null; }
		var text = color.replace(/\s+/g, "");
		var match = /^rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)$/i.exec(text);
		if (match) {
			return {
				r: +match[1], g: +match[2], b: +match[3],
				a: match[4] === void 0 ? 1 : parseFloat(match[4])
			};
		}
		match = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text);
		if (match) {
			var hex = match[1];
			if (hex.length === 3) {
				hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
			}
			return {
				r: parseInt(hex.substr(0, 2), 16),
				g: parseInt(hex.substr(2, 2), 16),
				b: parseInt(hex.substr(4, 2), 16),
				a: hex.length === 8 ? parseInt(hex.substr(6, 2), 16) / 255 : 1
			};
		}
		return null;
	}

	function getEmitter(emitter) {
		return currentEmitters()[emitter] || null;
	}

	// Particles - Create an emitter on the current screen.
	// type "box" spawns inside a width x height rectangle centered on
	// the play position, type "point" spawns on the position itself.
	// sprite is a sprite object, an image file name, or "" for plain
	// colored circles. Creating an existing name replaces the emitter.
	function emitterCreate(emitter, type, sprite, width, height) {
		if (type === void 0) { type = "box"; }
		if (sprite === void 0) { sprite = ""; }
		if (width === void 0) { width = 0; }
		if (height === void 0) { height = 0; }

		var created = {
			name: emitter,
			type: type === "point" ? "point" : "box",
			sprite: null,
			width: width,
			height: height,
			rate: 60,
			lifeTime: 1000,
			vxMin: 0, vyMin: 0, vxMax: 0, vyMax: 0,
			sizeMin: 4, sizeMax: 4,
			rotateMin: 0, rotateMax: 0,
			colors: [{ r: 255, g: 255, b: 255, a: 1 }],
			gravity: 0,
			particles: [],
			accumulator: 0,
			lastTime: 0
		};

		if (typeof sprite === "string" && sprite !== "") {
			created.sprite = loadSpriteOnCurrentScreen(sprite);
		} else if (sprite && typeof sprite === "object") {
			created.sprite = sprite;
		}

		currentEmitters()[emitter] = created;
		return created;
	}

	// Particles - Emission rate, in particles per second.
	function particleRate(emitter, rate) {
		var target = getEmitter(emitter);
		if (!target) { return false; }
		target.rate = Math.max(0, rate);
		return target;
	}

	// Particles - Life time of each particle, in milliseconds.
	function particleTimeToLife(emitter, lifeTime) {
		var target = getEmitter(emitter);
		if (!target) { return false; }
		target.lifeTime = Math.max(1, lifeTime);
		return target;
	}

	// Particles - Random speed of each particle, in pixels per second.
	function particleSpeedRange(emitter, vxMin, vyMin, vxMax, vyMax) {
		if (vxMax === void 0) { vxMax = vxMin; }
		if (vyMax === void 0) { vyMax = vyMin; }
		var target = getEmitter(emitter);
		if (!target) { return false; }
		target.vxMin = vxMin; target.vyMin = vyMin;
		target.vxMax = vxMax; target.vyMax = vyMax;
		return target;
	}

	// Particles - Random size of each particle, in pixels.
	function particleSizeRange(emitter, minimum, maximum) {
		if (maximum === void 0) { maximum = minimum; }
		var target = getEmitter(emitter);
		if (!target) { return false; }
		target.sizeMin = minimum;
		target.sizeMax = maximum;
		return target;
	}

	// Particles - Random rotation of each particle, in degrees.
	function particleRotateRange(emitter, minimum, maximum) {
		if (maximum === void 0) { maximum = minimum; }
		var target = getEmitter(emitter);
		if (!target) { return false; }
		target.rotateMin = minimum;
		target.rotateMax = maximum;
		return target;
	}

	// Particles - Color sample of an emitter: numberOfcolor colors
	// spread evenly between color1 and color2 (rgba strings). Each
	// particle picks one color from the sample and fades out over
	// its life time.
	function particleColorsRange(emitter, color1, color2, numberOfcolor) {
		if (color2 === void 0) { color2 = color1; }
		if (numberOfcolor === void 0) { numberOfcolor = 1; }
		var target = getEmitter(emitter);
		if (!target) { return false; }

		var start = parseParticleColor(color1);
		var end = parseParticleColor(color2);
		if (!start && !end) { return false; }
		if (!start) { start = end; }
		if (!end) { end = start; }

		var count = Math.max(1, Math.floor(numberOfcolor));
		var colors = [];
		for (var i = 0; i < count; i++) {
			var ratio = count === 1 ? 0 : i / (count - 1);
			colors.push({
				r: Math.round(start.r + (end.r - start.r) * ratio),
				g: Math.round(start.g + (end.g - start.g) * ratio),
				b: Math.round(start.b + (end.b - start.b) * ratio),
				a: start.a + (end.a - start.a) * ratio
			});
		}
		target.colors = colors;
		return target;
	}

	// Particles - Gravity applied to an emitter, in pixels per
	// second squared (positive values pull particles down).
	function particleGravity(emitter, gravity) {
		var target = getEmitter(emitter);
		if (!target) { return false; }
		target.gravity = gravity;
		return target;
	}

	function spawnParticle(target, x, y) {
		if (target.particles.length >= PARTICLE_MAX) { return; }

		var particle = {
			x: x,
			y: y,
			sprite: target.sprite,
			size: particleRandom(target.sizeMin, target.sizeMax),
			lifeTime: target.lifeTime,
			age: 0,
			vx: particleRandom(target.vxMin, target.vxMax),
			vy: particleRandom(target.vyMin, target.vyMax),
			rotation: particleRandom(target.rotateMin, target.rotateMax),
			color: target.colors[Math.floor(Math.random() * target.colors.length)]
		};

		if (target.type === "box") {
			particle.x += particleRandom(-target.width / 2, target.width / 2);
			particle.y += particleRandom(-target.height / 2, target.height / 2);
		}

		target.particles.push(particle);
	}

	function drawParticle(context, particle) {
		var fade = 1 - particle.age / particle.lifeTime;
		if (fade <= 0) { return; }

		context.save();
		context.translate(particle.x, particle.y);
		if (particle.rotation) {
			context.rotate(particle.rotation * Math.PI / 180);
		}

		var sprite = particle.sprite;
		if (sprite && sprite.image && sprite.clip.width > 0 && sprite.clip.height > 0) {
			// Sprite particle: size is its width, height keeps the
			// sprite proportions. The color only drives the fade.
			var height = particle.size * sprite.clip.height / sprite.clip.width;
			context.globalAlpha = particle.color.a * fade;
			context.drawImage(
				sprite.image,
				sprite.clip.x, sprite.clip.y,
				sprite.clip.width, sprite.clip.height,
				-particle.size / 2, -height / 2,
				particle.size, height
			);
		} else if (!sprite) {
			// Plain particle: a filled circle of the given size.
			context.fillStyle = "rgba(" + particle.color.r + "," + particle.color.g +
				"," + particle.color.b + "," + (particle.color.a * fade) + ")";
			context.beginPath();
			context.arc(0, 0, Math.max(0.1, particle.size / 2), 0, Math.PI * 2);
			context.fill();
		}
		// A sprite still loading is skipped until its size is known.

		context.restore();
	}

	// Particles - Emit, update and draw an emitter at position x, y.
	// Call it once per frame, inside the game loop. Returns the
	// number of living particles, or false for an unknown emitter.
	function emitterPlay(emitter, x, y) {
		if (x === void 0) { x = 0; }
		if (y === void 0) { y = 0; }
		var target = getEmitter(emitter);
		if (!target || !currentScreen || !currentScreen.context) { return false; }

		var now = Date.now();
		var dt = target.lastTime ? (now - target.lastTime) / 1000 : 1 / 60;
		target.lastTime = now;
		if (dt > 0.1) { dt = 0.1; }
		if (dt < 0) { dt = 0; }

		target.accumulator += target.rate * dt;
		while (target.accumulator >= 1) {
			target.accumulator -= 1;
			spawnParticle(target, x, y);
		}

		var particles = target.particles;
		for (var i = particles.length - 1; i >= 0; i--) {
			var particle = particles[i];
			particle.age += dt * 1000;
			if (particle.age >= particle.lifeTime) {
				particles[i] = particles[particles.length - 1];
				particles.pop();
				continue;
			}
			particle.vy += target.gravity * dt;
			particle.x += particle.vx * dt;
			particle.y += particle.vy * dt;
			drawParticle(currentScreen.context, particle);
		}

		return particles.length;
	}

	// Particles - Shift every living particle of an emitter by x, y
	// pixels, for example when the camera scrolls.
	function emitterScroll(emitter, x, y) {
		var target = getEmitter(emitter);
		if (!target) { return false; }
		for (var i = 0; i < target.particles.length; i++) {
			target.particles[i].x += x;
			target.particles[i].y += y;
		}
		return target;
	}

	// Particles - Remove an emitter from the current screen map,
	// with all its living particles. Returns true if the emitter
	// existed, false otherwise. The name can be created again later.
	function emitterRemove(emitter) {
		var emitters = currentEmitters();
		if (!emitters[emitter]) { return false; }
		delete emitters[emitter];
		return true;
	}

	// Declare functions
	window.emitterCreate = emitterCreate;
	window.particleRate = particleRate;
	window.particleTimeToLife = particleTimeToLife;
	window.particleSpeedRange = particleSpeedRange;
	window.particleSizeRange = particleSizeRange;
	window.particleRotateRange = particleRotateRange;
	window.particleColorsRange = particleColorsRange;
	window.particleGravity = particleGravity;
	window.emitterPlay = emitterPlay;
	window.emitterScroll = emitterScroll;
	window.emitterRemove = emitterRemove;
})();
