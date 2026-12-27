// Page behaviour on top of the theme's main.js: intro screen, theme switch,
// top bar state, scroll progress, back-to-top, mobile contact bar, typing line,
// count-up stats, heading and group reveals, the experience timeline line,
// "Show more", the hero photo slideshow, the hero service diagram, the
// coffee cups, card tilt, cursor ring and magnetic buttons.
(function () {
	'use strict';

	var html = document.documentElement;
	var body = document.body;
	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	var hasIO = 'IntersectionObserver' in window;
	var NAV_OFFSET = 64;

	// ---------- Intro screen (first visit in a session) ----------
	var preloader = document.querySelector('.preloader');
	if (html.classList.contains('show-preloader')) {
		var introDone = false;
		var endIntro = function () {
			if (introDone) { return; }
			introDone = true;
			html.classList.remove('is-loading');
			if (preloader) {
				preloader.classList.add('is-done');
				setTimeout(function () {
					if (preloader.parentNode) { preloader.parentNode.removeChild(preloader); }
				}, 700);
			}
		};
		window.addEventListener('load', function () {
			setTimeout(endIntro, Math.max(0, 950 - performance.now()));
		});
		// On a slow connection, never hold the page back for long
		setTimeout(endIntro, 2600);
	} else if (preloader && preloader.parentNode) {
		preloader.parentNode.removeChild(preloader);
	}

	// ---------- Theme switch ----------
	var themeBtn = document.querySelector('.theme-toggle');
	function isDark() { return html.getAttribute('data-theme') === 'dark'; }
	function syncThemeButton() {
		if (!themeBtn) { return; }
		themeBtn.setAttribute('aria-pressed', isDark() ? 'true' : 'false');
		themeBtn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
	}
	function setTheme(theme) {
		if (theme === 'dark') {
			html.setAttribute('data-theme', 'dark');
		} else {
			html.removeAttribute('data-theme');
		}
		try { localStorage.setItem('theme', theme); } catch (e) {}
		syncThemeButton();
	}
	syncThemeButton();
	if (themeBtn) {
		themeBtn.addEventListener('click', function () {
			var next = isDark() ? 'light' : 'dark';
			if (document.startViewTransition && !reduceMotion) {
				// New theme grows out of the button as a circle
				var r = themeBtn.getBoundingClientRect();
				var x = r.left + r.width / 2;
				var y = r.top + r.height / 2;
				var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
				var transition = document.startViewTransition(function () { setTheme(next); });
				transition.ready.then(function () {
					html.animate(
						{ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
						{ duration: 650, easing: 'cubic-bezier(.7, 0, .3, 1)', pseudoElement: '::view-transition-new(root)' }
					);
				}).catch(function () {});
			} else {
				html.classList.add('theme-anim');
				setTheme(next);
				setTimeout(function () { html.classList.remove('theme-anim'); }, 450);
			}
		});
	}

	// ---------- Scroll-driven pieces ----------
	var progress = document.querySelector('.scroll-progress');
	var toTop = document.querySelector('.back-to-top');
	var mobileBar = document.querySelector('.mobile-cta');
	var timeline = document.querySelector('.timeline-centered');
	var tlEntries = timeline ? timeline.querySelectorAll('.timeline-entry') : [];

	if (timeline) {
		if (reduceMotion) {
			timeline.style.setProperty('--p', '1');
		} else {
			timeline.classList.add('js-tl');
		}
	}

	// The timeline line fills up to a mark 62% down the screen, and each
	// icon lights up once the line reaches it.
	function updateTimeline() {
		if (!timeline || reduceMotion) { return; }
		var mark = window.innerHeight * 0.62;
		var r = timeline.getBoundingClientRect();
		var p = (mark - (r.top + 20)) / Math.max(1, r.height - 40);
		timeline.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
		for (var i = 0; i < tlEntries.length; i++) {
			var icon = tlEntries[i].querySelector('.timeline-icon');
			if (!icon) { continue; }
			var ir = icon.getBoundingClientRect();
			tlEntries[i].classList.toggle('is-lit', ir.top + ir.height / 2 <= mark + 1);
		}
	}

	var ticking = false;
	function onScroll() {
		ticking = false;
		var doc = document.documentElement;
		var max = doc.scrollHeight - doc.clientHeight;
		var y = window.pageYOffset || doc.scrollTop;
		if (progress) { progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%'; }
		if (toTop) { toTop.classList.toggle('is-visible', y > 500); }
		if (mobileBar) { mobileBar.classList.toggle('is-visible', y > 300); }
		body.classList.toggle('nav-scrolled', y > 40);
		updateTimeline();
	}
	function requestScroll() {
		if (!ticking) {
			ticking = true;
			window.requestAnimationFrame(onScroll);
		}
	}
	window.addEventListener('scroll', requestScroll, { passive: true });
	window.addEventListener('resize', requestScroll);
	onScroll();

	if (toTop) {
		toTop.addEventListener('click', function () {
			window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
		});
	}

	// ---------- Menu: close with Escape ----------
	document.addEventListener('keydown', function (e) {
		if (e.key === 'Escape' && body.classList.contains('offcanvas')) {
			var toggle = document.querySelector('.js-colorlib-nav-toggle');
			if (toggle) { toggle.click(); }
		}
	});

	// ---------- In-page links: <a data-goto="contact"> ----------
	document.querySelectorAll('[data-goto]').forEach(function (link) {
		link.addEventListener('click', function (e) {
			var target = document.querySelector('[data-section="' + link.getAttribute('data-goto') + '"]');
			if (!target) { return; }
			e.preventDefault();
			if (body.classList.contains('offcanvas')) {
				var toggle = document.querySelector('.js-colorlib-nav-toggle');
				if (toggle) { toggle.click(); }
			}
			var top = target.getBoundingClientRect().top + window.pageYOffset - NAV_OFFSET;
			window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
		});
	});

	// ---------- Footer year ----------
	document.querySelectorAll('.js-year').forEach(function (el) {
		el.textContent = new Date().getFullYear();
	});

	// ---------- Typing line ----------
	var typed = document.querySelector('.typed');
	if (typed) {
		var words = (typed.getAttribute('data-words') || '').split('|');
		if (reduceMotion || words.length < 2) {
			typed.textContent = words[0];
		} else {
			var w = 0, c = 0, deleting = false;
			var tick = function () {
				var word = words[w];
				c += deleting ? -1 : 1;
				typed.textContent = word.slice(0, c);
				var delay = deleting ? 45 : 85;
				if (!deleting && c === word.length) {
					deleting = true;
					delay = 1600;
				} else if (deleting && c === 0) {
					deleting = false;
					w = (w + 1) % words.length;
					delay = 350;
				}
				setTimeout(tick, delay);
			};
			setTimeout(tick, 700);
		}
	}

	// ---------- Count-up stats ----------
	function runCount(el) {
		var end = parseFloat(el.getAttribute('data-count'));
		var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
		var suffix = el.getAttribute('data-suffix') || '';
		if (reduceMotion) { el.textContent = end.toFixed(dec) + suffix; return; }
		var start = null, dur = 1400;
		var step = function (t) {
			if (!start) { start = t; }
			var p = Math.min((t - start) / dur, 1);
			var eased = 1 - Math.pow(1 - p, 3);
			el.textContent = (end * eased).toFixed(dec) + suffix;
			if (p < 1) { requestAnimationFrame(step); }
		};
		requestAnimationFrame(step);
	}
	var counters = document.querySelectorAll('[data-count]');
	if (hasIO && counters.length) {
		var countIO = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (en.isIntersecting) {
					runCount(en.target);
					countIO.unobserve(en.target);
				}
			});
		}, { threshold: 0.6 });
		counters.forEach(function (el) { countIO.observe(el); });
	}

	// ---------- Headings slide in word by word ----------
	if (!reduceMotion && hasIO) {
		var headingIO = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (en.isIntersecting) {
					en.target.classList.add('words-in');
					headingIO.unobserve(en.target);
				}
			});
		}, { rootMargin: '0px 0px -12% 0px' });
		document.querySelectorAll('.colorlib-heading, .about-desc h3').forEach(function (h) {
			var parts = h.textContent.trim().split(/\s+/);
			h.textContent = '';
			parts.forEach(function (word, i) {
				var outer = document.createElement('span');
				var inner = document.createElement('span');
				outer.className = 'w';
				inner.style.setProperty('--i', i);
				inner.textContent = word;
				outer.appendChild(inner);
				h.appendChild(outer);
				if (i < parts.length - 1) { h.appendChild(document.createTextNode(' ')); }
			});
			h.classList.add('js-split');
			headingIO.observe(h);
		});
	}

	// ---------- Finish the theme's scroll reveals cleanly ----------
	// The reveal keyframes hold their last frame, which leaves a blur(0)
	// filter and a transform on the element. Once a reveal ends, drop the
	// effect class; "animated" stays so main.js does not replay it.
	document.addEventListener('animationend', function (e) {
		var el = e.target;
		if (!/^srReveal/.test(e.animationName) || !el.classList.contains('animate-box')) { return; }
		el.classList.add('reveal-done');
		el.classList.remove('fadeIn', 'fadeInUp', 'fadeInLeft', 'fadeInRight');
	});

	// ---------- Groups whose items pop in one after another ----------
	if (!reduceMotion && hasIO) {
		var staggerIO = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (!en.isIntersecting) { return; }
				var group = en.target;
				staggerIO.unobserve(group);
				group.classList.add('stagger-in');
				setTimeout(function () { group.classList.add('stagger-done'); }, 650 + group.children.length * 45);
			});
		}, { rootMargin: '0px 0px -10% 0px' });
		document.querySelectorAll('[data-stagger]').forEach(function (group) {
			Array.prototype.forEach.call(group.children, function (child, i) {
				child.style.setProperty('--i', i);
			});
			group.classList.add('stagger-ready');
			staggerIO.observe(group);
		});
	}

	// ---------- "Show more" in experience ----------
	document.querySelectorAll('.timeline-label ul').forEach(function (list) {
		var items = list.querySelectorAll('li');
		if (items.length <= 4) { return; }
		list.classList.add('is-collapsed');
		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'show-more';
		var label = function () {
			var open = !list.classList.contains('is-collapsed');
			btn.innerHTML = (open ? 'Show less' : 'Show ' + (items.length - 4) + ' more') + '<i class="fa-solid fa-chevron-down"></i>';
			btn.classList.toggle('open', open);
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		};
		btn.addEventListener('click', function () {
			list.classList.toggle('is-collapsed');
			label();
			requestScroll();
		});
		label();
		list.parentNode.insertBefore(btn, list.nextSibling);
	});

	// ---------- Hero photo slideshow ----------
	// The first photo is in the HTML; the others come from data-photos and
	// load after the page. The active dot fills up, and when it is full the
	// next photo fades in. CSS pauses the fill (and so the slideshow) on hover,
	// while the hero is off screen and during the intro screen.
	(function () {
		var box = document.querySelector('.hero-photo[data-photos]');
		var stack = box && box.querySelector('.photo-stack');
		var first = stack && stack.querySelector('.photo-slide');
		if (!first) { return; }

		var slides = [first];
		box.getAttribute('data-photos').split(',').forEach(function (src) {
			src = src.trim();
			if (!src) { return; }
			var img = document.createElement('img');
			img.className = 'photo-slide';
			img.alt = '';
			img.setAttribute('width', '800');
			img.setAttribute('height', '864');
			img.decoding = 'async';
			img.setAttribute('data-src', src);
			stack.appendChild(img);
			slides.push(img);
		});
		if (slides.length < 2) { return; }

		var current = 0;
		var pending = null;
		var cleanup;
		var dots = document.createElement('div');
		dots.className = 'photo-dots' + (reduceMotion ? ' no-auto' : '');
		dots.setAttribute('role', 'group');
		dots.setAttribute('aria-label', 'Photos');
		var buttons = slides.map(function (img, i) {
			var b = document.createElement('button');
			b.type = 'button';
			b.innerHTML = '<i><b></b></i>';
			b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
			if (i === 0) { b.classList.add('is-active'); }
			b.addEventListener('click', function () { go(slides[buttons.indexOf(b)]); });
			dots.appendChild(b);
			return b;
		});
		var label = function () {
			buttons.forEach(function (b, i) {
				b.setAttribute('aria-label', 'Show photo ' + (i + 1) + ' of ' + slides.length);
			});
		};
		label();
		box.appendChild(dots);

		var ready = function (img) { return img.complete && img.naturalWidth > 0; };

		function show(img) {
			var i = slides.indexOf(img);
			pending = null;
			box.classList.remove('is-waiting');
			if (i < 0 || i === current) { return; }
			slides.forEach(function (s) { s.classList.remove('is-prev'); });
			slides[current].classList.remove('is-active');
			slides[current].classList.add('is-prev');
			img.classList.add('is-active');
			buttons[current].classList.remove('is-active');
			buttons[current].setAttribute('aria-pressed', 'false');
			buttons[i].classList.add('is-active');
			buttons[i].setAttribute('aria-pressed', 'true');
			current = i;
			// Once the fade is over, the old photo can go
			clearTimeout(cleanup);
			cleanup = setTimeout(function () {
				slides.forEach(function (s, j) { if (j !== current) { s.classList.remove('is-prev'); } });
			}, 1400);
		}

		// Show a photo, waiting for it first if it has not loaded yet
		function go(img) {
			if (ready(img)) { show(img); return; }
			pending = img;
			box.classList.add('is-waiting');
			img.addEventListener('load', function () { if (pending === img) { show(img); } }, { once: true });
		}

		function next() { go(slides[(current + 1) % slides.length]); }

		dots.addEventListener('animationend', function (e) {
			if (e.animationName === 'dotFill') { next(); }
		});

		// A photo that fails to load leaves, along with its dot
		function drop(img) {
			var i = slides.indexOf(img);
			if (i < 1) { return; }
			slides.splice(i, 1);
			buttons.splice(i, 1)[0].remove();
			img.remove();
			if (current > i) { current -= 1; }
			label();
			if (slides.length < 2) { dots.remove(); box.classList.remove('is-waiting'); return; }
			if (pending === img) { pending = null; next(); }
		}

		function loadRest() {
			slides.slice(1).forEach(function (img) {
				img.addEventListener('error', function () { drop(img); }, { once: true });
				img.src = img.getAttribute('data-src');
			});
		}
		if (document.readyState === 'complete') {
			setTimeout(loadRest, 200);
		} else {
			window.addEventListener('load', function () { setTimeout(loadRest, 200); });
		}

		if (hasIO) {
			new IntersectionObserver(function (entries) {
				box.classList.toggle('is-offscreen', !entries[0].isIntersecting);
			}).observe(box);
		}
	})();

	// ---------- Hero background: a live microservices diagram ----------
	// The photo is the service in the middle. Requests come in from a client
	// through the API gateway, go into the photo, and come out to Redis,
	// Kafka or Postgres; Kafka passes events on to a notification service.
	// Boxes sit in the free space around the text and the photo; where there
	// is no room for them, the lines come in from the left edge and leave at
	// the right edge. The status line under the hero shows the last request.
	// The animation runs only while the hero is on screen; with reduced
	// motion the diagram is drawn without moving requests.
	(function () {
		var section = document.querySelector('[data-diagram]');
		var host = section && section.querySelector('.hero-bg');
		var photo = section && section.querySelector('.photo-frame');
		var text = section && section.querySelector('.hero-text');
		if (!host || !photo || !text || !document.createElement('canvas').getContext) { return; }

		var canvas = document.createElement('canvas');
		canvas.className = 'bg-canvas';
		host.insertBefore(canvas, host.firstChild);
		var ctx = canvas.getContext('2d');
		var lastEl = section.querySelector('.js-last');
		var servedEl = section.querySelector('.js-served');
		var FONT = '500 11px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';
		var COLOR = { req: '#60a5fa', db: '#34d399', cache: '#fbbf24', event: '#a78bfa' };
		var CALLS = {
			db: [['GET /patients/42', 200], ['GET /accounts/7', 200], ['POST /appointments', 201]],
			cache: [['GET /session', 200], ['GET /rates/today', 200]],
			event: [['POST /payments', 201], ['PUT /claims/981', 202], ['POST /transfers', 201]]
		};
		var TYPES = ['db', 'db', 'cache', 'event', 'event'];
		var W = 0, H = 0, key = '', textBox = { l: 0, t: 0, r: 0, b: 0 };
		var nodes = {}, routes = {}, packets = [], served = 0, spawnIn = 0;
		var onScreen = !hasIO, raf = 0, last = 0, lastCheck = 0;

		function rel(el) {
			var s = section.getBoundingClientRect(), r = el.getBoundingClientRect();
			return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top, w: r.width };
		}
		function shown(el) { return !!el && el.getClientRects().length > 0; }

		// A box is as wide as its label needs
		function boxWidth(label) {
			ctx.font = FONT;
			return Math.max(76, Math.ceil(ctx.measureText(label).width) + 34);
		}
		function addNode(id, label, x, y, kind, w) {
			nodes[id] = { label: label, x: Math.round(x), y: Math.round(y), w: w || boxWidth(label), h: kind === 'kafka' ? 52 : 26, kind: kind || '', glow: 0 };
			return nodes[id];
		}
		// A route is a line of straight segments; ids name the boxes at its corners
		function route(pts, ids) {
			var d = [0], marks = [];
			for (var i = 1; i < pts.length; i++) {
				d.push(d[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]));
			}
			ids.forEach(function (id, i) { if (id) { marks.push({ id: id, s: d[i] }); } });
			return { pts: pts, d: d, len: d[d.length - 1], marks: marks };
		}
		function pointAt(r, s) {
			for (var i = 1; i < r.pts.length; i++) {
				if (s <= r.d[i] || i === r.pts.length - 1) {
					var seg = r.d[i] - r.d[i - 1] || 1;
					var t = Math.min(1, Math.max(0, (s - r.d[i - 1]) / seg));
					return [r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * t, r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * t];
				}
			}
			return r.pts[r.pts.length - 1];
		}

		function layout() {
			var s = section.getBoundingClientRect();
			var dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = Math.round(s.width);
			H = Math.round(s.height);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

			var t = rel(text), p = rel(photo);
			var cx = (p.l + p.r) / 2, cy = (p.t + p.b) / 2, R = p.w / 2 + 16;
			var navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
			var floorY = H - 30;
			[section.querySelector('.hero-status'), section.querySelector('.scroll-hint')].forEach(function (el) {
				if (shown(el)) { floorY = Math.min(floorY, rel(el).t - 14); }
			});
			var dots = section.querySelector('.photo-dots');
			var under = Math.max(t.b, shown(dots) ? rel(dots).b : p.b + 20) + 14;
			textBox = t;
			nodes = {};
			routes = {};
			// The floating chips around the photo, with room for their float
			var chips = [].map.call(section.querySelectorAll('.float-chip'), function (el) {
				var r = rel(el);
				return { l: r.l - 14, r: r.r + 14, t: r.t - 16, b: r.b + 24 };
			});
			function clearOfChips(x, y, w, h) {
				return chips.every(function (c) {
					return x + w / 2 < c.l || x - w / 2 > c.r || y + h / 2 < c.t || y - h / 2 > c.b;
				});
			}
			// The nearest height to y where a box misses every chip
			function freeY(x, y, w, h) {
				for (var dy = 0; dy <= 90; dy += 3) {
					if (clearOfChips(x, y + dy, w, h)) { return Math.round(y + dy); }
					if (clearOfChips(x, y - dy, w, h)) { return Math.round(y - dy); }
				}
				return null;
			}

			// Phones, with the photo above the text: lines come in from the
			// left edge and leave at the right edge
			if (t.t > cy) {
				var iy = Math.round(cy - R * 0.3), up = Math.round(cy - R * 0.35), down = Math.round(cy + R * 0.35);
				routes.in = route([[-20, iy], [cx, iy], [cx, cy]], []);
				routes.cache = route([[cx, cy], [cx, up], [W + 20, up]], []);
				routes.event = route([[cx, cy], [W + 20, cy]], []);
				routes.db = route([[cx, cy], [cx, down], [W + 20, down]], []);
				return;
			}

			// Way in: client > api-gateway > photo, in the band under the top bar
			var roof = Math.min(t.t, p.t - 14), gx = Math.round(cx - R * 0.55);
			if (roof - navH >= 46) {
				var ty = Math.round((navH + roof) / 2);
				var gw = addNode('gateway', 'api-gateway', gx, ty);
				var client = addNode('client', 'client', t.l + boxWidth('client') / 2, ty);
				if (gw.x - gw.w / 2 - (client.x + client.w / 2) < 60) {
					delete nodes.client;
					client = null;
				}
				routes.in = route([[client ? client.x : -20, ty], [gw.x, ty], [gw.x, cy], [cx, cy]], [client ? 'client' : null, 'gateway']);
			} else {
				routes.in = route([[gx, navH], [gx, cy], [cx, cy]], []);
			}

			// Way out: Redis, Kafka and Postgres to the right of the photo, or in
			// a row under it; with room for neither, requests end at the photo
			var ow = boxWidth('postgres');
			var col0 = cx + p.w / 2 + 28, col1 = W - 16;
			// Clear of the chip that sticks out on the right, if there is room
			var chipRight = chips.reduce(function (m, c) { return c.r - 14 > p.r ? Math.max(m, c.r) : m; }, 0);
			var colX = Math.round(Math.min(Math.max((col0 + col1) / 2, chipRight + ow / 2), col1 - ow / 2));
			var ry = freeY(colX, cy - R * 0.62, ow, 26), ky = freeY(colX, cy, ow, 52), py = freeY(colX, cy + R * 0.62, ow, 26);
			var fits = col1 - col0 >= ow + 12 && ry !== null && ky !== null && py !== null && ky - 26 >= ry + 21 && ky + 26 <= py - 21;
			if (fits) {
				var rd = addNode('redis', 'redis', colX, ry, 'db', ow);
				var kf = addNode('kafka', 'kafka', colX, ky, 'kafka', ow);
				var pg = addNode('postgres', 'postgres', colX, py, 'db', ow);
				routes.cache = route([[cx, cy], [cx, rd.y], [rd.x, rd.y]], [null, null, 'redis']);
				routes.db = route([[cx, cy], [cx, pg.y], [pg.x, pg.y]], [null, null, 'postgres']);
				var bx = colX + ow / 2 + 12, ny = pg.y + 72;
				if (ny + 13 <= floorY && bx <= W - 6 && clearOfChips(colX, ny, ow, 26)) {
					var nt = addNode('notify', 'notify', colX, ny, '', ow);
					routes.event = route([[cx, cy], [cx, kf.y], [kf.x, kf.y], [bx, kf.y], [bx, nt.y], [nt.x, nt.y]], [null, null, 'kafka', null, null, 'notify']);
				} else {
					routes.event = route([[cx, cy], [cx, kf.y], [kf.x, kf.y]], [null, null, 'kafka']);
				}
			} else if (floorY - under >= 64) {
				// The Kafka line branches off the Redis line just above the
				// boxes, so no line runs through the photo dots
				var gap = ow + 28, by = Math.round((under + floorY) / 2);
				var kx = Math.round(Math.min(Math.max(cx, 16 + ow / 2 + gap), W - 16 - ow / 2 - gap));
				var r2 = addNode('redis', 'redis', kx - gap, by, 'db', ow);
				var k2 = addNode('kafka', 'kafka', kx, by, 'kafka', ow);
				var p2 = addNode('postgres', 'postgres', kx + gap, by, 'db', ow);
				k2.h = 34;
				routes.cache = route([[cx, cy], [r2.x, cy], [r2.x, r2.y]], [null, null, 'redis']);
				routes.event = route([[cx, cy], [r2.x, cy], [r2.x, by - 29], [k2.x, by - 29], [k2.x, k2.y]], [null, null, null, null, 'kafka']);
				routes.db = route([[cx, cy], [p2.x, cy], [p2.x, p2.y]], [null, null, 'postgres']);
			}
		}
		// Lay out again when the text or the photo moves (the photo grows in
		// at the start, fonts load, the window changes size)
		function check() {
			var s = section.getBoundingClientRect(), p = photo.getBoundingClientRect(), t = text.getBoundingClientRect();
			var k = [s.width, s.height, p.left - s.left, p.top - s.top, p.width, t.left - s.left, t.top - s.top, t.right - s.left, t.bottom - s.top].map(Math.round).join();
			if (k !== key) {
				key = k;
				layout();
			}
		}

		function spawn(at) {
			var type = TYPES[Math.floor(Math.random() * TYPES.length)];
			var call = CALLS[type][Math.floor(Math.random() * CALLS[type].length)];
			packets.push({ type: type, s: at || 0, call: call, ms: 8 + Math.floor(Math.random() * 56) });
			if (!at && nodes.client) { nodes.client.glow = 1; }
		}
		function glowPassed(r, a, b) {
			r.marks.forEach(function (m) {
				if (m.s > a && m.s <= b && nodes[m.id]) { nodes[m.id].glow = 1; }
			});
		}
		function step(dt) {
			spawnIn -= dt;
			if (spawnIn <= 0) {
				spawn(0);
				spawnIn = 0.5 + Math.random() * 0.6;
			}
			var speed = Math.max(120, Math.min(180, W * 0.12));
			packets = packets.filter(function (pk) {
				var before = pk.s, inLen = routes.in.len, out = routes[pk.type];
				pk.s += speed * dt;
				glowPassed(routes.in, before, pk.s);
				if (out) { glowPassed(out, before - inLen, pk.s - inLen); }
				if (pk.s < inLen + (out ? out.len : 0)) { return true; }
				served++;
				if (lastEl) { lastEl.textContent = pk.call[0] + ' ' + pk.call[1] + ' · ' + pk.ms + ' ms'; }
				if (servedEl) { servedEl.textContent = served.toLocaleString('en-US') + (served === 1 ? ' request' : ' requests') + ' served'; }
				return false;
			});
			Object.keys(nodes).forEach(function (id) { nodes[id].glow = Math.max(0, nodes[id].glow - dt * 2.2); });
		}

		function roundRect(x, y, w, h, r) {
			ctx.beginPath();
			ctx.moveTo(x + r, y);
			ctx.arcTo(x + w, y, x + w, y + h, r);
			ctx.arcTo(x + w, y + h, x, y + h, r);
			ctx.arcTo(x, y + h, x, y, r);
			ctx.arcTo(x, y, x + w, y, r);
			ctx.closePath();
		}
		function behindText(x, y) {
			return x > textBox.l - 8 && x < textBox.r + 8 && y > textBox.t - 8 && y < textBox.b + 8;
		}
		function draw() {
			ctx.clearRect(0, 0, W, H);
			// Lines
			ctx.lineWidth = 1;
			ctx.strokeStyle = 'rgba(148,163,184,0.2)';
			['in', 'cache', 'event', 'db'].forEach(function (k) {
				var r = routes[k];
				if (!r) { return; }
				ctx.beginPath();
				ctx.moveTo(r.pts[0][0], r.pts[0][1]);
				for (var i = 1; i < r.pts.length; i++) { ctx.lineTo(r.pts[i][0], r.pts[i][1]); }
				ctx.stroke();
			});
			// Requests: blue on the way in, then the colour of what they do
			packets.forEach(function (pk) {
				var inLen = routes.in.len, onIn = pk.s < inLen;
				var r = onIn ? routes.in : routes[pk.type], s = onIn ? pk.s : pk.s - inLen;
				if (!r) { return; }
				var a = pointAt(r, s), b = pointAt(r, Math.max(0, s - 14));
				var color = onIn ? COLOR.req : COLOR[pk.type];
				var dim = behindText(a[0], a[1]) ? 0.35 : 1;
				ctx.strokeStyle = color;
				ctx.fillStyle = color;
				ctx.lineWidth = 2;
				ctx.globalAlpha = 0.4 * dim;
				ctx.beginPath();
				ctx.moveTo(b[0], b[1]);
				ctx.lineTo(a[0], a[1]);
				ctx.stroke();
				ctx.globalAlpha = dim;
				ctx.beginPath();
				ctx.arc(a[0], a[1], 2.6, 0, Math.PI * 2);
				ctx.fill();
			});
			ctx.globalAlpha = 1;
			// Boxes on top, so requests pass through them
			ctx.font = FONT;
			ctx.textBaseline = 'middle';
			ctx.textAlign = 'left';
			Object.keys(nodes).forEach(function (id) {
				var n = nodes[id], x0 = n.x - n.w / 2, y0 = n.y - n.h / 2;
				ctx.lineWidth = 1;
				ctx.fillStyle = 'rgba(11,16,32,0.92)';
				ctx.strokeStyle = n.glow > 0 ? 'rgba(147,197,253,' + (0.35 + 0.55 * n.glow).toFixed(2) + ')' : 'rgba(148,163,184,0.35)';
				roundRect(x0, y0, n.w, n.h, n.kind === 'db' ? 9 : 6);
				ctx.fill();
				ctx.stroke();
				if (n.kind === 'db') {
					ctx.strokeStyle = 'rgba(148,163,184,0.3)';
					ctx.beginPath();
					ctx.ellipse(n.x, y0 + 5, n.w / 2 - 5, 2.5, 0, 0, Math.PI * 2);
					ctx.stroke();
				}
				var ly = n.kind === 'kafka' ? y0 + 13 : n.y + (n.kind === 'db' ? 2 : 0);
				ctx.fillStyle = 'rgba(34,197,94,0.85)';
				ctx.beginPath();
				ctx.arc(x0 + 12, ly, 2.5, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = 'rgba(203,213,225,0.85)';
				ctx.fillText(n.label, x0 + 21, ly + 0.5);
				if (n.kind === 'kafka') {
					ctx.strokeStyle = 'rgba(148,163,184,0.25)';
					for (var yy = ly + 10; yy < y0 + n.h - 4; yy += 9) {
						ctx.beginPath();
						ctx.moveTo(x0 + 9, yy);
						ctx.lineTo(x0 + n.w - 9, yy);
						ctx.stroke();
					}
				}
			});
		}

		function frame(t) {
			raf = 0;
			if (!onScreen) { last = 0; return; }
			var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
			last = t;
			if (t - lastCheck > 700) {
				lastCheck = t;
				check();
			}
			step(dt);
			draw();
			raf = requestAnimationFrame(frame);
		}
		function start() {
			if (!raf && onScreen && !reduceMotion) { raf = requestAnimationFrame(frame); }
		}
		function refresh() {
			check();
			draw();
		}

		check();
		if (!reduceMotion) {
			// Start with a few requests already on their way
			for (var i = 0; i < 6; i++) { spawn(Math.random() * routes.in.len * 1.4); }
		}
		draw();
		if ('ResizeObserver' in window) {
			new ResizeObserver(refresh).observe(section);
		} else {
			window.addEventListener('resize', refresh);
		}
		window.addEventListener('load', function () { setTimeout(refresh, 1300); });
		if (hasIO) {
			new IntersectionObserver(function (entries) {
				onScreen = entries[0].isIntersecting;
				start();
			}).observe(section);
		}
		start();
	})();

	// ---------- Call to action: ASCII coffee cups ----------
	// Steaming cups made of text characters that turn to follow the mouse:
	// one on each side of the text, marked "you" and "me", where there is
	// room; otherwise one cup under the buttons (the cups-below class makes
	// room for it). The animation runs only while the section is on screen;
	// with reduced motion one still frame is drawn.
	(function () {
		var section = document.querySelector('[data-cups]');
		var host = section && section.querySelector('.hero-bg');
		var inner = section && section.querySelector('.cta-inner');
		if (!host || !inner || !document.createElement('canvas').getContext) { return; }

		var canvas = document.createElement('canvas');
		canvas.className = 'bg-canvas';
		host.insertBefore(canvas, host.firstChild);
		section.classList.add('has-cups');
		var ctx = canvas.getContext('2d');
		var RAMP = '.,-~:;=!*#$@';
		var MONO = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';
		var COLORS = ['rgba(203,213,225,0.62)', 'rgba(212,163,115,0.82)', 'rgba(148,163,184,0.45)'];
		var below = false, CH = 12, cw = 6.6, W = 0, H = 0;
		var geoSide = null, geoSmall = null;
		var rx = -0.5, ry = 0.6, tx = -0.5, ty = 0.6, auto = true, idle = 0;
		var onScreen = !hasIO, raf = 0, last = 0, acc = 0;

		// Points on the cup with their normals, 7 numbers each: x, y, z,
		// nx, ny, nz and what it is (0 cup, 1 coffee). k spaces them out.
		function buildGeo(k) {
			var g = [], TAU = Math.PI * 2, y, a, p, R, j, f, q;
			var r = function (h) { return 0.9 + 0.04 * (h + 1); };
			var put = function (x, y2, z, nx, ny, nz, m) {
				var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
				g.push(x, y2, z, nx / l, ny / l, nz / l, m);
			};
			for (y = -1; y <= 1.0001; y += 0.035 * k) {
				for (a = 0; a < TAU; a += 0.028 * k) { R = r(y); put(R * Math.cos(a), y, R * Math.sin(a), Math.cos(a), -0.04, Math.sin(a), 0); }
			}
			for (y = 0.82; y <= 1.0001; y += 0.035 * k) {
				for (a = 0; a < TAU; a += 0.03 * k) { R = r(y) - 0.07; put(R * Math.cos(a), y, R * Math.sin(a), -Math.cos(a), 0, -Math.sin(a), 0); }
			}
			for (j = 0; j < 3; j++) {
				for (a = 0; a < TAU; a += 0.028 * k) { R = r(1) - 0.07 + j * 0.035; put(R * Math.cos(a), 1, R * Math.sin(a), 0, 1, 0, 0); }
			}
			for (p = 0; p <= r(0.82) - 0.07; p += 0.03 * k) {
				for (a = 0; a < TAU; a += 0.035 * k / Math.max(p, 0.03)) { put(p * Math.cos(a), 0.82, p * Math.sin(a), 0, 1, 0, 1); }
			}
			for (p = 0; p <= r(-1); p += 0.03 * k) {
				for (a = 0; a < TAU; a += 0.035 * k / Math.max(p, 0.03)) { put(p * Math.cos(a), -1, p * Math.sin(a), 0, -1, 0, 0); }
			}
			// The handle: half a ring on the side
			for (f = -Math.PI / 2 - 0.2; f <= Math.PI / 2 + 0.2; f += 0.045 * k) {
				for (q = 0; q < TAU; q += 0.2 * k) {
					var ring = 0.45 + 0.11 * Math.cos(q);
					var X = 0.96 + ring * Math.cos(f), Y = ring * Math.sin(f), Z = 0.11 * Math.sin(q);
					if (Math.sqrt(X * X + Z * Z) < r(Y) + 0.01) { continue; }
					put(X, Y, Z, Math.cos(q) * Math.cos(f), Math.cos(q) * Math.sin(f), Math.sin(q), 0);
				}
			}
			return new Float32Array(g);
		}

		function size() {
			// Cups go on the sides only when each side has room for a big one
			below = (section.clientWidth - inner.offsetWidth) / 2 < 290;
			section.classList.toggle('cups-below', below);
			var s = section.getBoundingClientRect();
			var dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = Math.round(s.width);
			H = Math.round(s.height);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.font = '11px ' + MONO;
			cw = ctx.measureText('M').width || 6.6;
		}

		function render(time) {
			ctx.clearRect(0, 0, W, H);
			var cols = Math.floor(W / cw), rows = Math.floor(H / CH), N = cols * rows;
			if (N <= 0) { return; }
			var zb = new Float32Array(N), chr = new Int8Array(N).fill(-1), mat = new Int8Array(N);
			var s = section.getBoundingClientRect(), box = inner.getBoundingClientRect();
			var cups = [];
			if (below) {
				var top = box.bottom - s.top;
				var one = Math.min(210, (H - top) * 0.7);
				cups.push({ x: W / 2, y: top + (H - top) / 2 - 0.035 * one, size: one, turn: 0 });
			} else {
				var side = (W - box.width) / 2, big = Math.min(H * 0.6, side * 0.8);
				cups.push({ x: side / 2, y: H * 0.5 - 0.035 * big - 8, size: big, turn: Math.PI, label: 'you' });
				cups.push({ x: W - side / 2, y: H * 0.5 - 0.035 * big - 8, size: big, turn: 0, label: 'me' });
			}
			var geo = below ? (geoSmall = geoSmall || buildGeo(1.6)) : (geoSide = geoSide || buildGeo(1.5));
			var Lx = 0.3, Ly = 0.4, Lz = -0.86, Ll = Math.sqrt(Lx * Lx + Ly * Ly + Lz * Lz);
			var sec = time / 1000;

			cups.forEach(function (c) {
				var K2 = 5, K1 = c.size * K2 / 3.2, ox = c.x, oy = c.y + 0.57 * K1 / K2;
				var cA = Math.cos(rx), sA = Math.sin(rx), cB = Math.cos(ry + c.turn), sB = Math.sin(ry + c.turn);
				var lowest = 0;
				var plot = function (X, Y, Z, nx, ny, nz, m, fixed) {
					var x1 = X * cB + Z * sB, z1 = -X * sB + Z * cB;
					var y2 = Y * cA - z1 * sA, z2 = Y * sA + z1 * cA, ooz = 1 / (z2 + K2);
					var col = Math.floor((ox + K1 * x1 * ooz) / cw), row = Math.floor((oy - K1 * y2 * ooz) / CH);
					if (col < 0 || row < 0 || col >= cols || row >= rows) { return; }
					if (m !== 2 && row > lowest) { lowest = row; }
					var id = row * cols + col;
					if (ooz <= zb[id]) { return; }
					zb[id] = ooz;
					var idx = fixed;
					if (idx === undefined) {
						var n1 = nx * cB + nz * sB, nz1 = -nx * sB + nz * cB;
						var ny2 = ny * cA - nz1 * sA, nz2 = ny * sA + nz1 * cA;
						var L = (n1 * Lx + ny2 * Ly + nz2 * Lz) / Ll;
						idx = L > 0 ? Math.min(11, 1 + Math.floor(L * (m === 1 ? 0.55 : 1) * 11)) : 0;
					}
					chr[id] = idx;
					mat[id] = m;
				};
				for (var i = 0; i < geo.length; i += 7) {
					plot(geo[i], geo[i + 1], geo[i + 2], geo[i + 3], geo[i + 4], geo[i + 5], geo[i + 6]);
				}
				c.bottom = (lowest + 1) * CH;
				// Steam: three wisps rising from the coffee
				for (var w = 0; w < 3; w++) {
					for (var k = 0; k < 16; k++) {
						var ph = (sec * 0.35 + k / 16 + w * 0.33 + c.turn) % 1, Y = 1.08 + ph * 1.05;
						plot(-0.28 + w * 0.28 + 0.07 * Math.sin(6 * Y + sec * 2 + w), Y, 0.07 * Math.cos(5 * Y + sec * 1.7 + w), 0, 0, 0, 2, ph < 0.5 ? 3 : 1);
					}
				}
			});

			ctx.font = '11px ' + MONO;
			ctx.textBaseline = 'top';
			ctx.textAlign = 'left';
			ctx.fillStyle = 'rgba(100,116,139,0.35)';
			for (var id = 0; id < N; id++) {
				if (chr[id] === 0 && mat[id] !== 2) { ctx.fillText('.', (id % cols) * cw, Math.floor(id / cols) * CH); }
			}
			for (var m = 0; m < 3; m++) {
				ctx.fillStyle = COLORS[m];
				for (id = 0; id < N; id++) {
					if (chr[id] > 0 && mat[id] === m) { ctx.fillText(RAMP[chr[id]], (id % cols) * cw, Math.floor(id / cols) * CH); }
				}
			}
			// "you" and "me" under the cups
			ctx.font = '12px ' + MONO;
			ctx.textAlign = 'center';
			ctx.fillStyle = 'rgba(148,163,184,0.7)';
			cups.forEach(function (c) {
				if (c.label) { ctx.fillText(c.label, c.x, c.bottom + 12); }
			});
		}

		function frame(t) {
			raf = 0;
			if (!onScreen) { last = 0; return; }
			var dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
			last = t;
			acc += dt;
			if (acc >= 1 / 30) {
				if (auto) { ty += acc * 0.6; }
				var ease = Math.min(1, acc * 5);
				rx += (tx - rx) * ease;
				ry += (ty - ry) * ease;
				acc = 0;
				render(t);
			}
			raf = requestAnimationFrame(frame);
		}
		function start() {
			if (!raf && onScreen && !reduceMotion) { raf = requestAnimationFrame(frame); }
		}

		section.addEventListener('mousemove', function (e) {
			var r = section.getBoundingClientRect();
			ty = ((e.clientX - r.left) / r.width - 0.5) * 3.2;
			tx = -0.5 + ((e.clientY - r.top) / r.height - 0.5) * 1.0;
			auto = false;
			clearTimeout(idle);
			idle = setTimeout(function () { auto = true; }, 1600);
		});

		size();
		render(0);
		if ('ResizeObserver' in window) {
			new ResizeObserver(function () { size(); render(performance.now()); }).observe(section);
		} else {
			window.addEventListener('resize', function () { size(); render(performance.now()); });
		}
		if (hasIO) {
			new IntersectionObserver(function (entries) {
				onScreen = entries[0].isIntersecting;
				start();
			}).observe(section);
		}
		start();
	})();

	if (!canHover || reduceMotion) { return; }

	// ---------- 3D tilt on cards ----------
	document.querySelectorAll('.project-card, .stat, .contact-card').forEach(function (card) {
		card.classList.add('tilt');
		card.addEventListener('mousemove', function (e) {
			var r = card.getBoundingClientRect();
			var x = (e.clientX - r.left) / r.width - 0.5;
			var y = (e.clientY - r.top) / r.height - 0.5;
			card.style.transform = 'perspective(800px) rotateX(' + (-y * 6) + 'deg) rotateY(' + (x * 6) + 'deg) translateY(-3px)';
		});
		card.addEventListener('mouseleave', function () {
			card.style.transform = '';
		});
	});

	// ---------- Cursor ring that trails the mouse ----------
	var ring = document.createElement('div');
	ring.className = 'cursor-ring';
	ring.setAttribute('aria-hidden', 'true');
	body.appendChild(ring);
	var mx = 0, my = 0, rx = 0, ry = 0, running = false, shown = false;
	var follow = function () {
		rx += (mx - rx) * 0.2;
		ry += (my - ry) * 0.2;
		ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
		if (Math.abs(mx - rx) > 0.1 || Math.abs(my - ry) > 0.1) {
			window.requestAnimationFrame(follow);
		} else {
			running = false;
		}
	};
	document.addEventListener('mousemove', function (e) {
		mx = e.clientX;
		my = e.clientY;
		if (!shown) {
			shown = true;
			rx = mx;
			ry = my;
			ring.classList.add('is-on');
		}
		if (!running) {
			running = true;
			window.requestAnimationFrame(follow);
		}
	}, { passive: true });
	document.addEventListener('mouseover', function (e) {
		var hit = e.target.closest && e.target.closest('a, button, .project-card, .chips span, .stat, .marquee-list li');
		ring.classList.toggle('is-hover', !!hit);
	});
	document.addEventListener('mouseout', function (e) {
		if (!e.relatedTarget) {
			shown = false;
			ring.classList.remove('is-on');
		}
	});
	document.addEventListener('mousedown', function () { ring.classList.add('is-down'); });
	document.addEventListener('mouseup', function () { ring.classList.remove('is-down'); });

	// ---------- Magnetic buttons ----------
	document.querySelectorAll('.btn-x, .nav-resume, .theme-toggle, .hero-socials a:not(.hero-link), .footer-social a, .back-to-top').forEach(function (el) {
		el.addEventListener('mousemove', function (e) {
			var r = el.getBoundingClientRect();
			var dx = e.clientX - (r.left + r.width / 2);
			var dy = e.clientY - (r.top + r.height / 2);
			el.style.transform = 'translate(' + (dx * 0.25).toFixed(1) + 'px,' + (dy * 0.35).toFixed(1) + 'px)';
		});
		el.addEventListener('mouseleave', function () {
			el.style.transform = '';
		});
	});
}());
