/* Pocket Garage — Bike Hero Photo (v1, Dec 20 2026).
   "When someone adds a picture of their bike, make it the hero picture."
   Shared layer for all Pocket Garage PWAs + landing; vendor verbatim,
   do not fork. Load after polish.js (any order works; no dependencies).

   How it works:
   - Reads the shared roster ("pocket-garage-bikes") and whichever
     per-app selected-bike key this app uses; falls back to the first
     non-demo bike, then the demo. Never invents a bike.
   - The user adds a photo (file picker / camera on phone). It is
     downscaled to max 1600px and re-encoded as JPEG through a canvas,
     which strips EXIF (GPS, camera, timestamps) — verified in tests.
   - Stored ON THIS DEVICE ONLY, in IndexedDB ("pocket-garage-hero"),
     keyed by bike key. Same origin across Pocket Garage apps, so a
     photo added in one tool is the hero in every tool. Never uploaded,
     no account, no tracking, works offline.
   - No photo: a slim "Add a photo of your bike" prompt; the app's own
     default art/hero is untouched.
   - Replace/remove anytime. Photos whose bike was deleted from the
     roster are pruned on load (deleting the profile deletes the photo).
   - Storage failure (quota/private mode): plain-language message,
     nothing else breaks, no data loss.
   Opt out per page: <body data-pg-no-hero>. API: window.PGBikeHero
   { refresh, setFromFile, removePhoto, activeBikeKey, version }. */
