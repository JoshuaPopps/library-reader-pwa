/* Pocket Garage — Bike Family Profiles (v1, Dec 20 2026).
   Data-driven family records for the bike picker. Canonical copy:
   vendor verbatim into each app, do not fork. No dependencies, no DOM.
   Companion modules: bike-picker.js (UX), bike-art.js (silhouettes),
   bike-profile.js (the shared roster a picked bike is added to).

   THE RULE: library-supported only. Every fact on a family is one of:
     { value: "...", citation: { source, section, page?, provenance } }
     { value: null, status: "placeholder" }     <- extraction pending
     { value: null, status: "not-in-library" }  <- checked, not held
   A value WITHOUT a citation is a bug; validateFamilies() flags it and
   the test suite fails on it. Placeholders are filled from the
   fact-extraction JSONs (one per family, same shape as `facts` below)
   via applyFactSet(); anything extraction cannot cite must come back
   as "not-in-library", never filled from memory. Web-sourced facts
   carry provenance: "web" and render with a WEB tag.

   Batches (Joshua, Dec 20 2026, "Build it all"; integration same day):
     A live: Evo Sportster 86-03, Evo Softail 84-99, Knucklehead 1940-47
     B live: TC88 Softail 2000-06 (2006 NOT IN LIBRARY), Sportster 2004-13
     C live, Clymer-sourced: Evo FXR 1984-94, Evo Touring FLH/FLT 1984-98
       (Clymer M422 already in library — split from the old combined
       coming-soon entry; 7 live families, picker shows max 6 cards,
       "More bikes" expands to the 7th + coming-soon)
     C coming-soon/hidden: Evo Dyna (unlock Clymer M424 ~$67),
       Ironhead (M419 ~$75), late Shovel (factory 99482-84 $75-82)
     M8 / V-Rod / Pan America parked, absent.
   Facts merged Dec 20 2026 from bike-profiles-batchA/B/C-facts JSONs
   through the applyFactSet gate shape: every value cited or
   NOT IN LIBRARY, conflicts flagged never averaged, WEB marked.
   Brake fluid is per-family, never shared/defaulted: Evo
   Sportster/Softail/FXR/Touring + TC88 Softail DOT 5; Sportster
   2004-13 DOT 4; Knucklehead mechanical drums, no brake fluid.
   The demo stays singular: the 1995 Fat Boy in bike-profile.js is
   the only demo. Families are picker choices for real profiles. */
