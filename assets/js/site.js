/* ==========================================================================
   site.js — theme toggle, mobile menu, table-of-contents highlighting
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- theme ---------- */
  var STORE = 'my-notes-theme';
  var saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) { /* private mode */ }
  if (saved === 'dark' || saved === 'light') {
    document.documentElement.setAttribute('data-theme', saved);
  }

  function currentTheme() {
    var attr = document.documentElement.getAttribute('data-theme');
    if (attr) return attr;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function paintToggle(btn) {
    btn.textContent = currentTheme() === 'dark' ? '☀ Light' : '☾ Dark';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var toggle = document.getElementById('theme-toggle');
    if (toggle) {
      paintToggle(toggle);
      toggle.addEventListener('click', function () {
        var next = currentTheme() === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem(STORE, next); } catch (e) { /* ignore */ }
        paintToggle(toggle);
      });
    }

    /* ---------- mobile sidebar ---------- */
    var menuBtn = document.getElementById('menu-toggle');
    var sidebar = document.querySelector('.sidebar');
    if (menuBtn && sidebar) {
      menuBtn.addEventListener('click', function () { sidebar.classList.toggle('open'); });
      sidebar.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') sidebar.classList.remove('open');
      });
    }

    /* ---------- active section in the TOC ---------- */
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
    if (!tocLinks.length) return;

    var map = {};
    var sections = [];
    tocLinks.forEach(function (a) {
      var id = a.getAttribute('href').replace('#', '');
      var sec = document.getElementById(id);
      if (sec) { map[id] = a; sections.push(sec); }
    });
    if (!sections.length) return;

    function highlight() {
      var best = null;
      var line = 120;
      sections.forEach(function (sec) {
        if (sec.getBoundingClientRect().top <= line) best = sec;
      });
      if (!best) best = sections[0];
      tocLinks.forEach(function (a) { a.classList.remove('active'); });
      if (map[best.id]) map[best.id].classList.add('active');
    }

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { highlight(); ticking = false; });
    }, { passive: true });

    highlight();
  });
})();
