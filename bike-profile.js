/* Pocket Garage — Shared Bike Profile (Phase 1).
   Pure module: one canonical bike roster shared by every Pocket Garage app.
   No dependencies, no DOM access. The caller passes a storage adapter
   (an object with getItem/setItem, e.g. localStorage, or null) so the same
   code runs in the browser and in Node tests.

   Rules, all deliberate:
   - Shared key is "pocket-garage-bikes". Seed on first run ONLY when that
     key is empty/missing. Stored data is authoritative after that: it is
     never overwritten and seed bikes are never merged back in.
   - NEVER guess a bike: no silent defaults, no invented bikes, no merging.
   - Keys are stable and never reused: new bikes get the next free key in
     sequence (b4, b5, ...; b2/b3 stay spent from the old seed). A deleted key stays spent, so old handoffs and
     records keep resolving. The high-water mark lives under
     "pocket-garage-bikes-next" (a second key; the bikes array itself is
     always just the array of bike records).
   - Lookup is exact: an unknown key returns null, never a wrong bike and
     never the first bike as a fallback.
   - Storage unavailable (no adapter, or the adapter throws): fall back to
     the embedded roster held in memory; reads work, writes are kept in
     memory for the session and never throw.
   - Corrupt stored JSON, or stored JSON that is not an array: fall back to
     the embedded roster in memory and do NOT overwrite the stored value —
     leave it alone for a human to fix. If a later mutation persists, the
     corrupt raw value is first quarantined under
     "pocket-garage-bikes.corrupt" (timestamp suffix if a different
     quarantine already exists) so it is never silently destroyed.

   Seed (Dec 20, 2026): ONE demo bike only — a generic
   1995 Harley-Davidson Fat Boy, clearly labelled demo, removable, with
   no personal/roster specifics. Carb facts are the published factory
   CV40 baseline for the Evo Softail platform (49-state main 170, pilot
   42, float 0.413-0.453 in — Softail Service Manual #99482-98, Sec. 4,
   the same table the Carb Tune Journal cites). Keys b2/b3 belonged to
   the old multi-bike seed and stay spent: the counter never drops
   below 4, so a new bike is never handed an old demo's key.
*/
(function (root) {
  "use strict";

  var STORAGE_KEY = "pocket-garage-bikes";
  var COUNTER_KEY = "pocket-garage-bikes-next";

  var SEED = [
    { key: "b1", name: "1995 Harley-Davidson Fat Boy (demo)", year: 1995, model: "Fat Boy", carb: "Keihin CV40",
      carbFacts: { mainJet: "170", pilotJet: "42", floatHeight: "0.413-0.453 in" },
      notes: "Demo bike — delete it and add your own.", demo: true }
  ];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function maxKeyNum(bikes) {
    var max = 0;
    (bikes || []).forEach(function (b) {
      if (b && typeof b.key === "string") {
        var m = /^b(\d+)$/.exec(b.key);
        if (m && +m[1] > max) max = +m[1];
      }
    });
    return max;
  }

  function createProfile(adapter) {
    var store = adapter || null;
    var bikes = null;   // in-memory working copy (array of bike records)
    var nextNum = 4;    // next key number to assign
    var loaded = false;
    var corruptRaw = null; // raw corrupt roster awaiting quarantine on persist

    function readRaw(key) {
      if (!store) return { ok: false, value: null };
      try { return { ok: true, value: store.getItem(key) }; }
      catch (e) { return { ok: false, value: null }; }
    }
    function writeRaw(key, value) {
      if (!store) return false;
      try { store.setItem(key, value); return true; }
      catch (e) { return false; }
    }
    function quarantineCorrupt() {
      if (corruptRaw === null || !store) return;
      var base = STORAGE_KEY + ".corrupt";
      var existing = readRaw(base);
      if (!existing.ok || existing.value === null || existing.value === undefined || existing.value === corruptRaw) {
        if (existing.value !== corruptRaw) writeRaw(base, corruptRaw);
      } else {
        var stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
        var key = base + "." + stamp, n = 2, cur = readRaw(key);
        while (cur.ok && cur.value !== null && cur.value !== corruptRaw) {
          key = base + "." + stamp + "-" + n++; cur = readRaw(key);
        }
        if (cur.value !== corruptRaw) writeRaw(key, corruptRaw);
      }
      corruptRaw = null;
    }
    function persist() {
      // Best effort only: a failed write keeps the in-memory copy and
      // never throws. Bikes and counter are written together. A corrupt
      // stored roster is quarantined before it can be overwritten.
      if (!store) return false;
      quarantineCorrupt();
      var bikesOk = writeRaw(STORAGE_KEY, JSON.stringify(bikes));
      var counterOk = writeRaw(COUNTER_KEY, String(nextNum));
      return bikesOk && counterOk;
    }

    function load() {
      var raw = readRaw(STORAGE_KEY);
      if (!raw.ok) {
        // No adapter, or the adapter throws on read: memory mode.
        bikes = clone(SEED);
        nextNum = Math.max(4, maxKeyNum(bikes) + 1);
        loaded = true;
        return clone(bikes);
      }
      if (raw.value === null || raw.value === undefined || raw.value === "") {
        // First run: seed, and only now.
        bikes = clone(SEED);
        nextNum = Math.max(4, maxKeyNum(bikes) + 1);
        loaded = true;
        persist();
        return clone(bikes);
      }
      var parsed = null, parsedOk = false;
      try { parsed = JSON.parse(raw.value); parsedOk = true; } catch (e) { parsedOk = false; }
      if (!parsedOk || !Array.isArray(parsed)) {
        // Corrupt or not an array: fall back to the embedded roster in
        // memory and leave the stored value alone for a human to fix.
        bikes = clone(SEED);
        corruptRaw = String(raw.value);
        nextNum = Math.max(4, maxKeyNum(bikes) + 1);
        loaded = true;
        return clone(bikes);
      }
      // Valid array: authoritative, used as-is. No seed merge, no rewrite.
      bikes = clone(parsed);
      var counter = readRaw(COUNTER_KEY);
      var storedNext = null;
      if (counter.ok && counter.value !== null && counter.value !== "" && /^\d+$/.test(String(counter.value))) {
        storedNext = +counter.value;
      }
      var derived = maxKeyNum(bikes) + 1;
      if (bikes.length === 0) derived = Math.max(derived, 4); // seed keys b1-b3 are spent even if all were deleted
      nextNum = storedNext !== null ? Math.max(storedNext, derived) : derived;
      if (storedNext === null) writeRaw(COUNTER_KEY, String(nextNum));
      loaded = true;
      return clone(bikes);
    }

    function ensureLoaded() { if (!loaded) load(); }

    function save() {
      ensureLoaded();
      return persist();
    }

    function getBike(key) {
      ensureLoaded();
      if (typeof key !== "string") return null;
      for (var i = 0; i < bikes.length; i++) {
        if (bikes[i] && bikes[i].key === key) return clone(bikes[i]);
      }
      return null;
    }

    function listBikes() {
      ensureLoaded();
      return clone(bikes);
    }

    function normalize(fields, key) {
      fields = fields || {};
      var rec = {
        key: key,
        name: typeof fields.name === "string" ? fields.name : "",
        year: fields.year === undefined ? null : fields.year,
        model: typeof fields.model === "string" ? fields.model : "",
        carb: typeof fields.carb === "string" ? fields.carb : "",
        carbFacts: (fields.carbFacts && typeof fields.carbFacts === "object") ? clone(fields.carbFacts) : {},
        notes: typeof fields.notes === "string" ? fields.notes : ""
      };
      // Family-picker fields (bike-families.js buildProfileFields):
      // carried only when present, so pre-picker records keep their
      // exact shape and round-trip unchanged.
      ["family", "trim", "art", "fueling"].forEach(function (k) {
        if (typeof fields[k] === "string" && fields[k]) rec[k] = fields[k];
      });
      return rec;
    }

    function addBike(fields) {
      ensureLoaded();
      var key = "b" + nextNum;
      nextNum++;
      bikes.push(normalize(fields, key));
      persist();
      return key;
    }

    function updateBike(key, fields) {
      ensureLoaded();
      if (typeof key !== "string") return false;
      fields = fields || {};
      for (var i = 0; i < bikes.length; i++) {
        if (bikes[i] && bikes[i].key === key) {
          // Only the named fields change; the key itself never does.
          if (fields.name !== undefined) bikes[i].name = fields.name;
          if (fields.year !== undefined) bikes[i].year = fields.year;
          if (fields.model !== undefined) bikes[i].model = fields.model;
          if (fields.carb !== undefined) bikes[i].carb = fields.carb;
          if (fields.carbFacts !== undefined) bikes[i].carbFacts = clone(fields.carbFacts);
          if (fields.notes !== undefined) bikes[i].notes = fields.notes;
          ["family", "trim", "art", "fueling"].forEach(function (k) {
            if (fields[k] !== undefined) bikes[i][k] = fields[k];
          });
          persist();
          return true;
        }
      }
      return false;
    }

    function removeBike(key) {
      ensureLoaded();
      if (typeof key !== "string") return false;
      for (var i = 0; i < bikes.length; i++) {
        if (bikes[i] && bikes[i].key === key) {
          bikes.splice(i, 1);
          persist();
          return true;
        }
      }
      return false;
    }

    return {
      load: load, save: save, getBike: getBike, listBikes: listBikes,
      addBike: addBike, updateBike: updateBike, removeBike: removeBike,
      STORAGE_KEY: STORAGE_KEY, SEED: clone(SEED)
    };
  }

  var api = {
    create: createProfile, createProfile: createProfile,
    STORAGE_KEY: STORAGE_KEY, SEED: clone(SEED)
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PG_BikeProfile = api;
})(typeof window !== "undefined" ? window : globalThis);