(function (root) {
  'use strict';

  var MAX_DIM = 1600, JPEG_Q = 0.82;
  var DB_NAME = 'pocket-garage-hero', STORE = 'photos';
  var ROSTER_KEY = 'pocket-garage-bikes';
  var SELECTED_KEYS = ['fuel-log-selected-bike', 'parts-stash-selected-bike',
    'documents-renewals-selected-bike', 'library-reader-selected-bike',
    'pocket-garage-selected-bike'];

  /* ---- pure helpers (Node-testable) ---- */
  function scaleDims(w, h, max) {
    max = max || MAX_DIM;
    if (!w || !h) return { w: 0, h: 0 };
    var s = Math.min(1, max / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
  }
  function pickActiveBike(bikes, selected) {
    bikes = Array.isArray(bikes) ? bikes.filter(function (b) { return b && b.key; }) : [];
    if (!bikes.length) return null;
    if (selected && selected !== 'all') {
      for (var i = 0; i < bikes.length; i++)
        if (bikes[i].key === selected) return bikes[i];
    }
    for (var j = 0; j < bikes.length; j++)
      if (!bikes[j].demo) return bikes[j];
    return bikes[0];
  }
  function orphanKeys(photoKeys, bikes) {
    var live = {};
    (bikes || []).forEach(function (b) { if (b && b.key) live[b.key] = 1; });
    return (photoKeys || []).filter(function (k) { return !live[k]; });
  }
  var pure = { scaleDims: scaleDims, pickActiveBike: pickActiveBike,
    orphanKeys: orphanKeys, MAX_DIM: MAX_DIM };
  if (typeof module !== 'undefined' && module.exports) module.exports = pure;
  if (typeof document === 'undefined') return;

  var doc = document, win = window;
  if (doc.body && doc.body.hasAttribute('data-pg-no-hero')) return;

  /* ---- roster / selection ---- */
  function roster() {
    try {
      var raw = localStorage.getItem(ROSTER_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      /* An empty array is a real state (user deleted every bike,
         demo included) — respect it so orphan photos get pruned
         instead of the demo seed resurrecting the deleted bike. */
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
    if (win.PG_BikeProfile && win.PG_BikeProfile.SEED) return win.PG_BikeProfile.SEED;
    return [{ key: 'b1', name: '1995 Harley-Davidson Fat Boy (demo)', demo: true }];
  }
  function selectedKey() {
    for (var i = 0; i < SELECTED_KEYS.length; i++) {
      try {
        var v = localStorage.getItem(SELECTED_KEYS[i]);
        if (v && v !== 'all') return v;
      } catch (e) {}
    }
    return null;
  }
  function activeBike() { return pickActiveBike(roster(), selectedKey()); }

  /* ---- IndexedDB (promise-wrapped, fail-soft) ---- */
  function openDb() {
    return new Promise(function (resolve, reject) {
      if (!win.indexedDB) { reject(new Error('no-idb')); return; }
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains(STORE))
          req.result.createObjectStore(STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('idb')); };
    });
  }
  function idb(mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode);
        var req = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { db.close(); resolve(req && req.result); };
        tx.onerror = function () { db.close(); reject(tx.error || new Error('idb-tx')); };
        tx.onabort = function () { db.close(); reject(tx.error || new Error('idb-abort')); };
      });
    });
  }
  var store = {
    get: function (k) { return idb('readonly', function (s) { return s.get(k); }); },
    put: function (k, v) { return idb('readwrite', function (s) { return s.put(v, k); }); },
    del: function (k) { return idb('readwrite', function (s) { return s.delete(k); }); },
    keys: function () { return idb('readonly', function (s) { return s.getAllKeys(); }); }
  };

  /* ---- photo ingest: decode, orient, downscale, re-encode (EXIF gone) ---- */
  function fileToJpegBlob(file) {
    function draw(source, w, h) {
      var d = scaleDims(w, h);
      var canvas = doc.createElement('canvas');
      canvas.width = d.w; canvas.height = d.h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#070709'; ctx.fillRect(0, 0, d.w, d.h);
      ctx.drawImage(source, 0, 0, d.w, d.h);
      return new Promise(function (resolve, reject) {
        if (canvas.toBlob) {
          canvas.toBlob(function (b) {
            b ? resolve(b) : reject(new Error('encode'));
          }, 'image/jpeg', JPEG_Q);
        } else {
          try {
            var url = canvas.toDataURL('image/jpeg', JPEG_Q);
            var bin = atob(url.split(',')[1]), arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            resolve(new Blob([arr], { type: 'image/jpeg' }));
          } catch (e) { reject(e); }
        }
      });
    }
    if (win.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' })
        .catch(function () { return createImageBitmap(file); })
        .then(function (bmp) {
          var p = draw(bmp, bmp.width, bmp.height);
          if (bmp.close) bmp.close();
          return p;
        });
    }
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        draw(img, img.naturalWidth, img.naturalHeight)
          .then(function (b) { URL.revokeObjectURL(url); resolve(b); },
                function (e) { URL.revokeObjectURL(url); reject(e); });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  /* ---- UI ---- */
  var CSS = [
    '.pg-hero{position:relative;margin:0 0 14px;border:1px solid rgba(157,107,255,.45);',
    'border-radius:14px;overflow:hidden;background:#070709;color:#f2eefc;',
    'font-family:inherit}',
    '.pg-hero-img{display:block;width:100%;height:min(38vw,210px);object-fit:cover}',
    '.pg-hero-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;',
    'padding:10px 12px;background:linear-gradient(180deg,rgba(7,7,9,.55),#070709)}',
    '.pg-hero-name{font-weight:700;margin-right:auto;font-size:15px}',
    '.pg-hero button{min-height:44px;padding:8px 14px;border-radius:10px;cursor:pointer;',
    'border:1px solid #9d6bff;background:transparent;color:#f2eefc;font:inherit;font-size:14px}',
    '.pg-hero button.pg-hero-add{background:#9d6bff;color:#070709;font-weight:700}',
    '.pg-hero-msg{flex-basis:100%;font-size:13px;opacity:.85}',
    '.pg-hero-prompt{border-style:dashed}',
    '@media (prefers-reduced-motion:reduce){.pg-hero *{transition:none!important}}'
  ].join('');

  var el = null, objectUrl = null, currentKey = null, busy = false;

  function ensureEl() {
    if (el && doc.contains(el)) return el;
    if (!doc.getElementById('pg-hero-css')) {
      var style = doc.createElement('style');
      style.id = 'pg-hero-css'; style.textContent = CSS;
      doc.head.appendChild(style);
    }
    el = doc.createElement('section');
    el.className = 'pg-hero'; el.setAttribute('aria-label', 'Your bike');
    var main = doc.querySelector('main') || doc.body;
    var header = main.querySelector(':scope > header, :scope > .masthead');
    if (header && header.nextSibling) main.insertBefore(el, header.nextSibling);
    else if (main.firstChild) main.insertBefore(el, main.firstChild);
    else main.appendChild(el);
    return el;
  }

  function render(bike, blob, msg) {
    var node = ensureEl();
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    currentKey = bike ? bike.key : null;
    var name = bike ? (bike.name || 'Your bike') : 'Your bike';
    node.className = 'pg-hero' + (blob ? '' : ' pg-hero-prompt');
    node.innerHTML = '';
    if (blob) {
      objectUrl = URL.createObjectURL(blob);
      var img = doc.createElement('img');
      img.className = 'pg-hero-img'; img.src = objectUrl;
      img.alt = 'Photo of ' + name;
      node.appendChild(img);
    }
    var bar = doc.createElement('div'); bar.className = 'pg-hero-bar';
    var label = doc.createElement('span');
    label.className = 'pg-hero-name'; label.textContent = name;
    bar.appendChild(label);

    var input = doc.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    input.setAttribute('aria-label', 'Choose a photo of your bike');
    input.style.display = 'none';
    input.addEventListener('change', function () {
      if (input.files && input.files[0]) setFromFile(input.files[0]);
      input.value = '';
    });
    var add = doc.createElement('button');
    add.type = 'button'; add.className = 'pg-hero-add';
    add.textContent = blob ? 'Change photo' : 'Add a photo of your bike';
    add.addEventListener('click', function () { input.click(); });
    bar.appendChild(add); bar.appendChild(input);

    if (blob) {
      var rm = doc.createElement('button');
      rm.type = 'button'; rm.textContent = 'Remove photo';
      rm.addEventListener('click', function () { removePhoto(); });
      bar.appendChild(rm);
    }
    if (msg) {
      var m = doc.createElement('span');
      m.className = 'pg-hero-msg'; m.setAttribute('role', 'status');
      m.textContent = msg; bar.appendChild(m);
    } else if (!blob) {
      var hint = doc.createElement('span');
      hint.className = 'pg-hero-msg';
      hint.textContent = 'Your photo becomes the hero picture here. ' +
        'It stays on this phone only — never uploaded.';
      bar.appendChild(hint);
    }
    node.appendChild(bar);
  }

  function refresh(msg) {
    var bike = activeBike();
    if (!bike) { render(null, null, msg); return Promise.resolve(); }
    return store.get(bike.key).then(function (blob) {
      render(bike, blob || null, msg);
    }, function () {
      render(bike, null, msg ||
        'Photo storage is not available in this browser, so the hero photo is off. Everything else works as usual.');
    });
  }

  function setFromFile(file) {
    var bike = activeBike();
    if (!bike || busy) return Promise.resolve(false);
    busy = true;
    return fileToJpegBlob(file).then(function (blob) {
      return store.put(bike.key, blob);
    }).then(function () {
      busy = false;
      return refresh('Saved on this phone only.').then(function () { return true; });
    }, function () {
      busy = false;
      return refresh('That photo could not be saved — the phone may be ' +
        'out of storage space. Nothing else was changed.').then(function () { return false; });
    });
  }

  function removePhoto() {
    var bike = activeBike();
    if (!bike) return Promise.resolve(false);
    return store.del(bike.key).then(function () {
      return refresh('Photo removed from this phone.').then(function () { return true; });
    }, function () {
      return refresh('The photo could not be removed just now.').then(function () { return false; });
    });
  }

  function pruneOrphans() {
    return store.keys().then(function (keys) {
      var orphans = orphanKeys(keys || [], roster());
      return Promise.all(orphans.map(function (k) { return store.del(k); }));
    }).catch(function () {});
  }

  function init() {
    pruneOrphans().then(function () { refresh(); });
    win.addEventListener('storage', function () { refresh(); });
    win.addEventListener('focus', function () {
      var bike = activeBike();
      if (bike && bike.key !== currentKey) refresh();
    });
    doc.addEventListener('visibilitychange', function () {
      if (!doc.hidden) {
        var bike = activeBike();
        if (bike && bike.key !== currentKey) refresh();
      }
    });
  }
  if (doc.body) init();
  else doc.addEventListener('DOMContentLoaded', init);

  win.PGBikeHero = { version: '1', refresh: refresh, setFromFile: setFromFile,
    removePhoto: removePhoto,
    activeBikeKey: function () { var b = activeBike(); return b ? b.key : null; } };
})(typeof window !== 'undefined' ? window : globalThis);
