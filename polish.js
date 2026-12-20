/* Pocket Garage polish layer — polish.js (v1, Dec 20 2026). Shared
   native-feel layer for all Pocket Garage PWAs + landing; vendor
   verbatim, do not fork. Companion polish.css carries the full
   integration recipe (anti-flash inline style, splash markup,
   script order, sw.js ASSETS, ?tab= shortcuts) in its header.
   Additive, zero network calls, offline-safe, feature-detected; if
   this file fails to load the app is exactly as before.
   <body> opt-outs: data-pg-no-haptics (GPS: no auto-bind, explicit
   haptic() works), data-pg-no-panel-anim, data-pg-no-install.
   API: haptic/setHaptics/viewTransition/skeleton/clearSkeleton/
   canInstall/install. */
(function () {
'use strict';
var doc = document, win = window, start = Date.now(), reduced = false;
try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
function standalone() {
  try { return matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true; } catch (e) { return false; }
}
function bodyHas(a) { return !!(doc.body && doc.body.hasAttribute(a)); }
/* Haptics: sub-15ms ticks; iOS no-op; kill-switch. */
var PATTERNS = { tap: 10, success: [12, 40, 12], warn: [25, 50, 25] };
function haptic(kind) {
  try { if (localStorage.getItem('pg-haptics') === 'off') return; } catch (e) {}
  if (!navigator || !navigator.vibrate) return;
  try { navigator.vibrate(PATTERNS[kind] || PATTERNS.tap); } catch (e) {}
}
function setHaptics(on) {
  try {
    if (on) localStorage.removeItem('pg-haptics');
    else localStorage.setItem('pg-haptics', 'off');
  } catch (e) {}
}
/* Splash: standalone only; 350ms floor, 900ms cap. */
function dismissSplash() {
  var s = doc.querySelector('[data-pg-splash]');
  if (!s) return;
  if (!standalone()) { if (s.parentNode) s.parentNode.removeChild(s); return; }
  var done = false;
  function hide() {
    if (done) return; done = true;
    setTimeout(function () {
      s.classList.add('pg-splash-hide');
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); },
        reduced ? 30 : 260);
    }, Math.max(0, 350 - (Date.now() - start)));
  }
  if (!Promise) { setTimeout(hide, 350); return; }
  var loadP = doc.readyState === 'complete' ? Promise.resolve()
    : new Promise(function (r) { addEventListener('load', r, { once: true }); });
  var fontP = (doc.fonts && doc.fonts.ready) ? doc.fonts.ready : Promise.resolve();
  Promise.race([Promise.all([loadP, fontP]),
    new Promise(function (r) { setTimeout(r, 900); })]).then(hide, hide);
}
/* Panel-enter: .active panel fades once; nav never matches. */
function panelAnim() {
  if (reduced || bodyHas('data-pg-no-panel-anim') || !MutationObserver) return;
  var armedAt = Date.now() + 500;
  new MutationObserver(function (muts) {
    if (Date.now() < armedAt) return;
    for (var i = 0; i < muts.length; i++) {
      var el = muts[i].target;
      if (el.classList && el.matches && el.classList.contains('active') &&
          !el.classList.contains('pg-panel-in') &&
          el.matches('.view,.ed-panel,[data-panel]')) {
        el.classList.add('pg-panel-in');
        (function (n) { setTimeout(function () {
          n.classList.remove('pg-panel-in'); }, 220); })(el);
      }
    }
  }).observe(doc.documentElement,
    { attributes: true, attributeFilter: ['class'], subtree: true });
}
function viewTransition(fn) { /* Tier-1 opt-in wrapper. */
  if (reduced || !doc.startViewTransition) { fn(); return; }
  try { doc.startViewTransition(fn); } catch (e) { fn(); }
}
/* Nav: safe-area class; pointerdown haptic, nav only. */
function bindNav() {
  if (doc.body && doc.querySelector('.bottomnav,nav.nav'))
    doc.body.classList.add('pg-has-bottomnav');
  if (bodyHas('data-pg-no-haptics')) return;
  var els = doc.querySelectorAll('.navbtn,nav.nav button,.ed-tab,[data-haptic]');
  for (var i = 0; i < els.length; i++)
    els[i].addEventListener('pointerdown', function (e) {
      haptic(e.currentTarget.getAttribute('data-haptic') || 'tap');
    }, { passive: true });
}
/* ?tab=<id>: click matching nav (data-view/-nav/-tab). */
function deepLink() {
  var m = /[?&]tab=([A-Za-z0-9_-]+)/.exec(location.search);
  if (!m) return;
  var id = m[1], bare = id.replace(/^view-/, '');
  var el = doc.querySelector('[data-tab="' + id + '"],[data-view="' + id +
    '"],[data-nav="' + id + '"],[data-view="view-' + bare +
    '"],[data-tab="' + bare + '"]');
  try {
    var u = new URL(location.href);
    u.searchParams.delete('tab');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch (e) {}
  if (el) setTimeout(function () { el.click(); }, standalone() ? 500 : 0);
}
var deferred = null;
function installCapture() {
  if (bodyHas('data-pg-no-install')) return;
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
  });
}
/* Skeleton placeholders; empty container in. */
function skeleton(el, rows) {
  if (!el) return;
  clearSkeleton(el);
  var html = '';
  for (var i = 0; i < (rows || 3); i++)
    html += '<div class="pg-skeleton" aria-hidden="true" style="height:' +
      (i === 0 ? 22 : 64) + 'px;margin:0 0 12px"></div>';
  el.innerHTML = html; el.setAttribute('aria-busy', 'true');
}
function clearSkeleton(el) {
  if (!el) return;
  var s = el.querySelectorAll('.pg-skeleton');
  for (var i = 0; i < s.length; i++)
    if (s[i].parentNode) s[i].parentNode.removeChild(s[i]);
  el.removeAttribute('aria-busy');
}
function init() { dismissSplash(); bindNav(); panelAnim(); deepLink(); installCapture(); }
if (doc.body) init(); else doc.addEventListener('DOMContentLoaded', init);
win.PGPolish = { version: '1', haptic: haptic, setHaptics: setHaptics,
  viewTransition: viewTransition, skeleton: skeleton,
  clearSkeleton: clearSkeleton,
  canInstall: function () { return !!deferred; },
  install: function () {
    if (!deferred) return null;
    var d = deferred; deferred = null; d.prompt(); return d.userChoice;
  } };
})();
