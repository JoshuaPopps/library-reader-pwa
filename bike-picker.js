/* Pocket Garage — Bike Picker (v4, Dec 20 2026).
   "What do you ride?" One question per screen: family -> year ->
   trim -> done. Canonical copy: vendor verbatim, do not fork.
   Load after bike-families.js and bike-art.js. No dependencies
   beyond those two, offline-safe, phone-first. v4: family cards
   and the year/done hero show a lazy same-origin family photo
   (photos/<family-id>.webp in the landing tree) over the
   silhouette, which stays as the offline/error fallback; a
   collapsed "Photo credits" section on the family screen carries
   author/license/source for every photo. No precache additions,
   no third-party requests (credit links fetch only on tap).

   Calm by design (the Christmas simplification feedback): at most
   six family cards on screen, big picture + plain-name cards,
   "More bikes" expands past the six-card cap to the 7th live
   family plus coming-soon families (shown as coming soon, never pickable — we don't show a bike we can't
   support as if we can), and "My bike isn't listed" is a real
   path, not a dead end: generic tools, no profile lock-in.
   No-profile browse is kept ("Just look around"). The demo stays
   singular — this picker only adds real profiles; the 1995 Fat
   Boy demo in bike-profile.js is untouched.

   API:
     PG_BikePicker.mount(el, { onComplete(fields), onSkip(),
                               onNotListed() })
       onComplete gets roster fields for PG_BikeProfile.addBike().
       The picker itself writes nothing — the app owns the roster.
     Pure core (Node-testable): initialState(), reduce(state, action),
       screenModel(state), PHOTOS, photoFor(familyId),
       photoUrl(pathname, familyId), credits(). */
