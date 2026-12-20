/* Pocket Garage — Bike Hero Photo (v4, Dec 20 2026).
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
   - No user photo: the family's representative photo (v4; lazy,
     same-origin photos/<family-id>.webp from the landing tree, no
     precache entry) over the family's silhouette art, with a small
     caption credit line; missing/offline falls back to the art.
     All ten families have a verified photo; art is the fallback. A user photo always overrides both; the user-photo
     path is unchanged.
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

  /* ---------- family photos (v4) ----------
     One representative photo per family where we have a verified
     free-license pick (Joshua's best picks, Dec 20 2026). Files ship
     ONCE, in the landing tree at photos/<family-id>.webp; every other
     app lazy-loads the same-origin file. No precache entry: offline
     or missing file falls back to the silhouette underneath.
     All ten families now have a verified photo.
     Credits links are plain <a href>, fetched only on tap; the
     photos themselves are same-origin. Zero third-party requests.
     Keep this map in sync with bike-picker.js (tests cross-check). */
  /* Per-trim photos Dec 20, 2026. No evo-touring/road-king entry
     on purpose: every clean Road King photo found is Twin Cam, and
     shipping one as Evo would be a wrong-era photo. Road King falls
     back to the Evo Touring family photo. New heroes are 1280w where
     the source allows; smaller originals are never upscaled. */
  var PHOTOS = {
    "evo-sportster": {
      "caption": "2002 Sportster (custom)",
      "author": "CJ Schmit",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:2002_Harley-Davidson_Sportster.jpg",
      "file": "photos/evo-sportster.webp"
    },
    "evo-softail": {
      "caption": "1994 Heritage Softail (Evolution)",
      "author": "Dave_S. from Witney, England",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
      "source": "https://commons.wikimedia.org/wiki/File:1994_Harley_Davidson_Softail_Heritage_(7347997864).jpg",
      "file": "photos/evo-softail.webp"
    },
    "evo-softail/fat-boy": {
      "caption": "1992 Fat Boy (Evolution)",
      "author": "Calreyn88",
      "license": "CC BY 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Fat_Boy_1992.jpg",
      "file": "photos/evo-softail-fat-boy.webp"
    },
    "evo-softail/fat-boy-1990": {
      "caption": "1990 FLSTF Fat Boy (Evolution)",
      "author": "Michael Barera",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Museum_May_2024_17_(1990_FLSTF_Fat_Boy--OHV_V-Twin).jpg",
      "file": "photos/evo-softail-fat-boy-1990.webp",
      "note": "share-alike applies to the photo; alternate Fat Boy photo"
    },
    "evo-softail/heritage": {
      "caption": "1994 Heritage Softail (Evolution)",
      "author": "Dave_S. from Witney, England",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
      "source": "https://commons.wikimedia.org/wiki/File:1994_Harley_Davidson_Softail_Heritage_(7347997864).jpg",
      "file": "photos/evo-softail.webp"
    },
    "evo-softail/heritage-1987": {
      "caption": "1987 FLST Heritage Softail (Evolution)",
      "author": "Piero at Dutch Wikipedia",
      "license": "CC BY-SA 3.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_FLST_Heritage_Softail_1987.jpg",
      "file": "photos/evo-softail-heritage-1987.webp",
      "note": "share-alike applies to the photo; 640px original, thumbnail only - not upscaled"
    },
    "evo-softail/custom": {
      "caption": "1998 FXSTC Softail Custom (Evolution)",
      "author": "(no machine-readable author; PD-user)",
      "license": "Public domain",
      "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Fxstc1998.jpg",
      "file": "photos/evo-softail-custom.webp",
      "note": "800px original, not upscaled; no machine-readable author on Commons"
    },
    "knucklehead": {
      "caption": "FL Knucklehead (stock, year undocumented)",
      "author": "Thesupermat",
      "license": "CC BY-SA 3.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Paris_-_Salon_de_la_moto_2011_-_Harley-Davidson_-_FL_Knucklehead_-_001.jpg",
      "file": "photos/knucklehead.webp",
      "note": "share-alike applies to the photo"
    },
    "knucklehead/fl": {
      "caption": "FL Knucklehead (stock, year undocumented)",
      "author": "Thesupermat",
      "license": "CC BY-SA 3.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Paris_-_Salon_de_la_moto_2011_-_Harley-Davidson_-_FL_Knucklehead_-_001.jpg",
      "file": "photos/knucklehead.webp",
      "note": "share-alike applies to the photo"
    },
    "knucklehead/stock-alt": {
      "caption": "Knucklehead (Techno Classica 2013)",
      "author": "Triple-green",
      "license": "CC BY-SA 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley_Davidson_Knucklehead_(23969680887).jpg",
      "file": "photos/knucklehead-stock-alt.webp",
      "note": "share-alike applies to the photo; placard in frame"
    },
    "tc88-softail": {
      "caption": "2000 Softail Deuce",
      "author": "Mark Skrobola",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Softail_Deuce_(2000).jpg",
      "file": "photos/tc88-softail.webp"
    },
    "sportster-rubber": {
      "caption": "2006 Sportster 883 Low (rubber-mount)",
      "author": "Isaiasmendez",
      "license": "CC BY-SA 3.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Sportster_883_Low_Cruiser.jpg",
      "file": "photos/sportster-rubber.webp",
      "note": "share-alike applies to the photo; license plate blurred"
    },
    "sportster-rubber/883": {
      "caption": "2006 Sportster 883 Low (rubber-mount)",
      "author": "Isaiasmendez",
      "license": "CC BY-SA 3.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Sportster_883_Low_Cruiser.jpg",
      "file": "photos/sportster-rubber.webp",
      "note": "share-alike applies to the photo; license plate blurred"
    },
    "sportster-rubber/1200": {
      "caption": "2007 XL 1200N Nightster (rubber-mount)",
      "author": "Michael Barera",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Museum_May_2024_26_(2007_XL_1200N_Nightster--OHV_V-Twin).jpg",
      "file": "photos/sportster-rubber-1200.webp",
      "note": "share-alike applies to the photo"
    },
    "sportster-rubber/1200-custom": {
      "caption": "2004 Sportster 1200 Custom (rubber-mount)",
      "author": "Nomadic Lana",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Sportster_1200_(2004).jpg",
      "file": "photos/sportster-rubber-1200-custom.webp",
      "note": "640px original, thumbnail only - not upscaled"
    },
    "ironhead": {
      "caption": "1957 XL Sportster",
      "author": "Jeff Bowles",
      "license": "CC BY 2.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
      "source": "https://commons.wikimedia.org/wiki/File:1957_Harley-Davidson_XL_Sportster.jpg",
      "file": "photos/ironhead.webp"
    },
    "late-shovel": {
      "caption": "1981 FLH-80 Heritage Edition (Shovelhead)",
      "author": "Michael Barera",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Museum_May_2024_14_(The_Eagle_Soars_Alone--1981_FLH-80_Heritage_Edition--OHV_V-Twin).jpg",
      "file": "photos/late-shovel.webp",
      "note": "share-alike applies to the photo"
    },
    "late-shovel/fxwg": {
      "caption": "1980 FXWG Wide Glide (Shovelhead)",
      "author": "Michael Barera",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Museum_April_2024_43_(1980_FXWG_Wide_Glide--OHV_V-Twin).jpg",
      "file": "photos/late-shovel-fxwg-1980.webp",
      "note": "share-alike applies to the photo"
    },
    "evo-fxr": {
      "caption": "1992 FXRS (custom)",
      "author": "Maggi1109",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Harley_Davidson_FXRS.jpg",
      "file": "photos/evo-fxr.webp",
      "note": "share-alike applies to the photo"
    },
    "evo-fxr/fxrp-1984": {
      "caption": "1984 FXRP Police (Evolution FXR)",
      "author": "Michael Barera",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Museum_April_2024_37_(1984_FXRP_Police--OHV_V-Twin).jpg",
      "file": "photos/evo-fxr-fxrp-1984.webp",
      "note": "share-alike applies to the photo; stock alternate"
    },
    "evo-touring": {
      "caption": "1998 Road Glide (museum)",
      "author": "Michael Barera",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Museum_May_2024_20_(1998_FLTRI_Road_Glide--OHV_V-Twin).jpg",
      "file": "photos/evo-touring.webp",
      "note": "share-alike applies to the photo"
    },
    "evo-touring/electra-glide": {
      "caption": "Electra Glide 1340 (Evolution, year undocumented)",
      "author": "TR001",
      "license": "CC BY-SA 3.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Harley_Electra_Glide.jpg",
      "file": "photos/evo-touring-electra-glide.webp",
      "note": "share-alike applies to the photo"
    },
    "evo-dyna": {
      "caption": "Dyna Wide Glide (Evolution)",
      "author": "Cjp24",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
      "source": "https://commons.wikimedia.org/wiki/File:Harley-Davidson_Dyna_Wide_Glide.jpg",
      "file": "photos/evo-dyna.webp",
      "note": "share-alike applies to the photo"
    }
  };
  function photoFor(familyId, trimId) {
    var key = trimId && PHOTOS[familyId + "/" + trimId] ? familyId + "/" + trimId : familyId;
    var p = PHOTOS[key];
    if (!p) return null;
    return { familyId: familyId, trimId: trimId || null, file: p.file,
      caption: p.caption, author: p.author, license: p.license,
      licenseUrl: p.licenseUrl, source: p.source, note: p.note || null };
  }
  /* Same-origin URL: landing tree serves photos/ directly, sibling
     apps reach across to ../popps-garage/photos/. */
  function photoUrl(pathname, familyId, trimId) {
    var photo = photoFor(familyId, trimId);
    if (!photo) return null;
    return String(pathname || "").indexOf("/popps-garage/") >= 0
      ? photo.file
      : "../popps-garage/" + photo.file;
  }
  function credits() {
    var seen = {}, out = [];
    Object.keys(PHOTOS).forEach(function (id) {
      var parts = id.split("/");
      var c = photoFor(parts[0], parts[1] || null);
      if (c && !seen[c.file]) { seen[c.file] = 1; out.push(c); }
    });
    return out;
  }

  /* Which family photo (if any) stands in for a roster bike with no
     user photo. Roster records carry `family` (buildProfileFields).
     The demo seed has no family field; it is a 1995 Fat Boy, so it
     maps to the Evo Softail photo — the same default the art layer
     already gives it. Any other demo gets art only. */
  function familyPhotoForBike(bike) {
    if (!bike) return null;
    if (bike.family) return photoFor(bike.family, bike.trim || null);
    if (bike.demo && /fat boy/i.test(String(bike.model || "") + " " +
        String(bike.name || ""))) return photoFor("evo-softail", "fat-boy");
    return null;
  }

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
    orphanKeys: orphanKeys, MAX_DIM: MAX_DIM, PHOTOS: PHOTOS,
    photoFor: photoFor, photoUrl: photoUrl, credits: credits,
    familyPhotoForBike: familyPhotoForBike, version: '5' };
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
    '.pg-hero-art svg{display:block;width:100%;height:auto}',
    '.pg-hero-photo{position:relative;background:#070709}',
    '.pg-hero-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#070709;display:block}',
    '.pg-hero-cap{padding:8px 12px 0;font-size:12px;opacity:.75;line-height:1.45}',
    '.pg-hero-cap a{color:#c9a8ff}',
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
    } else if (bike) {
      var famPhoto = familyPhotoForBike(bike);
      var art = null;
      if (win.PG_BikeArt) {
        art = doc.createElement('div');
        art.className = 'pg-hero-art';
        art.innerHTML = win.PG_BikeArt.bikeSvg(
          win.PG_BikeArt.artForBike(bike), name);
      }
      if (famPhoto) {
        /* Family photo over the silhouette; if it can't load
           (offline, not yet vendored) the img and its caption drop
           out and the art is what's left. */
        var wrap = doc.createElement('div');
        wrap.className = 'pg-hero-photo';
        if (art) wrap.appendChild(art);
        var fimg = doc.createElement('img');
        if (!art) fimg.className = 'pg-hero-img';
        fimg.loading = 'lazy';
        fimg.alt = 'Family photo: ' + famPhoto.caption;
        var cap = doc.createElement('div');
        cap.className = 'pg-hero-cap';
        cap.appendChild(doc.createTextNode('Family photo: ' +
          famPhoto.caption + ' — ' + famPhoto.author + ', '));
        var lic = doc.createElement('a');
        lic.href = famPhoto.licenseUrl; lic.rel = 'noopener';
        lic.textContent = famPhoto.license;
        cap.appendChild(lic);
        cap.appendChild(doc.createTextNode(' · '));
        var src = doc.createElement('a');
        src.href = famPhoto.source; src.rel = 'noopener';
        src.textContent = 'source';
        cap.appendChild(src);
        if (famPhoto.note)
          cap.appendChild(doc.createTextNode(' (' + famPhoto.note + ')'));
        fimg.addEventListener('error', function () {
          if (fimg.parentNode) fimg.parentNode.removeChild(fimg);
          if (cap.parentNode) cap.parentNode.removeChild(cap);
          if (!art && wrap.parentNode) wrap.parentNode.removeChild(wrap);
        });
        fimg.src = photoUrl(win.location.pathname, famPhoto.familyId, famPhoto.trimId);
        wrap.appendChild(fimg);
        node.appendChild(wrap);
        node.appendChild(cap);
      } else if (art) {
        node.appendChild(art);
      }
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

  win.PGBikeHero = { version: '3', refresh: refresh, setFromFile: setFromFile,
    removePhoto: removePhoto,
    activeBikeKey: function () { var b = activeBike(); return b ? b.key : null; } };
})(typeof window !== 'undefined' ? window : globalThis);
