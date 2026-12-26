// UX extras: scroll progress, back-to-top, mobile contact bar, typing line,
// count-up stats, "Show more" in experience, card tilt, in-page scroll links.
(function () {
	'use strict';

	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

	// ---------- Scroll progress, back-to-top, mobile bar ----------
	var progress = document.querySelector('.scroll-progress');
	var toTop = document.querySelector('.back-to-top');
	var mobileBar = document.querySelector('.mobile-cta');

	function onScroll() {
		var doc = document.documentElement;
		var max = doc.scrollHeight - doc.clientHeight;
		var y = window.pageYOffset || doc.scrollTop;
		if (progress) {
			progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
		}
		if (toTop) {
			toTop.classList.toggle('is-visible', y > 500);
		}
		if (mobileBar) {
			mobileBar.classList.toggle('is-visible', y > 300);
		}
	}
	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	if (toTop) {
		toTop.addEventListener('click', function () {
			window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
		});
	}

	// ---------- In-page links: <a data-goto="contact"> ----------
	document.querySelectorAll('[data-goto]').forEach(function (link) {
		link.addEventListener('click', function (e) {
			var target = document.querySelector('[data-section="' + link.getAttribute('data-goto') + '"]');
			if (!target) { return; }
			e.preventDefault();
			var top = target.getBoundingClientRect().top + window.pageYOffset;
			window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
		});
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
	var counters = document.querySelectorAll('[data-count]');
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
	if ('IntersectionObserver' in window && counters.length) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (en.isIntersecting) {
					runCount(en.target);
					io.unobserve(en.target);
				}
			});
		}, { threshold: 0.6 });
		counters.forEach(function (el) { io.observe(el); });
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
		});
		label();
		list.parentNode.insertBefore(btn, list.nextSibling);
	});

	// ---------- 3D tilt on cards (mouse only) ----------
	if (canHover && !reduceMotion) {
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
	}
}());
