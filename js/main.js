// Core page behaviour without libraries: scroll reveals, the mobile menu,
// menu links that scroll to their section, the menu item that follows the
// scroll, and the education accordion.
(function () {
	'use strict';

	var body = document.body;
	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var NAV_OFFSET = 64;

	// ---------- Scroll reveals ----------
	// An .animate-box comes in once its top passes 85% down the screen, from
	// the side named in data-animate-effect (fadeInLeft, fadeInRight) or else
	// from below (fadeInUp).
	// A menu link can jump past many boxes at once: boxes already scrolled
	// past appear at once, the rest come in quickly one after another, so the
	// section you land on never waits.
	var boxes = document.querySelectorAll('.animate-box');
	var flushTimer = 0;

	function flushReveals() {
		flushTimer = 0;
		var k = 0;
		document.querySelectorAll('.animate-box.item-animate').forEach(function (el) {
			el.classList.remove('item-animate');
			if (el.getBoundingClientRect().bottom < 0) {
				el.classList.add('animated', 'reveal-done');
				return;
			}
			setTimeout(function () {
				var effect = el.getAttribute('data-animate-effect');
				if (effect !== 'fadeInLeft' && effect !== 'fadeInRight') { effect = 'fadeInUp'; }
				el.classList.add(effect, 'animated');
			}, Math.min(k++, 4) * 120);
		});
	}
	function reveal(el) {
		if (el.classList.contains('animated') || el.classList.contains('item-animate')) { return; }
		el.classList.add('item-animate');
		if (!flushTimer) { flushTimer = setTimeout(flushReveals, 100); }
	}

	if ('IntersectionObserver' in window) {
		var revealIO = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (en.isIntersecting || en.boundingClientRect.bottom < 0) {
					revealIO.unobserve(en.target);
					reveal(en.target);
				}
			});
		}, { rootMargin: '0px 0px -15% 0px' });
		boxes.forEach(function (el) { revealIO.observe(el); });
	} else {
		boxes.forEach(function (el) { el.classList.add('animated', 'reveal-done'); });
	}

	// ---------- Mobile menu ----------
	var toggle = document.querySelector('.js-colorlib-nav-toggle');

	function closeMenu() {
		body.classList.remove('offcanvas');
		if (toggle) {
			toggle.classList.remove('active');
			toggle.setAttribute('aria-expanded', 'false');
			toggle.setAttribute('aria-label', 'Open menu');
		}
	}
	if (toggle) {
		toggle.addEventListener('click', function (e) {
			e.preventDefault();
			if (body.classList.contains('offcanvas')) {
				closeMenu();
			} else {
				toggle.classList.add('active');
				toggle.setAttribute('aria-expanded', 'true');
				toggle.setAttribute('aria-label', 'Close menu');
				body.classList.add('offcanvas');
			}
		});
	}
	// A click outside the menu, or any scroll, closes it
	document.addEventListener('click', function (e) {
		if (body.classList.contains('offcanvas') && !e.target.closest('#site-nav, .js-colorlib-nav-toggle')) {
			closeMenu();
		}
	});
	window.addEventListener('scroll', function () {
		if (body.classList.contains('offcanvas')) { closeMenu(); }
	}, { passive: true });

	// ---------- Menu links scroll to their section ----------
	document.querySelectorAll('#navbar a[data-nav-section]').forEach(function (link) {
		link.addEventListener('click', function (e) {
			e.preventDefault();
			var target = document.querySelector('[data-section="' + link.getAttribute('data-nav-section') + '"]');
			if (target) {
				var top = target.getBoundingClientRect().top + window.pageYOffset - NAV_OFFSET;
				window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
			}
			closeMenu();
		});
	});

	// ---------- The menu item follows the scroll ----------
	// The active section is the last one whose top has passed 150px from the
	// top of the screen.
	var sections = document.querySelectorAll('section[data-section]');
	var navItems = document.querySelectorAll('#navbar > ul > li');
	var current = '';
	var navTicking = false;

	function updateNav() {
		navTicking = false;
		var name = '';
		for (var i = 0; i < sections.length; i++) {
			if (sections[i].getBoundingClientRect().top <= 150) { name = sections[i].getAttribute('data-section'); }
		}
		if (!name || name === current) { return; }
		current = name;
		navItems.forEach(function (li) {
			var a = li.querySelector('a[data-nav-section]');
			li.classList.toggle('active', !!a && a.getAttribute('data-nav-section') === name);
		});
	}
	function requestNav() {
		if (!navTicking) {
			navTicking = true;
			window.requestAnimationFrame(updateNav);
		}
	}
	window.addEventListener('scroll', requestNav, { passive: true });
	window.addEventListener('resize', requestNav);
	window.addEventListener('load', requestNav);
	updateNav();

	// ---------- Education accordion ----------
	// <a data-toggle="collapse" href="#panel" data-parent="#group"> opens its
	// panel with a height animation and closes the others in the group.
	function setPanel(panel, open) {
		document.querySelectorAll('[data-toggle="collapse"][href="#' + panel.id + '"]').forEach(function (link) {
			link.classList.toggle('collapsed', !open);
			link.setAttribute('aria-expanded', open ? 'true' : 'false');
		});
		panel.setAttribute('aria-expanded', open ? 'true' : 'false');
		var finish = function () {
			panel.classList.remove('collapsing');
			panel.classList.add('collapse');
			panel.classList.toggle('in', open);
			panel.style.height = '';
		};
		if (reduceMotion) { finish(); return; }
		var from = open ? 0 : panel.getBoundingClientRect().height;
		panel.classList.remove('collapse', 'in');
		panel.classList.add('collapsing');
		panel.style.height = from + 'px';
		void panel.offsetHeight;
		panel.style.height = (open ? panel.scrollHeight : 0) + 'px';
		var done = false;
		var end = function (e) {
			if (done || (e && (e.target !== panel || e.propertyName !== 'height'))) { return; }
			done = true;
			panel.removeEventListener('transitionend', end);
			finish();
		};
		panel.addEventListener('transitionend', end);
		setTimeout(end, 450);
	}
	document.querySelectorAll('[data-toggle="collapse"]').forEach(function (link) {
		link.addEventListener('click', function (e) {
			e.preventDefault();
			var panel = document.querySelector(link.getAttribute('href'));
			if (!panel || panel.classList.contains('collapsing')) { return; }
			var opening = !panel.classList.contains('in');
			var group = link.getAttribute('data-parent') && document.querySelector(link.getAttribute('data-parent'));
			if (opening && group) {
				group.querySelectorAll('.panel-collapse.in').forEach(function (other) {
					if (other !== panel) { setPanel(other, false); }
				});
			}
			setPanel(panel, opening);
		});
	});
}());
