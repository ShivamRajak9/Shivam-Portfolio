// Page behaviour on top of main.js: intro screen, theme switch,
// top bar state, scroll progress, back-to-top, mobile contact bar, pausing
// animations off screen, typing line,
// count-up stats, heading and group reveals, the experience timeline line,
// "Show more", the hero photo slideshow, the hero service diagram, the
// call-to-action word and silk, the About point cloud, the ripple dots,
// card tilt, cursor ring and magnetic buttons.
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

	var tlIcons = Array.prototype.map.call(tlEntries, function (en) { return en.querySelector('.timeline-icon'); });
	var tlP = '', tlLit = [];

	// The timeline line fills up to a mark 62% down the screen, and each
	// icon lights up once the line reaches it. This only reads the layout;
	// onScroll writes the result after every read is done.
	function readTimeline() {
		if (!timeline || reduceMotion) { return; }
		var mark = window.innerHeight * 0.62;
		var r = timeline.getBoundingClientRect();
		var p = (mark - (r.top + 20)) / Math.max(1, r.height - 40);
		tlP = Math.max(0, Math.min(1, p)).toFixed(4);
		for (var i = 0; i < tlIcons.length; i++) {
			if (!tlIcons[i]) { continue; }
			var ir = tlIcons[i].getBoundingClientRect();
			tlLit[i] = ir.top + ir.height / 2 <= mark + 1;
		}
	}
	function writeTimeline() {
		if (!timeline || reduceMotion) { return; }
		if (timeline.style.getPropertyValue('--p') !== tlP) { timeline.style.setProperty('--p', tlP); }
		for (var i = 0; i < tlIcons.length; i++) {
			if (tlIcons[i]) { tlEntries[i].classList.toggle('is-lit', tlLit[i]); }
		}
	}

	var ticking = false;
	function onScroll() {
		ticking = false;
		// Read the layout first, then write, so the browser lays out once
		var doc = document.documentElement;
		var max = doc.scrollHeight - doc.clientHeight;
		var y = window.pageYOffset || doc.scrollTop;
		readTimeline();
		if (progress) { progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0).toFixed(4) + ')'; }
		if (toTop) { toTop.classList.toggle('is-visible', y > 500); }
		if (mobileBar) { mobileBar.classList.toggle('is-visible', y > 300); }
		body.classList.toggle('nav-scrolled', y > 40);
		writeTimeline();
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

	// ---------- Looping animations rest while off screen ----------
	// Each part of the page gets "anim-off" while it is out of view, and CSS
	// pauses the looping animations inside it, so they cost nothing there.
	if (hasIO) {
		var restIO = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				en.target.classList.toggle('anim-off', !en.isIntersecting);
			});
		}, { rootMargin: '40px 0px' });
		document.querySelectorAll('#colorlib-main > *').forEach(function (el) { restIO.observe(el); });
	}

	// ---------- Typing line ----------
	var typed = document.querySelector('.typed');
	if (typed) {
		var words = (typed.getAttribute('data-words') || '').split('|');
		var typedHome = typed.closest('#colorlib-main > *');
		if (reduceMotion || words.length < 2) {
			typed.textContent = words[0];
		} else {
			var w = 0, c = 0, deleting = false;
			var tick = function () {
				// Wait while the hero is off screen
				if (typedHome && typedHome.classList.contains('anim-off')) {
					setTimeout(tick, 400);
					return;
				}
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
		el.classList.remove('fadeInUp', 'fadeInLeft', 'fadeInRight');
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
			btn.innerHTML = (open ? 'Show less' : 'Show ' + (items.length - 4) + ' more') + '<i class="fa-solid fa-chevron-down" aria-hidden="true"><svg class="ic" viewBox="0 0 512 512"><use href="#i-chevron-down"></use></svg></i>';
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
	// Requests start at the client and go through the API gateway to a
	// service (auth, patients or payments) left of the photo, then under the
	// photo to a store right of it (redis, postgres or kafka); Kafka events
	// go on to notify or audit. Each box lights up as a request reaches it.
	// No box sits behind the text, the photo or its chips, though a line
	// may pass behind the photo. Without room left of the photo the
	// services go above it, and without room right of it the stores go in a
	// row under it, or are left out. Phones get no diagram. The status line
	// shows the last request served. The animation runs only while the hero
	// is on screen; with reduced motion the diagram is drawn without
	// requests.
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
		var MONO = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';
		var COLOR = { req: '#60a5fa', db: '#34d399', cache: '#fbbf24', event: '#a78bfa' };
		// Each request: what the status line shows, the service that handles
		// it, and where it goes after that
		var CALLS = [
			{ call: 'POST /auth/login 200', svc: 'auth', to: ['redis'], kind: 'cache' },
			{ call: 'GET /patients/42 200', svc: 'patients', to: ['postgres'], kind: 'db' },
			{ call: 'POST /appointments 201', svc: 'patients', to: ['postgres'], kind: 'db' },
			{ call: 'PUT /claims/981 202', svc: 'patients', to: ['kafka', 'audit'], kind: 'event' },
			{ call: 'GET /accounts/7 200', svc: 'payments', to: ['postgres'], kind: 'db' },
			{ call: 'GET /rates/today 200', svc: 'payments', to: ['redis'], kind: 'cache' },
			{ call: 'POST /payments 201', svc: 'payments', to: ['kafka', 'notify'], kind: 'event' },
			{ call: 'POST /transfers 201', svc: 'payments', to: ['kafka', 'audit'], kind: 'event' }
		];
		var SERVICES = ['auth', 'patients', 'payments'];
		// Right of the photo, top to bottom: Kafka's consumers sit above Kafka,
		// so the line up to the stores passes no other box
		var COLUMN = [['notify', ''], ['audit', ''], ['kafka', 'kafka'], ['postgres', 'db'], ['redis', 'db']];
		// Under the photo, left to right
		var ROW = [['redis', 'db'], ['postgres', 'db'], ['kafka', 'kafka'], ['notify', ''], ['audit', '']];
		var W = 0, H = 0, key = '', fs = 11;
		var svcMode = '', storeMode = '', outX = 0, splitY = 0, busY = 0, upX = 0, sideX = 0, jogY = 0, dotsL = 0, dotsR = 0;
		var nodes = {}, routes = [], wires = [], packets = [], served = 0, spawnIn = 0;
		var onScreen = !hasIO, raf = 0, last = 0, lastCheck = 0;

		function relRect(r) {
			var s = section.getBoundingClientRect();
			return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top };
		}
		function rel(el) { return relRect(el.getBoundingClientRect()); }
		function shown(el) { return !!el && el.getClientRects().length > 0; }
		function font(size) { return '500 ' + size + 'px ' + MONO; }
		// A box is as wide as its label needs
		function boxWidth(label, size) {
			ctx.font = font(size);
			return Math.max(72, Math.ceil(ctx.measureText(label).width) + 30);
		}
		function addNode(id, x, y, kind, w, h) {
			nodes[id] = { label: id === 'gateway' ? 'api-gateway' : id, x: Math.round(x), y: Math.round(y), w: w, h: h, kind: kind, glow: 0 };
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
		// Where the text is: each line of it, the badge, the buttons and links,
		// and the typed line at the length of its longest word
		function inkBoxes() {
			var out = [], walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT, null, false), node, range = document.createRange();
			function addRects(r) { if (r.width) { out.push(relRect(r)); } }
			while ((node = walker.nextNode())) {
				if (/\S/.test(node.nodeValue)) {
					range.selectNodeContents(node);
					[].forEach.call(range.getClientRects(), addRects);
				}
			}
			[].forEach.call(text.querySelectorAll('a, .hero-badge'), function (el) { out.push(rel(el)); });
			var typed = text.querySelector('.typed');
			if (typed) {
				var cs = getComputedStyle(typed), widest = 0;
				ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
				(typed.getAttribute('data-words') || '').split('|').forEach(function (w) { widest = Math.max(widest, ctx.measureText(w).width); });
				var a = rel(typed), line = rel(typed.parentNode);
				out.push({ l: a.l, t: line.t, r: a.l + widest * 1.1 + 20, b: line.b });
			}
			return out;
		}
		// Centres for a column of boxes between top and bottom that steps over
		// the bands where something is in the way: near mid, with gaps as even
		// and as wide (up to gMax) as fit
		function stack(items, top, bottom, bands, mid, gMax) {
			var best = null;
			for (var g = gMax; g >= 12; g -= 4) {
				for (var y0 = top; ; y0 += 4) {
					var y = y0, ys = [];
					for (var i = 0; i < items.length; i++) {
						var h = items[i].h;
						for (var j = 0; j < bands.length; j++) {
							if (y < bands[j][1] && y + h > bands[j][0]) {
								y = bands[j][1];
								j = -1;
							}
						}
						ys.push(y + h / 2);
						y += h + g;
					}
					var end = y - g;
					if (end > bottom) { break; }
					var first = ys[0] - items[0].h / 2;
					var score = Math.abs((first + end) / 2 - mid) + (gMax - g) * 3;
					if (!best || score < best.score) { best = { score: score, ys: ys }; }
				}
			}
			return best && best.ys;
		}
		// The lines to draw: every stretch of every route, each drawn once
		function wiresOf(rs) {
			var rows = {}, cols = {}, out = [];
			rs.forEach(function (r) {
				for (var i = 1; i < r.pts.length; i++) {
					var a = r.pts[i - 1], b = r.pts[i];
					if (a[1] === b[1] && a[0] !== b[0]) {
						(rows[a[1]] = rows[a[1]] || []).push([Math.min(a[0], b[0]), Math.max(a[0], b[0])]);
					} else if (a[0] === b[0] && a[1] !== b[1]) {
						(cols[a[0]] = cols[a[0]] || []).push([Math.min(a[1], b[1]), Math.max(a[1], b[1])]);
					} else if (a[0] !== b[0]) {
						out.push([a[0], a[1], b[0], b[1]]);
					}
				}
			});
			function merge(map, across) {
				Object.keys(map).forEach(function (k) {
					var runs = [];
					map[k].sort(function (p, q) { return p[0] - q[0]; }).forEach(function (sp) {
						var run = runs[runs.length - 1];
						if (run && sp[0] <= run[1]) { run[1] = Math.max(run[1], sp[1]); } else { runs.push([sp[0], sp[1]]); }
					});
					runs.forEach(function (run) { out.push(across ? [run[0], +k, run[1], +k] : [+k, run[0], +k, run[1]]); });
				});
			}
			merge(rows, true);
			merge(cols, false);
			return out;
		}

		function layout() {
			var s = section.getBoundingClientRect();
			var dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = Math.round(s.width);
			H = Math.round(s.height);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			nodes = {};
			routes = [];
			wires = [];
			svcMode = storeMode = '';
			fs = 11;

			var t = rel(text), p = rel(photo);
			// Phones put the photo above the text: no room for a diagram
			if (t.t > (p.t + p.b) / 2) { return; }
			var navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
			var cx = (p.l + p.r) / 2, cy = (p.t + p.b) / 2;
			// The glow round the photo turns: boxes stay out of the circle it sweeps
			var R = Math.max(p.r - p.l, p.b - p.t) / 2 + 24;
			var ty = Math.round((navH + Math.min(t.t, p.t - 14)) / 2);
			var ink = inkBoxes();
			var chips = [].map.call(section.querySelectorAll('.float-chip'), rel);
			var dots = [section.querySelector('.photo-dots')].filter(shown).map(rel);
			var floors = [section.querySelector('.hero-status'), section.querySelector('.scroll-hint')].filter(shown).map(rel);
			var h = 26;
			// A line coming down behind the photo steps round the photo dots
			// while it is still behind the photo
			jogY = Math.round(p.b - 40);
			dotsL = dots[0] ? Math.round(dots[0].l - 10) : 0;
			dotsR = dots[0] ? Math.round(dots[0].r + 10) : 0;

			function across(a, l, r) { return a.l < r && a.r > l; }
			// The rightmost text between two heights
			function inkRight(y0, y1) {
				var m = -Infinity;
				ink.forEach(function (b) { if (b.b > y0 && b.t < y1) { m = Math.max(m, b.r); } });
				return m;
			}
			// The left edge of the photo's circle between two heights
			function photoLeft(y0, y1) {
				var dy = cy < y0 ? y0 - cy : (cy > y1 ? cy - y1 : 0);
				return dy < R ? cx - Math.sqrt(R * R - dy * dy) : Infinity;
			}
			// The left edge of the chips left of the photo between two heights,
			// wherever they float
			function chipLeft(y0, y1, pad) {
				var m = Infinity;
				chips.forEach(function (c) { if (c.l < cx && c.t - 18 < y1 && c.b + 18 > y0) { m = Math.min(m, c.l - pad); } });
				return m;
			}
			// Below everything under the photo between l and r
			function underIn(l, r) {
				var m = l < cx + R && r > cx - R ? cy + R : 0;
				dots.forEach(function (d) { if (across(d, l, r)) { m = Math.max(m, d.b); } });
				chips.forEach(function (c) { if (across(c, l, r)) { m = Math.max(m, c.b + 18); } });
				ink.forEach(function (b) { if (across(b, l, r)) { m = Math.max(m, b.b + 6); } });
				return m + 12;
			}
			// Above the status line and the scroll hint between l and r
			function floorIn(l, r) {
				var m = H - 24;
				floors.forEach(function (f) { if (across(f, l, r)) { m = Math.min(m, f.t - 12); } });
				return m;
			}

			// The stores: a column right of the photo (with smaller labels if that
			// is what it takes), reached by a bus under the photo, or behind it
			// when there is no room under it
			var stores = null;
			var under = underIn(cx - R - 60, cx + R + 60), floor = floorIn(cx - R - 60, cx + R + 60);
			var bus = under <= floor ? Math.round(Math.min(under + 6, floor)) : 0;
			[11, 10].some(function (size) {
				var w = Math.max(boxWidth('postgres', size), boxWidth('notify', size));
				var near = cx + R + 8, maxL = W - 16 - w, clear = near;
				chips.forEach(function (c) { if (c.r > cx) { clear = Math.max(clear, c.r + 18); } });
				// Clear of the chips if there is room, else clear of the photo,
				// stepping over the chips
				return [clear, near].some(function (l0) {
					if (l0 > maxL) { return false; }
					var colL = Math.round(l0 + Math.min((maxL - l0) / 2, 20));
					var bands = chips.filter(function (c) { return across(c, colL - 12, colL + w + 12); }).map(function (c) { return [c.t - 18, c.b + 18]; });
					var bottom = bus ? bus - 14 : floorIn(colL, colL + w);
					var items = COLUMN.map(function (c) { return { id: c[0], kind: c[1], w: w, h: c[1] === 'kafka' ? 40 : 26 }; });
					var ys = stack(items, navH + 12, bottom, bands, cy, 44);
					if (!ys) {
						items = items.slice(2);
						ys = stack(items, navH + 12, bottom, bands, cy, 44);
					}
					if (!ys) { return false; }
					items.forEach(function (it, i) {
						it.x = colL + w / 2;
						it.y = ys[i];
					});
					stores = { mode: 'right', items: items, fs: size, bus: bus || Math.round(cy), upX: colL - 12, sideX: colL + w + 10 };
					return true;
				});
			});
			// Else a row under the photo
			if (!stores) {
				var ws = ROW.map(function (c) { return boxWidth(c[0], 11); });
				var tw = ws.reduce(function (a, b) { return a + b; }, 0) + 12 * (ROW.length - 1);
				var rx = Math.round(Math.min(Math.max(cx - tw / 2, 16), W - 16 - tw));
				var u = underIn(rx, rx + tw), f = floorIn(rx, rx + tw);
				if (rx >= 16 && f - u >= 40) {
					var rowBus = Math.round(u + Math.min(20, (f - u - 40) / 2));
					stores = { mode: 'bottom', items: [], fs: 11, bus: rowBus };
					ROW.forEach(function (c, i) {
						stores.items.push({ id: c[0], kind: c[1], w: ws[i], h: c[1] === 'kafka' ? 30 : 26, x: rx + ws[i] / 2, y: rowBus + 25 });
						rx += ws[i] + 12;
					});
				}
			}
			fs = stores ? stores.fs : 11;

			var bw = Math.max(boxWidth('patients', fs), boxWidth('payments', fs));
			var cw = boxWidth('client', fs), gw = boxWidth('api-gateway', fs);
			var busAt = stores ? stores.bus : 0;
			// The services left of the photo: a column with the line from the
			// gateway on its left and the line on to the stores on its right,
			// placed where the text leaves it most room, near the photo's middle
			if (ty - h / 2 >= navH + 4 && ty + h / 2 <= t.t - 8) {
				var best = null, lowest = Math.min(floorIn(cx - R - 160, cx - R), busAt > cy ? busAt - 14 : Infinity);
				for (var g = 40; g >= 20; g -= 4) {
					var colH = 3 * h + 2 * g;
					for (var top = ty + h / 2 + 24; top + colH <= lowest; top += 4) {
						var bot = top + colH;
						var minX = Math.max(inkRight(ty - h / 2, bot + 14) + 14, t.l + cw + 20 + gw / 2);
						var maxX = Math.min(photoLeft(top, bot) - 8, chipLeft(top, bot, 12)) - bw - 12;
						if (busAt) {
							var y0 = Math.min(top, busAt), y1 = Math.max(bot, busAt);
							maxX = Math.min(maxX, Math.min(photoLeft(y0, y1) - 4, chipLeft(y0, y1, 6)) - bw - 24);
							// The line on to the stores keeps clear of the text all the way down
							minX = Math.max(minX, inkRight(top, y1) + 12 - bw - 24);
						}
						var slack = maxX - minX;
						if (slack >= 10) {
							var score = Math.abs(top + colH / 2 - cy) - Math.min(slack, 60) * 2 + (40 - g) * 2;
							if (!best || score < best.score) { best = { score: score, top: top, g: g, x: Math.round(minX + Math.min(slack / 2, 40)) }; }
						}
					}
				}
				if (best) {
					svcMode = 'left';
					SERVICES.forEach(function (id, i) { addNode(id, best.x + 12 + bw / 2, best.top + h / 2 + i * (h + best.g), '', bw, h); });
					outX = best.x + 24 + bw;
					addNode('gateway', best.x, ty, '', gw, h);
					addNode('client', t.l + cw / 2, ty, '', cw, h);
				}
			}
			// Else above the photo: the gateway over the three services, with the
			// client level with the gateway
			if (!svcMode) {
				var d = bw + 24, y2 = Math.round(Math.min(p.t - 14, cy - R) - 10 - h / 2), yg = y2 - h - 24;
				var mx = cx + Math.max(0, inkRight(y2 - h / 2 - 8, y2 + h / 2 + 8) + 16 - (cx - d - bw / 2), busAt ? inkRight(y2, busAt) + 12 - (cx - d) : 0);
				var fits = yg - h / 2 >= navH + 4 && yg + h / 2 <= t.t - 8 && mx + d + bw / 2 <= W - 12 && mx - gw / 2 >= t.l + cw + 20;
				var hitsChip = chips.some(function (c) { return c.b + 18 > y2 - h / 2 && c.t - 18 < y2 + h / 2 && across(c, mx - d - bw / 2 - 12, mx + d + bw / 2 + 12); });
				if (fits && !hitsChip) {
					svcMode = 'top';
					SERVICES.forEach(function (id, i) { addNode(id, mx + (i - 1) * d, y2, '', bw, h); });
					addNode('gateway', mx, yg, '', gw, h);
					addNode('client', t.l + cw / 2, yg, '', cw, h);
					splitY = Math.round((yg + y2) / 2);
				}
			}
			// Else one row along the top: client, gateway and auth
			if (!svcMode) {
				var aw = boxWidth('auth', fs), ax = Math.min(W - 16, p.r) - aw / 2;
				if (ty - h / 2 >= navH + 4 && ty + h / 2 <= Math.min(t.t, p.t - 14, cy - R) - 8 && ax - aw / 2 >= t.l + cw + gw + 40) {
					svcMode = 'row';
					stores = null;
					addNode('client', t.l + cw / 2, ty, '', cw, h);
					addNode('auth', ax, ty, '', aw, h);
					addNode('gateway', (t.l + cw + ax - aw / 2) / 2, ty, '', gw, h);
				}
			}
			if (!svcMode) {
				nodes = {};
				return;
			}
			if (stores) {
				storeMode = stores.mode;
				busY = stores.bus;
				upX = stores.upX;
				sideX = stores.sideX;
				stores.items.forEach(function (it) { addNode(it.id, it.x, it.y, it.kind, it.w, it.h); });
			}
			routes = CALLS.map(routeFor);
			wires = wiresOf(routes);
		}
		// A request's whole way, box to box
		function routeFor(c) {
			var cl = nodes.client, gw = nodes.gateway, id = nodes[c.svc] ? c.svc : 'auth', sv = nodes[id];
			var pts = [[cl.x, cl.y], [gw.x, gw.y]], ids = ['client', 'gateway'];
			if (svcMode === 'left') {
				pts.push([gw.x, sv.y], [sv.x, sv.y]);
				ids.push(null, id);
			} else if (svcMode === 'top') {
				pts.push([gw.x, splitY], [sv.x, splitY], [sv.x, sv.y]);
				ids.push(null, null, id);
			} else {
				pts.push([sv.x, sv.y]);
				ids.push(id);
			}
			var at = pts.length - 1, a = storeMode && nodes[c.to[0]], b = a && nodes[c.to[1]];
			if (a) {
				if (svcMode === 'left') {
					pts.push([outX, sv.y], [outX, busY]);
					ids.push(null, null);
				} else {
					var jx = sv.x;
					if (busY > jogY + 40 && sv.x > dotsL && sv.x < dotsR) {
						jx = sv.x - dotsL < dotsR - sv.x ? dotsL : dotsR;
						pts.push([sv.x, jogY], [jx, jogY]);
						ids.push(null, null);
					}
					pts.push([jx, busY]);
					ids.push(null);
				}
				if (storeMode === 'right') {
					pts.push([upX, busY], [upX, a.y], [a.x, a.y]);
					ids.push(null, null, c.to[0]);
				} else {
					pts.push([a.x, busY], [a.x, a.y]);
					ids.push(null, c.to[0]);
				}
			}
			if (b) {
				if (storeMode === 'right') {
					pts.push([sideX, a.y], [sideX, b.y], [b.x, b.y]);
					ids.push(null, null, c.to[1]);
				} else {
					pts.push([b.x, b.y]);
					ids.push(c.to[1]);
				}
			}
			var r = route(pts, ids);
			// Blue until the service has it, then the colour of what it does
			r.turn = r.d[at];
			return r;
		}
		// Lay out again when the text or the photo moves (the photo grows in
		// at the start, fonts load, the window changes size)
		function check(force) {
			var s = section.getBoundingClientRect(), p = photo.getBoundingClientRect(), t = text.getBoundingClientRect();
			var k = [s.width, s.height, p.left - s.left, p.top - s.top, p.width, t.left - s.left, t.top - s.top, t.right - s.left, t.bottom - s.top].map(Math.round).join();
			if (force || k !== key) {
				key = k;
				layout();
			}
		}

		function spawn(at) {
			if (!routes.length) { return; }
			var i = Math.floor(Math.random() * CALLS.length);
			packets.push({ c: i, s: at || 0, ms: 8 + Math.floor(Math.random() * 56) });
			if (!at && nodes.client) { nodes.client.glow = 1; }
		}
		function step(dt) {
			if (!routes.length) {
				packets = [];
				return;
			}
			spawnIn -= dt;
			if (spawnIn <= 0) {
				spawn(0);
				spawnIn = 0.6 + Math.random() * 0.6;
			}
			var speed = Math.max(160, Math.min(260, W * 0.15));
			packets = packets.filter(function (pk) {
				var r = routes[pk.c], before = pk.s;
				pk.s += speed * dt;
				r.marks.forEach(function (m) {
					if (m.s > before && m.s <= pk.s && nodes[m.id]) { nodes[m.id].glow = 1; }
				});
				if (pk.s < r.len) { return true; }
				served++;
				if (lastEl) { lastEl.textContent = CALLS[pk.c].call + ' · ' + pk.ms + ' ms'; }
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
		function draw() {
			ctx.clearRect(0, 0, W, H);
			if (!routes.length) { return; }
			// Lines
			ctx.lineWidth = 1;
			ctx.strokeStyle = 'rgba(148,163,184,0.2)';
			ctx.beginPath();
			wires.forEach(function (l) {
				ctx.moveTo(l[0], l[1]);
				ctx.lineTo(l[2], l[3]);
			});
			ctx.stroke();
			// Requests
			packets.forEach(function (pk) {
				var r = routes[pk.c];
				if (!r) { return; }
				var a = pointAt(r, pk.s), b = pointAt(r, Math.max(0, pk.s - 14));
				var color = pk.s < r.turn ? COLOR.req : COLOR[CALLS[pk.c].kind];
				ctx.strokeStyle = color;
				ctx.fillStyle = color;
				ctx.lineWidth = 2;
				ctx.globalAlpha = 0.4;
				ctx.beginPath();
				ctx.moveTo(b[0], b[1]);
				ctx.lineTo(a[0], a[1]);
				ctx.stroke();
				ctx.globalAlpha = 1;
				ctx.beginPath();
				ctx.arc(a[0], a[1], 2.6, 0, Math.PI * 2);
				ctx.fill();
			});
			// Boxes on top, so requests go into them
			ctx.font = font(fs);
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
			if (!onScreen || !routes.length) { last = 0; return; }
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
			if (!raf && onScreen && !reduceMotion && routes.length) { raf = requestAnimationFrame(frame); }
		}
		function refresh(force) {
			check(force === true);
			draw();
			start();
		}

		check(true);
		if (!reduceMotion) {
			// Start with a few requests already on their way
			for (var i = 0; i < 6; i++) {
				spawn(1);
				var pk = packets[packets.length - 1];
				if (pk) { pk.s = Math.random() * routes[pk.c].len * 0.85; }
			}
		}
		draw();
		if ('ResizeObserver' in window) {
			new ResizeObserver(refresh).observe(section);
		} else {
			window.addEventListener('resize', refresh);
		}
		window.addEventListener('load', function () { setTimeout(function () { refresh(true); }, 1300); });
		if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { refresh(true); }); }
		if (hasIO) {
			new IntersectionObserver(function (entries) {
				onScreen = entries[0].isIntersecting;
				start();
			}).observe(section);
		}
		start();
	})();

	// ---------- Helpers for the canvases below ----------
	// Mixes two #rrggbb colours: t = 0 gives a, t = 1 gives b
	function mixHex(a, b, t) {
		var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16);
		var ch = function (s) { return Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t); };
		return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
	}
	// n colours running evenly through the given stops
	function ramp(stops, n) {
		var out = [];
		for (var i = 0; i < n; i++) {
			var f = i / (n - 1) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(f));
			out.push(mixHex(stops[k], stops[k + 1], f - k));
		}
		return out;
	}
	function makeBuckets(n) {
		var b = [];
		for (var i = 0; i < n; i++) { b.push([]); }
		return b;
	}
	// Draws small squares grouped by colour; each bucket holds x, y, size triples
	function drawBuckets(ctx, buckets, colors, alphas) {
		for (var b = 0; b < buckets.length; b++) {
			var list = buckets[b];
			if (!list.length) { continue; }
			ctx.fillStyle = colors[b];
			ctx.globalAlpha = alphas ? alphas[b] : 1;
			for (var q = 0; q < list.length; q += 3) {
				var s = list[q + 2];
				ctx.fillRect(list[q] - s / 2, list[q + 1] - s / 2, s, s);
			}
		}
		ctx.globalAlpha = 1;
	}
	// Sizes a canvas to a box in CSS pixels, sharp on high-density screens
	function fitCanvas(canvas, ctx, w, h) {
		var dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	}
	// An element's box relative to an ancestor, from layout offsets, so the
	// reveal animations that slide elements in do not move it
	function docPos(el) {
		var x = 0, y = 0;
		for (var e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
		return [x, y];
	}
	function boxIn(el, root) {
		var a = docPos(el), b = docPos(root), left = a[0] - b[0], top = a[1] - b[1];
		return { left: left, top: top, right: left + el.offsetWidth, bottom: top + el.offsetHeight, width: el.offsetWidth, height: el.offsetHeight };
	}

	// ---------- Call to action: a word made of particles, fed by silk ----------
	// Under the buttons about 2000 small dots form a word, "hello", then
	// "let's build", then "together", in the colours of the heading; the
	// mouse scatters them and they settle back. Two streams of fine silk
	// threads, "you" from the left edge and "me" from the right, flow in
	// and end at the word (beside the text where the sides have room, along
	// the word's line where they do not; phones get no silk). Runs only
	// while the section is on screen; with reduced motion the first word is
	// drawn once, still.
	(function () {
		var section = document.querySelector('[data-particles]');
		var host = section && section.querySelector('.hero-bg');
		var inner = section && section.querySelector('.cta-inner');
		var btns = inner && inner.querySelector('.hero-cta');
		if (!host || !btns || !document.createElement('canvas').getContext) { return; }

		var canvas = document.createElement('canvas');
		canvas.className = 'bg-canvas';
		host.insertBefore(canvas, host.firstChild);
		section.classList.add('has-words');
		var ctx = canvas.getContext('2d');
		var WORDS = ['hello', 'let\'s build', 'together'];
		var FONT = '"Poppins", "Inter", Arial, sans-serif';
		var MONO = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';
		// The heading's gradient, as a loop the colours drift along
		var PAL = ramp(['#60a5fa', '#a78bfa', '#22d3ee', '#60a5fa'], 12);
		var NT = 34, SEG = 46;
		var W = 0, H = 0, wordY = 0, ys = 0, silk = false, labels = false, gap = 4, dot = 2.2;
		var words = [], parts = [], sparks = [], wi = 0, nextAt = 0, curW = 0;
		var mx = -1e4, my = -1e4, onScreen = !hasIO, raf = 0, last = 0;
		var buckets = makeBuckets(PAL.length), pt = [0, 0];
		for (var q = 0; q < 28; q++) {
			sparks.push({ s: q % 2, i: Math.floor(Math.random() * NT), u: Math.random(), v: 0.12 + Math.random() * 0.1 });
		}

		function shuffle(a) {
			for (var i = a.length - 1; i > 0; i--) {
				var j = Math.floor(Math.random() * (i + 1)), t = a[i];
				a[i] = a[j];
				a[j] = t;
			}
			return a;
		}

		// Where the dots of a word go: it is drawn off screen at font size fs,
		// centred under the buttons, and read back every gap pixels
		function sample(word, fs) {
			var off = document.createElement('canvas'), o = off.getContext('2d');
			o.font = '800 ' + fs + 'px ' + FONT;
			var tw = Math.ceil(o.measureText(word).width);
			off.width = tw + 12;
			off.height = Math.ceil(fs * 1.35);
			o.font = '800 ' + fs + 'px ' + FONT;
			o.textAlign = 'center';
			o.textBaseline = 'middle';
			o.fillStyle = '#fff';
			o.fillText(word, off.width / 2, off.height / 2);
			var data = o.getImageData(0, 0, off.width, off.height).data, pts = [];
			var x0 = W / 2 - off.width / 2, y0 = wordY - off.height / 2, j = gap * 0.5;
			for (var y = 0; y < off.height; y += gap) {
				for (var x = 0; x < off.width; x += gap) {
					if (data[(y * off.width + x) * 4 + 3] > 130) {
						pts.push([x0 + x + (Math.random() - 0.5) * j, y0 + y + (Math.random() - 0.5) * j]);
					}
				}
			}
			return { pts: shuffle(pts), w: tw };
		}

		// Sends every dot to its place in the current word
		function aim(kick) {
			var s = words[wi], pts = s && s.pts;
			if (!pts || !pts.length) { return; }
			var left = W / 2 - s.w / 2;
			for (var i = 0; i < parts.length; i++) {
				var g = pts[i % pts.length], p = parts[i];
				p.tx = g[0];
				p.ty = g[1];
				p.rel = (g[0] - left) / s.w;
				if (kick) {
					p.vx += (Math.random() - 0.5) * 7;
					p.vy += (Math.random() - 0.5) * 7;
				}
			}
		}

		function size() {
			var n = boxIn(inner, section), b = boxIn(btns, section);
			W = section.offsetWidth;
			H = section.offsetHeight;
			fitCanvas(canvas, ctx, W, H);
			var top = b.bottom + 24, bottom = H - (W < 640 ? 22 : 34);
			wordY = (top + bottom) / 2;
			silk = W >= 640;
			labels = n.left >= 200;
			ys = labels ? n.top + n.height * 0.5 : wordY;
			gap = W < 640 ? 3 : 4;
			dot = W < 640 ? 1.8 : 2.2;
			var maxW = Math.min(W - 40, 880), fs0 = Math.min(150, (bottom - top) * 0.8);
			var probe = document.createElement('canvas').getContext('2d');
			probe.font = '800 ' + fs0 + 'px ' + FONT;
			words = WORDS.map(function (word) {
				return sample(word, Math.floor(fs0 * Math.min(1, maxW / probe.measureText(word).width)));
			});
			var count = 0;
			words.forEach(function (s) { count = Math.max(count, s.pts.length); });
			count = Math.min(2600, count);
			while (parts.length < count) {
				parts.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.8, y: wordY + (Math.random() - 0.5) * 200, vx: 0, vy: 0, tx: W / 2, ty: wordY, rel: 0.5 });
			}
			parts.length = count;
			aim(false);
			if (!curW || reduceMotion) { curW = words[wi].w; }
		}

		// A point on silk thread i of side s (0 left, 1 right); u runs from
		// 0 at the edge to 1 at the word. The mouse pushes threads aside.
		function threadPt(s, i, u, sec) {
			var sg = s ? 1 : -1, f = i / (NT - 1) - 0.5, a = 1 - u;
			var x0 = s ? W + 20 : -20, x3 = W / 2 + sg * (curW / 2 + 18);
			var x1 = x0 + (x3 - x0) * 0.45, x2 = x0 + (x3 - x0) * 0.78;
			var x = a * a * a * x0 + 3 * a * a * u * x1 + 3 * a * u * u * x2 + u * u * u * x3;
			var y = (a * a * a + 3 * a * a * u) * ys + (3 * a * u * u + u * u * u) * wordY;
			y += f * (a * a * 70 + 3) + Math.sin(u * 7 - sec * 1.6 + i * 0.23 + s * 1.7) * a * 14;
			var dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
			if (d2 < 8100) {
				var d = Math.sqrt(d2) || 1, k = (90 - d) / 90;
				x += dx / d * k * k * 30;
				y += dy / d * k * k * 30;
			}
			pt[0] = x;
			pt[1] = y;
			return pt;
		}

		function move(dt) {
			var f = Math.min(2.5, dt * 60), damp = Math.pow(0.88, f);
			for (var i = 0; i < parts.length; i++) {
				var p = parts[i];
				p.vx += (p.tx - p.x) * 0.012 * f;
				p.vy += (p.ty - p.y) * 0.012 * f;
				var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
				if (d2 < 4900) {
					var d = Math.sqrt(d2) || 1, k = (70 - d) / 70 * 2.6 * f;
					p.vx += dx / d * k;
					p.vy += dy / d * k;
				}
				p.vx *= damp;
				p.vy *= damp;
				p.x += p.vx * f;
				p.y += p.vy * f;
			}
			if (words[wi]) { curW += (words[wi].w - curW) * Math.min(1, dt * 3); }
		}

		function render(t, dt) {
			var sec = t / 1000, i, k;
			ctx.clearRect(0, 0, W, H);
			if (silk) {
				ctx.globalCompositeOperation = 'lighter';
				ctx.lineWidth = 1;
				for (var s = 0; s < 2; s++) {
					var x0 = s ? W + 20 : -20, x3 = W / 2 + (s ? 1 : -1) * (curW / 2 + 18), c = s ? '167,139,250' : '96,165,250';
					var grad = ctx.createLinearGradient(x0, ys, x3, wordY);
					grad.addColorStop(0, 'rgba(' + c + ',0.17)');
					grad.addColorStop(0.75, 'rgba(' + c + ',0.17)');
					grad.addColorStop(1, 'rgba(' + c + ',0)');
					ctx.strokeStyle = grad;
					for (i = 0; i < NT; i++) {
						ctx.beginPath();
						for (k = 0; k <= SEG; k++) {
							threadPt(s, i, k / SEG, sec);
							if (k) { ctx.lineTo(pt[0], pt[1]); } else { ctx.moveTo(pt[0], pt[1]); }
						}
						ctx.stroke();
					}
				}
				// Bright sparks ride the threads to the word
				for (i = 0; i < sparks.length; i++) {
					var sp = sparks[i];
					sp.u += sp.v * dt;
					if (sp.u > 1) {
						sp.u -= 1;
						sp.i = Math.floor(Math.random() * NT);
					}
					threadPt(sp.s, sp.i, sp.u, sec);
					ctx.globalAlpha = Math.min(1, (1 - sp.u) * 4) * 0.9;
					ctx.fillStyle = sp.s ? '#ddd6fe' : '#bfdbfe';
					ctx.fillRect(pt[0] - 1.1, pt[1] - 1.1, 2.2, 2.2);
				}
				ctx.globalAlpha = 1;
				ctx.globalCompositeOperation = 'source-over';
			}
			for (k = 0; k < buckets.length; k++) { buckets[k].length = 0; }
			var shift = sec * 0.06;
			for (i = 0; i < parts.length; i++) {
				var p = parts[i], ci = Math.floor(((p.rel * 0.6 + shift) % 1 + 1) % 1 * PAL.length);
				buckets[Math.min(PAL.length - 1, ci)].push(p.x, p.y, dot);
			}
			drawBuckets(ctx, buckets, PAL);
			if (labels) {
				ctx.font = '12px ' + MONO;
				ctx.textBaseline = 'middle';
				ctx.fillStyle = 'rgba(148,163,184,0.7)';
				ctx.textAlign = 'left';
				ctx.fillText('you', 16, ys - 56);
				ctx.textAlign = 'right';
				ctx.fillText('me', W - 16, ys - 56);
			}
		}

		function frame(t) {
			raf = 0;
			if (!onScreen) { last = 0; return; }
			var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
			last = t;
			if (!nextAt) { nextAt = t + 4200; }
			if (t >= nextAt) {
				wi = (wi + 1) % words.length;
				aim(true);
				nextAt = t + 4200;
			}
			move(dt);
			render(t, dt);
			raf = requestAnimationFrame(frame);
		}
		function start() {
			if (!raf && onScreen && !reduceMotion) { raf = requestAnimationFrame(frame); }
		}
		function settle() {
			parts.forEach(function (p) { p.x = p.tx; p.y = p.ty; });
		}

		section.addEventListener('mousemove', function (e) {
			var r = section.getBoundingClientRect();
			mx = e.clientX - r.left;
			my = e.clientY - r.top;
		});
		section.addEventListener('mouseleave', function () {
			mx = -1e4;
			my = -1e4;
		});

		var resized = function () {
			size();
			if (reduceMotion) { settle(); }
			render(performance.now(), 0);
		};
		resized();
		if ('ResizeObserver' in window) {
			new ResizeObserver(resized).observe(section);
		} else {
			window.addEventListener('resize', resized);
		}
		// The word is drawn in Poppins: read it again once the font is in
		if (document.fonts && document.fonts.load) {
			document.fonts.load('800 100px Poppins').then(resized, function () {});
		}
		if (hasIO) {
			new IntersectionObserver(function (entries) {
				onScreen = entries[0].isIntersecting;
				start();
			}).observe(section);
		}
		start();
	})();

	// ---------- About: glowing points that change shape ----------
	// Beside the introduction, where the text leaves room: 1400 points form
	// a ball, then a ring, a DNA helix and a cube, turning on their own and
	// with the mouse. Hidden where there is no room. Runs only while the
	// section is on screen; with reduced motion the helix is drawn once,
	// still.
	(function () {
		var section = document.querySelector('.colorlib-about');
		var intro = section && section.querySelector('.about-desc');
		var stats = section && section.querySelector('.stats-row');
		if (!intro || !stats || !document.createElement('canvas').getContext) { return; }
		var paras = intro.querySelectorAll('p');
		var meta = intro.querySelector('.heading-meta') || intro;

		var canvas = document.createElement('canvas');
		canvas.className = 'about-cloud';
		canvas.setAttribute('aria-hidden', 'true');
		section.appendChild(canvas);
		var ctx = canvas.getContext('2d');
		var N = 1400, TAU = Math.PI * 2;
		var DARK = ramp(['#4f46e5', '#e0e7ff'], 6), LIGHT = ramp(['#c7d2fe', '#4338ca'], 6);
		var A_DARK = [0.35, 0.47, 0.59, 0.71, 0.83, 0.95], A_LIGHT = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
		var buckets = makeBuckets(6), edges = [];
		var box = 0, scale = 0, fits = false;
		var cur = [], from = [], to = [], shape = 0, morphAt = -1e9, nextAt = 0;
		var rx = -0.35, ry = 0.5, tx = -0.35, ty = 0.5, auto = true, idle = 0;
		var onScreen = !hasIO, raf = 0, last = 0;

		for (var c0 = 0; c0 < 8; c0++) {
			[1, 2, 4].forEach(function (b) {
				if (!(c0 & b)) { edges.push([c0, c0 | b]); }
			});
		}
		function corner(c) {
			return [(c & 1 ? 0.62 : -0.62), (c & 2 ? 0.62 : -0.62), (c & 4 ? 0.62 : -0.62)];
		}
		// Point i of each shape, all about two units across
		var SHAPES = [
			function (i) {
				var y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
				return [Math.cos(a) * r * 0.95, y * 0.95, Math.sin(a) * r * 0.95];
			},
			function (i) {
				var u = TAU * i / N, v = TAU * ((i * 0.618034) % 1), r = 0.72 + 0.3 * Math.cos(v);
				return [r * Math.cos(u), 0.3 * Math.sin(v), r * Math.sin(u)];
			},
			function (i) {
				var ns = Math.floor(N * 0.7);
				if (i < ns) {
					var q = i / ns, a = q * 2 * TAU + (i % 2) * Math.PI;
					return [0.42 * Math.cos(a), -1 + 2 * q, 0.42 * Math.sin(a)];
				}
				var y = -0.93 + ((i - ns) % 14) * 0.143, a2 = (y + 1) * Math.PI * 2, f = ((i * 0.618034) % 1) * 2 - 1;
				return [0.42 * f * Math.cos(a2), y, 0.42 * f * Math.sin(a2)];
			},
			function (i) {
				var e = edges[i % 12], q = (i * 0.618034) % 1, A = corner(e[0]), B = corner(e[1]);
				return [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q];
			}
		];
		for (var i0 = 0; i0 < N; i0++) {
			var p0 = SHAPES[reduceMotion ? 2 : 0](i0);
			cur.push(p0.slice());
			from.push(p0.slice());
			to.push(p0.slice());
		}

		// The room right of the introduction's paragraphs, above the stats
		function layout() {
			var right = 0;
			for (var k = 0; k < paras.length; k++) { right = Math.max(right, boxIn(paras[k], section).right); }
			var top = boxIn(meta, section).top, bottom = boxIn(stats, section).top - 18;
			var left = right + 28, edge = section.offsetWidth - 24;
			box = Math.floor(Math.min(edge - left, bottom - top, 380));
			fits = box >= 210;
			canvas.style.display = fits ? '' : 'none';
			if (!fits) { return; }
			canvas.style.left = Math.round((left + edge) / 2 - box / 2) + 'px';
			canvas.style.top = Math.round((top + bottom) / 2 - box / 2) + 'px';
			canvas.style.width = box + 'px';
			canvas.style.height = box + 'px';
			fitCanvas(canvas, ctx, box, box);
			scale = box * 0.34;
		}

		function render(t) {
			if (!fits) { return; }
			var dark = isDark();
			var e = Math.min(1, (t - morphAt) / 1300);
			e = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
			var cA = Math.cos(rx), sA = Math.sin(rx), cB = Math.cos(ry), sB = Math.sin(ry), c = box / 2, ps = box / 340;
			for (var k = 0; k < 6; k++) { buckets[k].length = 0; }
			for (var i = 0; i < N; i++) {
				var f = from[i], g = to[i], p = cur[i];
				p[0] = f[0] + (g[0] - f[0]) * e;
				p[1] = f[1] + (g[1] - f[1]) * e;
				p[2] = f[2] + (g[2] - f[2]) * e;
				var x1 = p[0] * cB + p[2] * sB, z1 = -p[0] * sB + p[2] * cB;
				var y2 = p[1] * cA - z1 * sA, z2 = p[1] * sA + z1 * cA, kk = 3 / (z2 + 3.2);
				var d = Math.max(0, Math.min(5, Math.floor((1 - z2) * 2.6)));
				buckets[d].push(c + x1 * scale * kk, c - y2 * scale * kk, (1 + kk) * ps);
			}
			ctx.clearRect(0, 0, box, box);
			ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
			drawBuckets(ctx, buckets, dark ? DARK : LIGHT, dark ? A_DARK : A_LIGHT);
			ctx.globalCompositeOperation = 'source-over';
		}

		function frame(t) {
			raf = 0;
			if (!onScreen || !fits) { last = 0; return; }
			var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
			last = t;
			if (t >= nextAt) {
				if (nextAt) {
					shape = (shape + 1) % SHAPES.length;
					for (var i = 0; i < N; i++) {
						from[i] = cur[i].slice();
						to[i] = SHAPES[shape](i);
					}
					morphAt = t;
				}
				nextAt = t + 4000;
			}
			if (auto) { ty += dt * 0.5; }
			var ease = Math.min(1, dt * 4);
			rx += (tx - rx) * ease;
			ry += (ty - ry) * ease;
			render(t);
			raf = requestAnimationFrame(frame);
		}
		function start() {
			if (!raf && onScreen && fits && !reduceMotion) { raf = requestAnimationFrame(frame); }
		}

		section.addEventListener('mousemove', function (e) {
			var r = section.getBoundingClientRect();
			var want = ((e.clientX - r.left) / r.width - 0.5) * 3;
			// Turn the short way from wherever the spin has got to
			ty = want + Math.round((ry - want) / TAU) * TAU;
			tx = -0.35 + ((e.clientY - r.top) / r.height - 0.5) * 0.8;
			auto = false;
			clearTimeout(idle);
			idle = setTimeout(function () { auto = true; }, 1600);
		});

		var relayout = function () {
			layout();
			render(performance.now());
			start();
		};
		relayout();
		if ('ResizeObserver' in window) {
			new ResizeObserver(relayout).observe(section);
		} else {
			window.addEventListener('resize', relayout);
		}
		window.addEventListener('load', relayout);
		if (document.fonts && document.fonts.ready) { document.fonts.ready.then(relayout); }
		// Colours follow the theme switch, also when nothing is moving
		if ('MutationObserver' in window) {
			new MutationObserver(function () { render(performance.now()); }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
		}
		if (hasIO) {
			new IntersectionObserver(function (entries) {
				onScreen = entries[0].isIntersecting;
				if (onScreen) { canvas.classList.add('is-visible'); }
				start();
			}).observe(section);
		} else {
			canvas.classList.add('is-visible');
		}
	})();

	// ---------- Ripple dots behind the hero and the call to action ----------
	// A faint grid of dots. Moving the mouse over the section sends rings
	// through it like ripples on water, a tap does too, and now and then a
	// drop falls on its own. The grid sits under the section's other canvas.
	// Runs only while the section is on screen; with reduced motion the grid
	// is drawn once, still.
	function rippleDots(section) {
		var host = section && section.querySelector('.hero-bg');
		if (!host || !document.createElement('canvas').getContext) { return; }
		var canvas = document.createElement('canvas');
		canvas.className = 'bg-canvas';
		host.insertBefore(canvas, host.firstChild);
		var ctx = canvas.getContext('2d');
		var COLS = ramp(['#3b4a63', '#c4b5fd'], 6), ALPHA = [0.55, 0.66, 0.76, 0.85, 0.93, 1];
		var buckets = makeBuckets(6);
		var W = 0, H = 0, gap = 16, cols = 0, rows = 0, ox = 0, oy = 0;
		var rings = [], lastX = -1e4, lastY = -1e4, lastMove = -1e4, nextDrop = 0;
		var onScreen = !hasIO, raf = 0;

		function size() {
			W = section.offsetWidth;
			H = section.offsetHeight;
			fitCanvas(canvas, ctx, W, H);
			gap = W < 640 ? 14 : 16;
			cols = Math.floor(W / gap) + 1;
			rows = Math.floor(H / gap) + 1;
			ox = (W - (cols - 1) * gap) / 2;
			oy = (H - (rows - 1) * gap) / 2;
		}
		function ring(x, y, t, a) {
			rings.push({ x: x, y: y, t: t, a: a });
			if (rings.length > 24) { rings.shift(); }
		}
		function render(t) {
			ctx.clearRect(0, 0, W, H);
			rings = rings.filter(function (g) { return t - g.t < 3600; });
			for (var b = 0; b < 6; b++) { buckets[b].length = 0; }
			for (var j = 0; j < rows; j++) {
				for (var i = 0; i < cols; i++) {
					var x = ox + i * gap, y = oy + j * gap, dx = 0, dy = 0, lift = 0;
					for (var k = 0; k < rings.length; k++) {
						var g = rings[k], age = (t - g.t) / 1000, ux = x - g.x, uy = y - g.y;
						var dist = Math.sqrt(ux * ux + uy * uy) || 1, s = dist - age * 120;
						if (s > 70 || s < -100) { continue; }
						var wave = Math.exp(-s * s / 1100 - age * 0.9) * g.a * Math.cos(s * 0.2);
						lift += Math.abs(wave);
						dx += ux / dist * wave * 7;
						dy += uy / dist * wave * 7;
					}
					var lv = Math.min(1, lift * 1.5);
					buckets[Math.min(5, Math.floor(lv * 5.99))].push(x + dx, y + dy, 1.5 + lv * 2);
				}
			}
			drawBuckets(ctx, buckets, COLS, ALPHA);
		}
		function frame(t) {
			raf = 0;
			if (!onScreen) { return; }
			if (t >= nextDrop) {
				if (t - lastMove > 1500) { ring(W * (0.06 + Math.random() * 0.88), H * (0.1 + Math.random() * 0.82), t, 1.1); }
				nextDrop = t + 900 + Math.random() * 700;
			}
			render(t);
			raf = requestAnimationFrame(frame);
		}
		function start() {
			if (!raf && onScreen && !reduceMotion) { raf = requestAnimationFrame(frame); }
		}

		section.addEventListener('mousemove', function (e) {
			var r = section.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
			lastMove = performance.now();
			if (Math.abs(x - lastX) + Math.abs(y - lastY) > 24) {
				ring(x, y, lastMove, 0.9);
				lastX = x;
				lastY = y;
			}
		});
		section.addEventListener('pointerdown', function (e) {
			if (e.pointerType === 'mouse') { return; }
			var r = section.getBoundingClientRect();
			ring(e.clientX - r.left, e.clientY - r.top, performance.now(), 1);
		});

		var resized = function () {
			size();
			render(performance.now());
		};
		resized();
		if ('ResizeObserver' in window) {
			new ResizeObserver(resized).observe(section);
		} else {
			window.addEventListener('resize', resized);
		}
		if (hasIO) {
			new IntersectionObserver(function (entries) {
				onScreen = entries[0].isIntersecting;
				start();
			}).observe(section);
		}
		start();
	}
	rippleDots(document.querySelector('[data-diagram]'));
	rippleDots(document.querySelector('[data-particles]'));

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