(function (root) {
  "use strict";

  /* The fact set every family carries, same shape every time so
     profiles are comparable and tools can scope themselves to the
     bike. Extraction JSONs must use exactly these section/key names. */
  var FACT_SCHEMA = [
    { section: "identity", label: "The bike", facts: [
      ["engine", "Engine"], ["displacement", "Displacement"],
      ["boreStroke", "Bore x stroke"], ["transmission", "Transmission"],
      ["finalDrive", "Final drive"] ] },
    { section: "fluids", label: "Fluids & capacities", facts: [
      ["engineOil", "Engine oil"], ["primaryOil", "Primary oil"],
      ["transmissionOil", "Transmission oil"], ["forkOil", "Fork oil"],
      ["brakeFluid", "Brake fluid"], ["fuelCapacity", "Fuel tank"] ] },
    { section: "tires", label: "Tires", facts: [
      ["frontSize", "Front tire"], ["rearSize", "Rear tire"],
      ["frontPressure", "Front pressure"], ["rearPressure", "Rear pressure"] ] },
    { section: "torque", label: "Torque highlights", facts: [
      ["frontAxle", "Front axle"], ["rearAxle", "Rear axle"],
      ["caliper", "Brake caliper"], ["primaryCover", "Primary cover"],
      ["drainPlugs", "Drain plugs"], ["handlebarClamp", "Handlebar clamp"],
      ["sparkPlugs", "Spark plugs"] ] },
    { section: "carbIgnition", label: "Carb & ignition", facts: [
      ["carbModel", "Carburetor"], ["mainJet", "Main jet"],
      ["pilotJet", "Pilot jet"], ["floatHeight", "Float height"],
      ["ignition", "Ignition"], ["plugType", "Spark plug"],
      ["plugGap", "Plug gap"], ["timing", "Timing"],
      ["idleRpm", "Idle speed"] ] },
    { section: "electrical", label: "Electrical", facts: [
      ["charging", "Charging output"], ["battery", "Battery"],
      ["fuses", "Fuses & relays"] ] },
    { section: "service", label: "Service intervals", facts: [
      ["oilChange", "Oil change"], ["primaryService", "Primary service"],
      ["transmissionService", "Transmission service"],
      ["forkService", "Fork service"], ["brakeFluidService", "Brake fluid"] ] }
  ];

  function placeholder() { return { value: null, status: "placeholder" }; }
  function notInLibrary() { return { value: null, status: "not-in-library" }; }
  function cited(value, source, section, provenance) {
    return { value: value, citation: { source: source, section: section,
      provenance: provenance || "manual" } };
  }
  function blankFacts() {
    var out = {};
    FACT_SCHEMA.forEach(function (s) {
      out[s.section] = {};
      s.facts.forEach(function (f) { out[s.section][f[0]] = placeholder(); });
    });
    return out;
  }
  function factsWith(overrides) {
    var facts = blankFacts();
    Object.keys(overrides || {}).forEach(function (path) {
      var p = path.split(".");
      if (facts[p[0]] && p[1] in facts[p[0]]) facts[p[0]][p[1]] = overrides[path];
    });
    return facts;
  }

  /* Fueling eras drive the EFI flags. `verify: true` means the era
     split itself still needs its citation from extraction — the flag
     is structural (tools must know carb fields may not apply), the
     exact split year gets confirmed against the manual, not memory. */
  var FAMILIES = [
 {
  "id": "evo-sportster",
  "carbShort": [
   {
    "from": 1986,
    "to": 1987,
    "name": "Keihin carburetor"
   },
   {
    "from": 1988,
    "to": 2003,
    "name": "CV carburetor"
   }
  ],
  "batch": "A",
  "status": "live",
  "plainName": "Sportster (Evo)",
  "cardNote": "883 / 1200, carbureted — DOT 5 brake fluid",
  "years": {
   "from": 1986,
   "to": 2003
  },
  "art": "sportster-evo",
  "fueling": [
   {
    "from": 1986,
    "to": 2003,
    "type": "carb"
   }
  ],
  "trims": [
   {
    "id": "883",
    "name": "Sportster 883"
   },
   {
    "id": "1100",
    "name": "Sportster 1100",
    "years": {
     "from": 1986,
     "to": 1987
    }
   },
   {
    "id": "1200",
    "name": "Sportster 1200"
   }
  ],
  "sourceNote": "Library manuals sportster-86-03 + factory sportster-98 (99484-98).",
  "facts": {
   "identity": {
    "engine": {
     "value": "45-degree V-twin, air-cooled",
     "citation": {
      "source": "sportster-86-03 p.193",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "displacement": {
     "value": "883: 3.000 x 3.812 in (76.2 x 96.8 mm), 53.9 cu in (883 cc); 1100: 3.350 x 3.812 in (85.1 x 96.8 mm), 67.2 cu in (1102 cc); 1200: 3.498 x 3.812 in (88.85 x 96.8 mm), 73.3 cu in; metric printed as '1203 mm' (unit anomaly, flagged)",
     "citation": {
      "source": "sportster-86-03 p.193",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "boreStroke": {
     "value": "883: 3.000 x 3.812 in (76.2 x 96.8 mm), 53.9 cu in (883 cc); 1100: 3.350 x 3.812 in (85.1 x 96.8 mm), 67.2 cu in (1102 cc); 1200: 3.498 x 3.812 in (88.85 x 96.8 mm), 73.3 cu in; metric printed as '1203 mm' (unit anomaly, flagged)",
     "citation": {
      "source": "sportster-86-03 p.193",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmission": {
     "value": "1986-1990: 4-speed; 1991-2003: 5-speed",
     "citation": {
      "source": "sportster-86-03 pp.284, 304",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "finalDrive": {
     "value": "Chain early / belt later; 1991-92 listed with chain and belt sprockets, 1993-2003 belt (27T 883 / 29T 1200 trans, 61T rear; ratios 2.26:1 / 2.10:1). Primary 35/56, 1.60:1. Chain No.530, 3/8 in wide x 110 links where fitted. | 1991-1999: 9/16-11/16 in; 2000-2003 883/1200/1200S: 5/16-3/8 in; 883H/883C: 1/4-5/16 in",
     "citation": {
      "source": "sportster-86-03 pp.150, 331 ; sportster-86-03 p.150",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "fluids": {
    "engineOil": {
     "value": "3.0 qt (2.8 L) oil-tank refill with filter | H-D Multi-grade HD360 SAE 10W/40 below 40F; SAE 20W/50 above 40F; H-D Regular Heavy SAE 50 above 60F; H-D Extra Heavy SAE 60 above 80F; straight grades not recommended below 50F",
     "citation": {
      "source": "sportster-86-03 p.149 Table 4; cross-check sportster-98 PDF p.42 ; sportster-86-03 p.149 Table 3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryOil": {
     "value": "Combined primary/transmission. 1986-1992: 24 oz (710 ml); 1993-2003: 32 oz (946 ml). H-D Sport Trans Fluid or equivalent. Do not fill with engine oil (also lubricates clutch/primary chain/sprockets).",
     "citation": {
      "source": "sportster-86-03 pp.119, 149 Tables 4-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionOil": {
     "value": "Combined primary/transmission. 1986-1992: 24 oz (710 ml); 1993-2003: 32 oz (946 ml). H-D Sport Trans Fluid or equivalent. Do not fill with engine oil (also lubricates clutch/primary chain/sprockets).",
     "citation": {
      "source": "sportster-86-03 pp.119, 149 Tables 4-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkOil": {
     "value": "H-D Type E or equivalent, per leg wet/dry: 1986-87 5.4/6.4 oz (160/189 ml); 1988-91 9.0/10.2 oz (266/302 ml); 1992-98 883 Hugger 10.7/12.1 oz (316/358 ml), all other 9.0/10.2 oz; 1999-2003 9.0/10.2 oz",
     "citation": {
      "source": "sportster-86-03 pp.149-150, 524",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluid": {
     "value": "DOT 5 (safety-critical; do not substitute DOT 4)",
     "citation": {
      "source": "sportster-86-03 p.149 Table 5 (visually verified), p.589; schedule pp.147-148",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuelCapacity": {
     "value": "1986-1994: 2.25 gal (8.5 L) total, 0.25 gal (0.9 L) reserve; 1995-1996: XLH883/Hugger 2.25/0.25 gal; all other 3.30 gal (12.5 L), 0.50 gal (1.8 L) reserve; 1997-2003: 3.30 gal (12.4 L), 0.50 gal (1.8 L) reserve | Unleaded; pump research octane 89+ (1986-1990), 87+ (1991-2003)",
     "citation": {
      "source": "sportster-86-03 pp.26-27 ; sportster-86-03 p.149 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "tires": {
    "frontSize": {
     "value": "1986_tubeless: Front Dunlop K181 MJ90-19, rear MT90-16; 1987-1990_tubeless: Front K181/K291 MJ90-19, rear MT90-16; 1991-2003_tubeless: Front D401 100/90-19 or K591 100/90-V19; rear D401 130/90-16 or K591 130/90-V16; 1986-1990_tube: Front MJ90-19, rear MT90-16; 1991-2003_tube: Front D401 100/90-19; 21-in fitment MH90-21 56H (Touring Elite II 1995-99 / D401 2000-03); rear D401 130/90-16, Touring Elite II MT90-B16",
     "citation": {
      "source": "sportster-86-03 pp.497-498; 1998 cross-check sportster-98 PDF p.44",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearSize": {
     "value": "1986_tubeless: Front Dunlop K181 MJ90-19, rear MT90-16; 1987-1990_tubeless: Front K181/K291 MJ90-19, rear MT90-16; 1991-2003_tubeless: Front D401 100/90-19 or K591 100/90-V19; rear D401 130/90-16 or K591 130/90-V16; 1986-1990_tube: Front MJ90-19, rear MT90-16; 1991-2003_tube: Front D401 100/90-19; 21-in fitment MH90-21 56H (Touring Elite II 1995-99 / D401 2000-03); rear D401 130/90-16, Touring Elite II MT90-B16",
     "citation": {
      "source": "sportster-86-03 pp.497-498; 1998 cross-check sportster-98 PDF p.44",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "frontPressure": {
     "value": "up_to_300lb_load: front: 1200: 30; 883/1100 1986-1990: 26; 883/1100 1991-2003: 30; rear: 1200: 36; 883/1100 1986-1990: 30; 883/1100 1991-2003: 36; up_to_GVWR: front: 1200: 30; 883/1100 1986-1990: 26; 883/1100 1991-2003: 30; rear: 1200: 40; 883/1100 1986-1990: 32; 883/1100 1991-2003: 40 (300 lb includes rider/passenger/cargo; pressures for OE tires.)",
     "citation": {
      "source": "sportster-86-03 p.149 Table 2 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearPressure": {
     "value": "up_to_300lb_load: front: 1200: 30; 883/1100 1986-1990: 26; 883/1100 1991-2003: 30; rear: 1200: 36; 883/1100 1986-1990: 30; 883/1100 1991-2003: 36; up_to_GVWR: front: 1200: 30; 883/1100 1986-1990: 26; 883/1100 1991-2003: 30; rear: 1200: 40; 883/1100 1986-1990: 32; 883/1100 1991-2003: 40 (300 lb includes rider/passenger/cargo; pressures for OE tires.)",
     "citation": {
      "source": "sportster-86-03 p.149 Table 2 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "torque": {
    "frontAxle": {
     "value": "Front axle nut: 1986-87: 50 ft-lb; 1988-2003: 50-55 ft-lb",
     "citation": {
      "source": "sportster-86-03 p.499",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearAxle": {
     "value": "Rear axle nut: 60-65 ft-lb",
     "citation": {
      "source": "sportster-86-03 pp.150, 499",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "caliper": {
     "value": "Front brake caliper: 1986-1999 lower pin and upper screw 25-30 ft-lb each; 2000-2003 mounting bolts 28-38 ft-lb; Rear brake caliper: 1986-early 1987 screws 132-168 in-lb; late 1987-1999 bolts 15-20 ft-lb; 2000-2003 bolts 28-38 ft-lb",
     "citation": {
      "source": "sportster-86-03 p.589; sportster-86-03 p.589",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryCover": {
     "value": "Primary drive cover screws: 80-110 in-lb; Primary/clutch inspection cover screws: CONFLICT: 84-108 in-lb (pp.120-121, 150) vs 40-60 in-lb (1991-2003 clutch table p.283) - flagged, not averaged",
     "citation": {
      "source": "sportster-86-03 pp.263, 283; sportster-86-03 pp.120-121, 150, 283",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "drainPlugs": {
     "value": "Transmission/primary drain plug: 14-21 ft-lb; Engine oil drain: Hose/clamp drain, no drain-plug torque; oil filter hand-tight plus 1/2-3/4 turn after gasket contact",
     "citation": {
      "source": "sportster-86-03 pp.120-121, 150, 264, 283; sportster-86-03 p.118",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "handlebarClamp": {
     "value": "Handlebar clamp bolts: 144-180 in-lb",
     "citation": {
      "source": "sportster-86-03 p.525",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "sparkPlugs": {
     "value": "Spark plugs: 11-18 ft-lb",
     "citation": {
      "source": "sportster-86-03 p.150; sportster-98 PDF p.279",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": "1986-1987: Keihin carburetor (choke); 1988-2003: CV carburetor (enrichener) (Manual pages extracted do not cite a 'CV40' bore designation; do not assert it from this library.)",
     "citation": {
      "source": "sportster-86-03 pp.84-85",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "mainJet": {
     "value": "1986 883: main 155, pilot 52; 1986 1100: main 155, pilot 52; 1987 883: main 155, pilot 52; 1987 1100: main 150, pilot 52; float: 0.63-0.67 in (16.0-17.0 mm) | main_883: 1988: 170; 1989-1991: 175; 1992-2003: 160; main_1200: 1988: 200; 1989-1991: 175; 1992-1995: 170; 1996: printed 179 (anomaly, visually verified - do not publish without corroboration); 1997: 170; 1998-2003 1200/1200C: 170; 1998-2003 1200S: 195 (row label printed '200S', anomaly); pilot_883_and_1200: 1988: 35; 1989-1991: 45; 1992-1995: 40; 1996-2003: 42",
     "citation": {
      "source": "sportster-86-03 p.349 ; sportster-86-03 p.390 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "pilotJet": {
     "value": "1986 883: main 155, pilot 52; 1986 1100: main 155, pilot 52; 1987 883: main 155, pilot 52; 1987 1100: main 150, pilot 52; float: 0.63-0.67 in (16.0-17.0 mm) | main_883: 1988: 170; 1989-1991: 175; 1992-2003: 160; main_1200: 1988: 200; 1989-1991: 175; 1992-1995: 170; 1996: printed 179 (anomaly, visually verified - do not publish without corroboration); 1997: 170; 1998-2003 1200/1200C: 170; 1998-2003 1200S: 195 (row label printed '200S', anomaly); pilot_883_and_1200: 1988: 35; 1989-1991: 45; 1992-1995: 40; 1996-2003: 42",
     "citation": {
      "source": "sportster-86-03 p.349 ; sportster-86-03 p.390 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "floatHeight": {
     "value": "1988-1991: 0.725-0.730 in (18.4-18.5 mm); 1992-2003: 0.413-0.453 in (10.5-11.5 mm)",
     "citation": {
      "source": "sportster-86-03 p.390",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "ignition": {
     "value": "1986-1997: Single coil, 2 plugs, inductive pickup, ignition module, VOES, electronic advance; 1998-2003_except_1200S: Single coil, 2 plugs, module in gearcase, VOES, bank-angle sensor; 1998-2003_1200S: Single coil, 4 plugs, inductive pickup, ignition module, MAP sensor, bank-angle sensor, no VOES | Bench: ohmmeter reads 0 ohms at 3.5-4.5 inHg (89-114 mmHg) vacuum. Functional: disconnect/plug VOES port, rpm drops and timing retards; reconnect, rpm rises. | primary: 1200S 0.4-0.6 ohms; all other 2.5-3.1 ohms; secondary: 1200S 11,500-12,700 ohms; all other 10,000-12,500 ohms; 1986-1992 secondary row blank in table = NOT IN LIBRARY for that subcase",
     "citation": {
      "source": "sportster-86-03 pp.150, 408, 412-414 ; sportster-86-03 pp.145-146, 412 ; sportster-86-03 p.463 (visually verified); sportster-98 PDF p.279",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugType": {
     "value": "HD-6R12, gap 0.038-0.043 in (0.97-1.09 mm), 12 mm",
     "citation": {
      "source": "sportster-86-03 p.150; sportster-98 PDF p.279",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugGap": {
     "value": "gap 0.038-0.043 in (0.97-1.09 mm",
     "citation": {
      "source": "sportster-86-03 p.150; sportster-98 PDF p.279",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "timing": {
     "value": "1986-1994: At fast 1650-1750 rpm: 40 deg BTDC VOES connected, 30 deg disconnected; 1995_US: At 1650-1950 rpm: 35 deg connected, approx 16 deg disconnected; 1995_HDI_1996_2003_except_1200S: At 1000-1050 rpm: 20 deg connected, approx 7.5 deg disconnected; 1200S: 1998-2000: 20 deg BTDC; 2001-2003: 15 deg BTDC (table presentation; verify visually before publishing 1200S row)",
     "citation": {
      "source": "sportster-86-03 p.150; 1998 cross-check sportster-98 PDF p.279",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "idleRpm": {
     "value": "1986-1987: Slow idle 900-950 rpm; fast-idle table prints '1500-1500 rpm' (anomaly) vs procedure 1700-1800 rpm (p.147) - flagged; 1988-2003: 1000-1050 rpm",
     "citation": {
      "source": "sportster-86-03 pp.147, 150",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "electrical": {
    "charging": {
     "value": "Stator 0.2-0.4 ohms; AC output 19-26 VAC per 1000 rpm; regulator 1986-93 13.8-15 VDC @75F, 1994-2003 14.3-14.7 VDC @75F; output @3600 rpm 1986-90 19 A, 1991-2003 22 A",
     "citation": {
      "source": "sportster-86-03 p.463; sportster-98 PDF p.279",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "battery": {
     "value": "CONFLICT: 12 volt, 9 amp-hr all models (sportster-86-03 p.463, visually verified) vs 12 volt, 18 ampere-hours all models (factory sportster-98 PDF p.279) - flagged, not averaged",
     "citation": {
      "source": "sportster-86-03 p.463; sportster-98 PDF p.279",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuses": {
     "value": "1986-1993: Breakers: main 30 A, accessory 15, ignition 15, lights 15; 1994-1996: Main 50 A, accessory 15, ignition 15, lights 10, instruments 10; 1997: Main 30 A, accessory 15, ignition 15, lights 10, instruments 10; 1998-2003: Main breaker 30 A; fuses accessory 15, ignition 15, lights 15, instruments 15",
     "citation": {
      "source": "sportster-86-03 p.464",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "service": {
    "oilChange": {
     "value": "change engine oil/filter and primary/transmission oil;; every_2500_mi: Check engine oil, primary/transmission oil, brakes, idle, battery, tires;; every_5000_mi: Change engine oil/filter and primary/transmission oil;",
     "citation": {
      "source": "sportster-86-03 pp.147-148",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryService": {
     "value": "change engine oil/filter and primary/transmission oil;; every_2500_mi: Check engine oil, primary/transmission oil, brakes, idle, battery, tires;; every_5000_mi: Change engine oil/filter and primary/transmission oil;; inspect/adjust primary chain, clutch, belt/chain;",
     "citation": {
      "source": "sportster-86-03 pp.147-148",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionService": {
     "value": "change engine oil/filter and primary/transmission oil;; every_2500_mi: Check engine oil, primary/transmission oil, brakes, idle, battery, tires;; every_5000_mi: Change engine oil/filter and primary/transmission oil;",
     "citation": {
      "source": "sportster-86-03 pp.147-148",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkService": {
     "value": "every_10000_mi: Replace spark plugs, replace fork oil, lubricate steering bearings, clean/lubricate wheel bearings;",
     "citation": {
      "source": "sportster-86-03 pp.147-148",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluidService": {
     "value": null,
     "status": "not-in-library"
    }
   }
  },
  "yearDeltas": [
   {
    "from": 1986,
    "to": 1987,
    "note": "Early Evo Sportster: Keihin choke carb, 4-speed, chain drive — see year table in facts, not averaged.",
    "facts": {}
   }
  ],
  "conflicts": [
   "Battery 9 Ah vs 18 Ah (see electrical.battery).",
   "Inspection-cover torque 84-108 vs 40-60 in-lb.",
   "Printed anomalies: 1996 1200 main jet '179', '200S' row label, 1986-87 fast idle '1500-1500 rpm', 1200 displacement '1203 mm'.",
   "Fuel metric conversions differ slightly between manuals."
  ],
  "gaps": [
   "Battery CCA/group size: NOT IN LIBRARY.",
   "Brake-fluid flush/replacement interval: NOT IN LIBRARY.",
   "1986-1992 secondary coil resistance subcase blank: NOT IN LIBRARY.",
   "'CV40' bore designation not cited in extracted Sportster pages."
  ]
 },
 {
  "id": "evo-softail",
  "carbShort": [
   {
    "from": 1984,
    "to": 1989,
    "name": "Keihin carburetor"
   },
   {
    "from": 1990,
    "to": 1999,
    "name": "CV carburetor"
   }
  ],
  "batch": "A",
  "status": "live",
  "plainName": "Softail (Evo)",
  "cardNote": "Fat Boy, Heritage, Springer… — DOT 5 brake fluid",
  "years": {
   "from": 1984,
   "to": 1999
  },
  "art": "softail-evo",
  "fueling": [
   {
    "from": 1984,
    "to": 1999,
    "type": "carb"
   }
  ],
  "trims": [
   {
    "id": "fat-boy",
    "name": "Fat Boy"
   },
   {
    "id": "heritage",
    "name": "Heritage Softail"
   },
   {
    "id": "custom",
    "name": "Softail Custom"
   },
   {
    "id": "standard",
    "name": "Softail Standard"
   },
   {
    "id": "springer",
    "name": "Springer Softail",
    "art": "softail-springer"
   }
  ],
  "sourceNote": "Library manuals softail-84-99 + factory softail-97-98 (99482-98). Demo 1995 Fat Boy seed unchanged.",
  "facts": {
   "identity": {
    "engine": {
     "value": "Air-cooled 4-stroke OHV V-twin; bore x stroke 3.498 x 4.250 in (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "softail-84-99 p.179 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "displacement": {
     "value": "Air-cooled 4-stroke OHV V-twin; bore x stroke 3.498 x 4.250 in (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "softail-84-99 p.179 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "boreStroke": {
     "value": "Air-cooled 4-stroke OHV V-twin; bore x stroke 3.498 x 4.250 in (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "softail-84-99 p.179 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmission": {
     "value": "1984-1985_FXST: 4-speed; 1986_on_all: 5-speed",
     "citation": {
      "source": "softail-84-99 pp.228, 254",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "finalDrive": {
     "value": "1984: drive chain (master link, chain lubrication/adjustment in schedule). Later models: belt drive. 1997-98 sprockets: compensating 25T, clutch 36T, transmission 32T, rear wheel (domestic) 65T; overall ratios 1st 10.11, 2nd 6.96, 3rd 4.95, 4th 3.86, 5th 3.15 (1997-98 only, not generalized).",
     "citation": {
      "source": "softail-84-99 pp.121, 228, 263; softail-97-98 PDF p.272",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "fluids": {
    "engineOil": {
     "value": "Capacity 3 U.S. qt (2.8 L). Spec: HD Multigrade HD240 SAE 20W/50 20-100F; Regular Heavy SAE 50 60-100F; Extra Heavy SAE 60 80-100F; straight grades not recommended below 50F (HD240 naming as printed; Sportster table says HD360).",
     "citation": {
      "source": "softail-84-99 pp.123, 646; softail-97-98 PDF p.58",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryOil": {
     "value": "1984-1989: 1.5 U.S. qt (1.4 L); 1990-1997: Approx 30-36 U.S. oz (887-1065 ml); factory 1997 exact 32 oz (946.4 ml); 1998-1999: 26 U.S. oz (768.9 ml); fluid: HD lubricant or equivalent; factory fill to bottom edge of clutch diaphragm spring",
     "citation": {
      "source": "softail-84-99 pp.123, 646; softail-97-98 PDF pp.42, 58",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionOil": {
     "value": "4_speed: Approx 1.5 U.S. pints (710 ml); 5_speed_main_table: 1985-1990 approx 1 U.S. pint (473 ml); 1991-on approx 1.25-1.5 pints (590-710 ml); 5_speed_quick_reference: 1985-1999 approx 1.25-1.5 pints - CONFLICTS with main table for 1985-1990, flagged; factory_1997_1998: 24 oz (709.8 ml); fluid: HD transmission lubricant or equivalent",
     "citation": {
      "source": "softail-84-99 pp.123, 647; softail-97-98 PDF pp.43, 58",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkOil": {
     "value": "HD Type E or equivalent. Per leg wet/dry: 1984 9.25/10 oz (273.5/295 cc); 1985-on FXST/C/SB 10.2/11.2 oz (301/331 cc); FLST/C/F 11.5/12.5 oz (340/370 cc). Springer front ends: no hydraulic fork oil.",
     "citation": {
      "source": "softail-84-99 pp.122-123, 646-647; softail-97-98 PDF pp.44, 58",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluid": {
     "value": "DOT 5 (safety-critical; do not substitute DOT 4)",
     "citation": {
      "source": "softail-84-99 pp.121-123, 646; softail-97-98 PDF pp.44, 95, 98, 102-103",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuelCapacity": {
     "value": "totals: 1984: 5.0 gal; 1985-on FXSTC/FLSTN (and FXSTB/FXSTC listing): 5.2 gal; FXSTS/FLSTC/FLSTF/FLSTS: 4.2 gal; reserve_conflict: softail-84-99: 1.2 gal (5.0/5.2-gal tanks), 0.75 gal (4.2-gal tanks) vs factory 1997-98: FXSTC 0.6 gal, FLSTC/FLSTF/FLSTS/FXSTS/FXSTSB 0.4 gal - flagged, totals agree for late models | Leaded or unleaded, pump octane 87+",
     "citation": {
      "source": "softail-84-99 pp.31, 647; softail-97-98 PDF p.58 ; softail-84-99 p.123",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "tires": {
    "frontSize": {
     "value": null,
     "status": "not-in-library"
    },
    "rearSize": {
     "value": null,
     "status": "not-in-library"
    },
    "frontPressure": {
     "value": "1984: Rider only front 30 / rear 28; with passenger 30 / 36; 1985_on_FLST_all: Solo 36/36; passenger 36/40; 1985-1990_FXST_all: Solo 30/32; passenger 30/32 (early 1985 FXST with K101A rear: rear 28); 1991_on_FXST_all: Solo 30/36; passenger 30/40; factory_1997_1998_Dunlop: FLSTC/FLSTF/FLSTS solo 36/36, passenger 36/40; FXSTC/FXSTS/FXSTSB solo 30/36, passenger 30/40",
     "citation": {
      "source": "softail-84-99 pp.123, 646; softail-97-98 PDF p.59",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearPressure": {
     "value": "1984: Rider only front 30 / rear 28; with passenger 30 / 36; 1985_on_FLST_all: Solo 36/36; passenger 36/40; 1985-1990_FXST_all: Solo 30/32; passenger 30/32 (early 1985 FXST with K101A rear: rear 28); 1991_on_FXST_all: Solo 30/36; passenger 30/40; factory_1997_1998_Dunlop: FLSTC/FLSTF/FLSTS solo 36/36, passenger 36/40; FXSTC/FXSTS/FXSTSB solo 30/36, passenger 30/40",
     "citation": {
      "source": "softail-84-99 pp.123, 646; softail-97-98 PDF p.59",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "torque": {
    "frontAxle": {
     "value": "Front axle nut: Non-Springer: 1984 50 ft-lb, 1985-on 45-50 ft-lb. Springer: 60-65 ft-lb.",
     "citation": {
      "source": "softail-84-99 p.651; softail-97-98 PDF p.59",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearAxle": {
     "value": "Rear axle nut: 1984: 65-70 ft-lb; 1985-on: 60-65 ft-lb",
     "citation": {
      "source": "softail-84-99 p.651; softail-97-98 PDF p.59",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "caliper": {
     "value": "Front caliper: Non-Springer: 1984 115-120 in-lb, 1985-on 25-30 ft-lb. Springer upper: 42-46 ft-lb (factory: 1997 12-pt) / 28-30 ft-lb (factory: 1998 socket-head); lower 25-30 ft-lb. Quick-reference generalizes Springer upper as 1984-97 / 1998-99 - flagged vs factory bolt-change explanation.; Rear caliper mounting pin bolts: 15-20 ft-lb",
     "citation": {
      "source": "softail-84-99 p.651; softail-97-98 PDF p.59; softail-97-98 PDF p.59",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryCover": {
     "value": "Primary cover screws: 1984: 18-22 ft-lb; 1985-on: 9-10 ft-lb (factory 1997-98: 108-120 in-lb). Primary chain inspection + clutch inspection covers: 50-70 in-lb (factory).",
     "citation": {
      "source": "softail-84-99 p.226; softail-97-98 PDF p.272",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "drainPlugs": {
     "value": "Drains: 4-speed transmission drain screw 12-15 ft-lb. Factory 5-speed transmission drain plug spec is protrusion 0.16-0.18 in above housing, not torque. Primary drain: reinstall, do not overtighten (no numeric torque). Engine oil tank drain torque: NOT IN LIBRARY.",
     "citation": {
      "source": "softail-84-99 pp.91, 253; softail-97-98 PDF pp.43, 291",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "handlebarClamp": {
     "value": "Handlebar screws: 12-15 ft-lb (Springer/front-suspension table). Riser locknut row mapping (~25-35 ft-lb) needs visual verification before publishing. Control lever clamp Torx 60-80 in-lb (factory) is not the bar clamp.",
     "citation": {
      "source": "softail-84-99 p.442; softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "sparkPlugs": {
     "value": "Spark plugs: 18-22 ft-lb",
     "citation": {
      "source": "softail-97-98 PDF pp.45, 146",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": "1984-1989: Keihin carburetor, choke cable; 1990_on: CV carburetor, enrichener cable (called 'CVH' in one place, p.301) ('CV40' bore designation not asserted; not cited in extracted pages.)",
     "citation": {
      "source": "softail-84-99 pp.64, 281, 287, 301, 305",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "mainJet": {
     "value": "1984: 160/50; 1985: 165/50; 1986: 170/50; 1987: 165/50; 1988-1989: 49-state 165/52; California 140/42; 1990-1991: 49-state 185/45; California 165/42; 1992: 49-state 165/40; California 160/40; 1993: 49-state 175/42; California 160/42; 1994: 49-state 165/42; California 165/42; HDI 165/42; 1995: 49-state 165/42; California 165/42; HDI 180/42; Swiss 165/40; 1996-1999: 49-state 170/42; California 175/42; HDI 180/42; Swiss (1996 only) 180/42 (Early-year deltas per year, not averaged. Factory baselines only.)",
     "citation": {
      "source": "softail-84-99 p.648 (quick-reference jetting table)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "pilotJet": {
     "value": "1984: 160/50; 1985: 165/50; 1986: 170/50; 1987: 165/50; 1988-1989: 49-state 165/52; California 140/42; 1990-1991: 49-state 185/45; California 165/42; 1992: 49-state 165/40; California 160/40; 1993: 49-state 175/42; California 160/42; 1994: 49-state 165/42; California 165/42; HDI 165/42; 1995: 49-state 165/42; California 165/42; HDI 180/42; Swiss 165/40; 1996-1999: 49-state 170/42; California 175/42; HDI 180/42; Swiss (1996 only) 180/42 (Early-year deltas per year, not averaged. Factory baselines only.)",
     "citation": {
      "source": "softail-84-99 p.648 (quick-reference jetting table)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "floatHeight": {
     "value": "1984-89 Keihin: 0.63-0.67 in. 1990-91 CV: 0.725-0.730 in (18.4-18.5 mm) with original 3-sided and replacement 4-sided fuel valve procedures. 1992-on: 0.413-0.453 in (10.49-11.51 mm); measurement method changes in 1992, numbers not directly comparable.",
     "citation": {
      "source": "softail-84-99 pp.287, 301-302",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "ignition": {
     "value": "Electronic ignition: sensor plate/rotor, ignition module, coil, VOES | Functional test: disconnect vacuum line, plug carb port, rpm drops/timing retards; reconnect, rpm rises. Bench vacuum threshold: NOT IN LIBRARY for Softail (do not borrow Sportster 3.5-4.5 inHg). | primary: 1984: 3.3-3.7 ohms; 1985-on: 2.5-3.1 ohms; secondary: 1984: 16,500-19,500 ohms; 1985-92: 11,250-13,750; 1993-on: 10,000-12,500",
     "citation": {
      "source": "softail-84-99 pp.115-117, 124 ; softail-84-99 pp.116-117 ; softail-84-99 pp.648-649 (p.649 visually verified); softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugType": {
     "value": "HD 5R6A or equivalent (factory: No. 5R6A, no substitute, 14 mm), gap 0.038-0.043 in (0.96-1.09 mm)",
     "citation": {
      "source": "softail-84-99 pp.124, 647; softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugGap": {
     "value": "gap 0.038-0.043 in (0.96-1.09 mm",
     "citation": {
      "source": "softail-84-99 pp.124, 647; softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "timing": {
     "value": "early_1984: Range 5-50 deg BTDC, start 5 deg, fast idle 50 deg @1800-2800 rpm; late_1984-1992: Range 0-35 deg, start 0 deg, fast idle 35 deg @1800-2800 rpm; 1993-1995: Range 0-35 deg, start 0 deg, fast idle 35 deg; check speed 1993-94 1300-1500 rpm, 1995 1000-1050; 1996-1999: Range 0-42.5 deg, start 0 deg, setting 20 deg BTDC, idle 1000-1050; factory 1997-98 setting 20 deg @1050-1500 rpm, fully retarded TDC (Main tune table p.124 OCR garbles early range (5-60); quick-reference + factory late spec used, conflict flagged.)",
     "citation": {
      "source": "softail-84-99 pp.647-648; softail-97-98 PDF pp.146, 318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "idleRpm": {
     "value": "1984: Slow 900-950, fast 1500; 1985-1989: Slow 1000-1050, fast 1500-1550; 1990_on: 1000-1050",
     "citation": {
      "source": "softail-84-99 pp.124, 648; softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "electrical": {
    "charging": {
     "value": "stator_resistance: 1984-88: 0.2-0.4 ohms; 1989-on: 0.1-0.2 ohms; ac_output: 1984-86: 19-26 VAC/1000 rpm; 1989-on: 16-20 VAC/1000 rpm; 1987-88: NOT IN LIBRARY (gap in quick-reference table, visually verified); regulator: Quick reference: 13.8-15 V @3600 rpm, 75F generalized; amps @3600 printed '1984-1966' (typo, visually verified) 22 A, 1989-on 32 A. Factory 1997-98: 14.3-14.7 V @3600/75F, 32 A, AC 16-20 VAC/1000, stator 0.1-0.2 ohms.",
     "citation": {
      "source": "softail-84-99 p.649 (visually verified); softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "battery": {
     "value": "CONFLICT: 12 volt, 19 amp-hr (softail-84-99 p.648) vs 12 volt, 18 amp-hr maintenance-free (factory softail-97-98 PDF p.318) - flagged, not averaged",
     "citation": {
      "source": "softail-84-99 p.648; softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuses": {
     "value": "Main 30 A, ignition 15, lights 15, accessory 15; factory adds instruments 15 A. Early-year layout differences not extracted.",
     "citation": {
      "source": "softail-84-99 p.649; softail-97-98 PDF p.318",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "service": {
    "oilChange": {
     "value": "1984_schedule: Initial 500 mi then every 2500 mi for many checks incl engine oil/filter;; Initial 500, thereafter every 5000: engine oil/filter, air filter, tappet screen, belt/chain tension, primary chain + oil, clutch, transmission oil, DOT 5 brake fluid check, timing, VOES, fasteners, swingarm, shocks.",
     "citation": {
      "source": "softail-84-99 pp.121-122; factory schedule softail-97-98 PDF pp.42-45",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryService": {
     "value": "Initial 500, thereafter every 5000: engine oil/filter, air filter, tappet screen, belt/chain tension, primary chain + oil, clutch, transmission oil, DOT 5 brake fluid check, timing, VOES, fasteners, swingarm, shocks.",
     "citation": {
      "source": "softail-84-99 pp.121-122; factory schedule softail-97-98 PDF pp.42-45",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionService": {
     "value": "transmission oil initial 500 then every 5000;; Initial 500, thereafter every 5000: engine oil/filter, air filter, tappet screen, belt/chain tension, primary chain + oil, clutch, transmission oil, DOT 5 brake fluid check, timing, VOES, fasteners, swingarm, shocks.",
     "citation": {
      "source": "softail-84-99 pp.121-122; factory schedule softail-97-98 PDF pp.42-45",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkService": {
     "value": "fork oil/wheel bearings every 10,000 (OCR layout messy - verify before detailed use);; Every 10,000: fork oil (except Springer), steering bearings, Springer rocker bearings, wheel bearings.;",
     "citation": {
      "source": "softail-84-99 pp.121-122; factory schedule softail-97-98 PDF pp.42-45",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluidService": {
     "value": null,
     "status": "not-in-library"
    }
   }
  },
  "yearDeltas": [
   {
    "from": 1984,
    "to": 1984,
    "note": "Factory jetting 1984 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "160",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "50",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1985,
    "to": 1985,
    "note": "Factory jetting 1985 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "165",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "50",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1986,
    "to": 1986,
    "note": "Factory jetting 1986 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "170",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "50",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1987,
    "to": 1987,
    "note": "Factory jetting 1987 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "165",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "50",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1988,
    "to": 1989,
    "note": "Factory jetting 1988-1989 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "165 (49-state); 140 California",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "52 (49-state); 42 California",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1990,
    "to": 1991,
    "note": "Factory jetting 1990-1991 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "185 (49-state); 165 California",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "45 (49-state); 42 California",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1992,
    "to": 1992,
    "note": "Factory jetting 1992 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "165 (49-state); 160 California",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "40",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1993,
    "to": 1993,
    "note": "Factory jetting 1993 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "175 (49-state); 160 California",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "42",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1994,
    "to": 1995,
    "note": "Factory jetting 1994-1995 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "165 (49-state)",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "42",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   },
   {
    "from": 1996,
    "to": 1999,
    "note": "Factory jetting 1996-1999 — per-year table, not averaged.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": "170 (49-state); 175 California",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.pilotJet": {
      "value": "42",
      "citation": {
       "source": "softail-84-99 p.648 (quick-reference jetting table)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     }
    }
   }
  ],
  "conflicts": [
   "Fuel reserve: aftermarket manual vs factory 1997-98 (see fluids).",
   "Battery 19 vs 18 Ah.",
   "Transmission capacity 1985-1990: main table vs quick reference.",
   "Primary capacity generalized 30-36 oz vs factory exact 32 oz (1997) / 26 oz (1998).",
   "Springer front caliper upper-bolt year split: quick reference vs factory bolt-change.",
   "Regulator voltage generalized 13.8-15 V vs factory late 14.3-14.7 V; printed typo '1984-1966'.",
   "Timing p.124 OCR/table garble vs quick reference."
  ],
  "gaps": [
   "Stock tire sizes: NOT IN LIBRARY.",
   "VOES bench vacuum threshold: NOT IN LIBRARY.",
   "Alternator AC output/amps 1987-1988: NOT IN LIBRARY.",
   "Numeric primary/engine drain torque: NOT IN LIBRARY.",
   "Handlebar riser locknut torque mapping needs visual verification.",
   "Battery CCA/group size: NOT IN LIBRARY.",
   "Brake-fluid flush interval: NOT IN LIBRARY."
  ]
 },
 {
  "id": "knucklehead",
  "carbShort": [
   {
    "from": 1940,
    "to": 1947,
    "name": "Linkert M-35 standard / M-75 optional"
   }
  ],
  "batch": "A",
  "status": "live",
  "plainName": "Knucklehead",
  "cardNote": "1940s big twin, springer front — drum brakes, no brake fluid",
  "years": {
   "from": 1940,
   "to": 1947
  },
  "art": "knucklehead",
  "fueling": [
   {
    "from": 1940,
    "to": 1947,
    "type": "carb"
   }
  ],
  "trims": [
   {
    "id": "el",
    "name": "Knucklehead 61 (EL)"
   },
   {
    "id": "fl",
    "name": "Knucklehead 74 (FL)"
   }
  ],
  "sourceNote": "Factory manual knucklehead-40-47. No numeric torque in manual — all torque NOT IN LIBRARY, never borrowed.",
  "facts": {
   "identity": {
    "engine": {
     "value": "E_EL: 61 cu in OHV twin; bore 3-5/16 in, stroke 3-1/2 in, displacement 60.32 cu in; E low compression 6.5:1, EL high 7.0:1; F_FL: 74 cu in OHV twin; bore 3-7/16 in, stroke 3-31/32 in, displacement 73.66 cu in; F low compression 6.6:1, FL high 7.0:1; wheelbase: 59-1/2 in (Manual pages extracted do not state which OHV trims were offered specifically in 1947; do not claim 1947-only availability from this manual.)",
     "citation": {
      "source": "knucklehead-40-47 p.3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "displacement": {
     "value": "E_EL: 61 cu in OHV twin; bore 3-5/16 in, stroke 3-1/2 in, displacement 60.32 cu in; E low compression 6.5:1, EL high 7.0:1; F_FL: 74 cu in OHV twin; bore 3-7/16 in, stroke 3-31/32 in, displacement 73.66 cu in; F low compression 6.6:1, FL high 7.0:1; wheelbase: 59-1/2 in (Manual pages extracted do not state which OHV trims were offered specifically in 1947; do not claim 1947-only availability from this manual.)",
     "citation": {
      "source": "knucklehead-40-47 p.3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "boreStroke": {
     "value": "E_EL: 61 cu in OHV twin; bore 3-5/16 in, stroke 3-1/2 in, displacement 60.32 cu in; E low compression 6.5:1, EL high 7.0:1; F_FL: 74 cu in OHV twin; bore 3-7/16 in, stroke 3-31/32 in, displacement 73.66 cu in; F low compression 6.6:1, FL high 7.0:1; wheelbase: 59-1/2 in (Manual pages extracted do not state which OHV trims were offered specifically in 1947; do not claim 1947-only availability from this manual.)",
     "citation": {
      "source": "knucklehead-40-47 p.3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmission": {
     "value": "solo_E_EL: 3-speed engine sprocket 22T, high-gear ratio 3.90:1; 4-speed 23T, 3.73:1; solo_F_FL: 3-speed 23T, 3.73:1; 4-speed 23T, 3.73:1; drive: Chain front and rear; about 1/2-in free movement up/down midway between sprockets, checked at tightest point; front chain automatically lubricated by engine oil pump/chain oiler, OHV factory oiler setting 1 full turn open",
     "citation": {
      "source": "knucklehead-40-47 pp.4, 11-12 (p.12 visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "finalDrive": {
     "value": "solo_E_EL: 3-speed engine sprocket 22T, high-gear ratio 3.90:1; 4-speed 23T, 3.73:1; solo_F_FL: 3-speed 23T, 3.73:1; 4-speed 23T, 3.73:1; drive: Chain front and rear; about 1/2-in free movement up/down midway between sprockets, checked at tightest point; front chain automatically lubricated by engine oil pump/chain oiler, OHV factory oiler setting 1 full turn open",
     "citation": {
      "source": "knucklehead-40-47 pp.4, 11-12 (p.12 visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "fluids": {
    "engineOil": {
     "value": "Oil tank 1 U.S. gal (about 1 in from top = full). OHV grade: H-D 'Medium Heavy' above +10F, H-D 'Light' at +10F or colder. No modern SAE equivalent stated - do not convert/invent. Change at least every 2000 mi (initial 750 mi), oftener dusty/winter.",
     "citation": {
      "source": "knucklehead-40-47 pp.4, 8-10, 33",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryOil": {
     "value": "Front (primary) chain is oil-pump/chain-oiler lubricated; no separate sealed primary-chaincase capacity documented (Separate primary volume/spec: NOT IN LIBRARY as a sealed-volume spec.)",
     "citation": {
      "source": "knucklehead-40-47 p.12 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionOil": {
     "value": "Capacity 1-1/2 U.S. pints; fill to filler opening, bike upright. H-D 'Regular Heavy' engine oil summer, 'Medium Heavy' winter (initial service: same grade as engine). Check every 2 weeks or 1000 mi.",
     "citation": {
      "source": "knucklehead-40-47 pp.4, 8, 10-11, 144",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkOil": {
     "value": "Not applicable: spring/rigid fork, no hydraulic fork-oil capacity. Steering-head bearings pack with H-D grade 'A' grease every 50,000 mi or fork removal.",
     "citation": {
      "source": "knucklehead-40-47 pp.8-9, 153-154",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluid": {
     "value": "Not applicable: mechanical drum brakes (shoes/linings/drums/operating shafts), no hydraulic brake fluid - neither DOT 4 nor DOT 5. Adjustment/relining pp.20-21.",
     "citation": {
      "source": "knucklehead-40-47 pp.8, 18-21",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuelCapacity": {
     "value": "Left tank 2 U.S. gal, right tank 1-3/4 U.S. gal (total 3-3/4 gal by addition); reserve included above approx 1 U.S. gal",
     "citation": {
      "source": "knucklehead-40-47 p.4 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "tires": {
    "frontSize": {
     "value": "4.00 x 18 in and 5.00 x 16 in",
     "citation": {
      "source": "knucklehead-40-47 p.3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearSize": {
     "value": "4.00 x 18 in and 5.00 x 16 in",
     "citation": {
      "source": "knucklehead-40-47 p.3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "frontPressure": {
     "value": "Period pressures for period tires: solo_rider_only: 4.00x18: front 14, rear 16; 5.00x16: front 12, rear 14; solo_rider_plus_passenger: 4.00x18: front 18, rear 26; 5.00x16: front 12, rear 16 (Period pressures for period tires, basis approx 150 lb rider/passenger; per extra 50 lb rear +2 lb, front +1 lb. Label as manual/period spec, not a modern-tire recommendation. Sidecar/package-truck pressures also listed p.3.)",
     "citation": {
      "source": "knucklehead-40-47 p.3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearPressure": {
     "value": "Period pressures for period tires: solo_rider_only: 4.00x18: front 14, rear 16; 5.00x16: front 12, rear 14; solo_rider_plus_passenger: 4.00x18: front 18, rear 26; 5.00x16: front 12, rear 16 (Period pressures for period tires, basis approx 150 lb rider/passenger; per extra 50 lb rear +2 lb, front +1 lb. Label as manual/period spec, not a modern-tire recommendation. Sidecar/package-truck pressures also listed p.3.)",
     "citation": {
      "source": "knucklehead-40-47 p.3 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "torque": {
    "frontAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "rearAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "caliper": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryCover": {
     "value": null,
     "status": "not-in-library"
    },
    "drainPlugs": {
     "value": null,
     "status": "not-in-library"
    },
    "handlebarClamp": {
     "value": null,
     "status": "not-in-library"
    },
    "sparkPlugs": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": "M-25: Venturi 1-5/16 in: 1940 E/EL, 1941 F/FL; M-75: Venturi 1-5/16 in: 1942-1947 F/FL optional, supersedes M-25; M-35: Part 1134-40A, venturi 1-1/8 in: 1941-1947 E/EL and 1942-1947 F/FL standard; 1947_FL_factory_baseline: M-35 standard, M-75 optional (Manual does not name Linkert or M74B in extracted pages. See conflicts for WEB M74B claim.)",
     "citation": {
      "source": "knucklehead-40-47 p.125 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "mainJet": {
     "value": "Adjustable high-speed and low-speed needles, not a fixed main/pilot jet table (fixed high-speed jet plug only on some military/police carbs). Initial readjustment: seat both needles, low-speed out about 5 turns, high-speed about 2 turns, then tune hot. Best all-around high-speed needle: M-35 about 1-1/8 turns open, M-25 about 1-1/4, M-75 about 1-3/4. Low-speed final by procedure (lean to miss, back out 5-10 notches to regular firing). | CONFLICT — WEB fitted-carb info only: Linkert M74B fixed jet #19 is multi-source WEB and conflicts with the factory manual (M-35 standard / M-75 optional, 1942-47 FL, p.125; M74B never named). Verify the stamped carb model before using #19; not a factory baseline.",
     "citation": {
      "source": "knucklehead-40-47 pp.21-22, 123",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "pilotJet": {
     "value": "Adjustable high-speed and low-speed needles, not a fixed main/pilot jet table (fixed high-speed jet plug only on some military/police carbs). Initial readjustment: seat both needles, low-speed out about 5 turns, high-speed about 2 turns, then tune hot. Best all-around high-speed needle: M-35 about 1-1/8 turns open, M-25 about 1-1/4, M-75 about 1-3/4. Low-speed final by procedure (lean to miss, back out 5-10 notches to regular firing).",
     "citation": {
      "source": "knucklehead-40-47 pp.21-22, 123",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "floatHeight": {
     "value": "Float level reset to 1/4 in, measured opposite float lever, bowl upside down, top of float to top of bowl; float-to-needle clearance approx 0.003 in max play",
     "citation": {
      "source": "knucklehead-40-47 p.121 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "ignition": {
     "value": "Battery/coil/circuit-breaker points/condenser, manual spark advance/retard (1947 timing adjusting stud vs 1946-and-earlier lever). No magneto, no VOES. | Point gap 0.022 in with lever fibre on highest point of cam; spring tension 13-15 oz at points; shaft endplay max 0.008 in",
     "citation": {
      "source": "knucklehead-40-47 pp.25, 80-83 ; knucklehead-40-47 pp.80-81",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugType": {
     "value": "Gap 0.025-0.030 in (high-speed service: low limit 0.025). Heat ranges No.2-5, part Nos. 37-09B through 37-09E, lower number hotter; selection by compression/service, front cylinder may take colder plug. No single factory-default plug type stated.",
     "citation": {
      "source": "knucklehead-40-47 p.108 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugGap": {
     "value": "gap 0.025-0.030 in (high-speed service: low limit 0.025",
     "citation": {
      "source": "knucklehead-40-47 p.108 (visually verified)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "timing": {
     "value": "Front piston 7/16 in before top center on compression stroke when points just start to open (OHV); flywheel mark at rear edge of inspection hole, fully advanced",
     "citation": {
      "source": "knucklehead-40-47 pp.81-83, 86",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "idleRpm": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "electrical": {
    "charging": {
     "value": "6-volt, one-wire ground return, negative ground; three-brush generator regulated by third brush + lamp load (radio two-brush variant uses current/voltage regulator) | Standard generator factory setting: maximum about 4 A over standard tail/speedometer/headlamp load (upper beam); without radio/resistor removed, adjust to max about 4-5 A with standard lamps. Radio three-brush max about 2 A over radio + standard lamps; radio two-brush 11-12 A max over ignition only, regulator-controlled. Generator light off/charging approx 20 mph in high gear. | Closes 6.3-6.8 volts; armature/core air gap 0.015 in; main contact gap 0.020 in; signal-light point gap 0.020 in",
     "citation": {
      "source": "knucklehead-40-47 pp.96, 104 ; knucklehead-40-47 pp.5, 103, 105 ; knucklehead-40-47 p.105",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "battery": {
     "value": "Outside-source constant charge rate max 2 A; electrolyte about 5/16 in above plates/separators. Voltage is 6-volt system (p.96). Ah/CCA/group size: NOT IN LIBRARY.",
     "citation": {
      "source": "knucklehead-40-47 pp.96, 107",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuses": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "service": {
    "oilChange": {
     "value": "initial_250_mi: Check front chain oiling, adjust chains;; initial_750_mi: Drain/refill oil tank;; initial_1500_mi: Oil condition, transmission level, lubrication, hubs, controls, air cleaner, chains, shifting/clutch/brakes, fasteners, spokes/rims, battery, wiring, complete tune-up, road test;; engine_oil: Drain/refill at least every 2000 mi;; air_cleaner: Wash/reoil mesh every 1000 mi normal, more often dusty;",
     "citation": {
      "source": "knucklehead-40-47 pp.8-12, 22",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryService": {
     "value": "initial_250_mi: Check front chain oiling, adjust chains;; chains;; initial_1500_mi: Oil condition, transmission level, lubrication, hubs, controls, air cleaner, chains, shifting/clutch/brakes, fasteners, spokes/rims, battery, wiring, complete tune-up, road test;",
     "citation": {
      "source": "knucklehead-40-47 pp.8-12, 22",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionService": {
     "value": "transmission level;; initial_1500_mi: Oil condition, transmission level, lubrication, hubs, controls, air cleaner, chains, shifting/clutch/brakes, fasteners, spokes/rims, battery, wiring, complete tune-up, road test;; transmission_level: Every 1000 mi or 2 weeks;",
     "citation": {
      "source": "knucklehead-40-47 pp.8-12, 22",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkService": {
     "value": null,
     "status": "not-in-library"
    },
    "brakeFluidService": {
     "value": "Not applicable — mechanical drum brakes, no brake fluid.",
     "citation": {
      "source": "knucklehead-40-47 pp.8, 18-21",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   }
  },
  "yearDeltas": [],
  "conflicts": [
   "WEB provenance (library gap audit, multi-source): 'Linkert M74B fixed jet #19 stock' with sources https://www.hydra-glide.net/phpBB3/viewtopic.php?t=15156 , https://www.hydra-glide.net/phpBB3/viewtopic.php?t=7339 , https://forum.antiquemotorcycle.org/bboard/forum/technical-discussions-harley-davidson/knuckle-heads/323286-linkert-m74b - CONFLICTS with factory 1940-47 manual fitment (M-35 standard / M-75 optional for 1942-47 FL, p.125). Treat M74B/#19 as later/fitted-carb information only; verify stamped carb model before use. Not a factory 1947 baseline."
  ],
  "gaps": [
   "Numeric torque values: NOT IN LIBRARY (no torque table in manual).",
   "Idle rpm numeric: NOT IN LIBRARY.",
   "Coil resistance ohms: NOT IN LIBRARY.",
   "Battery Ah/CCA/group size: NOT IN LIBRARY.",
   "Fuse specification: NOT IN LIBRARY.",
   "Single factory-default spark plug type: NOT IN LIBRARY (heat-range selection chart only).",
   "1947-specific trim availability: not stated in extracted manual pages.",
   "Modern SAE oil equivalent: not stated (period H-D grades only).",
   "Separate sealed primary capacity: NOT IN LIBRARY / not documented as such."
  ]
 },
 {
  "id": "tc88-softail",
  "carbShort": [
   {
    "from": 2000,
    "to": 2006,
    "name": "40 mm CV carburetor (non-I) / EFI (I models)"
   }
  ],
  "batch": "B",
  "status": "live",
  "plainName": "Softail (Twin Cam 88)",
  "cardNote": "Carb or fuel injected — DOT 5 brake fluid",
  "years": {
   "from": 2000,
   "to": 2006
  },
  "art": "softail-tc",
  "fueling": [
   {
    "from": 2000,
    "to": 2000,
    "type": "carb"
   },
   {
    "from": 2001,
    "to": 2006,
    "type": "carb-or-efi"
   }
  ],
  "trims": [
   {
    "id": "fat-boy",
    "name": "Fat Boy"
   },
   {
    "id": "heritage",
    "name": "Heritage Softail"
   },
   {
    "id": "standard",
    "name": "Softail Standard"
   },
   {
    "id": "night-train",
    "name": "Night Train"
   },
   {
    "id": "deuce",
    "name": "Softail Deuce"
   },
   {
    "id": "springer",
    "name": "Springer Softail",
    "art": "softail-springer"
   }
  ],
  "sourceNote": "Manual softail-00-05 covers 2000-2005; 2006 NOT IN LIBRARY (no 2006 manual) — 2006 deltas not assumed.",
  "facts": {
   "identity": {
    "engine": {
     "value": "Four-stroke 45-degree OHV V-twin, Twin Cam 88B (balanced), air-cooled",
     "citation": {
      "source": "softail-00-05 txt p.199 Table 1 General Engine Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "displacement": {
     "value": "88 cu in (1450 cc) for 88B; manual also lists 95B 95 cu in (1550 cc) and 103B 103 cu in (1690 cc) Screamin' Eagle variants — profile core is 88B, do not conflate",
     "citation": {
      "source": "softail-00-05 txt p.199 Table 1; txt p.553 Supplement Table 9",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "boreStroke": {
     "value": "88B: 3.75 x 4.00 in (95.25 x 101.6 mm); 95B: 3.875 x 4.00 in; 103B: 3.875 x 4.375 in | 88B (and 103B) 9.0:1; 95B 9.2:1",
     "citation": {
      "source": "softail-00-05 txt p.199 Table 1; txt p.553 Supplement Table 9 ; softail-00-05 txt p.199 Table 1; txt p.553 Supplement Table 9",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmission": {
     "value": "Five-speed, constant mesh, separate unit; ratios 1st 3.21, 2nd 2.21, 3rd 1.57, 4th 1.23, 5th 1.00",
     "citation": {
      "source": "softail-00-05 txt p.229 (five-speed); txt p.262 Table 1 Transmission General Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "finalDrive": {
     "value": "Belt final drive (drive belt deflection 5/16-3/8 in / 8-10 mm); transmission sprocket 32 teeth, compensating sprocket 25 teeth, clutch sprocket 36 teeth. Rear wheel sprocket tooth count / overall final-drive ratio: NOT IN LIBRARY in this manual text.",
     "citation": {
      "source": "softail-00-05 txt p.93 Table 8 (belt deflection); txt p.228 Table 1 (sprocket sizes)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "fluids": {
    "engineOil": {
     "value": "Oil tank refill with filter: 3.5 U.S. qt (3.3 L) | HD360: SAE 10W/40 below 40F, SAE 20W/50 above 40F, SAE 50 above 60F, SAE 60 above 80F",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 4 ; softail-00-05 txt p.91 Table 3 Engine Oil Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryOil": {
     "value": "26 U.S. oz (768 ml) | HD Primary Chaincase Lubricant or equivalent",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 4 ; softail-00-05 txt p.92 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionOil": {
     "value": "Oil change 20-24 U.S. oz (591-709 ml); rebuild (dry) 24 U.S. oz (709 ml) | HD Transmission Lubricant or equivalent",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 4; also txt p.262 Table 1 ; softail-00-05 txt p.92 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkOil": {
     "value": "HD Type E or equivalent (telescopic fork models) | FLSTF/FLSTC/FXST 12.9 U.S. oz, oil level 4.72 in (119.9 mm); FXSTB 12.0 oz, 7.28 in (184.9 mm); FXSTD 11.6 oz, 7.48 in (189.9 mm). Supplement adds FLSTN/FLSTFSE to 12.9 oz group and FXSTDSE2 to 11.6 oz group, with cc: 382/356/343 cc. Manual warns: set by oil LEVEL, do not rely on capacity alone.",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 5; txt p.419/421 assembly procedure ; softail-00-05 txt p.92 Table 7 / txt p.433 Table 2; supplement txt p.541 Table 7; level warning txt p.426",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluid": {
     "value": "DOT 5 silicone-based ONLY. Do not intermix DOT 3/DOT 4 with DOT 5; do not use DOT 5.1 (glycol-based, incompatible). (SAFETY-CRITICAL: opposite of Sportster DOT 4. Profile must never share brake-fluid field across families.)",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 5; txt p.521 Table 1; txt p.7 (do not intermix); txt p.59 (only DOT 5); txt p.77 (DOT 5.1 warning)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuelCapacity": {
     "value": "Total: FXSTD 4.9 U.S. gal (18.55 L), all other base models 5.0 gal (18.9 L); reserve 0.9 gal (3.4 L). 2004-2005 supplement models: 5.0 gal except FXSTDSE2 4.9 gal; reserve listed 0.5 gal (1.89 L) — reserve figure differs by supplement scope, flag per year, do not average. | 91 pump octane or higher",
     "citation": {
      "source": "softail-00-05 txt p.29 Table 5; supplement txt p.535 Table 5 ; softail-00-05 txt p.92 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "tires": {
    "frontSize": {
     "value": null,
     "status": "not-in-library"
    },
    "rearSize": {
     "value": null,
     "status": "not-in-library"
    },
    "frontPressure": {
     "value": "Cold, OE tires: front 30 psi (207 kPa) rider only AND rider+passenger; rear 36 psi (248 kPa) solo, 40 psi (275 kPa) with passenger | Cold, OE tires: front 36 psi (248 kPa) solo AND with passenger; rear 36 psi (248 kPa) solo, 40 psi (276 kPa) with passenger",
     "citation": {
      "source": "softail-00-05 txt p.91 Table 2; repeated txt p.410 Table 3 ; softail-00-05 txt p.541 Supplement Table 6 (2004-2005 models)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearPressure": {
     "value": "Cold, OE tires: front 30 psi (207 kPa) rider only AND rider+passenger; rear 36 psi (248 kPa) solo, 40 psi (275 kPa) with passenger | Cold, OE tires: front 36 psi (248 kPa) solo AND with passenger; rear 36 psi (248 kPa) solo, 40 psi (276 kPa) with passenger",
     "citation": {
      "source": "softail-00-05 txt p.91 Table 2; repeated txt p.410 Table 3 ; softail-00-05 txt p.541 Supplement Table 6 (2004-2005 models)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "torque": {
    "frontAxle": {
     "value": "Front axle nut: FXST/FLSTC/FLSTF/FXSTB/FXSTD 50-55; FLSTS/FXSTS (Springer) 60-65",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 6; txt p.410 Table 2",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearAxle": {
     "value": "Rear axle nut: 60-65",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 6; txt p.410 Table 2",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "caliper": {
     "value": "Front brake caliper, non-Springer upper/lower mounting bolts: CONFLICT — 28-30 (wheel chapter table) vs 28-38 (brake chapter table). Flagged, not averaged; verify against factory manual before publishing as a single number.; Front brake caliper, Springer (FLSTS/FXSTS): upper 28-30, lower 25-30; Caliper body mounting bolts front/rear non-Springer: 28-38; brake line banjo bolts 17-22; bleed valves 80-100 in-lb",
     "citation": {
      "source": "softail-00-05 txt p.410 Table 2 vs txt p.521 Table 2; softail-00-05 txt p.410 Table 2; txt p.521 Table 2; softail-00-05 txt p.521 Table 2",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryCover": {
     "value": "Primary chaincase cover bolts: 108-120 in-lb (12-14 Nm); inspection cover long/short screws 84-108 in-lb",
     "citation": {
      "source": "softail-00-05 txt p.228 Table 2; inspection cover also txt p.92 Table 6",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "drainPlugs": {
     "value": "Oil tank drain plug (frame rail): 14-21; Transmission drain plug: 14-21; Primary chaincase drain plug (2005 models): 36-60 in-lb; Fork tube cap 40-60; fork drain screw FXSTD 12-18 in-lb, all other models 52-78 in-lb",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 6; procedure txt p.66; softail-00-05 txt p.92 Table 6; txt p.263 transmission torque table; softail-00-05 txt p.541 Supplement Table 8; quick-reference txt p.630; softail-00-05 txt p.92 Table 6; txt p.433 Table 1",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "handlebarClamp": {
     "value": null,
     "status": "not-in-library"
    },
    "sparkPlugs": {
     "value": "Spark plugs: 11-18",
     "citation": {
      "source": "softail-00-05 txt p.92 Table 6",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": "2000: carbureted. 2001-on: carbureted models AND fuel-injected 'I' models sold side by side (EFI optional, not standard, in this band per model table). Carb fields apply ONLY to non-I models; EFI fields only to I models. | 40 mm constant-velocity (CV40-type) carburetor on carbureted models | Delphi EFI from 2001 Softail (replacing Magneti Marelli era on Touring; Softail never MM in this account)",
     "citation": {
      "source": "softail-00-05 txt p.27 Table 1 footnote (I = fuel injection from 2001-on) ; WEB: two independent spec sources list 40 mm CV carburettor for 2001-02 FXSTS and FXSTB Twin Cam 88B (abikingworld.com spec sheets, URLs in summary MD). 'CV40'/'Keihin' designation does NOT appear in softail-00-05 text — mark WEB, not manual. ; WEB provenance via library-gap-audit-20261220.md web fill #3, citing H-D Service Info Portal instruction sheet + Hot Bike; 'Delphi' does not appear in softail-00-05 text (0 hits) — mark WEB on profile",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "mainJet": {
     "value": "190 (carbureted non-I models only)",
     "citation": {
      "source": "softail-00-05 txt p.317 Table 1 Carburetor Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "pilotJet": {
     "value": "45 (carbureted non-I models only)",
     "citation": {
      "source": "softail-00-05 txt p.317 Table 1 Carburetor Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "floatHeight": {
     "value": "0.413-0.453 in (10.5-11.5 mm) (carbureted non-I models only)",
     "citation": {
      "source": "softail-00-05 txt p.317 Table 1 Carburetor Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "ignition": {
     "value": "Non-adjustable (both carb and EFI, per tune-up table) | Ignition coil primary 0.5-0.7 ohm, secondary 5500-7500 ohms",
     "citation": {
      "source": "softail-00-05 txt p.93 Table 8 ; softail-00-05 txt p.60 Table 2 Electrical Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugType": {
     "value": "HD No. 6R12, gap 0.038-0.043 in (0.97-1.09 mm); manual: no substitute plug type recommended",
     "citation": {
      "source": "softail-00-05 txt p.93 Table 8",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugGap": {
     "value": "gap 0.038-0.043 in (0.97-1.09 mm",
     "citation": {
      "source": "softail-00-05 txt p.93 Table 8",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "timing": {
     "value": "Non-adjustable (both carb and EFI, per tune-up table)",
     "citation": {
      "source": "softail-00-05 txt p.93 Table 8",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "idleRpm": {
     "value": "Carbureted: 950-1050 rpm, adjustable. EFI: non-adjustable (no rpm figure published in table).",
     "citation": {
      "source": "softail-00-05 txt p.93 Table 8",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "electrical": {
    "charging": {
     "value": "Alternator AC output: carbureted 16-20 V per 1000 rpm, EFI 19-26 VAC per 1000 rpm; stator coil resistance 0.1-0.3 ohm; regulator output 14.3-14.7 V @ 75F; amps @ 3000 rpm: carbureted 34-40 A, EFI 41-48 A",
     "citation": {
      "source": "softail-00-05 txt p.60 Table 2; AC test txt p.49",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "battery": {
     "value": "12 V, 19 amp-hour / 270 CCA; maximum current draw (parasitic) 5.5 mA",
     "citation": {
      "source": "softail-00-05 txt p.60 Table 2",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuses": {
     "value": "Circuit breaker 30 A; fuses 15 A each: ignition, lighting, accessory, instrument, security, fuel pump (EFI), ECM (EFI)",
     "citation": {
      "source": "softail-00-05 txt p.60 Table 2",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "service": {
    "oilChange": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant changed.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant changed;",
     "citation": {
      "source": "softail-00-05 txt p.90-91 Table 1 Maintenance and Lubrication Schedule",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryService": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant changed.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant changed;",
     "citation": {
      "source": "softail-00-05 txt p.90-91 Table 1 Maintenance and Lubrication Schedule",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionService": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant changed.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant changed;",
     "citation": {
      "source": "softail-00-05 txt p.90-91 Table 1 Maintenance and Lubrication Schedule",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkService": {
     "value": "Every 20,000 mi: front fork oil changed, fuel filters inspected.",
     "citation": {
      "source": "softail-00-05 txt p.90-91 Table 1 Maintenance and Lubrication Schedule",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluidService": {
     "value": "Brake fluid: level/condition checked at 500/5000 mi services;",
     "citation": {
      "source": "softail-00-05 txt p.90-91 Table 1 Maintenance and Lubrication Schedule",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   }
  },
  "yearDeltas": [
   {
    "from": 2006,
    "to": 2006,
    "note": "2006: NOT IN LIBRARY — manual ends 2005; specs shown are 2000-05 verified, 2006 changes unknown.",
    "facts": {}
   }
  ],
  "conflicts": [
   "Front caliper torque 28-30 vs 28-38 ft-lb, same manual — flagged, not averaged.",
   "Front tire pressure 30 psi base vs 36 psi 2004-05 supplement — by year.",
   "Fuel reserve 0.9 gal base vs 0.5 gal supplement — by year/scope."
  ],
  "gaps": [
   "2006 model year: no manual in library (trims, deltas, any spec change NOT IN LIBRARY)",
   "Stock tire sizes: NOT IN LIBRARY in softail-00-05",
   "Handlebar clamp numeric torque: NOT IN LIBRARY ('securely' only)",
   "Rear sprocket teeth / overall final-drive ratio: NOT IN LIBRARY",
   "Springer fork oil amount: NOT IN LIBRARY",
   "Carb needle/clip + mixture screw factory baseline: NOT IN LIBRARY",
   "EFI idle rpm figure: not published in manual table (non-adjustable only)",
   "Front caliper torque conflict 28-30 vs 28-38 ft-lb within same manual — unresolved",
   "Front tire pressure year delta 30 psi (base) vs 36 psi (2004-05 supplement) — present by year",
   "Fuel reserve 0.9 gal (base) vs 0.5 gal (2004-05 supplement) — present by year/scope"
  ]
 },
 {
  "id": "sportster-rubber",
  "carbShort": [
   {
    "from": 2004,
    "to": 2006,
    "name": "Keihin CV (jetting NOT IN LIBRARY)"
   }
  ],
  "batch": "B",
  "status": "live",
  "plainName": "Sportster (rubber-mount)",
  "cardNote": "883 / 1200, 2007+ injected — DOT 4 brake fluid",
  "years": {
   "from": 2004,
   "to": 2013
  },
  "art": "sportster-rubber",
  "fueling": [
   {
    "from": 2004,
    "to": 2006,
    "type": "carb"
   },
   {
    "from": 2007,
    "to": 2013,
    "type": "efi"
   }
  ],
  "trims": [
   {
    "id": "883",
    "name": "Sportster 883"
   },
   {
    "id": "1200",
    "name": "Sportster 1200"
   },
   {
    "id": "xr1200x",
    "name": "XR 1200X"
   }
  ],
  "sourceNote": "Factory 2011/2013 + 2008 electrical verified; 2004-06 carb jetting NOT IN LIBRARY (no manual); EFI 2007+ has no carb fields.",
  "facts": {
   "identity": {
    "engine": {
     "value": "4-cycle 45-degree V-twin, air-cooled Evolution; XR 1200X precision-cooled variant noted in VIN table",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.284 Table 3-1; txt p.118 VIN engine codes",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "displacement": {
     "value": "883: 53.9 cu in (883 cc), bore 3.000 in (76.20 mm) x stroke 3.812 in (96.82 mm), compression 8.9:1. 1200: 73.4 cu in (1202 cc), bore 3.500 in (88.90 mm) x stroke 3.812 in, compression 9.7:1. XR 1200X: 1202 cc, 10.0:1.",
     "citation": {
      "source": "sportster-13 (99484-13) txt p.287 Table 3-1 (clean column order); corroborated sportster-11 (99484-11A) txt p.284 Table 3-1 (OCR column order scrambled there — use 2013 mapping)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "boreStroke": {
     "value": "883: 53.9 cu in (883 cc), bore 3.000 in (76.20 mm) x stroke 3.812 in (96.82 mm), compression 8.9:1. 1200: 73.4 cu in (1202 cc), bore 3.500 in (88.90 mm) x stroke 3.812 in, compression 9.7:1. XR 1200X: 1202 cc, 10.0:1.",
     "citation": {
      "source": "sportster-13 (99484-13) txt p.287 Table 3-1 (clean column order); corroborated sportster-11 (99484-11A) txt p.284 Table 3-1 (OCR column order scrambled there — use 2013 mapping)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmission": {
     "value": "5-speed (overall ratios table lists 1st-5th; 5-speed sprocket locking tool). Overall gear ratios (U.S.): XL883 1st 10.410 / 5th 3.931; XL1200 U.S. 1st 9.004 / 5th 3.400 (world/Japan variants differ — see table).",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.476 Tables 5-1/5-2; txt p.481 (5-speed tool)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "finalDrive": {
     "value": "Belt. Sprocket teeth (2011 U.S.): engine 34 (883) / 38 (1200), clutch 57, transmission 29 (883 and 1200 U.S.; 1200 world 30), rear wheel 68. Belt deflection (jiffy stand, cold, no rider): most XL 1/4-5/16 in at 10 lb force; XL 883R 9/16-5/8 in; XR 1200X 1/4-3/8 in.",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.476 Table 5-1; txt p.37 Table 1-5 drive belt",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "fluids": {
    "engineOil": {
     "value": "Oil tank with filter 2.8 qt (2.6 L in capacities table; quick-reference chart says 2.8 qt / 2.65 L — minor rounding difference between tables, flag, do not average) | HD360 / SYN3 table: SAE 10W40 below 40F; SAE 20W50 above 40F; SAE 50 above 60F; SAE 60 above 80F. Fuel: 91 pump octane (95 RON).",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.115 Tables 2-5/2-6 (2.6 L) vs txt p.36 Table 1-5 (2.65 L); sportster-13 (99484-13) txt p.36 (2.65 L) ; sportster-11 (99484-11A) txt p.33 Table 1-2; txt p.32 Table 1-1",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryOil": {
     "value": "Combined primary chaincase/transmission lubricant: 32 oz (946 ml) / approx 1.0 qt (0.95 L); Genuine H-D Formula+ Transmission and Primary Chaincase Lubricant. NOTE: Sportster primary and transmission share lubricant — unlike Softail's separate primary/transmission fluids.",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.36 Table 1-5 (32 oz, Formula+); txt p.115 Tables 2-5/2-6 (1.0 qt approx)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionOil": {
     "value": "Combined primary chaincase/transmission lubricant: 32 oz (946 ml) / approx 1.0 qt (0.95 L); Genuine H-D Formula+ Transmission and Primary Chaincase Lubricant. NOTE: Sportster primary and transmission share lubricant — unlike Softail's separate primary/transmission fluids.",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.36 Table 1-5 (32 oz, Formula+); txt p.115 Tables 2-5/2-6 (1.0 qt approx)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkOil": {
     "value": "XL models: Hydraulic Fork Oil Type E (HD-99884-80). XR 1200X: BPF Performance Fork Oil (99885-10) — different oil, do not conflate. | XL 883N/1200N 13.6 oz (401 ml); XL 883L/1200L 12.3 oz (364 ml); XL 1200X 11.4 oz (337 ml); XL 883R 12.4 oz (366 ml); XL 1200C/CP 12.4 oz (366 ml) | XL 883L 12.3 oz (364 ml); XL 883N 13.6 oz (401 ml); XL 883R 12.4 oz (366 ml); XL 1200V/C/C ANV/CP/CA/CB 12.4 oz (366 ml); XL 1200X 11.4 oz (337 ml)",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.37 Table 1-5; txt p.206 fill procedure ; sportster-11 (99484-11A) txt p.206 Table 2-20 (printed 2-101) ; sportster-13 (99484-13) txt p.204 Table 2-20",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluid": {
     "value": "DOT 4 brake fluid ONLY (H-D DOT 4, part 99953-99A). Replace and flush every two years. (SAFETY-CRITICAL: opposite of TC Softail DOT 5 silicone. Never share brake-fluid field across families.)",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.36 Table 1-5 + schedule note 4 txt p.36; txt p.43 (only DOT 4); sportster-13 (99484-13) txt p.35 note 4, txt p.36 Table 1-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuelCapacity": {
     "value": "By trim: XL 883R 3.3 gal, XL 883L 4.5 gal, XL 883N 3.3 gal; XL 1200C 4.5, XL 1200L 4.5, XL 1200N 3.3, XL 1200X 2.1, XR 1200X 3.5 gal. Low-fuel warning (EFI, no petcock reserve): 0.8 gal (3.3-gal tanks), 1.0 gal (4.5-gal), 0.65 gal (1200X 2.1-gal). (CONFLICT inside 2011 manual: fuel-system chapter Table 4-1 (txt p.411) swaps XL 883L/883R tank sizes vs chassis Table 2-5. 2013 manual tables agree with chassis version (R 3.3 / L 4.5). Flagged; chassis+2013 version used here.)",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.115 Tables 2-5/2-6 (printed 2-10)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "tires": {
    "frontSize": {
     "value": "Trim-dependent; examples late-production: XL 883L 120/70ZR18 front, 150/60ZR17 rear (Michelin Scorcher 11); XL 1200C/CP 130/90B16 front, 150/80B16 rear (Scorcher 31); other XL 100/90B19 front, 150/80B16 rear; XR 1200X 120/70ZR18 / 180/55ZR17. Early-production Dunlop fitments differ (D401F 100/90-19, D401 150/80B16, D402F MT90B16 on 1200X). Full fitment tables must be consulted per trim/year.",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.57-58 Tables 1-8/1-9; txt p.116 Tables 2-9/2-10/2-11 (OCR renders B as 8 in sizes)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearSize": {
     "value": "Trim-dependent; examples late-production: XL 883L 120/70ZR18 front, 150/60ZR17 rear (Michelin Scorcher 11); XL 1200C/CP 130/90B16 front, 150/80B16 rear (Scorcher 31); other XL 100/90B19 front, 150/80B16 rear; XR 1200X 120/70ZR18 / 180/55ZR17. Early-production Dunlop fitments differ (D401F 100/90-19, D401 150/80B16, D402F MT90B16 on 1200X). Full fitment tables must be consulted per trim/year.",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.57-58 Tables 1-8/1-9; txt p.116 Tables 2-9/2-10/2-11 (OCR renders B as 8 in sizes)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "frontPressure": {
     "value": "Cold, by trim (no solo/loaded split published — single pressure per trim): XL 883L front 36 / rear 42 psi; XL models except 1200X/C/CP front 30 / rear 40; XL 1200X/C/CP front 36 / rear 40; XR 1200X front 36 / rear 42 psi | XL 883L 36/42; XL except 1200X/C/C ANV/CP/CA/CB 30/40; XL 1200X/C/C ANV/CP/CA/CB 36/40; XR 1200X 36/42 psi",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.36 Table 1-5 (printed 1-11); txt p.57 Tables 1-8/1-9 ; sportster-13 (99484-13) txt p.37 Table 1-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearPressure": {
     "value": "Cold, by trim (no solo/loaded split published — single pressure per trim): XL 883L front 36 / rear 42 psi; XL models except 1200X/C/CP front 30 / rear 40; XL 1200X/C/CP front 36 / rear 40; XR 1200X front 36 / rear 42 psi | XL 883L 36/42; XL except 1200X/C/C ANV/CP/CA/CB 30/40; XL 1200X/C/C ANV/CP/CA/CB 36/40; XR 1200X 36/42 psi",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.36 Table 1-5 (printed 1-11); txt p.57 Tables 1-8/1-9 ; sportster-13 (99484-13) txt p.37 Table 1-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "torque": {
    "frontAxle": {
     "value": "Front axle nut: 60-65",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.106 torque list; txt p.120 Table 2-15; txt p.96 Table 1-27",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearAxle": {
     "value": "Rear axle nut: 95-105",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.26 torque list; txt p.96 Table 1-27; sportster-13 (99484-13) txt p.58 procedure",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "caliper": {
     "value": "Front brake caliper mounting bolts: 28-38; Rear caliper mounting/pin bolt: 14-18 (listed for XR 1200X installation; XL rear caliper bolt-pin procedure value 15-18 in text — scope by model, flag)",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.96 Table 1-27; txt p.107 torque list; sportster-11 (99484-11A) txt p.110 torque list (XR); txt p.183 procedure (15-18)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryCover": {
     "value": "Primary cover screws: 100-120 in-lb (16 screws, sequence, new gasket)",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.474 torque list; txt p.479 procedure",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "drainPlugs": {
     "value": "Primary chaincase drain plug: 14-30; Engine oil drain: hose/clamp drain, no numeric plug torque published in extracted procedures — NOT IN LIBRARY (numeric); Fork slider tube cap: 22-58; fork drain screw (883N/R, 1200N): 13-17 in-lb",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.36 Table 1-5; txt p.479 procedure; sportster-11 (99484-11A) txt p.321 (drain plug in hose end, worm clamp 'securely'); sportster-11 (99484-11A) txt p.206 procedure/Table 2-20 page",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "handlebarClamp": {
     "value": "Handlebar clamp screws: 12-18 (tighten rear first, front second on listed models); handlebar riser bolt 30-40",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.37 Table 1-5; txt p.110 torque list",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "sparkPlugs": {
     "value": "Spark plugs XL: 12-18; XR 1200X: 12-18",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.37 Table 1-5; txt p.288 Tables 3-17/3-18",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": "2004-2006: carbureted rubber-mount. 2007+: electronic fuel injection (EFI) — NO carburetor, carb fields do not apply. Rubber-mount frame from 2004; engine isolators/stabilizer links in 2011/13 manuals. | Carbureted (Keihin CV per secondary library doc). Factory jetting/float/needle baseline for 2004-06 rubber-mount: NOT IN LIBRARY — no 2004-06 manual; do NOT borrow Evo Sportster 86-03 or TC Softail jetting. | EFI — no carburetor, no jets/float/mixture screw. ECM computes spark advance from CKP/TMAP/TP sensors; ignition timing not adjustable. Fuel injectors, in-tank pump, IAC/TP/ET sensors per diagnostics manual connector list.",
     "citation": {
      "source": "Library: cv40-sportsterpedia txt p.3 (Keihin CV Sportsters through 2006, fuel injection 2007-later — wiki provenance, mark as secondary) + sportster-11 txt p.118 VIN table (Evolution 883/1202 'fuel-injected') + sportster-08-elec EFI diagnostics. WEB corroboration (two+ independent sources agreeing on 2004 rubber-mount / 2007 EFI): URLs in summary MD. Mark split WEB/secondary, not factory-manual. ; cv40-sportsterpedia txt p.3 (carb through 2006); jetting absence verified: no sportster 04-06 manual in harley-manuals.db manual list ; sportster-08-elec (99495-08) txt p.159 (ECM/timing), txt p.180 (injector/IAC/TP/ET connectors); sportster-11 (99484-11A) txt p.288 Table 3-17 (timing not adjustable)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "mainJet": {
     "value": null,
     "status": "not-in-library"
    },
    "pilotJet": {
     "value": null,
     "status": "not-in-library"
    },
    "floatHeight": {
     "value": null,
     "status": "not-in-library"
    },
    "ignition": {
     "value": "EFI — no carburetor, no jets/float/mixture screw. ECM computes spark advance from CKP/TMAP/TP sensors; ignition timing not adjustable. Fuel injectors, in-tank pump, IAC/TP/ET sensors per diagnostics manual connector list. | Ignition coil primary 0.3-0.7 ohm, secondary 1500-2400 ohms (all models, 2011 table)",
     "citation": {
      "source": "sportster-08-elec (99495-08) txt p.159 (ECM/timing), txt p.180 (injector/IAC/TP/ET connectors); sportster-11 (99484-11A) txt p.288 Table 3-17 (timing not adjustable) ; sportster-11 (99484-11A) txt p.537 Table 6-3",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugType": {
     "value": "6R12, 12 mm, gap 0.038-0.043 in (0.97-1.09 mm), torque 12-18 ft-lb | 10R12X, gap 0.032-0.038 in (0.81-0.97 mm), torque 12-18 ft-lb — different plug/gap from XL, do not conflate",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.288 Table 3-17; txt p.37 Table 1-5 ; sportster-11 (99484-11A) txt p.288 Table 3-18; txt p.37 Table 1-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugGap": {
     "value": "6R12, 12 mm, gap 0.038-0.043 in (0.97-1.09 mm), torque 12-18 ft-lb | 10R12X, gap 0.032-0.038 in (0.81-0.97 mm), torque 12-18 ft-lb — different plug/gap from XL, do not conflate",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.288 Table 3-17; txt p.37 Table 1-5 ; sportster-11 (99484-11A) txt p.288 Table 3-18; txt p.37 Table 1-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "timing": {
     "value": "EFI — no carburetor, no jets/float/mixture screw. ECM computes spark advance from CKP/TMAP/TP sensors; ignition timing not adjustable. Fuel injectors, in-tank pump, IAC/TP/ET sensors per diagnostics manual connector list.",
     "citation": {
      "source": "sportster-08-elec (99495-08) txt p.159 (ECM/timing), txt p.180 (injector/IAC/TP/ET connectors); sportster-11 (99484-11A) txt p.288 Table 3-17 (timing not adjustable)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "idleRpm": {
     "value": "950-1050 rpm (2011/2013 quick-reference; adjustment method not a carb idle screw — EFI)",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.37 Table 1-5; sportster-13 (99484-13) txt p.36 Table 1-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "electrical": {
    "charging": {
     "value": "Single-phase 30 A system (357 W @ 13.5 V, 2000 rpm; 405 W max @ 13.5 V); alternator AC output 20-28 VAC per 1000 rpm; stator resistance 0.1-0.3 ohm; regulator voltage output 14.3-14.7 V @ 75F, current @ 3600 rpm 32 A (regulator table — note 30 A system vs 32 A regulator-table figure, flag as printed)",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.288 Table 3-17; txt p.537 Tables 6-4/6-5; corroborated sportster-08-elec (99495-08) txt p.38 (40-56 VAC @ 2000 rpm)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "battery": {
     "value": "12 V, 225 CCA, 12 Ah, sealed maintenance-free; terminal screw torque 60-70 in-lb",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.288 Table 3-17; txt p.37 Table 1-5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuses": {
     "value": "Main fuse 30 A; branch fuses 15 A each: battery, ignition, lights, accessories, ECM. Relay/fuse block in front of battery under left side cover; all branch fuses 15 A.",
     "citation": {
      "source": "sportster-11 (99484-11A) txt p.537 Table 6-6; txt p.542 fuse procedure; txt p.625 main fuse location",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "service": {
    "oilChange": {
     "value": "2013 schedule (Table 1-4, columns 1000 mi then every 5000 mi to 50,000): engine oil+filter replaced at 1000 mi and every 5000 mi thereafter (X in all 11 columns), annually or interval whichever first.",
     "citation": {
      "source": "sportster-13 (99484-13) txt p.34-35 Table 1-4 + notes 3,4,9 (printed 1-10/1-11); sportster-11 (99484-11A) txt p.35-36 Table 1-4 notes (brake fluid 2 yr, fork oil 50,000 mi)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryService": {
     "value": null,
     "status": "not-in-library"
    },
    "transmissionService": {
     "value": null,
     "status": "not-in-library"
    },
    "forkService": {
     "value": "Front forks rebuild + fork oil every 50,000 mi.",
     "citation": {
      "source": "sportster-13 (99484-13) txt p.34-35 Table 1-4 + notes 3,4,9 (printed 1-10/1-11); sportster-11 (99484-11A) txt p.35-36 Table 1-4 notes (brake fluid 2 yr, fork oil 50,000 mi)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluidService": {
     "value": "DOT 4 brake fluid replace/flush every 2 years.",
     "citation": {
      "source": "sportster-13 (99484-13) txt p.34-35 Table 1-4 + notes 3,4,9 (printed 1-10/1-11); sportster-11 (99484-11A) txt p.35-36 Table 1-4 notes (brake fluid 2 yr, fork oil 50,000 mi)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   }
  },
  "yearDeltas": [
   {
    "from": 2004,
    "to": 2006,
    "note": "2004-06 carbureted: factory jetting/float/idle NOT IN LIBRARY — do not borrow Evo Sportster or TC jetting.",
    "facts": {
     "carbIgnition.mainJet": {
      "value": null,
      "status": "not-in-library"
     },
     "carbIgnition.pilotJet": {
      "value": null,
      "status": "not-in-library"
     },
     "carbIgnition.floatHeight": {
      "value": null,
      "status": "not-in-library"
     },
     "carbIgnition.idleRpm": {
      "value": null,
      "status": "not-in-library"
     }
    }
   },
   {
    "from": 2007,
    "to": 2013,
    "note": "Fuel injected — no carburetor, no jets, no float. Carb tools must say so instead of showing carb fields.",
    "facts": {
     "carbIgnition.carbModel": {
      "value": "Fuel injected — no carburetor (EFI 2007+)",
      "citation": {
       "source": "sportster-08-elec (99495-08) txt p.159 (ECM/timing), txt p.180 (injector/IAC/TP/ET connectors); sportster-11 (99484-11A) txt p.288 Table 3-17 (timing not adjustable)",
       "section": "fact extraction 2026-12-20",
       "provenance": "manual"
      }
     },
     "carbIgnition.mainJet": {
      "value": null,
      "status": "not-in-library"
     },
     "carbIgnition.pilotJet": {
      "value": null,
      "status": "not-in-library"
     },
     "carbIgnition.floatHeight": {
      "value": null,
      "status": "not-in-library"
     }
    }
   }
  ],
  "conflicts": [
   "2011 chassis vs fuel chapter swap 883L/R tank sizes; 2013 agrees with chassis — flagged.",
   "Charging 30 A system vs 32 A regulator table — as printed, flagged.",
   "Engine oil metric 2.6 L vs 2.65 L between tables — flagged."
  ],
  "gaps": [
   "2004-2006 carbureted years: no manual in library — jetting, float, idle, tank/reserve, tire tables, torque deltas all NOT IN LIBRARY",
   "2007-2010 and 2012 service manuals absent; 2011/2013 specs are not per-year verified for those years",
   "Trim lists 2004-2010/2012: NOT IN LIBRARY",
   "Primary/transmission lubricant + spark plug replacement mileages: OCR table extraction unreliable — verify visually",
   "Engine oil drain plug numeric torque: NOT IN LIBRARY (hose drain)",
   "2011 manual internal conflict: XL 883L/R fuel tank sizes swapped between chassis Table 2-5 and fuel Table 4-1",
   "Engine oil capacity metric 2.6 L vs 2.65 L between tables (rounding)",
   "Charging: 30 A system spec vs 32 A regulator-table current — as printed, flagged",
   "Rear caliper torque scope XR vs XL differs in listings — scope by model"
  ]
 },
 {
  "id": "evo-fxr",
  "carbShort": [
   {
    "from": 1984,
    "to": 1994,
    "name": "Carburetor (make/model NOT IN LIBRARY)"
   }
  ],
  "batch": "C",
  "status": "live",
  "plainName": "FXR (Evo)",
  "cardNote": "Clymer-sourced (M422 in library) — DOT 5 brake fluid",
  "years": {
   "from": 1984,
   "to": 1994
  },
  "art": "fxr-evo",
  "fueling": [
   {
    "from": 1984,
    "to": 1994,
    "type": "carb"
   }
  ],
  "trims": [
   {
    "id": "fxr",
    "name": "FXR Super Glide"
   },
   {
    "id": "fxrs",
    "name": "FXRS Low Rider"
   },
   {
    "id": "fxlr",
    "name": "FXLR Low Rider Custom"
   },
   {
    "id": "fxrt",
    "name": "FXRT Sports Glide"
   }
  ],
  "sourceNote": "Clymer-sourced live family: Clymer M422 (FLH/FLT/FXR Evolution 1984-1998) already in library. 1999 FXR2/FXR3 noted in facts; picker band 1984-94. Not factory depth.",
  "facts": {
   "identity": {
    "engine": {
     "value": "Four-stroke, 45-degree OHV V-twin (V-2 Evolution), air-cooled; bore x stroke 3.498 x 4.250 in. (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.220 (printed p.219) Ch.4 Table 1 Engine General Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "displacement": {
     "value": "Four-stroke, 45-degree OHV V-twin (V-2 Evolution), air-cooled; bore x stroke 3.498 x 4.250 in. (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.220 (printed p.219) Ch.4 Table 1 Engine General Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "boreStroke": {
     "value": "Four-stroke, 45-degree OHV V-twin (V-2 Evolution), air-cooled; bore x stroke 3.498 x 4.250 in. (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.220 (printed p.219) Ch.4 Table 1 Engine General Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmission": {
     "value": "Five-speed, constant mesh (FXR/FLH/FLT). Internal ratios 1984-1993: 1st 3.24, 2nd 2.21, 3rd 1.60, 4th 1.23, 5th 1.00; 1995-1999: 1st 3.21, 2nd 2.21, 3rd 1.57, 4th 1.23, 5th 1.00 (1994 domestic/HDI variants in table). Overall ratios listed only for 1991-1992 and 1995-1997.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.351 (printed p.350) Ch.7 Table 1 Five-Speed Transmission Specifications (OCR-checked against table structure; ratios as printed)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "finalDrive": {
     "value": "Manual covers enclosed drive chain (1984-1985 rear chaincase), open drive chain, and final drive belt models; per-model/per-year final-drive assignment was not extracted as a complete table in this pass. (Do not assign belt vs chain to a specific trim/year from this record alone.)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 (rear chaincase 1984-1985); clymer-evo-84-98 (Clymer M422) PDF p.97 (printed p.96) Ch.3 Final Drive Belt Deflection",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "fluids": {
    "engineOil": {
     "value": "FXR series oil tank 3.0 qts (2.8 L) | HD360: SAE 10W/40 below 40F; SAE 20W/50 above 40F; SAE 50 above 60F; SAE 60 above 80F",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 4 Engine Oil",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryOil": {
     "value": "Early 1984: N.A. (dry clutch); late 1984-1990: 1.5 qt (1.4 L); 1991-1996: 38-44 oz (1.1-1.3 L); 1997-1998: 32 oz (946 mL). Rear chaincase (1984-1985): 6 oz (177 mL). | HD Transmission Lubricant or equivalent for both transmission and clutch/primary (viscosity grade NOT stated in Clymer)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionOil": {
     "value": "1984-1990: 16 oz (473 mL); 1991-1998: 20-24 oz (591-710 mL) | HD Transmission Lubricant or equivalent for both transmission and clutch/primary (viscosity grade NOT stated in Clymer)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkOil": {
     "value": "HD Type E or equivalent (weight/viscosity grade NOT stated in Clymer) | Per leg, oil change / rebuild: 1984-1987 FXR/FXRS 6.25/7.0 oz; 1984-1987 FXRD/FXRT 7.0/7.75; 1987-1994 FXLR 9.2/10.2; 1988-1994 FXR/FXRS 9.2/10.2; 1988-1994 FXRT/FXRS-SP/FXRS-Con 10.5/11.5; 1999 FXR2/FXR3 9.2/10.2 oz. HD Type E or equivalent.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 7 Front Fork Oil Capacity",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluid": {
     "value": "DOT 5 silicone. WARNING in manual: do NOT use DOT 5.1 (glycol, amber/clear) - incompatible with silicone DOT 5 (purple); mixing can damage components and cause brake failure.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5; clymer-evo-84-98 (Clymer M422) PDF p.102 (printed p.101) Ch.3 Disc Brake Fluid Change warning",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuelCapacity": {
     "value": "FXR total 4.2 U.S. gal (15.9 L), reserve 0.4 gal (1.5 L); FXR2/FXR3 same",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.31 (printed p.30) Ch.1 Table 6 Fuel Tank Capacity",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "tires": {
    "frontSize": {
     "value": null,
     "status": "not-in-library"
    },
    "rearSize": {
     "value": null,
     "status": "not-in-library"
    },
    "frontPressure": {
     "value": "Front rider only: 1984-1985 FXRS/FXRT (K291T) 30 psi; 1986-1998 FXR series 30 psi. Front with passenger: 30 psi all listed years. Rear rider only: 36 psi (1984-1985 FXRS/FXRT and 1986-1998 FXR series). Rear with passenger: 40 psi. OE tires only per manual footnote; stock tire sizes NOT IN LIBRARY (only Dunlop K291T designation given).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Ch.3 Table 2 Tire Inflation Pressure - clymer-evo-84-98 (Clymer M422) PDF p.134 (printed p.133) Table 2 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearPressure": {
     "value": "Front rider only: 1984-1985 FXRS/FXRT (K291T) 30 psi; 1986-1998 FXR series 30 psi. Front with passenger: 30 psi all listed years. Rear rider only: 36 psi (1984-1985 FXRS/FXRT and 1986-1998 FXR series). Rear with passenger: 40 psi. OE tires only per manual footnote; stock tire sizes NOT IN LIBRARY (only Dunlop K291T designation given).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Ch.3 Table 2 Tire Inflation Pressure - clymer-evo-84-98 (Clymer M422) PDF p.134 (printed p.133) Table 2 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "torque": {
    "frontAxle": {
     "value": "front_axle_nut: FXR 1984-1992 50 ft-lb; FXR 1993-1998 50-55; FLH/FLT 50-55 ft-lb",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearAxle": {
     "value": "rear_axle_nut: CONFLICT IN CLYMER: Ch.10 Table 5 lists 60-65 ft-lb (all); Ch.3 Table 13 lists 1984-1988 60-65 and 1989-1998 60 ft-lb. Flag, do not average; Ch.3 chain-adjustment text also says 60-65.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "caliper": {
     "value": "front_brake_caliper_mounting_bolts: 25-30 ft-lb; rear_brake_caliper_mounting_bolts: FXR 15-20 ft-lb; FLH/FLT 1984-1985 142-177 in-lb, 1986-1998 15-20 ft-lb",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryCover": {
     "value": "primary_chaincase_cover_bolts: 80-106 in-lb (1984-1997 Table 5; 1998-1999 primary cover screws also 80-106 in-lb)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "drainPlugs": {
     "value": null,
     "status": "not-in-library"
    },
    "handlebarClamp": {
     "value": null,
     "status": "not-in-library"
    },
    "sparkPlugs": {
     "value": "spark_plugs: 14 ft-lb",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": "Clymer splits carburetor service as 1984-1989 models and 1990-1998 models (vacuum-slide/diaphragm type in the later section) but never names the carburetor make/model (no 'Keihin'/'CV' in the indexed text). Carb make/model name = NOT IN LIBRARY from Clymer; do not label it CV40 on Clymer citation alone.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.359 (printed p.358) Ch.8 Carburetor (1984-1989 Models); clymer-evo-84-98 (Clymer M422) PDF p.366 (printed p.365) Ch.8 Carburetor (1990-1998 Models)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "mainJet": {
     "value": "1984-1985: 160 main / 50 pilot; 1986: 170/50; 1987: 165/50; 1988-1989 49-state: 165/52; 1988-1989 California: 140/42; 1990-1991 49-state: 185/52; 1990-1991 California: 165/42; 1992-1993 49-state: 165/40; 1992-1993 California: 160/40; 1994 49-state: 165/42; 1994 California: 165/42; 1994 HDI: 165/40",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.431 (printed p.430) Ch.8 Table 1 Carburetor Specifications (FXR series)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "pilotJet": {
     "value": "1984-1985: 160 main / 50 pilot; 1986: 170/50; 1987: 165/50; 1988-1989 49-state: 165/52; 1988-1989 California: 140/42; 1990-1991 49-state: 185/52; 1990-1991 California: 165/42; 1992-1993 49-state: 165/40; 1992-1993 California: 160/40; 1994 49-state: 165/42; 1994 California: 165/42; 1994 HDI: 165/40",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.431 (printed p.430) Ch.8 Table 1 Carburetor Specifications (FXR series)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "floatHeight": {
     "value": "1984-1989: 0.63-0.67 in. (16-17 mm). Late 1991-1998 method (flange surface to top of float, do not compress): 1991 0.690-0.730 in. (17.5-18.5 mm); 1992-1998 0.413-0.453 in. (10.5-11.5 mm). 1990-early-1991 float procedure is in Ch.8 text (0.725-0.730 in. figure in that sequence) - verify year split against the printed procedure before publishing that band.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.365 (printed p.364) Ch.8 Float Adjustment (1984-1989 section); clymer-evo-84-98 (Clymer M422) PDF p.379 (printed p.378) Ch.8 Float Adjustment (Late 1991-1998)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "ignition": {
     "value": "Electronic ignition with VOES (carbureted models). Timing: early 1984 range 5-50 deg BTDC, start 5, fast idle (1800-2800 rpm) 35; late 1984-1994 range 0-35, start 0, fast idle 35; 1995 domestic range 0-35, start TDC, fast idle (1050-1500 rpm) 35; 1995 HDI and 1996-1998 range 0-42.5, start TDC, fast idle (1050-1500 rpm) 20 deg BTDC. | Functional test only (no vacuum-switch threshold in inHg published): at idle, disconnect/plug carb VOES port - rpm should drop and timing retard; reconnect - rpm rises and timing advances. If it fails and wiring is good, Clymer says have VOES tested by a Harley-Davidson dealership. | Primary: 1984-1994 and 1995-1998 carbureted 2.5-3.1 ohms; 1995-1998 EFI 0.4-0.6 ohm. Secondary: 1984-1994 11,250-13,740 ohms; 1995-1998 carbureted 10,000-12,500; 1995-1998 EFI 5,000-6,000 ohms.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8 ; clymer-evo-84-98 (Clymer M422) PDF p.129 (printed p.128) Ch.3 Ignition Timing Inspection step 18 ; clymer-evo-84-98 (Clymer M422) PDF p.523 (printed p.522) Ch.9 Table 4 Ignition System Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugType": {
     "value": "HD 5R6A, gap 0.038-0.043 in. (0.97-1.09 mm); torque 14 ft-lb (19 N-m); engine compression spec 90 psi (620 kPa) as listed",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8 Tune-Up Specifications; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13 (spark plug torque)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugGap": {
     "value": "gap 0.038-0.043 in. (0.97-1.09 mm",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8 Tune-Up Specifications; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13 (spark plug torque)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "timing": {
     "value": "Electronic ignition with VOES (carbureted models). Timing: early 1984 range 5-50 deg BTDC, start 5, fast idle (1800-2800 rpm) 35; late 1984-1994 range 0-35, start 0, fast idle 35; 1995 domestic range 0-35, start TDC, fast idle (1050-1500 rpm) 35; 1995 HDI and 1996-1998 range 0-42.5, start TDC, fast idle (1050-1500 rpm) 20 deg BTDC.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "idleRpm": {
     "value": "FXR/FLH/FLT: 1984-1987 slow 900-950 rpm, fast 1500; 1988-1989 slow 1000, fast 1500; 1990 1000; 1991-1996 1000-1050; 1997-1998 1050-1500 as printed (flag: unusually wide range, transcribe as printed, verify before UI use).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 9 Idle Speed Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "electrical": {
    "charging": {
     "value": "Alternator AC output FXR/FLH/FLT: 1984-1988 19-23 A at 2000 rpm; 1989-1990 29-32 A at 2000; 1991-1994 26-32 A at 3000; 1995-1998 carbureted 32-40 A at 3000, fuel-injected 41-48 A at 3000. Stator coil resistance: 1984-1988 0.2-0.4 ohm; 1989-1998 0.1-0.2 ohm.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.72 (printed p.71) Ch.2 Table 1 Electrical Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "battery": {
     "value": "12V 19 Ah (1984-1990 all; 1991-1996 FXR series; 1999 FXR2/FXR3). Group size/CCA NOT IN LIBRARY.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.523 (printed p.522) Ch.9 Table 1 Battery Capacity",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuses": {
     "value": "1983-1993 models and 1994 FXR: main 30A, ignition 15A, lights 15A, accessories 15A (FLHS 10A), cruise 15A where equipped.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.527 (printed p.526) Ch.9 Table 12 Circuit Breaker Ratings",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "service": {
    "oilChange": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant, primary chain deflection, belt/chain tension, plugs inspected, VOES checked.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant, plugs inspected, ignition timing inspected, VOES checked, brake fluid level/condition checked (no timed brake-fluid replacement interval stated).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryService": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant, primary chain deflection, belt/chain tension, plugs inspected, VOES checked.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant, plugs inspected, ignition timing inspected, VOES checked, brake fluid level/condition checked (no timed brake-fluid replacement interval stated).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionService": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant, primary chain deflection, belt/chain tension, plugs inspected, VOES checked.; Every 2500 mi: transmission level check, belt tension/alignment, air filter inspect.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant, plugs inspected, ignition timing inspected, VOES checked, brake fluid level/condition checked (no timed brake-fluid replacement interval stated).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkService": {
     "value": "Every 10,000 mi: replace spark plugs, compression test, change front fork oil, clean/repack wheel bearings.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluidService": {
     "value": null,
     "status": "not-in-library"
    }
   }
  },
  "yearDeltas": [],
  "conflicts": [
   "Rear axle torque conflict inside Clymer: Ch.10 Table 5 60-65 ft-lb (all) vs Ch.3 Table 13 60-65 (84-88) / 60 (89-98) — flagged, not averaged."
  ],
  "gaps": [
   "Factory-manual depth (no factory FXR book; Clymer only)",
   "Stock tire sizes (only OE Dunlop designations K291T)",
   "Handlebar clamp torque number",
   "Drain plug torque numbers (tighten securely; trans side-cover height spec given)",
   "Carburetor make/model name (Clymer year bands only)",
   "Battery group size / CCA",
   "Fork oil viscosity weight beyond 'HD Type E or equivalent'",
   "Primary/transmission lubricant viscosity beyond HD product name",
   "Timed brake-fluid replacement interval (check level/condition every 5000 mi only)",
   "Part numbers (no Evo FXR parts catalog in library)",
   "Per-model/per-year final-drive (belt vs chain) assignment table not extracted"
  ]
 },
 {
  "id": "evo-touring",
  "carbShort": [
   {
    "from": 1984,
    "to": 1998,
    "name": "Carburetor (make/model NOT IN LIBRARY) / EFI on some 1995-98"
   }
  ],
  "batch": "C",
  "status": "live",
  "plainName": "Touring (Evo FLH/FLT)",
  "cardNote": "Clymer-sourced (M422 in library), EFI years thin — DOT 5",
  "years": {
   "from": 1984,
   "to": 1998
  },
  "art": "bagger-evo",
  "fueling": [
   {
    "from": 1984,
    "to": 1994,
    "type": "carb"
   },
   {
    "from": 1995,
    "to": 1998,
    "type": "carb-or-efi"
   }
  ],
  "trims": [
   {
    "id": "electra-glide",
    "name": "Electra Glide",
    "art": "bagger-evo"
   },
   {
    "id": "road-king",
    "name": "Road King"
   },
   {
    "id": "tour-glide",
    "name": "Tour Glide (FLT)",
    "art": "bagger-evo"
   }
  ],
  "sourceNote": "Clymer-sourced live family: Clymer M422 already in library. Magneti Marelli EFI name/TPS WEB only, thin coverage label; Clymer EFI models asterisked from 1996 vs WEB scope 1995 — both shown, not reconciled.",
  "facts": {
   "identity": {
    "engine": {
     "value": "Four-stroke, 45-degree OHV V-twin (V-2 Evolution), air-cooled; bore x stroke 3.498 x 4.250 in. (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.220 (printed p.219) Ch.4 Table 1 Engine General Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "displacement": {
     "value": "Four-stroke, 45-degree OHV V-twin (V-2 Evolution), air-cooled; bore x stroke 3.498 x 4.250 in. (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.220 (printed p.219) Ch.4 Table 1 Engine General Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "boreStroke": {
     "value": "Four-stroke, 45-degree OHV V-twin (V-2 Evolution), air-cooled; bore x stroke 3.498 x 4.250 in. (88.85 x 107.95 mm); displacement 81.6 cu in (1340 cc); compression 8.5:1",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.220 (printed p.219) Ch.4 Table 1 Engine General Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmission": {
     "value": "Five-speed, constant mesh (FXR/FLH/FLT). Internal ratios 1984-1993: 1st 3.24, 2nd 2.21, 3rd 1.60, 4th 1.23, 5th 1.00; 1995-1999: 1st 3.21, 2nd 2.21, 3rd 1.57, 4th 1.23, 5th 1.00 (1994 domestic/HDI variants in table). Overall ratios listed only for 1991-1992 and 1995-1997.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.351 (printed p.350) Ch.7 Table 1 Five-Speed Transmission Specifications (OCR-checked against table structure; ratios as printed)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "finalDrive": {
     "value": "Manual covers enclosed drive chain (1984-1985 rear chaincase), open drive chain, and final drive belt models; per-model/per-year final-drive assignment was not extracted as a complete table in this pass. (Do not assign belt vs chain to a specific trim/year from this record alone.)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 (rear chaincase 1984-1985); clymer-evo-84-98 (Clymer M422) PDF p.97 (printed p.96) Ch.3 Final Drive Belt Deflection",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "fluids": {
    "engineOil": {
     "value": "FLT/FLH series oil tank 4.0 qts (3.8 L) | HD360: SAE 10W/40 below 40F; SAE 20W/50 above 40F; SAE 50 above 60F; SAE 60 above 80F",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 4 Engine Oil",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryOil": {
     "value": "Early 1984: N.A. (dry clutch); late 1984-1990: 1.5 qt (1.4 L); 1991-1996: 38-44 oz (1.1-1.3 L); 1997-1998: 32 oz (946 mL). Rear chaincase (1984-1985): 6 oz (177 mL). | HD Transmission Lubricant or equivalent for both transmission and clutch/primary (viscosity grade NOT stated in Clymer)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionOil": {
     "value": "1984-1990: 16 oz (473 mL); 1991-1998: 20-24 oz (591-710 mL) | HD Transmission Lubricant or equivalent for both transmission and clutch/primary (viscosity grade NOT stated in Clymer)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 6 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkOil": {
     "value": "HD Type E or equivalent (weight/viscosity grade NOT stated in Clymer) | FLT/FLH series per leg: oil change 7.75 oz (229.2 cc), rebuild 8.5 oz (251.3 cc). HD Type E or equivalent.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5 ; clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 7",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluid": {
     "value": "DOT 5 silicone. WARNING in manual: do NOT use DOT 5.1 (glycol, amber/clear) - incompatible with silicone DOT 5 (purple); mixing can damage components and cause brake failure.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.135 (printed p.134) Ch.3 Table 5; clymer-evo-84-98 (Clymer M422) PDF p.102 (printed p.101) Ch.3 Disc Brake Fluid Change warning",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuelCapacity": {
     "value": "FLH/FLT total 5.0 U.S. gal (18.9 L) 1984-1998; reserve 1984-1988 0.7 gal (2.6 L), 1989-1999 0.9 gal (3.4 L) as printed",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.31 (printed p.30) Ch.1 Table 6",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "tires": {
    "frontSize": {
     "value": null,
     "status": "not-in-library"
    },
    "rearSize": {
     "value": null,
     "status": "not-in-library"
    },
    "frontPressure": {
     "value": "Front rider only: 1984-1985 FLHT/FLHTC (K101A) 28 psi, FLT/FLTC listed as dash (not given); 1986-1998 FLH/FLT 36 psi. Front with passenger: 1984-1985 FLT/FLTC and FLHT/FLHTC 28, FLT with sidecar 28; 1986-1998 36 psi. Rear rider only: 1984-1985 FLHT/FLHTC 36, FLT/FLTC dash; 1986-1998 36 psi. Rear with passenger: 1984-1985 FLT/FLTC and FLHT/FLHTC 36, FLT with sidecar 40; 1986-1998 40 psi. Stock tire sizes NOT IN LIBRARY (only Dunlop K101A designation).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Ch.3 Table 2 - clymer-evo-84-98 (Clymer M422) PDF p.134 (printed p.133) Table 2 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearPressure": {
     "value": "Front rider only: 1984-1985 FLHT/FLHTC (K101A) 28 psi, FLT/FLTC listed as dash (not given); 1986-1998 FLH/FLT 36 psi. Front with passenger: 1984-1985 FLT/FLTC and FLHT/FLHTC 28, FLT with sidecar 28; 1986-1998 36 psi. Rear rider only: 1984-1985 FLHT/FLHTC 36, FLT/FLTC dash; 1986-1998 36 psi. Rear with passenger: 1984-1985 FLT/FLTC and FLHT/FLHTC 36, FLT with sidecar 40; 1986-1998 40 psi. Stock tire sizes NOT IN LIBRARY (only Dunlop K101A designation).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Ch.3 Table 2 - clymer-evo-84-98 (Clymer M422) PDF p.134 (printed p.133) Table 2 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "torque": {
    "frontAxle": {
     "value": "front_axle_nut: FXR 1984-1992 50 ft-lb; FXR 1993-1998 50-55; FLH/FLT 50-55 ft-lb",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "rearAxle": {
     "value": "rear_axle_nut: CONFLICT IN CLYMER: Ch.10 Table 5 lists 60-65 ft-lb (all); Ch.3 Table 13 lists 1984-1988 60-65 and 1989-1998 60 ft-lb. Flag, do not average; Ch.3 chain-adjustment text also says 60-65.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "caliper": {
     "value": "front_brake_caliper_mounting_bolts: 25-30 ft-lb; rear_brake_caliper_mounting_bolts: FXR 15-20 ft-lb; FLH/FLT 1984-1985 142-177 in-lb, 1986-1998 15-20 ft-lb",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryCover": {
     "value": "primary_chaincase_cover_bolts: 80-106 in-lb (1984-1997 Table 5; 1998-1999 primary cover screws also 80-106 in-lb)",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "drainPlugs": {
     "value": null,
     "status": "not-in-library"
    },
    "handlebarClamp": {
     "value": null,
     "status": "not-in-library"
    },
    "sparkPlugs": {
     "value": "spark_plugs: 14 ft-lb",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.564 (printed p.563) Ch.10 Tables 4-5 Wheel Torque; clymer-evo-84-98 (Clymer M422) PDF p.674 (printed p.673) Ch.13 Table 2 Brake Torque; clymer-evo-84-98 (Clymer M422) PDF p.282 (printed p.281) Ch.5 Tables 5-6 Clutch Torque; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13; clymer-evo-84-98 (Clymer M422) PDF p.601 (printed p.600) Ch.11 Table 5 Front Suspension Torque; clymer-evo-84-98 (Clymer M422) PDF p.84 (printed p.83) Ch.3 transmission drain plug height",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": "Clymer splits carburetor service as 1984-1989 models and 1990-1998 models (vacuum-slide/diaphragm type in the later section) but never names the carburetor make/model (no 'Keihin'/'CV' in the indexed text). Carb make/model name = NOT IN LIBRARY from Clymer; do not label it CV40 on Clymer citation alone. | Clymer covers EFI models (induction module, TPS, ECM, injectors, fuel pump/filter, diagnostic codes) Ch.8 PDF pp.379-410, Ch.2 Table 3 PDF p.73, Ch.9 ignition specs split carbureted vs EFI. Clymer never names the system manufacturer. | WEB: system is Magneti Marelli, Touring EFI 1995-2001 (Evo 1995-98); H-D instruction sheet (kit 41000012A) TPS base voltage 0.50 V (1995-98), cold-idle TP 0.61-0.64 V, stepper park 96 steps. From gap audit web fills; mark WEB on profile, thin-coverage label required.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.359 (printed p.358) Ch.8 Carburetor (1984-1989 Models); clymer-evo-84-98 (Clymer M422) PDF p.366 (printed p.365) Ch.8 Carburetor (1990-1998 Models) ; clymer-evo-84-98 (Clymer M422) PDF p.354 (printed p.353) Ch.8 intro: EFI models also covered; clymer-evo-84-98 (Clymer M422) PDF p.379 (printed p.378) Ch.8 Electronic Fuel Injection (EFI) ; gap-audit web fill 3 (H-D Service Info Portal + Hot Bike)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "mainJet": {
     "value": "early 1984: 165/50; late 1984-1986: 175/50; 1987: 170/50; 1988-1989 49-state: 165/52; 1988-1989 California: 140/42; 1990-1991 49-state: 185/45; 1990-1991 California: 165/42; 1992-1993 49-state: 175/40; 1992-1993 California: 160/40; 1994 49-state: 175/42; 1994 California: 165/42; 1994 HDI: 175/40; 1995 49-state/California: 175/42; 1995 HDI: 180/42; 1995 Swiss HDI: 175/40; 1996 49-state: 175/42; 1996 California: 180/42; 1996 HDI: 175/42; 1996 Swiss HDI: 175/40; 1997-1998 49-state: 175/42; 1997-1998 California/HDI/Swiss HDI: 180/42",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.431 (printed p.430) Ch.8 Table 1 Carburetor Specifications (FLH/FLT series)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "pilotJet": {
     "value": "early 1984: 165/50; late 1984-1986: 175/50; 1987: 170/50; 1988-1989 49-state: 165/52; 1988-1989 California: 140/42; 1990-1991 49-state: 185/45; 1990-1991 California: 165/42; 1992-1993 49-state: 175/40; 1992-1993 California: 160/40; 1994 49-state: 175/42; 1994 California: 165/42; 1994 HDI: 175/40; 1995 49-state/California: 175/42; 1995 HDI: 180/42; 1995 Swiss HDI: 175/40; 1996 49-state: 175/42; 1996 California: 180/42; 1996 HDI: 175/42; 1996 Swiss HDI: 175/40; 1997-1998 49-state: 175/42; 1997-1998 California/HDI/Swiss HDI: 180/42",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.431 (printed p.430) Ch.8 Table 1 Carburetor Specifications (FLH/FLT series)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "floatHeight": {
     "value": "1984-1989: 0.63-0.67 in. (16-17 mm). Late 1991-1998 method (flange surface to top of float, do not compress): 1991 0.690-0.730 in. (17.5-18.5 mm); 1992-1998 0.413-0.453 in. (10.5-11.5 mm). 1990-early-1991 float procedure is in Ch.8 text (0.725-0.730 in. figure in that sequence) - verify year split against the printed procedure before publishing that band.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.365 (printed p.364) Ch.8 Float Adjustment (1984-1989 section); clymer-evo-84-98 (Clymer M422) PDF p.379 (printed p.378) Ch.8 Float Adjustment (Late 1991-1998)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "ignition": {
     "value": "Electronic ignition with VOES (carbureted models). Timing: early 1984 range 5-50 deg BTDC, start 5, fast idle (1800-2800 rpm) 35; late 1984-1994 range 0-35, start 0, fast idle 35; 1995 domestic range 0-35, start TDC, fast idle (1050-1500 rpm) 35; 1995 HDI and 1996-1998 range 0-42.5, start TDC, fast idle (1050-1500 rpm) 20 deg BTDC. | Functional test only (no vacuum-switch threshold in inHg published): at idle, disconnect/plug carb VOES port - rpm should drop and timing retard; reconnect - rpm rises and timing advances. If it fails and wiring is good, Clymer says have VOES tested by a Harley-Davidson dealership. | Primary: 1984-1994 and 1995-1998 carbureted 2.5-3.1 ohms; 1995-1998 EFI 0.4-0.6 ohm. Secondary: 1984-1994 11,250-13,740 ohms; 1995-1998 carbureted 10,000-12,500; 1995-1998 EFI 5,000-6,000 ohms.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8 ; clymer-evo-84-98 (Clymer M422) PDF p.129 (printed p.128) Ch.3 Ignition Timing Inspection step 18 ; clymer-evo-84-98 (Clymer M422) PDF p.523 (printed p.522) Ch.9 Table 4 Ignition System Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugType": {
     "value": "HD 5R6A, gap 0.038-0.043 in. (0.97-1.09 mm); torque 14 ft-lb (19 N-m); engine compression spec 90 psi (620 kPa) as listed",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8 Tune-Up Specifications; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13 (spark plug torque)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "plugGap": {
     "value": "gap 0.038-0.043 in. (0.97-1.09 mm",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8 Tune-Up Specifications; clymer-evo-84-98 (Clymer M422) PDF p.137 (printed p.136) Ch.3 Table 13 (spark plug torque)",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "timing": {
     "value": "Electronic ignition with VOES (carbureted models). Timing: early 1984 range 5-50 deg BTDC, start 5, fast idle (1800-2800 rpm) 35; late 1984-1994 range 0-35, start 0, fast idle 35; 1995 domestic range 0-35, start TDC, fast idle (1050-1500 rpm) 35; 1995 HDI and 1996-1998 range 0-42.5, start TDC, fast idle (1050-1500 rpm) 20 deg BTDC.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 8",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "idleRpm": {
     "value": "FXR/FLH/FLT: 1984-1987 slow 900-950 rpm, fast 1500; 1988-1989 slow 1000, fast 1500; 1990 1000; 1991-1996 1000-1050; 1997-1998 1050-1500 as printed (flag: unusually wide range, transcribe as printed, verify before UI use).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.136 (printed p.135) Ch.3 Table 9 Idle Speed Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "electrical": {
    "charging": {
     "value": "Alternator AC output FXR/FLH/FLT: 1984-1988 19-23 A at 2000 rpm; 1989-1990 29-32 A at 2000; 1991-1994 26-32 A at 3000; 1995-1998 carbureted 32-40 A at 3000, fuel-injected 41-48 A at 3000. Stator coil resistance: 1984-1988 0.2-0.4 ohm; 1989-1998 0.1-0.2 ohm.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.72 (printed p.71) Ch.2 Table 1 Electrical Specifications",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "battery": {
     "value": "12V: 1984-1990 19 Ah; 1991-1996 FLH/FLT 20 Ah; 1997-1998 FLH/FLT 30 Ah. Group size/CCA NOT IN LIBRARY.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.523 (printed p.522) Ch.9 Table 1",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "fuses": {
     "value": "1994-1998 FLH/FLT blade fuses incl. fuel pump (EFI) 15A, ECM (EFI) 5A, instruments 15A (1997-98), radio 10A. Circuit breakers: 1983-1993 main 30A; 1994-1996 FLH/FLT main 50A threaded, lights/accessory/ignition/constant 15A blade.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.527 (printed p.526) Ch.9 Tables 11-13",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    }
   },
   "service": {
    "oilChange": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant, primary chain deflection, belt/chain tension, plugs inspected, VOES checked.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant, plugs inspected, ignition timing inspected, VOES checked, brake fluid level/condition checked (no timed brake-fluid replacement interval stated).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "primaryService": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant, primary chain deflection, belt/chain tension, plugs inspected, VOES checked.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant, plugs inspected, ignition timing inspected, VOES checked, brake fluid level/condition checked (no timed brake-fluid replacement interval stated).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "transmissionService": {
     "value": "Initial 500 mi: engine oil+filter, primary lubricant, transmission lubricant, primary chain deflection, belt/chain tension, plugs inspected, VOES checked.; Every 2500 mi: transmission level check, belt tension/alignment, air filter inspect.; Every 5000 mi: engine oil+filter, primary lubricant, transmission lubricant, plugs inspected, ignition timing inspected, VOES checked, brake fluid level/condition checked (no timed brake-fluid replacement interval stated).",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "forkService": {
     "value": "Every 10,000 mi: replace spark plugs, compression test, change front fork oil, clean/repack wheel bearings.",
     "citation": {
      "source": "clymer-evo-84-98 (Clymer M422) PDF p.131 (printed p.130) Ch.3 Table 1 Maintenance Schedule - clymer-evo-84-98 (Clymer M422) PDF p.133 (printed p.132) Table 1 continued",
      "section": "fact extraction 2026-12-20",
      "provenance": "manual"
     }
    },
    "brakeFluidService": {
     "value": null,
     "status": "not-in-library"
    }
   }
  },
  "yearDeltas": [],
  "conflicts": [
   "Rear axle torque conflict inside Clymer: Ch.10 Table 5 60-65 ft-lb (all) vs Ch.3 Table 13 60-65 (84-88) / 60 (89-98) — flagged, not averaged."
  ],
  "gaps": [
   "Factory-manual depth (no factory Evo Touring book; Clymer only)",
   "Magneti Marelli name/depth in library (WEB facts only, thin label)",
   "Stock tire sizes (only OE Dunlop K101A)",
   "1984-1985 FLT/FLTC solo tire pressures (dashed in Clymer table)",
   "Handlebar clamp torque number",
   "Drain plug torque numbers",
   "Carburetor make/model name",
   "Battery group size / CCA",
   "Fork oil weight / primary-trans lubricant viscosity beyond HD product names",
   "Timed brake-fluid replacement interval",
   "Part numbers (no Evo Touring parts catalog in library)"
  ]
 },
 {
  "id": "evo-dyna",
  "batch": "C",
  "status": "coming-soon",
  "plainName": "Dyna (Evo)",
  "cardNote": "Coming soon — unlock: Clymer M424 (~$67)",
  "years": {
   "from": 1991,
   "to": 1998
  },
  "art": "dyna-evo",
  "fueling": [
   {
    "from": 1991,
    "to": 1998,
    "type": "carb"
   }
  ],
  "trims": [
   {
    "id": "dyna",
    "name": "Dyna"
   }
  ],
  "sourceNote": "Coming soon/hidden. Unlock manual: Clymer M424 (~$67). No Dyna manual in library; shared-engine numbers not borrowed.",
  "facts": {
   "identity": {
    "engine": {
     "value": null,
     "status": "not-in-library"
    },
    "displacement": {
     "value": null,
     "status": "not-in-library"
    },
    "boreStroke": {
     "value": null,
     "status": "not-in-library"
    },
    "transmission": {
     "value": null,
     "status": "not-in-library"
    },
    "finalDrive": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "fluids": {
    "engineOil": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryOil": {
     "value": null,
     "status": "not-in-library"
    },
    "transmissionOil": {
     "value": null,
     "status": "not-in-library"
    },
    "forkOil": {
     "value": null,
     "status": "not-in-library"
    },
    "brakeFluid": {
     "value": null,
     "status": "not-in-library"
    },
    "fuelCapacity": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "tires": {
    "frontSize": {
     "value": null,
     "status": "not-in-library"
    },
    "rearSize": {
     "value": null,
     "status": "not-in-library"
    },
    "frontPressure": {
     "value": null,
     "status": "not-in-library"
    },
    "rearPressure": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "torque": {
    "frontAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "rearAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "caliper": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryCover": {
     "value": null,
     "status": "not-in-library"
    },
    "drainPlugs": {
     "value": null,
     "status": "not-in-library"
    },
    "handlebarClamp": {
     "value": null,
     "status": "not-in-library"
    },
    "sparkPlugs": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": null,
     "status": "not-in-library"
    },
    "mainJet": {
     "value": null,
     "status": "not-in-library"
    },
    "pilotJet": {
     "value": null,
     "status": "not-in-library"
    },
    "floatHeight": {
     "value": null,
     "status": "not-in-library"
    },
    "ignition": {
     "value": null,
     "status": "not-in-library"
    },
    "plugType": {
     "value": null,
     "status": "not-in-library"
    },
    "plugGap": {
     "value": null,
     "status": "not-in-library"
    },
    "timing": {
     "value": null,
     "status": "not-in-library"
    },
    "idleRpm": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "electrical": {
    "charging": {
     "value": null,
     "status": "not-in-library"
    },
    "battery": {
     "value": null,
     "status": "not-in-library"
    },
    "fuses": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "service": {
    "oilChange": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryService": {
     "value": null,
     "status": "not-in-library"
    },
    "transmissionService": {
     "value": null,
     "status": "not-in-library"
    },
    "forkService": {
     "value": null,
     "status": "not-in-library"
    },
    "brakeFluidService": {
     "value": null,
     "status": "not-in-library"
    }
   }
  },
  "yearDeltas": [],
  "conflicts": [],
  "gaps": [
   "Everything Dyna-specific: identity table in a manual, fluids/capacities, tire pressures/sizes, fork oil, torque table, carb jetting by year, ignition/electrical specs, battery, fuse/breaker layout, service intervals, wiring diagrams"
  ]
 },
 {
  "id": "ironhead",
  "batch": "C",
  "status": "coming-soon",
  "plainName": "Sportster (Ironhead)",
  "cardNote": "Coming soon — unlock: Clymer M419 (~$75)",
  "years": {
   "from": 1959,
   "to": 1985
  },
  "art": "sportster-ironhead",
  "fueling": [
   {
    "from": 1959,
    "to": 1985,
    "type": "carb"
   }
  ],
  "trims": [
   {
    "id": "ironhead",
    "name": "Ironhead Sportster"
   }
  ],
  "sourceNote": "Coming soon/hidden. Unlock manual: Clymer M419 (~$75).",
  "facts": {
   "identity": {
    "engine": {
     "value": null,
     "status": "not-in-library"
    },
    "displacement": {
     "value": null,
     "status": "not-in-library"
    },
    "boreStroke": {
     "value": null,
     "status": "not-in-library"
    },
    "transmission": {
     "value": null,
     "status": "not-in-library"
    },
    "finalDrive": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "fluids": {
    "engineOil": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryOil": {
     "value": null,
     "status": "not-in-library"
    },
    "transmissionOil": {
     "value": null,
     "status": "not-in-library"
    },
    "forkOil": {
     "value": null,
     "status": "not-in-library"
    },
    "brakeFluid": {
     "value": null,
     "status": "not-in-library"
    },
    "fuelCapacity": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "tires": {
    "frontSize": {
     "value": null,
     "status": "not-in-library"
    },
    "rearSize": {
     "value": null,
     "status": "not-in-library"
    },
    "frontPressure": {
     "value": null,
     "status": "not-in-library"
    },
    "rearPressure": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "torque": {
    "frontAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "rearAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "caliper": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryCover": {
     "value": null,
     "status": "not-in-library"
    },
    "drainPlugs": {
     "value": null,
     "status": "not-in-library"
    },
    "handlebarClamp": {
     "value": null,
     "status": "not-in-library"
    },
    "sparkPlugs": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": null,
     "status": "not-in-library"
    },
    "mainJet": {
     "value": null,
     "status": "not-in-library"
    },
    "pilotJet": {
     "value": null,
     "status": "not-in-library"
    },
    "floatHeight": {
     "value": null,
     "status": "not-in-library"
    },
    "ignition": {
     "value": null,
     "status": "not-in-library"
    },
    "plugType": {
     "value": null,
     "status": "not-in-library"
    },
    "plugGap": {
     "value": null,
     "status": "not-in-library"
    },
    "timing": {
     "value": null,
     "status": "not-in-library"
    },
    "idleRpm": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "electrical": {
    "charging": {
     "value": null,
     "status": "not-in-library"
    },
    "battery": {
     "value": null,
     "status": "not-in-library"
    },
    "fuses": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "service": {
    "oilChange": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryService": {
     "value": null,
     "status": "not-in-library"
    },
    "transmissionService": {
     "value": null,
     "status": "not-in-library"
    },
    "forkService": {
     "value": null,
     "status": "not-in-library"
    },
    "brakeFluidService": {
     "value": null,
     "status": "not-in-library"
    }
   }
  },
  "yearDeltas": [],
  "conflicts": [],
  "gaps": [
   "Everything profile-grade: identity/trims by year in a manual, engine specs (883/1000), fluids, pressures, torque, carb models/jetting (Tillotson/Bendix/Keihin eras), ignition (magneto/points/electronic), charging/battery, intervals, wiring"
  ]
 },
 {
  "id": "late-shovel",
  "batch": "C",
  "status": "coming-soon",
  "plainName": "Shovelhead (late)",
  "cardNote": "Coming soon — unlock: factory 99482-84 ($75-82)",
  "years": {
   "from": 1978,
   "to": 1984
  },
  "art": "shovel-late",
  "fueling": [
   {
    "from": 1978,
    "to": 1984,
    "type": "carb"
   }
  ],
  "trims": [
   {
    "id": "shovel",
    "name": "Shovelhead"
   }
  ],
  "sourceNote": "Coming soon/hidden. Unlock manual: factory 99482-84 ($75-82 used); FLT needs separate book.",
  "facts": {
   "identity": {
    "engine": {
     "value": null,
     "status": "not-in-library"
    },
    "displacement": {
     "value": null,
     "status": "not-in-library"
    },
    "boreStroke": {
     "value": null,
     "status": "not-in-library"
    },
    "transmission": {
     "value": null,
     "status": "not-in-library"
    },
    "finalDrive": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "fluids": {
    "engineOil": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryOil": {
     "value": null,
     "status": "not-in-library"
    },
    "transmissionOil": {
     "value": null,
     "status": "not-in-library"
    },
    "forkOil": {
     "value": null,
     "status": "not-in-library"
    },
    "brakeFluid": {
     "value": null,
     "status": "not-in-library"
    },
    "fuelCapacity": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "tires": {
    "frontSize": {
     "value": null,
     "status": "not-in-library"
    },
    "rearSize": {
     "value": null,
     "status": "not-in-library"
    },
    "frontPressure": {
     "value": null,
     "status": "not-in-library"
    },
    "rearPressure": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "torque": {
    "frontAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "rearAxle": {
     "value": null,
     "status": "not-in-library"
    },
    "caliper": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryCover": {
     "value": null,
     "status": "not-in-library"
    },
    "drainPlugs": {
     "value": null,
     "status": "not-in-library"
    },
    "handlebarClamp": {
     "value": null,
     "status": "not-in-library"
    },
    "sparkPlugs": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "carbIgnition": {
    "carbModel": {
     "value": null,
     "status": "not-in-library"
    },
    "mainJet": {
     "value": null,
     "status": "not-in-library"
    },
    "pilotJet": {
     "value": null,
     "status": "not-in-library"
    },
    "floatHeight": {
     "value": null,
     "status": "not-in-library"
    },
    "ignition": {
     "value": null,
     "status": "not-in-library"
    },
    "plugType": {
     "value": null,
     "status": "not-in-library"
    },
    "plugGap": {
     "value": null,
     "status": "not-in-library"
    },
    "timing": {
     "value": null,
     "status": "not-in-library"
    },
    "idleRpm": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "electrical": {
    "charging": {
     "value": null,
     "status": "not-in-library"
    },
    "battery": {
     "value": null,
     "status": "not-in-library"
    },
    "fuses": {
     "value": null,
     "status": "not-in-library"
    }
   },
   "service": {
    "oilChange": {
     "value": null,
     "status": "not-in-library"
    },
    "primaryService": {
     "value": null,
     "status": "not-in-library"
    },
    "transmissionService": {
     "value": null,
     "status": "not-in-library"
    },
    "forkService": {
     "value": null,
     "status": "not-in-library"
    },
    "brakeFluidService": {
     "value": null,
     "status": "not-in-library"
    }
   }
  },
  "yearDeltas": [],
  "conflicts": [],
  "gaps": [
   "1978-1/2-1984 identity/trims in a service manual",
   "80ci engine specs/service limits",
   "Electronic ignition specs/tests",
   "Late carburetor model/jetting",
   "Fluids/capacities, tire pressures/sizes, torque tables, intervals for late years",
   "Belt final drive (FXB/FLH) and enclosed-chain FLT service",
   "FLT 5-speed/rubber-mount service (separate from 99482-84 scope)",
   "FX late-model coverage (parts book in hand is FL only)"
  ]
 }
];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function byId(id) {
    for (var i = 0; i < FAMILIES.length; i++)
      if (FAMILIES[i].id === id) return FAMILIES[i];
    return null;
  }
  function isLive(f) { return !!f && f.status === "live"; }

  /* Picker list: live families first (max six cards on screen),
     coming-soon only when expanded via "More bikes". */
  var MAX_CARDS = 6;
  function visibleFamilies(expanded) {
    var live = FAMILIES.filter(isLive);
    var soon = FAMILIES.filter(function (f) { return !isLive(f); });
    var list = expanded ? live.concat(soon) : live.slice(0, MAX_CARDS);
    return { families: clone(list),
             hasMore: !expanded && (live.length > MAX_CARDS || soon.length > 0),
             liveCount: live.length, comingSoonCount: soon.length };
  }
  function getFamily(id) { var f = byId(id); return f ? clone(f) : null; }
  function yearsFor(id) {
    var f = byId(id); if (!f) return [];
    var out = [];
    for (var y = f.years.to; y >= f.years.from; y--) out.push(y);
    return out;
  }
  function trimsFor(id, year) {
    var f = byId(id); if (!f) return [];
    return clone(f.trims.filter(function (t) {
      return !t.years || (year >= t.years.from && year <= t.years.to);
    }));
  }
  function fuelingFor(id, year) {
    var f = byId(id); if (!f) return null;
    for (var i = 0; i < f.fueling.length; i++) {
      var e = f.fueling[i];
      if (year >= e.from && year <= e.to) {
        return { type: e.type, verify: !!e.verify,
          label: e.type === "efi" ? "Fuel injected — no carburetor"
               : e.type === "carb-or-efi" ? "Carbureted or fuel injected (depends on the bike)"
               : "Carbureted" };
      }
    }
    return null;
  }
  function artFor(id, trimId) {
    var f = byId(id); if (!f) return null;
    var t = f.trims.filter(function (x) { return x.id === trimId; })[0];
    return (t && t.art) || f.art;
  }

  /* One fact, year deltas applied. Returns a clone; unknown path or
     family returns null (never a guessed fact). */
  function factFor(id, path, year) {
    var f = byId(id); if (!f || typeof path !== "string") return null;
    var p = path.split(".");
    if (!f.facts[p[0]] || !(p[1] in f.facts[p[0]])) return null;
    var fact = f.facts[p[0]][p[1]];
    if (typeof year === "number") {
      f.yearDeltas.forEach(function (d) {
        if (year >= d.from && year <= d.to && d.facts && d.facts[path])
          fact = d.facts[path];
      });
    }
    return clone(fact);
  }
  function factDisplay(fact) {
    if (!fact) return "NOT IN LIBRARY";
    if (fact.value !== null && fact.value !== undefined)
      return String(fact.value) +
        (fact.citation && fact.citation.provenance === "web" ? " (WEB)" : "");
    if (fact.status === "placeholder") return "Being pulled from the manuals";
    return "NOT IN LIBRARY";
  }
  /* Cited facts only, for the picker's done screen key specs. */
  function citedFacts(id, year) {
    var f = byId(id); if (!f) return [];
    var out = [];
    FACT_SCHEMA.forEach(function (s) {
      s.facts.forEach(function (pair) {
        var fact = factFor(id, s.section + "." + pair[0], year);
        if (fact && fact.value !== null && fact.value !== undefined)
          out.push({ section: s.label, label: pair[1],
                     display: factDisplay(fact),
                     citation: fact.citation || null });
      });
    });
    return out;
  }

  /* Roster fields for bike-profile.js addBike(). Returns null for
     anything not pickable (coming-soon, bad year/trim) — the picker
     never invents a bike. carbFacts carries only cited values. */
  function buildProfileFields(sel) {
    if (!sel) return null;
    var f = byId(sel.familyId);
    if (!isLive(f)) return null;
    if (typeof sel.year !== "number" ||
        sel.year < f.years.from || sel.year > f.years.to) return null;
    var trim = f.trims.filter(function (t) { return t.id === sel.trimId; })[0];
    if (!trim) return null;
    var fuel = fuelingFor(f.id, sel.year);
    var carb = factFor(f.id, "carbIgnition.carbModel", sel.year);
    var carbFacts = {};
    [["mainJet", "mainJet"], ["pilotJet", "pilotJet"],
     ["floatHeight", "floatHeight"]].forEach(function (pair) {
      var fact = factFor(f.id, "carbIgnition." + pair[0], sel.year);
      if (fact && fact.value !== null && fact.value !== undefined)
        carbFacts[pair[1]] = String(fact.value);
    });
    return {
      name: sel.year + " Harley-Davidson " + trim.name,
      year: sel.year, model: trim.name,
      family: f.id, trim: trim.id, art: artFor(f.id, trim.id),
      fueling: fuel ? fuel.type : null,
      carb: fuel && fuel.type === "efi" ? ""
          : (((f.carbShort || []).filter(function (c) { return sel.year >= c.from && sel.year <= c.to; })[0] || {}).name || (carb && carb.value ? String(carb.value) : "")),
      carbFacts: carbFacts,
      notes: f.plainName + " family profile (" + f.years.from + "–" +
             f.years.to + "). " + (f.sourceNote || "") +
             (fuel && fuel.type === "efi"
               ? " Fuel injected — carb tools don't apply." : "")
    };
  }

  /* Extraction gate: merge an extraction fact set into a family clone.
     Every supplied fact must be cited-value, placeholder, or
     not-in-library; anything else is reported, not applied. */
  function checkFact(path, fact, problems) {
    if (!fact || typeof fact !== "object") {
      problems.push(path + ": not a fact object"); return false;
    }
    if (fact.value !== null && fact.value !== undefined) {
      if (!fact.citation || !fact.citation.source || !fact.citation.section) {
        problems.push(path + ": value without citation"); return false;
      }
      if (fact.citation.provenance &&
          ["manual", "web"].indexOf(fact.citation.provenance) < 0) {
        problems.push(path + ": bad provenance"); return false;
      }
      return true;
    }
    if (["placeholder", "not-in-library"].indexOf(fact.status) < 0) {
      problems.push(path + ": empty fact must be placeholder or not-in-library");
      return false;
    }
    return true;
  }
  function applyFactSet(id, factSet) {
    var f = byId(id);
    if (!f) return { family: null, problems: ["unknown family " + id] };
    var out = clone(f), problems = [];
    Object.keys(factSet || {}).forEach(function (section) {
      if (!out.facts[section]) { problems.push(section + ": unknown section"); return; }
      Object.keys(factSet[section] || {}).forEach(function (key) {
        var path = section + "." + key;
        if (!(key in out.facts[section])) { problems.push(path + ": unknown fact"); return; }
        if (checkFact(path, factSet[section][key], problems))
          out.facts[section][key] = clone(factSet[section][key]);
      });
    });
    return { family: out, problems: problems };
  }
  function validateFamilies(list) {
    var problems = [], seen = {};
    (list || FAMILIES).forEach(function (f) {
      if (seen[f.id]) problems.push(f.id + ": duplicate id");
      seen[f.id] = 1;
      if (["live", "coming-soon"].indexOf(f.status) < 0)
        problems.push(f.id + ": bad status");
      if (!f.years || f.years.from > f.years.to)
        problems.push(f.id + ": bad year band");
      if (!f.trims || !f.trims.length) problems.push(f.id + ": no trims");
      if (!f.art) problems.push(f.id + ": no hero art");
      if (f.conflicts && !Array.isArray(f.conflicts))
        problems.push(f.id + ": conflicts not a list");
      if (f.gaps && !Array.isArray(f.gaps))
        problems.push(f.id + ": gaps not a list");
      if (f.status === "live" && FACT_SCHEMA.some(function (s) {
            return s.facts.some(function (p) {
              var x = f.facts[s.section][p[0]];
              return x && x.status === "placeholder"; }); }))
        problems.push(f.id + ": live family still has placeholder facts");
      FACT_SCHEMA.forEach(function (s) {
        s.facts.forEach(function (pair) {
          var fact = f.facts && f.facts[s.section] && f.facts[s.section][pair[0]];
          if (!fact) problems.push(f.id + " " + s.section + "." + pair[0] + ": missing");
          else checkFact(f.id + " " + s.section + "." + pair[0], fact, problems);
        });
      });
      (f.yearDeltas || []).forEach(function (d) {
        Object.keys(d.facts || {}).forEach(function (path) {
          checkFact(f.id + " delta " + d.from + "-" + d.to + " " + path,
                    d.facts[path], problems);
        });
      });
    });
    return problems;
  }

  /* Full profile fact screen: every schema fact (cited, WEB, or
     NOT IN LIBRARY) plus flagged conflicts and named gaps. */
  function profileFacts(id, year) {
    var f = byId(id); if (!f) return null;
    var sections = FACT_SCHEMA.map(function (s) {
      return { section: s.section, label: s.label,
        facts: s.facts.map(function (pair) {
          var fact = factFor(id, s.section + "." + pair[0], year);
          return { key: pair[0], label: pair[1],
                   display: factDisplay(fact),
                   citation: fact && fact.citation ? fact.citation : null,
                   status: fact && fact.value != null ? "cited"
                         : (fact ? fact.status : "not-in-library") };
        }) };
    });
    return { family: clone(f), sections: sections,
             conflicts: clone(f.conflicts || []), webFacts: clone(f.webFacts || []),
             gaps: clone(f.gaps || []),
             sourceNote: f.sourceNote || "" };
  }

  /* ---- Web facts sweep (Dec 20, 2026) ----
     24 WEB facts from lane1-web-facts.json (source of truth for this
     block). Provenance is WEB on every one; library/manual facts
     outrank them where both exist. Conflicts are flagged, never
     averaged. Aftermarket numbers (CV Performance rejet kits, Feuling
     pushrod lengths) are labeled aftermarket, never stock. Anything
     the sweep could not fill stays NOT IN LIBRARY (see WEB_UNFILLED). */
  var WEB_FACTS = [
 {
  "id": "tc88-2006-scope",
  "topic": "TC88 2006",
  "fact": "Carbureted TC88 scope",
  "value": "2006 was the last carbureted year across the Harley line; EFI became standard on all models for 2007. Carbureted 2006 Softail/Dyna/Touring are the non-EFI variants (EFI was already optional/standard on some earlier models).",
  "provenance": "WEB",
  "sources": [
   "https://www.harley-davidson.com/us/en/content/expert-advice/motorcycle-carburetors-fuel-injection.html",
   "https://powersportsbusiness.com/features/2006/08/14/h-d-offers-new-models-engine-august-14-2006/"
  ],
  "confidence": "high (authoritative H-D + contemporaneous trade press)",
  "conflict": "none",
  "fills": "Batch B TC88 Softail 2006 delta; Diagnostics carb card year scope",
  "note": "",
  "families": [
   "tc88-softail"
  ]
 },
 {
  "id": "tc88-2006-jetting",
  "topic": "TC88 2006 jetting",
  "fact": "Factory-baseline CV40 jetting, carbureted TC88 (incl. 2006)",
  "value": "Main jet 190, pilot/slow jet 45. This matches the library's 2000-2005 Softail table (main 190 / pilot 45, softail-00-05) and independent web sources naming 45/190 as OEM Twin Cam jetting; CV Performance's 1999-2006 TC88 rejet kit retains a 190 main (with a richer 48 pilot, aftermarket).",
  "provenance": "WEB",
  "sources": [
   "https://www.hdforums.com/forum/softail-models/1352318-should-i-do-the-carb-also.html",
   "https://www.hdtimeline.com/threads/twin-cam-cv-carb-rejet-suggestions.764/",
   "https://cv-performance.com/harley-rejet-kit"
  ],
  "confidence": "medium-high (two independent web sources + manufacturer kit + continuity with library 2000-05 table; no 2006 factory table seen)",
  "conflict": "California/HDI 2006 variants not verified \u2014 do not present 190/45 as all-market. Mixture-screw turns and needle code for 2006 not verified.",
  "fills": "Batch B TC88 2006 jetting NOT IN LIBRARY",
  "note": "Label WEB. Float level for 2006 specifically remains unverified (library 2000-05: 0.413-0.453 in \u2014 do not silently extend).",
  "families": [
   "tc88-softail"
  ]
 },
 {
  "id": "xl-883-2004-06-jetting",
  "topic": "Sportster 2004-06 jetting",
  "fact": "XL883 domestic (49-state) factory CV40 jetting 2004-2006",
  "value": "Carb 27490-04; main 175 / slow 42; needle N9EY (28027-04). Applies XL883/XL883C 2004-06, XL883L/XL883R 2005-06 as listed.",
  "provenance": "WEB",
  "sources": [
   "https://sportsterpedia.com/techtalk:evo:carb01"
  ],
  "confidence": "high for a web source (compiled from H-D parts catalogs, with carb/jet/needle part numbers; single compilation \u2014 cross-check against a parts catalog before treating as factory-table grade)",
  "conflict": "none in source",
  "fills": "Batch B Sportster 2004-06 jetting NOT IN LIBRARY",
  "note": "",
  "families": [
   "sportster-rubber"
  ]
 },
 {
  "id": "xl-1200-2004-06-jetting",
  "topic": "Sportster 2004-06 jetting",
  "fact": "XL1200 domestic factory CV40 jetting 2004-2006",
  "value": "2004: carb 27731-04, main 180 / slow 42, needle N4NN (28026-04). 2005-2006: same carb/needle, main 185 / slow 42. XL1200C and XL1200R listed.",
  "provenance": "WEB",
  "sources": [
   "https://sportsterpedia.com/techtalk:evo:carb01",
   "https://www.hdforums.com/forum/sportster-models/36124-jetting-confusion.html"
  ],
  "confidence": "high (parts-catalog compilation; a 2006 XL1200C owner thread independently reports stock 42 slow / 170 main as-found \u2014 see conflict)",
  "conflict": "CONFLICT NOTE: one owner reported 170 main as-found on a 2006 1200C (bike may have been rejetted/used); parts-catalog compilation says 185. Publish 185 with WEB label, flag as-found reports vary.",
  "fills": "Batch B Sportster 2004-06 jetting",
  "note": "",
  "families": [
   "sportster-rubber"
  ]
 },
 {
  "id": "xl-ca-hdi-2004-06",
  "topic": "Sportster 2004-06 jetting",
  "fact": "California and HDI Sportster jetting deltas",
  "value": "CA XL883: 2004 main 185/42, 2005-06 main 180/42 (carb 27495-04, needle N4NN). CA XL1200C/R 2004-06: 185/42 (27732-04). HDI XL883 2004-06: 165/42 (27465-04, needle N9EY).",
  "provenance": "WEB",
  "sources": [
   "https://sportsterpedia.com/techtalk:evo:carb01"
  ],
  "confidence": "medium-high (same compilation)",
  "conflict": "HDI XL1200 2004-06 row not extracted \u2014 unfilled.",
  "fills": "Batch B Sportster market deltas",
  "note": "Jets selected for below 4,000 ft per source note.",
  "families": [
   "sportster-rubber"
  ]
 },
 {
  "id": "cvp-rejet-not-stock",
  "topic": "CV40 tuning (aftermarket)",
  "fact": "CV Performance rejet-kit jet sizes (NOT factory stock)",
  "value": "TC88 1999-2006: 48 pilot / 190 main. XL1200 2004-06: 46/185. XL883 1989-2006: 44/175. Manufacturer states kits correct lean stock jetting.",
  "provenance": "WEB",
  "sources": [
   "https://cv-performance.com/harley-rejet-kit"
  ],
  "confidence": "high (manufacturer)",
  "conflict": "none \u2014 but must never be rendered as stock jetting",
  "fills": "Diagnostics carb tuning card (aftermarket lane)",
  "note": "Useful corroboration that TC88/XL1200 stock mains are 190/185 respectively.",
  "families": [
   "tc88-softail",
   "sportster-rubber",
   "evo-sportster"
  ]
 },
 {
  "id": "linkert-m74b-venturi",
  "topic": "Linkert depth",
  "fact": "M74B bore and venturi",
  "value": "1-1/2 in carburetor body/throttle shaft size; venturi 1-5/16 in (OEM 27363-41).",
  "provenance": "WEB",
  "sources": [
   "http://www.vtwinmfg.com/Instructions/35/35-0079.pdf",
   "https://www.revzilla.com/motorcycle/v-twin-mfg-1-516-venturi-for-harley-fl-1941-1965"
  ],
  "confidence": "high (parts list + retailer fitment agreeing)",
  "conflict": "One restorer reports correct venturi as 1.325 in \u2014 treat as measured/rounded vs nominal 1-5/16 (1.3125); flag, do not average.",
  "fills": "Batch A Knucklehead / Panhead-era Linkert card",
  "note": "",
  "families": [
   "knucklehead"
  ]
 },
 {
  "id": "linkert-m75",
  "topic": "Linkert depth",
  "fact": "M-75 identity",
  "value": "M-75 is a 1-1/2 in Linkert using the same 1-5/16 in venturi family (listed for M25/M45/M45A/M74/M74B/M75); main nozzle OEM 27331-41, listed FL 1941-1950. Factory 1940-47 manual (library) lists M-75 as optional for 1942-47 FL vs M-35 standard.",
  "provenance": "WEB",
  "sources": [
   "https://jwboon.com/dbhtml/catalog/Bool_AND/keywords_Colony/Section_inlet",
   "https://deadbeatcustoms.com/harley-carburetor-and-fuel-injection/?sort=alphadesc&page=15&srsltid=AfmBOooUbdWcyu8N_B6QxS4zHPDnvMwWNCXYe9FgFCfe4GUfJ1rZk-29",
   "https://www.wwag.com/en/into-the-wilderness"
  ],
  "confidence": "medium-high (multiple parts listings)",
  "conflict": "M-75 fixed-jet size not verified \u2014 do not assign #19 to M-75. M74B remains later/fitted carb on a Knucklehead, not factory 1947 baseline (existing conflict stands).",
  "fills": "Batch A Knucklehead carb",
  "note": "",
  "families": [
   "knucklehead"
  ]
 },
 {
  "id": "linkert-jet-orifice",
  "topic": "Linkert depth",
  "fact": "Fixed-jet orifice sizes #17 and #19",
  "value": "#17 jet: 0.076 in orifice (OEM 27317-50, listed F/FL 1950-51 M45A/M74). #19 jet: 0.082 in orifice (OEM 27318-51, listed F/FL 1952-65 M61B/M74/M74B).",
  "provenance": "WEB",
  "sources": [
   "https://www.wwag.com/en/into-the-wilderness"
  ],
  "confidence": "medium (single manufacturer/retailer listing, part numbers given)",
  "conflict": "none",
  "fills": "Linkert card depth beyond '#19 stock'",
  "note": "Reinforces #19 is a 1952+ Panhead-era fitment, consistent with M74B-on-Knuckle being a later swap.",
  "families": [
   "knucklehead"
  ]
 },
 {
  "id": "linkert-float",
  "topic": "Linkert depth",
  "fact": "Float level",
  "value": "1/4 in from top of float bowl (bowl inverted, measured opposite the float valve). Replacement-float maker guidance quoted in AMCA forum: set Durable floats to book spec 1/4 in.",
  "provenance": "WEB",
  "sources": [
   "https://forum.antiquemotorcycle.org/bboard/forum/technical-discussions-harley-davidson/pan-heads/7623-linkert-m74b-float-level",
   "https://www.hydra-glide.net/phpBB3/viewtopic.php?p=12848&sid=e60210a7469ecf09e033e8faadc1c0bc"
  ],
  "confidence": "medium-high (two independent forum sources, one citing manual/book spec)",
  "conflict": "Float offset ~1/16 in off-center appears in one tuning guide only \u2014 medium-low, label as guide practice.",
  "fills": "Linkert card",
  "note": "",
  "families": [
   "knucklehead"
  ]
 },
 {
  "id": "linkert-needle-starts",
  "topic": "Linkert depth",
  "fact": "Needle starting points \u2014 CONFLICTED, practice not spec",
  "value": "Sources disagree: (a) tuning guide: low-speed 4 turns out, high-speed 2 turns (trimmer 1 turn); (b) M74B forum advice: low 5 turns, high 3/4 turn; (c) quoted 1959-69 factory manual: low 5 turns, high 2 turns; (d) one owner ran 3 and 3. All are starting points to be trimmed by ear/road test.",
  "provenance": "WEB",
  "sources": [
   "https://www.hydra-glide.net/phpBB3/viewtopic.php?p=91685&sid=ef07dfa6660e27f0f6afaec15d2ec33e",
   "https://www.hydra-glide.net/phpBB3/viewtopic.php?p=12848&sid=e60210a7469ecf09e033e8faadc1c0bc"
  ],
  "confidence": "medium that conflict is real",
  "conflict": "CONFLICT \u2014 publish as a range of starting points with provenance, never as one factory number. Fixed-jet carbs: high-speed needle/trimmer role differs.",
  "fills": "Linkert card",
  "note": "",
  "families": [
   "knucklehead"
  ]
 },
 {
  "id": "sag-progressive",
  "topic": "Suspension sag",
  "fact": "Progressive rear-shock ride sag (manufacturer)",
  "value": "Approximately 1 in of rear sag from full extension with rider(s) aboard (444 and 970 series sheets); Air Dragger (FLH/FLT 80-08): 1.0-1.2 in; Scout 970 variant: 1.0-1.25 in. Measure axle-center to a fixed fender/frame point, extended vs loaded.",
  "provenance": "WEB",
  "sources": [
   "https://images.motorcycleid.com/progressive-suspension/items/pdf/444-series-rear-shocks-installation-instructions-noindex.pdf",
   "http://www.revzilla.com/assets/0000/5310/progressive970_series_shocks_for_harley_dyna19912013.pdf",
   "https://www.revzilla.com/assets/0000/7854/progressive_suspension_air_dragger_shocks_for_harley_touring19842014.pdf"
  ],
  "confidence": "high (manufacturer instruction sheets; corroborates Progressive 494 sheet already in library)",
  "conflict": "Model-specific variants differ (1.0 vs 1.0-1.2 vs 1.0-1.25) \u2014 present by shock model, not one universal number.",
  "fills": "Diagnostics suspension/sag card",
  "note": "",
  "families": [
   "evo-softail",
   "evo-fxr",
   "evo-touring"
  ]
 },
 {
  "id": "sag-racetech",
  "topic": "Suspension sag",
  "fact": "Street sag as percent of travel (Race Tech)",
  "value": "Street bikes: rider sag roughly 25-33% of total travel (about 30-35 mm on typical sport travel); Race Tech FAQ table: street front 28-33% / 30-35 mm, rear 28-35% / 28-37 mm, rear free sag 2-17 mm. Sag = L1 - [(L2+L3)/2] to cancel stiction.",
  "provenance": "WEB",
  "sources": [
   "https://images.motorcycleid.com/race-tech/items/pdf/faq.pdf",
   "http://freeman.blue/SabMagFAQ/SettingSag.html"
  ],
  "confidence": "high (manufacturer FAQ; article is a reproduction \u2014 FAQ is primary)",
  "conflict": "Percent vs Progressive's 1-in cruiser figure reconcile on short-travel cruisers (1 in is ~25-33% of 3-4 in travel) \u2014 explain, don't pick one silently. Front sag for cruisers specifically not manufacturer-verified here.",
  "fills": "Diagnostics suspension/sag card",
  "note": "",
  "families": [
   "evo-softail",
   "evo-sportster",
   "sportster-rubber"
  ]
 },
 {
  "id": "mm-hot-idle",
  "topic": "Magneti Marelli EFI",
  "fact": "Hot/warm idle speed",
  "value": "950-1050 rpm fully warm (H-D Service Bulletin M-1105, Aug 2000, all MM EFI with stock calibrations); fully-warm engine temp reference: Evo 284 F, TC88 250 F. S&S MM-style module sheet independently recommends 1000 rpm final hot idle.",
  "provenance": "WEB",
  "sources": [
   "https://www.hdforums.com/forum/attachments/touring-models-11/2000-road-king-tc88-magneti-marelli-rich-mixture-black-plugs-hot-start-failure-1491345/idle-bulletin-m1105-copy-631065d1774032551dl",
   "https://www.sscycle.com/content/document_center/Instruction_Sheets/510-0009_usb_mag_mar_vfi_module_and_protune_ii_software_20150327.pdf"
  ],
  "confidence": "high (H-D bulletin reproduced + manufacturer sheet agreeing)",
  "conflict": "Bulletin copy is forum-hosted; cite as M-1105, not as a library manual page.",
  "fills": "Batch C Evo Touring EFI / TC Touring MM card",
  "note": "",
  "families": [
   "evo-touring"
  ]
 },
 {
  "id": "mm-cold-idle",
  "topic": "Magneti Marelli EFI",
  "fact": "Cold idle setting method",
  "value": "Cold idle is set by throttle-plate position, not an rpm screw target for stock calibrations: cold-idle TP voltage 0.61-0.64 V (1340 Evo) / 0.64-0.68 V (1450 TC88) with ISC actuator parked. Performance-modified bikes: bulletin note says set cold idle 1400-1500 rpm with engine hot (older method).",
  "provenance": "WEB",
  "sources": [
   "https://www.hdforums.com/forum/attachments/touring-models-11/2000-road-king-tc88-magneti-marelli-rich-mixture-black-plugs-hot-start-failure-1491345/idle-bulletin-m1105-copy-631065d1774032551dl"
  ],
  "confidence": "high (H-D bulletin; corroborates gap-audit TPS/cold-idle voltages)",
  "conflict": "Forum 'easy way' (1600 rpm fast idle, fuse pull) conflicts with bulletin method \u2014 label forum practice, do not merge.",
  "fills": "Batch C MM EFI card",
  "note": "",
  "families": [
   "evo-touring"
  ]
 },
 {
  "id": "mm-sensors-codes",
  "topic": "Magneti Marelli EFI",
  "fact": "Flash-code list (2-digit)",
  "value": "11 TPS, 12 MAP, 14 engine temp, 15 intake air temp, 16 battery voltage, 23 front injector, 24 front coil, 25 rear coil, 32 rear injector, 33 fuel pump relay/pump, 35 tach, 41 crank position, 42 cam position, 44 bank angle, 52-55 internal ECM, 56 crank/cam sync. Sensor set implied: TPS, MAP/baro, ET, IAT, CKP, CMP, BAS, plus ISC stepper actuator and injectors/coils/pump relay.",
  "provenance": "WEB",
  "sources": [
   "https://harleys-enzo.com/harley-trouble-codes/",
   "https://harleytechtalk.com/htt/index.php?topic=6232.0"
  ],
  "confidence": "medium (two web lists agree on core codes 11/12 etc.; full list single-source \u2014 cross-check against Clymer Ch.2 Table 3 already in library before publishing)",
  "conflict": "Clymer in library already has EFI diagnostic codes (Ch.2 Table 3, PDF p.73) \u2014 library wins where they differ; web list is a cross-check, not a replacement.",
  "fills": "Batch C MM EFI diagnostics",
  "note": "",
  "families": [
   "evo-touring"
  ]
 },
 {
  "id": "mm-code-retrieval",
  "topic": "Magneti Marelli EFI",
  "fact": "Retrieving flash codes \u2014 method conflict",
  "value": "Two methods reported: (a) jumper data-link connector pins 1-2, ignition on, count check-engine flashes (1995-2001 EFI; historic codes retained 50 trips per one account); (b) cycle ignition ON/OFF/ON/OFF/ON and count flashes. Method may vary by year/model.",
  "provenance": "WEB",
  "sources": [
   "https://www.justanswer.com/motorcycle/5pdnr-1995-harley-davidson-flhtcu-i-can-t-bike.html",
   "https://www.hdforums.com/forum/touring-models/1271922-magneti-marelli-cold-idle-help.html",
   "https://harleys-enzo.com/harley-trouble-codes/"
  ],
  "confidence": "medium",
  "conflict": "CONFLICT \u2014 publish both with year caveat, or verify against Clymer/library first. Do not present one as universal.",
  "fills": "Batch C MM EFI diagnostics",
  "note": "",
  "families": [
   "evo-touring"
  ]
 },
 {
  "id": "mm-tps-voltage-conflict",
  "topic": "Magneti Marelli EFI",
  "fact": "TPS base voltage \u2014 CONFLICT, method-dependent",
  "value": "Three numbers in circulation: H-D ECM kit sheet (gap audit): TPS base 0.50 V (1995-98) / 0.54 V (1999-2001). S&S MM-style sheet: base TPS 0.19-0.21 V with cold+hot idle screws removed and stepper parked. DIY account: 0.275 V with idle screws backed out. These are different measurement conditions (screws in/out, actuator state), not interchangeable.",
  "provenance": "WEB",
  "sources": [
   "https://www.sscycle.com/content/document_center/Instruction_Sheets/510-0009_usb_mag_mar_vfi_module_and_protune_ii_software_20150327.pdf",
   "https://serviceinfo.harley-davidson.com/sip/service/document/1874966629477102979",
   "https://hdbitchin.com/harley-davidson-magneti-marelli-fuel-injection-set-t1829.html"
  ],
  "confidence": "high that numbers differ by method",
  "conflict": "CONFLICT \u2014 never publish a bare TPS voltage without the exact setup conditions. Existing app TPS fact must carry its method or be flagged.",
  "fills": "Batch C MM EFI card \u2014 URGENT flag for existing TPS fact",
  "note": "",
  "families": [
   "evo-touring"
  ]
 },
 {
  "id": "evo-pushrod-stock",
  "topic": "Evo pushrods",
  "fact": "Stock-length Evo pushrods (Feuling 4083, stock/543 cam)",
  "value": "Front intake 11.075 in, rear intake 11.030 in, front exhaust 11.315 in, rear exhaust 11.200 in. Manufacturer instruction sheet (via Dennis Kirk) + retailer listings agree except one retailer typo '11.75' for front intake (missing zero \u2014 sheet and other listings say 11.075).",
  "provenance": "WEB",
  "sources": [
   "https://www.denniskirk.com/dk/pdf/instructions/14/dk1404593a.pdf",
   "https://easternperformance.com/products/feuling-4083-hp-one-piece-pushrods-0-165-543-cam-harley-evo-85-99"
  ],
  "confidence": "high (manufacturer sheet primary)",
  "conflict": "Aftermarket stock-replacement lengths, not a factory-manual spec \u2014 label as such. S&S/Andrews corroborate ordering (FE longest, RE next, FI next, RI shortest) but not the inch figures.",
  "fills": "Diagnostics pushrod card NOT IN LIBRARY gap; Batch A Softail",
  "note": "",
  "families": [
   "evo-softail",
   "evo-sportster",
   "evo-fxr",
   "evo-touring"
  ]
 },
 {
  "id": "evo-pushrod-4082-conflict",
  "topic": "Evo pushrods",
  "fact": "Feuling 4082 (518 cam, shorter set) \u2014 conflict resolved as likely typo",
  "value": "Retailers (Parts Europe, Get Lowered, Webike) list 4082 as FI 11.050 / RI 11.015 / FE 11.300 / RE 11.200. Feuling's own sheet lists RI 11.100. Arithmetic: 4082 is sold as ~0.020 in shorter than stock; stock RI 11.030 - ~0.015/0.020 = ~11.010-11.015, matching retailers. Sheet's 11.100 would be LONGER than stock \u2014 almost certainly a typo. Note RE is unchanged at 11.200 in both sets, so '0.020 shorter' is not uniform.",
  "provenance": "WEB",
  "sources": [
   "https://www.denniskirk.com/dk/pdf/instructions/14/dk1404593a.pdf",
   "https://www.partseurope.eu/en/product/hp-one-piece-pushrods/09280118",
   "https://www.getlowered.com/feuling-hp-one-piece-pushrods-for-harley-evolution-with-feuling-518-cam/"
  ],
  "confidence": "medium-high (three retailers + arithmetic vs one sheet figure)",
  "conflict": "CONFLICT FLAGGED: publish RI 11.015 only with 'manufacturer sheet says 11.100, believed typo' note, or omit 4082 RI. Do not average.",
  "fills": "Diagnostics pushrod card",
  "note": "",
  "families": [
   "evo-softail",
   "evo-sportster",
   "evo-fxr",
   "evo-touring"
  ]
 },
 {
  "id": "voes-switch-points",
  "topic": "VOES (Batch A/C gap)",
  "fact": "VOES switch points by model/color",
  "value": "Evo Softail: blue, 4.0 inHg. Evo FXR and XL: white, 4.0 inHg. Late Evo FLT: red, 5.5 inHg. Early 1984 FLT: no color, 7.0 inHg. Bench test ranges quoted from manuals: FXR 3.5-4.5 inHg, FLT 5.0-6.0 inHg (continuity closes as vacuum rises).",
  "provenance": "WEB",
  "sources": [
   "https://harleytechtalk.com/htt/index.php/topic,52854.0.html",
   "https://www.hdforums.com/forum/evo/932701-v-o-e-s-which-one-hg.html",
   "https://daytona-twintec.com/product/voes-kit-harley-davidson-voes-kit/"
  ],
  "confidence": "medium-high (two forum sources citing manual/book + manufacturer stating typical OE 3-4 inHg)",
  "conflict": "Softail-specific bench test RANGE not directly quoted \u2014 switch point 4.0 is sourced; do not invent a Softail range by borrowing FXR's, or label the borrowing.",
  "fills": "Batch A Softail VOES gap; Batch C FXR/Touring",
  "note": "",
  "families": [
   "evo-softail",
   "evo-fxr",
   "evo-sportster",
   "evo-touring"
  ]
 },
 {
  "id": "battery-group-cca",
  "topic": "Batteries (Batch A/C gap)",
  "fact": "Battery group/CCA equivalents",
  "value": "YTX20L-BS: 12V, 18 Ah (10hr)/18.9 Ah (20hr), 270 CCA. YTX20HL-BS high-performance version: 310 CCA. Fitment listings: Softail 1991+ and Sportster 1997-2003 take the YTX20L family; Sportster 2004+ takes YTX14L-BS (200 CCA in one chart, 220 in another \u2014 flag). Touring 1998+ YIX30L-BS 400 CCA.",
  "provenance": "WEB",
  "sources": [
   "https://deadbeatcustoms.com/blog/harley-davidson-battery-guide/",
   "https://harley-insider.com/specifications/harley-davidson-battery-size-chart/",
   "https://motowolf.ro/yuasa-ytx20l-bs-motorcycle-battery-12v-18ah"
  ],
  "confidence": "medium (retailer/guide compilations of Yuasa application data; no Yuasa-direct page fetched)",
  "conflict": "CONFLICT: 1997+ Softail/Sportster OEM 65989-97 cross-references to YTX20HL-BS (310 CCA) in one guide and YTX20L-BS (270 CCA) in Yuasa-fitment listings. CCA belongs to the exact battery, not the bike \u2014 publish by battery model. This also explains library 18 vs 19 Ah (rating-hour basis).",
  "fills": "Batch A/C battery CCA/group gaps",
  "note": "",
  "families": [
   "evo-softail",
   "evo-sportster",
   "sportster-rubber",
   "evo-touring"
  ]
 },
 {
  "id": "brake-fluid-interval",
  "topic": "Brake fluid (Batch A/C gap)",
  "fact": "Brake-fluid replacement interval",
  "value": "DOT 4 models: H-D service info says replace brake fluid every two years. DOT 5 (Evo-era Softail/Sportster/FXR/Touring to ~2004-06 by family): no timed factory interval found on the web \u2014 library schedules only check/refill. Do not borrow the DOT 4 two-year rule onto DOT 5 bikes as a factory spec; inspect/change on condition is practice, not a cited interval.",
  "provenance": "WEB",
  "sources": [
   "https://serviceinfo.harley-davidson.com/sip/service/procedure/2190605054852550350/BLAISE/472363/en_US?uid=472363&nid=5880",
   "https://motorcycleguidelines.com/harley-davidson-brake-fluid-type/"
  ],
  "confidence": "high for DOT 4 (H-D); DOT 5 interval remains unfilled",
  "conflict": "Family changeover years (Touring DOT4 2005+, Softail/Dyna 2006+, Sportster 2007+) are single secondary source \u2014 verify against cap/manual.",
  "fills": "Batch A/C brake-fluid flush gap \u2014 partially filled (DOT 4 only)",
  "note": "",
  "families": [
   "evo-softail",
   "evo-sportster",
   "sportster-rubber",
   "tc88-softail"
  ]
 },
 {
  "id": "softail-2006-tires",
  "topic": "TC88 2006 delta",
  "fact": "2006 Softail tire-size examples",
  "value": "FXST Standard 2006: front MH90-21 54H, rear 200/55R17 78V (2006 FXST/FXSTB/FXSTC moved to 200 rear). FLSTF Fat Boy 2006: front MT90B16 72H, rear 150/80R16 71H.",
  "provenance": "WEB",
  "sources": [
   "https://www.cyclechaos.com/wiki/Harley_Davidson_Softail_Standard",
   "https://havoc-motorcycles.com/wheels/tech/harley-softail-wheel-and-tire-sizes",
   "https://tires-fast.com/products/harley-softail-standard-night-train-2000-2005-tire-set-dunlop-d402-mh90-21-front-d401t-150-80b16-rear?variant=54348266078521"
  ],
  "confidence": "medium (spec compilations + retailer fitment; no H-D spec sheet fetched)",
  "conflict": "Per-trim 2006 table not complete \u2014 examples only, not a full fitment table.",
  "fills": "Batch B 2006 Softail stock tire sizes gap (partial)",
  "note": "",
  "families": [
   "tc88-softail"
  ]
 }
];
  var WEB_UNFILLED = [
 {
  "gap": "TC88 2006 CA/HDI jetting, needle code, mixture-screw baseline, float level",
  "why": "No authoritative/two-source web table found; AI-spam spec sites rejected. Needs 2006 parts catalog/service manual."
 },
 {
  "gap": "Sportster 2004-06 float level, idle rpm, tank/reserve, tire table, torque deltas",
  "why": "Jetting filled from parts-catalog compilation; the rest needs the 2004-06 service manual \u2014 not found legally free."
 },
 {
  "gap": "Linkert M-75 fixed-jet size; M74B factory needle spec",
  "why": "Parts listings give venturi/nozzle only; needle settings conflict as practice. No factory Linkert spec sheet found."
 },
 {
  "gap": "Magneti Marelli sensor resistance/voltage test specs (ET/IAT/MAP curves), fuel pressure spec",
  "why": "Only codes/idle/TPS-method facts met the bar; test-spec tables live in the EDM/service manual. Clymer Ch.8 in library may already cover part \u2014 check library before web."
 },
 {
  "gap": "Evo pushrod factory inch spec",
  "why": "Manuals give color/position only; Feuling aftermarket lengths are the best web fact and are labeled as such."
 },
 {
  "gap": "Knucklehead numeric torque, idle rpm, coil ohms, fuse, battery Ah/CCA",
  "why": "No authoritative web source; period manual has no torque table. Borrowing later values would be fabrication."
 },
 {
  "gap": "Handlebar clamp torque (TC Softail, FXR, Touring), drain-plug torques, Springer fork-oil amount, rear sprocket teeth/final-drive ratio",
  "why": "Not found to authoritative/two-source bar in this pass."
 },
 {
  "gap": "Evo Dyna / Ironhead / late Shovel profile depth",
  "why": "Whole-manual gaps; web snippets would be fake depth (Batch C verdict stands). Buy-list manuals remain the route."
 },
 {
  "gap": "DOT 5 brake-fluid timed flush interval",
  "why": "No factory interval found; DOT 4 two-year rule must not be transplanted."
 },
 {
  "gap": "Alternator output 1987-88 Softail; Sportster 1986-92 secondary coil subcase; CV40 designation in Evo-era factory text",
  "why": "Blank in library tables; web sources found were AI-spam or single forum posts below bar."
 },
 {
  "gap": "Stock tire sizes as complete per-trim tables (Evo Softail/FXR/Touring, TC Softail)",
  "why": "Examples filled; complete tables need parts catalogs (H-D Service Info Portal hosts some \u2014 next lane)."
 }
];
  function webCited(value, factId) {
    var f = WEB_FACTS.filter(function (x) { return x.id === factId; })[0];
    return { value: value, citation: { source: (f ? f.sources.join(" ; ") : factId),
      section: "web facts sweep 2026-12-20 (" + factId + ")", provenance: "web" } };
  }
  function appendFact(fam, section, key, suffix, factId) {
    var cur = fam.facts[section][key];
    if (cur && cur.value) {
      cur.value = String(cur.value) + " | WEB: " + suffix;
    } else {
      fam.facts[section][key] = webCited(suffix, factId);
    }
  }
  (function applyWebFacts() {
    FAMILIES.forEach(function (fam) {
      fam.webFacts = WEB_FACTS.filter(function (f) {
        return f.families.indexOf(fam.id) >= 0;
      }).map(function (f) { return clone(f); });
      fam.webFacts.forEach(function (f) {
        if (f.conflict && !/^(none|none in source)$/i.test(f.conflict))
          fam.conflicts.push("WEB conflict (" + f.id + "): " + f.conflict);
      });
    });
    var tc = byId("tc88-softail"), xl = byId("sportster-rubber"),
        kn = byId("knucklehead"), tour = byId("evo-touring"),
        soft = byId("evo-softail"), es = byId("evo-sportster"),
        fxr = byId("evo-fxr");
    if (tc) {
      tc.yearDeltas.forEach(function (d) {
        if (d.from === 2006) {
          d.note = "2006: no manual in library. WEB fills below are labeled WEB; CA/HDI jetting, needle code, mixture-screw baseline and float level remain NOT IN LIBRARY. 2006 was the last carbureted year; EFI standard 2007 (WEB).";
          d.facts["carbIgnition.mainJet"] = webCited("190 (carbureted TC88 incl. 2006, domestic baseline; CA/HDI 2006 NOT IN LIBRARY — do not present as all-market)", "tc88-2006-jetting");
          d.facts["carbIgnition.pilotJet"] = webCited("45 (carbureted TC88 incl. 2006, domestic baseline; CA/HDI 2006 NOT IN LIBRARY)", "tc88-2006-jetting");
          d.facts["tires.frontSize"] = webCited("Examples only, not a full per-trim table: FXST Standard MH90-21 54H; FLSTF Fat Boy MT90B16 72H", "softail-2006-tires");
          d.facts["tires.rearSize"] = webCited("Examples only: FXST/FXSTB/FXSTC 200/55R17 78V (200 rear from 2006); FLSTF Fat Boy 150/80R16 71H", "softail-2006-tires");
        }
      });
      tc.gaps = tc.gaps.filter(function (g) { return !/^2006 model year/.test(g); })
        .concat(["2006 CA/HDI jetting, needle code, mixture-screw baseline, float level: NOT IN LIBRARY (WEB domestic 190/45 only)"]);
      appendFact(tc, "service", "brakeFluidService", "DOT 4 models: replace every two years (H-D service info). DOT 5-era bikes have no timed factory interval found — do not borrow the DOT 4 rule onto DOT 5. Family changeover years are single-source; verify against cap/manual.", "brake-fluid-interval");
    }
    if (xl) {
      xl.carbShort = [{ from: 2004, to: 2006, name: "Keihin CV40 (jetting WEB, see profile)" }];
      xl.yearDeltas.forEach(function (d) {
        if (d.from === 2004 && d.to === 2006) {
          d.note = "2004-06 carbureted: jetting WEB (parts-catalog compilation, labeled WEB); float level, idle rpm, tank/reserve, tire table and torque deltas remain NOT IN LIBRARY.";
          d.facts["carbIgnition.carbModel"] = webCited("Keihin CV40 — XL883 domestic carb 27490-04, needle N9EY (28027-04); XL1200 domestic carb 27731-04, needle N4NN (28026-04); CA/HDI carb and jet deltas in WEB facts below", "xl-883-2004-06-jetting");
          d.facts["carbIgnition.mainJet"] = webCited("Domestic: XL883 175 (2004-06); XL1200 180 (2004), 185 (2005-06). CA XL883 185 (2004) / 180 (2005-06), CA XL1200 185; HDI XL883 165. CONFLICT: one 2006 XL1200C owner reported 170 main as-found (may have been rejetted) vs 185 in parts compilation — flagged, not averaged.", "xl-1200-2004-06-jetting");
          d.facts["carbIgnition.pilotJet"] = webCited("42 (XL883 and XL1200, domestic/CA/HDI rows listed; jets selected below 4,000 ft per source)", "xl-ca-hdi-2004-06");
        }
      });
      xl.gaps = xl.gaps.filter(function (g) { return !/^2004-2006 carbureted years/.test(g); })
        .concat(["2004-06 float level, idle rpm, tank/reserve, tire table, torque deltas: NOT IN LIBRARY (jetting is WEB only)"]);
      appendFact(xl, "electrical", "battery", "Sportster 2004+ takes YTX14L-BS; CCA conflicts across charts (200 vs 220) — CCA belongs to the exact battery, publish by battery model. CONFLICT flagged.", "battery-group-cca");
    }
    if (kn) {
      appendFact(kn, "carbIgnition", "carbModel", "Linkert depth: M74B 1-1/2 in body, venturi 1-5/16 in (OEM 27363-41; one restorer reports 1.325 in measured — flagged, not averaged). M-75 is 1-1/2 in, same 1-5/16 venturi family, main nozzle OEM 27331-41; M-75 fixed-jet size NOT IN LIBRARY — do not assign #19 to M-75. M74B remains a later/fitted carb on a Knucklehead, not the factory 1947 baseline.", "linkert-m74b-venturi");
      appendFact(kn, "carbIgnition", "mainJet", "Fixed-jet orifices: #17 = 0.076 in (OEM 27317-50, F/FL 1950-51); #19 = 0.082 in (OEM 27318-51, F/FL 1952-65) — #19 is Panhead-era fitment, consistent with M74B-on-Knuckle being a later swap.", "linkert-jet-orifice");
      kn.facts.carbIgnition.floatHeight = webCited("Linkert float level 1/4 in from top of float bowl (bowl inverted, measured opposite the float valve). Float offset ~1/16 in off-center is single-guide practice, medium-low confidence.", "linkert-float");
      kn.conflicts.push("WEB conflict (linkert-needle-starts): needle starting points disagree (low 4/high 2; low 5/high 3/4; quoted 1959-69 manual low 5/high 2; one owner 3 and 3) — publish as a range of starting points trimmed by ear/road test, never one factory number.");
    }
    if (tour) {
      appendFact(tour, "carbIgnition", "carbModel", "Magneti Marelli EFI (WEB): hot idle 950-1050 rpm fully warm (H-D Bulletin M-1105; Evo fully-warm ref 284 F). Cold idle is set by throttle-plate position: cold-idle TP 0.61-0.64 V (1340 Evo) / 0.64-0.68 V (1450 TC88), ISC parked; performance bikes 1400-1500 rpm hot per bulletin note. Flash codes (WEB cross-check only — Clymer Ch.2 Table 3 in library wins): 11 TPS, 12 MAP, 14 engine temp, 15 intake air temp, 16 battery voltage, 23 front injector, 24 front coil, 25 rear coil, 32 rear injector, 33 fuel pump relay/pump, 35 tach, 41 crank position, 42 cam position, 44 bank angle, 52-55 internal ECM, 56 crank/cam sync. Code retrieval CONFLICT: jumper data-link pins 1-2 vs ignition ON/OFF/ON/OFF/ON cycle — method may vary by year/model, neither is universal.", "mm-hot-idle");
      tour.facts.carbIgnition.idleRpm = webCited("Magneti Marelli hot idle 950-1050 rpm fully warm (H-D M-1105, WEB). Cold idle by TP voltage 0.61-0.64 V (Evo), not an rpm screw target for stock calibrations. Carbureted idle: see manual facts.", "mm-hot-idle");
      tour.conflicts.push("WEB CONFLICT — MM TPS voltage is method-dependent, never a bare number: H-D ECM kit sheet 0.50 V (1995-98) / 0.54 V (1999-2001) vs S&S sheet 0.19-0.21 V with cold+hot idle screws removed and stepper parked vs DIY 0.275 V with idle screws backed out. Different setups, not interchangeable. The 0.50 V figure above carries its kit-sheet method; do not use it under another setup.");
    }
    [soft, es, fxr, tour].forEach(function (fam) {
      if (!fam) return;
      appendFact(fam, "carbIgnition", "ignition", "VOES switch points (WEB): Evo Softail blue 4.0 inHg; Evo FXR and XL white 4.0 inHg; late Evo FLT red 5.5 inHg; early 1984 FLT no color 7.0 inHg. Bench ranges quoted from manuals: FXR 3.5-4.5 inHg, FLT 5.0-6.0 inHg. Softail bench RANGE not directly quoted — do not borrow FXR's range silently.", "voes-switch-points");
    });
    [soft, es].forEach(function (fam) {
      if (!fam) return;
      appendFact(fam, "electrical", "battery", "YTX20L-BS: 12V, 18 Ah (10hr)/18.9 Ah (20hr), 270 CCA; YTX20HL-BS high-performance 310 CCA. CONFLICT: OEM 65989-97 cross-references to YTX20HL-BS (310 CCA) in one guide and YTX20L-BS (270 CCA) in Yuasa-fitment listings — CCA belongs to the exact battery. Touring 1998+ YIX30L-BS 400 CCA (WEB).", "battery-group-cca");
      appendFact(fam, "service", "brakeFluidService", "DOT 5 (Evo era): no timed factory flush interval found on the web — library schedules check/refill only. The DOT 4 two-year rule must not be transplanted onto DOT 5 bikes; inspect/change on condition is practice, not a cited interval.", "brake-fluid-interval");
    });
  })();
  function webFactsFor(id) {
    var f = byId(id); return f ? clone(f.webFacts || []) : [];
  }

  var KEY_PATHS = ["fluids.brakeFluid", "fluids.engineOil",
    "carbIgnition.plugGap", "carbIgnition.idleRpm"];
  function keyFacts(id, year) {
    var f = byId(id); if (!f) return [];
    var labels = {};
    FACT_SCHEMA.forEach(function (s) { s.facts.forEach(function (p) {
      labels[s.section + "." + p[0]] = { section: s.label, label: p[1] }; }); });
    return KEY_PATHS.map(function (path) {
      var fact = factFor(id, path, year);
      return { section: labels[path].section, label: labels[path].label,
               display: factDisplay(fact),
               citation: fact && fact.citation ? fact.citation : null };
    });
  }

  var api = { FACT_SCHEMA: clone(FACT_SCHEMA), MAX_CARDS: MAX_CARDS,
    families: function () { return clone(FAMILIES); },
    visibleFamilies: visibleFamilies, getFamily: getFamily,
    yearsFor: yearsFor, trimsFor: trimsFor, fuelingFor: fuelingFor,
    artFor: artFor, factFor: factFor, factDisplay: factDisplay,
    citedFacts: citedFacts, buildProfileFields: buildProfileFields,
    applyFactSet: applyFactSet, validateFamilies: validateFamilies,
    profileFacts: profileFacts, keyFacts: keyFacts, webFactsFor: webFactsFor, WEB_FACTS: clone(WEB_FACTS), WEB_UNFILLED: clone(WEB_UNFILLED),
    version: "3" };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PG_BikeFamilies = api;
})(typeof window !== "undefined" ? window : globalThis);
