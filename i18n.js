/* Переключатель RU / TR для главной страницы портфолио.
   Русский текст остаётся в разметке; турецкий берётся из i18n-tr.js по точному совпадению текста.
   ?lang=tr в адресе открывает сайт сразу на турецком; выбор запоминается. */
(function () {
  var TR = window.I18N_TR || {};
  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };
  var originals = new WeakMap();
  var lang = 'ru';

  function translateNode(n) {
    var p = n.parentElement;
    if (!p || p.tagName === 'SCRIPT' || p.tagName === 'STYLE') return;
    if (originals.has(n)) {
      var prev = originals.get(n);
      if (n.nodeValue !== prev.ru && n.nodeValue !== prev.tr) originals.delete(n);
    }
    if (!originals.has(n)) {
      var key = norm(n.nodeValue);
      if (!key || !Object.prototype.hasOwnProperty.call(TR, key)) {
        // текст с почтой в тосте: «Почта скопирована: …»
        var m = key && key.match(/^(Почта скопирована:|Почта:)\s(.+)$/);
        if (!m) return;
        originals.set(n, { ru: n.nodeValue, tr: TR[m[1]] + ' ' + m[2] });
      } else {
        var lead = n.nodeValue.match(/^\s*/)[0], tail = n.nodeValue.match(/\s*$/)[0];
        originals.set(n, { ru: n.nodeValue, tr: lead + TR[key] + tail });
      }
    }
    var o = originals.get(n);
    var want = lang === 'tr' ? o.tr : o.ru;
    if (n.nodeValue !== want) n.nodeValue = want;
  }

  function walk(root) {
    if (root.nodeType === 3) { translateNode(root); return; }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) translateNode(n);
    if (root.querySelectorAll) {
      root.querySelectorAll('[alt],[aria-label],[title]').forEach(function (el) {
        ['alt', 'aria-label', 'title'].forEach(function (a) {
          var v = el.getAttribute(a); if (!v) return;
          var store = 'data-ru-' + a;
          if (!el.hasAttribute(store)) {
            if (!Object.prototype.hasOwnProperty.call(TR, norm(v))) return;
            el.setAttribute(store, v);
          }
          var ru = el.getAttribute(store);
          el.setAttribute(a, lang === 'tr' ? TR[norm(ru)] : ru);
        });
      });
    }
  }

  function paintSwitch() {
    document.querySelectorAll('.lang-sw button').forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.style.background = on ? '#111' : 'transparent';
      b.style.color = on ? '#fff' : '#525252';
      b.setAttribute('aria-pressed', on);
    });
  }

  function setLang(l) {
    lang = l;
    document.documentElement.lang = l;
    walk(document.body);
    document.title = l === 'tr' ? 'Alina Rysmendieva — UX/UI tasarımcı' : 'Портфолио Алины';
    paintSwitch();
    try { localStorage.setItem('alina-lang', l); } catch (e) {}
  }
  window.setSiteLang = setLang;

  function addSwitch() {
    var bar = document.querySelector('header[data-purpose="site-navigation"] .rounded-full.shadow-sm');
    var box = document.createElement('div');
    box.className = 'lang-sw';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Язык / Dil');
    box.style.cssText = 'display:flex;gap:2px;margin-right:2px';
    ['ru', 'tr'].forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = l.toUpperCase();
      b.setAttribute('data-lang', l);
      b.style.cssText = 'border:0;border-radius:999px;padding:0 10px;height:32px;font:700 12px/1 "Plus Jakarta Sans",sans-serif;letter-spacing:.06em;cursor:pointer';
      b.addEventListener('click', function () { setLang(l); });
      box.appendChild(b);
    });
    if (bar) bar.insertBefore(box, bar.firstChild);
    else { box.style.cssText += ';position:fixed;top:12px;right:12px;z-index:60;background:#fff;border-radius:999px;padding:4px;box-shadow:0 1px 4px rgba(0,0,0,.15)'; document.body.appendChild(box); }
  }

  function init() {
    addSwitch();
    var l = 'ru';
    try {
      var q = new URLSearchParams(location.search).get('lang');
      var s = localStorage.getItem('alina-lang');
      l = (q === 'tr' || q === 'ru') ? q : ((s === 'tr' || s === 'ru') ? s : 'ru');
    } catch (e) {}
    setLang(l);
    new MutationObserver(function (list) {
      if (lang !== 'tr') return;
      list.forEach(function (m) {
        if (m.type === 'characterData') { translateNode(m.target); return; }
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) walk(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
