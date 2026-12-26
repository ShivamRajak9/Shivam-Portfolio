// Page behaviour on top of the theme's main.js: intro screen, theme switch,
// top bar state, scroll progress, back-to-top, mobile contact bar, typing line,
// count-up stats, heading and group reveals, the experience timeline line,
// "Show more", card tilt, cursor ring and magnetic buttons.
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