(function (root) {
  "use strict";
  var Fam = root.PG_BikeFamilies ||
    (typeof require !== "undefined" ? require("./bike-families.js") : null);
  var Art = root.PG_BikeArt ||
    (typeof require !== "undefined" ? require("./bike-art.js") : null);

  /* ---------- family photos (v4) ----------
     One representative photo per family where we have a verified
     free-license pick (Joshua's best picks, Dec 20 2026). Files ship
     ONCE, in the landing tree at photos/<family-id>.webp; every other
     app lazy-loads the same-origin file. No precache entry: offline
     or missing file falls back to the silhouette underneath.
     All ten families now have a verified photo.
     Credits links are plain <a href>, fetched only on tap; the
     photos themselves are same-origin. Zero third-party requests.
     Keep this map in sync with bike-hero.js (tests cross-check). */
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

  /* ---------- pure state machine ---------- */
  function initialState() {
    return { screen: "family", expanded: false,
             familyId: null, year: null, trimId: null };
  }
  function reduce(state, action) {
    var s = { screen: state.screen, expanded: !!state.expanded,
              familyId: state.familyId, year: state.year,
              trimId: state.trimId };
    if (!action || !action.type) return s;
    switch (action.type) {
      case "expand":
        if (s.screen === "family") s.expanded = true;
        break;
      case "family": {
        var f = Fam.getFamily(action.familyId);
        if (f && f.status === "live") {
          s.familyId = f.id; s.year = null; s.trimId = null;
          s.screen = "year";
        }
        break;
      }
      case "year":
        if (s.familyId && Fam.yearsFor(s.familyId).indexOf(action.year) >= 0) {
          s.year = action.year; s.trimId = null; s.screen = "trim";
        }
        break;
      case "trim": {
        var trims = Fam.trimsFor(s.familyId, s.year);
        if (trims.some(function (t) { return t.id === action.trimId; })) {
          s.trimId = action.trimId; s.screen = "done";
        }
        break;
      }
      case "not-listed": s.screen = "not-listed"; break;
      case "back":
        if (s.screen === "year" || s.screen === "not-listed") s.screen = "family";
        else if (s.screen === "trim") s.screen = "year";
        else if (s.screen === "done") s.screen = "trim";
        break;
      case "restart": return initialState();
    }
    return s;
  }

  function screenModel(state) {
    var f = state.familyId ? Fam.getFamily(state.familyId) : null;
    if (state.screen === "family") {
      var v = Fam.visibleFamilies(state.expanded);
      return { screen: "family", title: "What do you ride?",
        sub: "Pick your bike family. One question at a time — " +
             "you can change it later.",
        cards: v.families.map(function (fam) {
          return { familyId: fam.id, name: fam.plainName,
            note: fam.cardNote,
            years: fam.years.from + "–" + fam.years.to,
            art: fam.art, photo: photoFor(fam.id),
            pickable: fam.status === "live",
            comingSoon: fam.status !== "live" };
        }),
        hasMore: v.hasMore, expanded: state.expanded,
        credits: credits() };
    }
    if (state.screen === "year" && f) {
      return { screen: "year", title: "What year is it?",
        sub: f.plainName + ", " + f.years.from + "–" + f.years.to + ".",
        art: f.art, familyId: f.id, photo: photoFor(f.id),
        years: Fam.yearsFor(f.id) };
    }
    if (state.screen === "trim" && f) {
      var fuel = Fam.fuelingFor(f.id, state.year);
      return { screen: "trim", title: "Which one?",
        sub: state.year + " " + f.plainName +
             (fuel ? " · " + fuel.label : ""),
        cards: Fam.trimsFor(f.id, state.year).map(function (t) {
          return { trimId: t.id, name: t.name,
                   art: Fam.artFor(f.id, t.id), photo: photoFor(f.id, t.id) };
        }) };
    }
    if (state.screen === "done" && f) {
      var fields = Fam.buildProfileFields(
        { familyId: f.id, year: state.year, trimId: state.trimId });
      var fuel2 = Fam.fuelingFor(f.id, state.year);
      return { screen: "done", title: fields ? fields.name : "",
        sub: f.plainName + " family" +
             (fuel2 ? " · " + fuel2.label : ""),
        art: fields ? fields.art : f.art, familyId: f.id,
        photo: photoFor(f.id, state.trimId), fields: fields,
        keySpecs: Fam.keyFacts ? Fam.keyFacts(f.id, state.year) : Fam.citedFacts(f.id, state.year),
        profile: Fam.profileFacts ? Fam.profileFacts(f.id, state.year) : null,
        specsNote: "Full specs for this family are pulled from the " +
          "shop manuals. Anything the library can't cite says " +
          "NOT IN LIBRARY — never a guess." };
    }
    if (state.screen === "not-listed") {
      var live = Fam.visibleFamilies(true).families.filter(function (x) { return x.status === "live"; });
      return { screen: "not-listed", title: "No problem.",
        sub: "Right now Pocket Garage has full profiles for: " +
          live.map(function (x) {
            return x.plainName + " (" + x.years.from + "–" + x.years.to + ")";
          }).join(", ") +
          ". Everything else still works — the tools just won't be " +
          "scoped to your exact bike. No lock-in, add a profile " +
          "whenever yours lands." };
    }
    return screenModel(initialState());
  }

  var pure = { initialState: initialState, reduce: reduce,
               screenModel: screenModel, PHOTOS: PHOTOS,
               photoFor: photoFor, photoUrl: photoUrl,
               credits: credits, version: "5" };
  if (typeof module !== "undefined" && module.exports) module.exports = pure;
  if (typeof document === "undefined") { root.PG_BikePicker = pure; return; }

  /* ---------- DOM ---------- */
  var CSS = [
    ".pg-pick{background:#070709;color:#f2eefc;border:1px solid rgba(157,107,255,.45);",
    "border-radius:16px;padding:18px 16px 20px;font-family:inherit}",
    ".pg-pick h2{margin:0 0 4px;font-size:24px;line-height:1.15}",
    ".pg-pick .pg-sub{margin:0 0 16px;opacity:.82;font-size:15px;line-height:1.45}",
    ".pg-pick .pg-cards{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
    "@media(max-width:360px){.pg-pick .pg-cards{grid-template-columns:1fr}}",
    ".pg-pick .pg-card{display:block;width:100%;text-align:left;cursor:pointer;",
    "background:#101018;color:#f2eefc;border:1px solid rgba(215,218,230,.28);",
    "border-radius:14px;padding:10px 12px 12px;font:inherit;min-height:44px}",
    ".pg-pick .pg-card:active{transform:scale(.985)}",
    ".pg-pick .pg-card svg{display:block;width:100%;height:auto}",
    ".pg-pick .pg-card b{display:block;font-size:16px;margin-top:6px}",
    ".pg-pick .pg-card span{display:block;font-size:13px;opacity:.78;margin-top:2px}",
    ".pg-pick .pg-card[disabled]{opacity:.45;cursor:default}",
    ".pg-pick .pg-years{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}",
    ".pg-pick .pg-year{min-height:52px;font-size:17px;font-weight:700;cursor:pointer;",
    "background:#101018;color:#f2eefc;border:1px solid rgba(215,218,230,.28);",
    "border-radius:12px;font-family:inherit}",
    ".pg-pick .pg-year:active,.pg-pick .pg-btn:active{transform:scale(.985)}",
    ".pg-pick .pg-hero-art svg{display:block;width:100%;height:auto}",
    ".pg-pick .pg-photo{position:relative;border-radius:10px;overflow:hidden;background:#070709}",
    ".pg-pick .pg-photo svg{display:block;width:100%;height:auto}",
    ".pg-pick .pg-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#070709;display:block}",
    ".pg-pick .pg-photo-cap{font-size:12px;opacity:.65;margin:6px 2px 0;line-height:1.4}",
    ".pg-pick .pg-credits{margin-top:16px;font-size:13px;line-height:1.5}",
    ".pg-pick .pg-credits summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700;color:#c9a8ff}",
    ".pg-pick .pg-credits ul{margin:4px 0 0;padding:0;list-style:none}",
    ".pg-pick .pg-credits li{padding:6px 0;border-top:1px solid rgba(215,218,230,.16)}",
    ".pg-pick .pg-credits a{color:#c9a8ff}",
    ".pg-pick .pg-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}",
    ".pg-pick .pg-btn{min-height:48px;padding:10px 18px;border-radius:12px;cursor:pointer;",
    "border:1px solid #9d6bff;background:transparent;color:#f2eefc;font:inherit;font-size:15px}",
    ".pg-pick .pg-btn.pg-primary{background:#9d6bff;color:#070709;font-weight:700}",
    ".pg-pick .pg-link{display:inline-block;margin-top:14px;background:none;border:none;",
    "color:#c9a8ff;font:inherit;font-size:15px;cursor:pointer;padding:8px 2px;min-height:44px}",
    ".pg-pick .pg-specs{margin:12px 0 0;padding:0;list-style:none}",
    ".pg-pick .pg-specs li{display:flex;justify-content:space-between;gap:12px;",
    "padding:8px 0;border-top:1px solid rgba(215,218,230,.16);font-size:14px}",
    ".pg-pick .pg-specs .pg-cite{opacity:.65;font-size:12px;text-align:right;max-width:45%}",
    ".pg-pick .pg-full{margin-top:14px;font-size:14px;line-height:1.45}",
    ".pg-pick .pg-full summary{cursor:pointer;min-height:44px;font-weight:700;color:#c9a8ff}",
    ".pg-pick .pg-full h3{margin:16px 0 4px;font-size:16px}",
    "@media(prefers-reduced-motion:reduce){.pg-pick *{transition:none!important}}"
  ].join("");

  function esc(t) {
    return String(t == null ? "" : t).replace(/&/g, "&amp;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* Photo over silhouette: the SVG sets the 16:9 box and stays as
     the fallback if the lazy photo is missing/offline (onerror
     removes the img). Coming-soon cards are disabled/dimmed whole,
     photo included. */
  function photoHtml(photo, artKey, label) {
    var svg = Art ? Art.bikeSvg(artKey, label) : "";
    if (!photo) return svg;
    var url = photoUrl(window.location.pathname, photo.familyId, photo.trimId);
    return '<div class="pg-photo">' + svg +
      '<img data-pg-photo loading="lazy" alt="" src="' + esc(url) +
      '"></div>';
  }
  function photoCap(photo) {
    if (!photo) return "";
    return '<p class="pg-photo-cap">Family photo: ' + esc(photo.caption) +
      " — " + esc(photo.author) + ", " + esc(photo.license) + "</p>";
  }
  function creditsHtml(list) {
    return '<details class="pg-credits"><summary>Photo credits</summary><ul>' +
      list.map(function (c) {
        return "<li>" + esc(c.caption) + " — " + esc(c.author) + ', <a href="' +
          esc(c.licenseUrl) + '" rel="noopener">' + esc(c.license) +
          '</a> · <a href="' + esc(c.source) +
          '" rel="noopener">source</a>' +
          (c.note ? " (" + esc(c.note) + ")" : "") + "</li>";
      }).join("") + "</ul></details>";
  }

  function mount(el, opts) {
    opts = opts || {};
    if (!document.getElementById("pg-pick-css")) {
      var style = document.createElement("style");
      style.id = "pg-pick-css"; style.textContent = CSS;
      document.head.appendChild(style);
    }
    var state = initialState();
    function act(action) { state = reduce(state, action); render(); }
    function btn(label, cls, fn) {
      var b = document.createElement("button");
      b.type = "button"; b.className = cls; b.textContent = label;
      b.addEventListener("click", fn); return b;
    }
    function render() {
      var m = screenModel(state);
      el.className = "pg-pick";
      el.setAttribute("aria-label", "Add your bike");
      var html = "<h2>" + esc(m.title) + "</h2>" +
        '<p class="pg-sub">' + esc(m.sub) + "</p>";
      if (m.screen === "family" || m.screen === "trim") {
        html += '<div class="pg-cards">' + m.cards.map(function (c, i) {
          var art = m.screen === "family"
            ? photoHtml(c.photo, c.art, c.name)
            : (Art ? Art.bikeSvg(c.art, c.name) : "");
          return '<button type="button" class="pg-card" data-i="' + i + '"' +
            (c.pickable === false ? " disabled" : "") + ">" + art +
            "<b>" + esc(c.name) + "</b><span>" +
            esc(c.comingSoon ? c.note : (c.years ? c.years + " · " : "") +
                (c.note || "")) + "</span></button>";
        }).join("") + "</div>";
        if (m.screen === "family" && m.credits)
          html += creditsHtml(m.credits);
      } else if (m.screen === "year") {
        html += '<div class="pg-hero-art">' +
          photoHtml(m.photo, m.art, m.sub) + "</div>" + photoCap(m.photo) +
          '<div class="pg-years">' + m.years.map(function (y) {
            return '<button type="button" class="pg-year" data-year="' +
              y + '">' + y + "</button>";
          }).join("") + "</div>";
      } else if (m.screen === "done") {
        html += '<div class="pg-hero-art">' +
          photoHtml(m.photo, m.art, m.title) + "</div>" + photoCap(m.photo);
        if (m.keySpecs.length) {
          html += '<ul class="pg-specs">' + m.keySpecs.map(function (s) {
            return "<li><span>" + esc(s.label) + ": <b>" + esc(s.display) +
              '</b></span><span class="pg-cite">' +
              esc(s.citation ? s.citation.source + ", " + s.citation.section : "") +
              "</span></li>";
          }).join("") + "</ul>";
        }
        html += '<p class="pg-sub" style="margin-top:12px">' +
          esc(m.specsNote) + "</p>";
        if (m.profile) {
          html += '<details class="pg-full"><summary>Full profile facts, conflicts &amp; gaps</summary>';
          if (m.profile.sourceNote)
            html += '<p class="pg-sub">' + esc(m.profile.sourceNote) + "</p>";
          m.profile.sections.forEach(function (sec) {
            html += "<h3>" + esc(sec.label) + '</h3><ul class="pg-specs">' +
              sec.facts.map(function (x) {
                return "<li><span>" + esc(x.label) + ": <b>" + esc(x.display) +
                  '</b></span><span class="pg-cite">' +
                  esc(x.citation ? x.citation.source : "") + "</span></li>";
              }).join("") + "</ul>";
          });
          if (m.profile.webFacts && m.profile.webFacts.length)
            html += "<h3>Web facts (WEB — library facts outrank these)</h3><ul class=\"pg-specs\">" +
              m.profile.webFacts.map(function (f) {
                var conflict = f.conflict && !/^(none|none in source)$/i.test(f.conflict)
                  ? " CONFLICT: " + f.conflict : "";
                return "<li><span><b>WEB</b> " + esc(f.fact) + ": " + esc(f.value) +
                  esc(conflict) + '</span><span class="pg-cite">' +
                  f.sources.map(function (s) {
                    return '<a href="' + esc(s) + '" target="_blank" rel="noopener">source</a>';
                  }).join(" · ") + " · " + esc(f.confidence) + "</span></li>";
              }).join("") + "</ul>";
          if (m.profile.conflicts.length)
            html += "<h3>Conflicts — flagged, never averaged</h3><ul>" +
              m.profile.conflicts.map(function (c) {
                return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>";
          if (m.profile.gaps.length)
            html += "<h3>Named gaps</h3><ul>" +
              m.profile.gaps.map(function (c) {
                return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>";
          html += "</details>";
        }
      }
      el.innerHTML = html;
      Array.prototype.forEach.call(el.querySelectorAll("img[data-pg-photo]"),
        function (img) {
          function drop() { if (img.parentNode) img.parentNode.removeChild(img); }
          img.addEventListener("error", drop);
          if (img.complete && !img.naturalWidth) drop();
        });

      Array.prototype.forEach.call(el.querySelectorAll(".pg-card"),
        function (card) {
          card.addEventListener("click", function () {
            var c = m.cards[+card.getAttribute("data-i")];
            if (m.screen === "family") act({ type: "family", familyId: c.familyId });
            else act({ type: "trim", trimId: c.trimId });
          });
        });
      Array.prototype.forEach.call(el.querySelectorAll(".pg-year"),
        function (y) {
          y.addEventListener("click", function () {
            act({ type: "year", year: +y.getAttribute("data-year") });
          });
        });

      var row = document.createElement("div"); row.className = "pg-row";
      if (m.screen === "family") {
        if (m.hasMore) row.appendChild(btn("More bikes", "pg-btn",
          function () { act({ type: "expand" }); }));
        row.appendChild(btn("My bike isn't listed", "pg-btn",
          function () { act({ type: "not-listed" }); }));
        if (opts.onSkip) row.appendChild(btn("Just look around", "pg-btn",
          function () { opts.onSkip(); }));
      } else if (m.screen === "not-listed") {
        row.appendChild(btn("Use the tools without a profile",
          "pg-btn pg-primary", function () {
            if (opts.onNotListed) opts.onNotListed();
            else if (opts.onSkip) opts.onSkip();
          }));
        row.appendChild(btn("Back", "pg-btn",
          function () { act({ type: "back" }); }));
      } else if (m.screen === "done") {
        row.appendChild(btn("Add this bike", "pg-btn pg-primary",
          function () { if (opts.onComplete) opts.onComplete(m.fields); }));
        row.appendChild(btn("Back", "pg-btn",
          function () { act({ type: "back" }); }));
      } else {
        row.appendChild(btn("Back", "pg-btn",
          function () { act({ type: "back" }); }));
      }
      el.appendChild(row);
    }
    render();
    return { getState: function () { return state; },
             restart: function () { state = initialState(); render(); } };
  }

  pure.mount = mount;
  root.PG_BikePicker = pure;
})(typeof window !== "undefined" ? window : globalThis);
