// Small UX extras: scroll progress bar, back-to-top button, rotating hero words.
(function () {
	'use strict';

	var progress = document.querySelector('.scroll-progress');
	var toTop = document.querySelector('.back-to-top');

	function onScroll() {
		var doc = document.documentElement;
		var max = doc.scrollHeight - doc.clientHeight;
		var y = window.pageYOffset || doc.scrollTop;
		if (progress) {
			progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
		}
		if (toTop) {
			toTop.classList.toggle('show', y > 500);
		}
	}
	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	if (toTop) {
		toTop.addEventListener('click', function () {
			window.scrollTo({ top: 0, behavior: 'smooth' });
		});
	}

	var rotator = document.querySelector('.hero-rotator');
	if (rotator) {
		var words = (rotator.getAttribute('data-words') || '').split('|');
		var i = 0;
		var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		var show = function () {
			rotator.innerHTML = '<span class="word">' + words[i] + '</span>';
			i = (i + 1) % words.length;
		};
		show();
		if (!reduce && words.length > 1) {
			setInterval(show, 2200);
		}
	}
}());
