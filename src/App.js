import React, { useState, useRef, useEffect } from "react";

/* ───────────────────────────────────────────────────────────
   WHAT DROPS COST EVEN WHEN NOBODY GETS HURT · v6
   Pairing matches how the tool attaches, then price.
   [S] sourced · [V] verified price · [E] estimate
   ─────────────────────────────────────────────────────────── */

const BURDEN = 1.42,
  MONTHS = 12,
  EFFECT = 0.85,
  TOOLS_PER_WORKER = 4;
const STRUCTURAL_LB = 8; // above this, the tool hangs off the structure

/* Attachment interfaces. A tail cannot grip a drill body; a trap is
   wasted on a screwdriver. Fit first, price second. */
const ATTACH = [
  {
    sku: "3700",
    n: "Web Tool Tails, 6-pk",
    cap: 2,
    ea: 2.0,
    fits: ["handle"],
    t: "E",
  },
  {
    sku: "3704",
    n: "Wire Tool Tails",
    cap: 2,
    ea: 2.33,
    fits: ["handle"],
    t: "E",
  },
  {
    sku: "3740",
    n: "Hand Tool Slips, 4-pk",
    cap: 1,
    ea: 4.06,
    fits: ["handle"],
    t: "V",
  },
  {
    sku: "3708",
    n: "Wire Attachment, 6-pk",
    cap: 3,
    ea: 4.86,
    fits: ["handle"],
    t: "V",
  },
  {
    sku: "3713",
    n: "Elastic Tool Tails, 3-pk",
    cap: 10,
    ea: 6.42,
    fits: ["handle"],
    t: "V",
  },
  {
    sku: "3714",
    n: "Elastic Tail Lanyard, 3-pk",
    cap: 10,
    ea: 7.33,
    fits: ["handle"],
    t: "E",
    note: "Ergodyne lists 10 lb; catalog sheet says 15 lb — unresolved",
  },
  {
    sku: "3770",
    n: "Tape Measure Trap",
    cap: 2,
    ea: 16.0,
    fits: ["tape"],
    t: "E",
  },
  {
    sku: "3772",
    n: "Power Tool Trap",
    cap: 6,
    ea: 25.0,
    fits: ["power"],
    t: "E",
  },
  {
    sku: "3773",
    n: "Power Tool Trap, large",
    cap: 8,
    ea: 28.0,
    fits: ["power"],
    t: "E",
  },
  {
    sku: "3755",
    n: "Tape Trap, 12 ft",
    cap: 99,
    ea: 12.0,
    fits: ["body"],
    t: "E",
  },
];

const LANYARD = [
  { sku: "3120", n: "Coil lanyard", cap: 2, ea: 15.0, t: "E" },
  { sku: "3103", n: "Loop/loop", cap: 10, ea: 16.0, nonc: 1, t: "E" },
  { sku: "3100", n: "Single carabiner", cap: 10, ea: 20.0, t: "E" },
  { sku: "3122", n: "Coil, swivel", cap: 5, ea: 20.0, t: "E" },
  { sku: "3130S", n: "Coil, stainless", cap: 5, ea: 22.0, ss: 1, t: "E" },
  { sku: "3104F(x)", n: "Loop/carabiner", cap: 15, ea: 26.0, t: "E" },
  { sku: "3101", n: "Stainless carabiner", cap: 15, ea: 28.0, ss: 1, t: "E" },
  { sku: "3109F(x)", n: "Heavy duty", cap: 25, ea: 35.0, t: "E" },
  { sku: "3118F(x)", n: "Super heavy duty", cap: 35, ea: 45.0, t: "E" },
];

const ANCHOR = [
  { sku: "3360", n: "Wrist anchor", cap: 2, ea: 12.0, worn: 1, t: "E" },
  { sku: "3341", n: "D-ring, 2-pk", cap: 10, ea: 9.0, worn: 1, t: "E" },
  { sku: "3340", n: "Belt anchor", cap: 5, ea: 15.0, worn: 1, t: "E" },
  { sku: "3342", n: "Strap anchor", cap: 15, ea: 22.0, t: "E" },
  { sku: "3343", n: "Web strap, HD", cap: 30, ea: 30.0, t: "E" },
];

/* Reasons shown to the user when the cheapest option is passed over */
const WHY = {
  power: "Power tool body — needs a trap, a tail has nothing to grip",
  body: "Instrument case — wrapped, not choked",
  hole: "Factory tether hole — no attachment to buy",
  handle: "Smooth handle — choke loop",
  bag: "Already has a D-ring",
};

function pickAttach(t) {
  const routes = t.att;
  if (routes.includes("hole") || routes.includes("bag")) return null;
  const viable = ATTACH.filter((a) => a.fits.some((f) => routes.includes(f)));
  const rated = viable.filter((a) => a.cap >= t.lb);
  if (rated.length) return rated.sort((a, b) => a.ea - b.ea)[0];
  return viable.length ? viable.sort((a, b) => b.cap - a.cap)[0] : null;
}
function pickLanyard(t, S) {
  let ok = LANYARD.filter((l) => l.cap >= t.lb);
  if (!ok.length) ok = [LANYARD[LANYARD.length - 1]];
  if (S.nonc) {
    const n = ok.filter((l) => l.nonc);
    if (n.length) ok = n;
  } else if (S.corrosive) {
    const s = ok.filter((l) => l.ss);
    if (s.length) ok = s;
  }
  return ok.sort((a, b) => a.ea - b.ea)[0];
}
function pickAnchor(lb) {
  const structural = lb > STRUCTURAL_LB;
  let ok = ANCHOR.filter((a) => a.cap >= lb && (structural ? !a.worn : true));
  if (!ok.length) ok = ANCHOR.filter((a) => !a.worn);
  return { ...ok.sort((a, b) => a.ea - b.ea)[0], structural };
}
const rigCost = (t, S) => {
  const a = pickAttach(t),
    l = pickLanyard(t, S);
  return (a ? a.ea : 0) + l.ea;
};

const SITES = {
  interior: {
    label: "Interior",
    access: "Scissor lift",
    trade: "Electrical",
    wage: 34.37,
    rentHr: 6.15,
    hMin: 8,
    hMax: 40,
    base: 1.8,
    perFt: 0.055,
    lossP: 0.02,
    nearP: 0.05,
    rentable: true,
    nonc: 1,
    tools: {
      hand: {
        s: "Lineman's pliers",
        n: "Lineman's pliers",
        cat: "D2139NE",
        v: 37,
        lb: 1,
        att: ["handle"],
        f: 0.08,
        m: 0.4,
      },
      meter: {
        s: "Multimeter",
        n: "Multimeter",
        cat: "MM600",
        v: 65,
        lb: 1.5,
        att: ["body"],
        f: 0.55,
        m: 0.14,
      },
      cutter: {
        s: "Cable cutter",
        n: "Cable cutter",
        cat: "J63050",
        v: 41,
        lb: 2,
        att: ["handle", "hole"],
        f: 0.18,
        m: 0.2,
      },
      drill: {
        s: "Cordless drill",
        n: "Cordless drill",
        cat: "",
        v: 180,
        lb: 3.5,
        att: ["power"],
        f: 0.25,
        m: 0.18,
      },
      ratch: {
        s: "Ratcheting cutter",
        n: "Ratcheting cable cutter",
        cat: "63601",
        v: 583,
        lb: 6,
        att: ["handle", "hole"],
        f: 0.45,
        m: 0.08,
      },
    },
  },
  exterior: {
    label: "Exterior",
    access: "Boom lift",
    trade: "Structural",
    wage: 33.0,
    rentHr: 20.45,
    hMin: 20,
    hMax: 125,
    base: 3.0,
    perFt: 0.09,
    lossP: 0.07,
    nearP: 0.08,
    rentable: true,
    corrosive: 1,
    tools: {
      pin: {
        s: "Bull pin",
        n: "Broad-head bull pin",
        cat: "3256",
        v: 33,
        lb: 2,
        att: ["handle"],
        f: 0.02,
        m: 0.22,
      },
      spud: {
        s: "Erection wrench",
        n: "Erection wrench, ¾″",
        cat: "3212",
        v: 57,
        lb: 2.5,
        att: ["handle"],
        f: 0.05,
        m: 0.3,
        tt: { cat: "3212TT", v: 79 },
      },
      bag: {
        s: "Bolt bag",
        n: "Bolt bag",
        cat: "5416T",
        v: 30,
        lb: 4,
        att: ["bag"],
        f: 0.08,
        m: 0.18,
      },
      drift: {
        s: "Sleever bar",
        n: "Sleever bar, 30″",
        cat: "3248",
        v: 74,
        lb: 5,
        att: ["handle"],
        f: 0.03,
        m: 0.2,
      },
      impact: {
        s: "Impact gun",
        n: "¾″ impact gun",
        cat: "",
        v: 500,
        lb: 11,
        att: ["hole", "power"],
        f: 0.4,
        m: 0.1,
      },
    },
  },
  plant: {
    label: "Plant",
    access: "Scaffold",
    trade: "Millwright",
    wage: 38.0,
    rentHr: 0,
    hMin: 8,
    hMax: 60,
    base: 2.0,
    perFt: 0.09,
    lossP: 0.09,
    nearP: 0.1,
    rentable: false,
    tools: {
      dial: {
        s: "Dial indicator",
        n: "Dial indicator",
        cat: "",
        v: 140,
        lb: 1,
        att: ["body"],
        f: 0.75,
        m: 0.1,
      },
      hand: {
        s: "Sockets",
        n: "Wrenches, sockets",
        cat: "",
        v: 55,
        lb: 2,
        att: ["handle"],
        f: 0.07,
        m: 0.32,
      },
      torque: {
        s: "Torque wrench",
        n: "Torque wrench",
        cat: "",
        v: 350,
        lb: 5,
        att: ["handle"],
        f: 0.55,
        m: 0.18,
        recal: 120,
      },
      grind: {
        s: "Angle grinder",
        n: "Angle grinder",
        cat: "",
        v: 160,
        lb: 5.5,
        att: ["power"],
        f: 0.35,
        m: 0.2,
      },
      pipe: {
        s: "Pipe wrench",
        n: "Pipe wrench, 24″",
        cat: "",
        v: 95,
        lb: 11,
        att: ["handle"],
        f: 0.05,
        m: 0.2,
      },
    },
  },
  tower: {
    label: "Tower",
    access: "Climb",
    trade: "Line / comms",
    wage: 42.0,
    rentHr: 0,
    hMin: 40,
    hMax: 250,
    base: 3.0,
    perFt: 0.02,
    lossP: 0.16,
    nearP: 0.04,
    rentable: false,
    corrosive: 1,
    tools: {
      hard: {
        s: "Rigging",
        n: "Shackles, hardware",
        cat: "",
        v: 40,
        lb: 3,
        att: ["handle"],
        f: 0.04,
        m: 0.26,
      },
      ratchet: {
        s: "Ratchet set",
        n: "Ratchet, sockets",
        cat: "",
        v: 60,
        lb: 2,
        att: ["handle"],
        f: 0.08,
        m: 0.36,
      },
      torque: {
        s: "Torque wrench",
        n: "Torque wrench",
        cat: "",
        v: 350,
        lb: 5,
        att: ["handle"],
        f: 0.55,
        m: 0.16,
        recal: 120,
      },
      radio: {
        s: "Line analyzer",
        n: "Line analyzer",
        cat: "",
        v: 2500,
        lb: 6,
        att: ["body"],
        f: 0.8,
        m: 0.08,
      },
      impact: {
        s: "Impact wrench",
        n: "Lineman impact wrench",
        cat: "NRHD3",
        v: 300,
        lb: 8,
        att: ["hole", "power"],
        f: 0.35,
        m: 0.14,
      },
    },
  },
};

const fmt = (n) => "$" + Math.round(n).toLocaleString();
const fmt2 = (n) => "$" + n.toFixed(2);
const breakP = (f, h, hMax) => Math.min(0.85, f * (0.4 + (h / hMax) * 0.75));
const heads = (c) => 1 + (c >= 2 ? 0.5 : 0) + (c >= 3 ? 0.5 : 0);

function retireP(lb, cap, strict) {
  if (strict) return 1;
  const r = lb / cap;
  return r < 0.3 ? 0.05 : r < 0.6 ? 0.15 : 0.4;
}
const loadBand = (lb, cap) => {
  const r = lb / cap;
  return r < 0.3
    ? "Light — inspect and carry on"
    : r < 0.6
    ? "Moderate — check the stitching"
    : "Near rating — retire it";
};

function perDrop(S, T, h, crew, rented) {
  const b = S.wage * BURDEN,
    min = S.base + S.perFt * h,
    hr = min / 60;
  return {
    min,
    labor: heads(crew) * b * hr,
    equip: rented ? S.rentHr * hr : 0,
    bP: breakP(T.f, h, S.hMax),
    lP: Math.min(0.3, S.lossP * (0.5 + (h / S.hMax) * 0.9)),
    val: T.v + (T.recal || 0),
    huddle: crew * b * (10 / 60),
  };
}

function model(o) {
  const {
    siteKey,
    toolKey,
    height: h,
    crew,
    rented,
    huddleOn,
    perMonth,
    roll,
  } = o;
  const S = SITES[siteKey],
    T = S.tools[toolKey] || Object.values(S.tools)[0];
  const c = perDrop(S, T, h, crew, rented),
    nearP = huddleOn ? S.nearP : 0;
  const r = roll || { b: 1, l: 1, n: 1 };
  const lost = r.l < c.lP,
    broke = !lost && r.b < c.bP,
    huddled = r.n < nearP;

  const lines = [
    {
      k: "Crew stopped to retrieve",
      v: c.labor,
      note: `${c.min.toFixed(1)} min · ${heads(crew).toFixed(1)} idle`,
    },
  ];
  if (c.equip > 0.2)
    lines.push({
      k: `${S.access} idle on rent`,
      v: c.equip,
      note: `${c.min.toFixed(1)} min`,
    });
  if (lost)
    lines.push({
      k: "Gone — not recovered",
      v: c.val,
      note: "Replaced",
      flag: 1,
    });
  else if (broke)
    lines.push({
      k: "Landed hard — destroyed",
      v: c.val,
      note: T.recal ? "Replace + recalibrate" : "Replaced",
      flag: 1,
    });
  if (huddled)
    lines.push({
      k: "Foreman stopped the crew",
      v: c.huddle,
      note: `10 min · ${crew} up`,
      flag: 1,
    });
  const thisDrop = lines.reduce((a, b2) => a + b2.v, 0);

  let per = 0,
    rigAvg = 0,
    burnAvg = 0,
    minAvg = 0;
  Object.values(S.tools).forEach((t) => {
    const cc = perDrop(S, t, h, crew, rented);
    per +=
      t.m *
      (cc.labor +
        cc.equip +
        cc.lP * cc.val +
        (1 - cc.lP) * cc.bP * cc.val +
        nearP * cc.huddle);
    minAvg += t.m * (cc.min * heads(crew) + nearP * 10 * crew);
    rigAvg += t.m * rigCost(t, S);
    const l = pickLanyard(t, S);
    burnAvg += t.m * retireP(t.lb, l.cap, o.strict) * l.ea;
  });

  const att = pickAttach(T),
    lan = pickLanyard(T, S);
  const underRated = !!att && att.cap < T.lb;
  const heaviest = Math.max(...Object.values(S.tools).map((t) => t.lb));
  const anc = pickAnchor(heaviest);

  const drops = perMonth * MONTHS;
  const annual = per * drops;
  const kit = crew * (anc.ea + TOOLS_PER_WORKER * rigAvg);
  const consumed = drops * EFFECT * burnAvg;
  const saved = annual * EFFECT;
  const dropMin = c.min * heads(crew) + (huddled ? 10 * crew : 0);
  const hrsYear = (minAvg * drops) / 60;
  const net1 = saved - consumed - kit,
    net2 = saved - consumed;
  return {
    S,
    T,
    lines,
    thisDrop,
    dropMin,
    per,
    minAvg,
    hrsYear,
    annual,
    drops,
    kit,
    att,
    lan,
    anc,
    rigAvg,
    burnAvg,
    consumed,
    saved,
    why: WHY[T.att.includes("hole") ? "hole" : T.att[0]],
    band: loadBand(T.lb, lan.cap),
    underRated,
    net1,
    net2,
    cum2: net1 + net2,
    outcome: lost
      ? "Not recovered"
      : broke
      ? "Tool destroyed"
      : "Tool survived",
  };
}

function Glyph({ k, s = 18, fill = "#F15A22" }) {
  const P = {
    hand: (
      <path d="M6 3l3 3-1.5 1.5L6 6V3zm2 5l10 10 3-3L11 5 8 8z" fill={fill} />
    ),
    cutter: (
      <g fill={fill}>
        <path d="M4 4l8 8-2 2-8-8z" />
        <path d="M20 4l-8 8 2 2 8-8z" />
        <circle cx="8" cy="18" r="3" />
        <circle cx="16" cy="18" r="3" />
      </g>
    ),
    spud: (
      <g fill={fill}>
        <path d="M4 4l3.5 3.5L6 9 3 6V4z" />
        <path d="M8 9l11 11 2-2L10 7z" />
        <circle cx="20" cy="20" r="2" />
      </g>
    ),
    drift: (
      <g fill={fill}>
        <path d="M3 20l12-12 3 3L6 22z" />
        <path d="M16 6l3-3 3 3-3 3z" />
      </g>
    ),
    bag: (
      <g fill={fill}>
        <path d="M5 9h14l-1.5 11h-11z" />
        <rect x="8" y="5" width="8" height="4" rx="2" />
      </g>
    ),
    drill: (
      <g fill={fill}>
        <rect x="3" y="6" width="11" height="7" rx="1.5" />
        <rect x="14" y="8" width="7" height="3" rx="1" />
        <path d="M6 13h4l-1 8H7z" />
      </g>
    ),
    grind: (
      <g fill={fill}>
        <rect x="2" y="8" width="12" height="7" rx="2" />
        <circle cx="18" cy="11.5" r="5" />
      </g>
    ),
    pipe: (
      <g fill={fill}>
        <rect x="9" y="3" width="4" height="18" rx="1" />
        <path d="M4 5h9v4H7z" />
        <path d="M4 14h9v4H7z" />
      </g>
    ),
    impact: (
      <g fill={fill}>
        <rect x="3" y="7" width="12" height="8" rx="2" />
        <rect x="15" y="9" width="6" height="4" rx="1" />
        <path d="M6 15h5l-1 6H7z" />
      </g>
    ),
    torque: (
      <g fill={fill}>
        <rect x="2" y="10" width="15" height="4" rx="2" />
        <circle cx="19" cy="12" r="4" />
      </g>
    ),
    ratchet: (
      <g fill={fill}>
        <rect x="3" y="10.5" width="13" height="3" rx="1.5" />
        <circle cx="18" cy="12" r="4.5" />
        <circle cx="18" cy="12" r="1.8" fill="#22262A" />
      </g>
    ),
    hard: (
      <g fill={fill}>
        <path
          d="M8 16a5 5 0 1 1 8 0"
          fill="none"
          stroke={fill}
          strokeWidth="2.4"
        />
        <rect x="6" y="15" width="12" height="3" rx="1.5" />
      </g>
    ),
    meter: (
      <g fill={fill}>
        <rect x="5" y="4" width="14" height="16" rx="2" />
        <rect x="7" y="7" width="10" height="5" fill="#22262A" />
      </g>
    ),
    dial: (
      <g fill={fill}>
        <circle cx="12" cy="10" r="6" />
        <circle cx="12" cy="10" r="2.4" fill="#22262A" />
        <rect x="10.5" y="16" width="3" height="6" />
      </g>
    ),
    laser: (
      <g fill={fill}>
        <rect x="4" y="7" width="12" height="10" rx="1.5" />
        <rect x="16" y="11" width="6" height="2" rx="1" />
      </g>
    ),
    radio: (
      <g fill={fill}>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <rect x="6.5" y="8" width="11" height="6" fill="#22262A" />
      </g>
    ),
  };
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      {P[k] || P.hand}
    </svg>
  );
}

function Scene({ site, py, GY }) {
  const st = "#4A5057",
    lt = "#F15A22",
    dk = "#33383D";
  if (site === "interior")
    return (
      <g>
        <rect x="0" y="8" width="320" height="5" fill={dk} />
        {[36, 76, 116, 156, 196, 236, 276].map((x) => (
          <rect key={x} x={x} y="13" width="4" height="11" fill="#2C3136" />
        ))}
        <rect x="228" y={py + 5} width="62" height="4" fill={lt} />
        <rect x="228" y={py - 7} width="3" height="13" fill={st} />
        <rect x="287" y={py - 7} width="3" height="13" fill={st} />
        {Array.from({ length: 4 }).map((_, i) => {
          const seg = (GY - 12 - py - 9) / 4;
          return (
            <g key={i} stroke={st} strokeWidth="2.5">
              <line
                x1="245"
                y1={py + 9 + i * seg}
                x2="273"
                y2={py + 9 + (i + 1) * seg}
              />
              <line
                x1="273"
                y1={py + 9 + i * seg}
                x2="245"
                y2={py + 9 + (i + 1) * seg}
              />
            </g>
          );
        })}
        <rect x="237" y={GY - 12} width="44" height="9" rx="2" fill={dk} />
      </g>
    );
  if (site === "exterior")
    return (
      <g>
        <rect x="0" y="0" width="80" height={GY} fill="#2A2E33" />
        <rect x="76" y="0" width="4" height={GY} fill={dk} />
        {[20, 58, 96, 134].map((y) => (
          <rect
            key={y}
            x="12"
            y={y}
            width="52"
            height="24"
            fill="#1F2327"
            stroke="#33383D"
            strokeWidth="1.5"
          />
        ))}
        <rect x="244" y={GY - 15} width="56" height="11" rx="2" fill={dk} />
        <rect x="259" y={GY - 24} width="24" height="11" rx="2" fill={st} />
        <line
          x1="271"
          y1={GY - 20}
          x2="212"
          y2={py + 30}
          stroke={st}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <line
          x1="212"
          y1={py + 30}
          x2="146"
          y2={py + 6}
          stroke={st}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect x="112" y={py - 5} width="38" height="4" fill={lt} />
        <rect x="112" y={py - 16} width="3" height="12" fill={st} />
        <rect x="147" y={py - 16} width="3" height="12" fill={st} />
      </g>
    );
  if (site === "plant")
    return (
      <g>
        {[14, 25, 36].map((y) => (
          <rect
            key={y}
            x="0"
            y={y}
            width="320"
            height="6"
            rx="3"
            fill="#2C3136"
          />
        ))}
        {[194, 264].map((x) => (
          <rect
            key={x}
            x={x}
            y={py - 20}
            width="3"
            height={GY - py + 20}
            fill={st}
          />
        ))}
        <rect x="194" y={py - 20} width="73" height="3" fill={st} />
        <rect x="190" y={py} width="81" height="5" fill={lt} />
        {[0.34, 0.68].map((f, i) => (
          <rect
            key={i}
            x="194"
            y={py + (GY - py) * f}
            width="73"
            height="3"
            fill={st}
          />
        ))}
        <line
          x1="197"
          y1={py + 5}
          x2="264"
          y2={GY - 4}
          stroke={st}
          strokeWidth="2"
        />
      </g>
    );
  return (
    <g>
      {Array.from({ length: 10 }).map((_, i) => {
        const h = (GY - 6) / 10,
          y0 = 6 + i * h,
          y1 = 6 + (i + 1) * h,
          w0 = 8 + i * 4.2,
          w1 = 8 + (i + 1) * 4.2;
        return (
          <g key={i} stroke={st} strokeWidth="1.8" fill="none">
            <line x1={250 - w0} y1={y0} x2={250 - w1} y2={y1} />
            <line x1={250 + w0} y1={y0} x2={250 + w1} y2={y1} />
            <line x1={250 - w0} y1={y0} x2={250 + w1} y2={y1} />
            <line x1={250 + w0} y1={y0} x2={250 - w1} y2={y1} />
          </g>
        );
      })}
      <rect x="234" y={py} width="34" height="4" fill={lt} />
    </g>
  );
}

export default function DropCostSimulator() {
  const [siteKey, setSiteK] = useState("exterior");
  const [toolKey, setTool] = useState("spud");
  const [height, setHeight] = useState(45);
  const [crew, setCrew] = useState(2);
  const [rented, setRented] = useState(true);
  const [huddleOn, setHuddle] = useState(true);
  const [perMonth, setMonth] = useState(1.5);
  const [strict, setStrict] = useState(false);
  const [phase, setPhase] = useState("setup");
  const [roll, setRoll] = useState(null);
  const timers = useRef([]);
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = SITES[siteKey];
  const m = model({
    siteKey,
    toolKey,
    height,
    crew,
    rented,
    huddleOn,
    perMonth,
    strict,
    roll,
  });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const reset = () => {
    clear();
    setPhase("setup");
  };
  function setSite(k) {
    const N = SITES[k];
    setSiteK(k);
    setTool(Object.keys(N.tools)[0]);
    setHeight((h) => Math.min(N.hMax, Math.max(N.hMin, h)));
    setRented(N.rentable);
    reset();
  }
  function drop() {
    clear();
    setRoll({ b: Math.random(), l: Math.random(), n: Math.random() });
    setPhase("falling");
    timers.current.push(
      setTimeout(() => setPhase("result"), reduced ? 80 : 850)
    );
  }
  const VB = 196,
    GY = 168;
  const py = GY - 20 - ((height - S.hMin) / (S.hMax - S.hMin)) * (GY - 58);
  const fall = phase !== "setup";
  const dropX = siteKey === "exterior" ? 124 : 250;

  return (
    <div className="dcs">
      <style>{`
        .dcs{--o:#F15A22;--ink:#141414;--steel:#22262A;--con:#8C9195;--paper:#F4F2EF;
             --squid:#C6D92E;--rule:#33383D;background:var(--paper);color:var(--ink);
             max-width:460px;margin:0 auto;font-family:ui-sans-serif,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;
             -webkit-font-smoothing:antialiased}
        .dcs .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums}
        .dcs .eb{font-size:9px;letter-spacing:.15em;text-transform:uppercase;font-weight:700;color:var(--con)}
        .hd{background:var(--ink);color:var(--paper);padding:11px 13px 12px}
        .hd h1{margin:0;font-size:17px;font-weight:800;letter-spacing:-.025em;text-transform:uppercase;line-height:1.06}
        .hd h1 b{color:var(--o)}
        .stage{position:relative;background:var(--steel)}
        .tabs{position:absolute;top:0;left:0;right:0;display:flex;z-index:2;border-bottom:1px solid #2C3136}
        .tab{flex:1;background:transparent;border:0;border-right:1px solid #2C3136;padding:6px 2px 5px;
             cursor:pointer;font-family:inherit;color:#7C8288}
        .tab:last-child{border-right:0}
        .tab b{display:block;font-size:10.5px;font-weight:700}
        .tab em{display:block;font-style:normal;font-size:8px;letter-spacing:.05em;text-transform:uppercase;margin-top:1px}
        .tab.on{background:var(--ink);color:var(--paper);box-shadow:inset 0 2px 0 var(--o)}
        .tool-g{transition:transform .85s cubic-bezier(.5,0,1,.5)}
        .tool-g.rest{transition:none}
        .ctl{padding:9px 13px 11px}
        .strip{display:flex;flex-direction:column;gap:3px;margin-bottom:11px}
        .tl{background:#fff;border:1.5px solid #DAD6D0;border-radius:2px;padding:5px 8px;
            cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:8px;
            text-align:left;width:100%}
        .tl .g{flex:none;display:flex}
        .tl .nm{flex:1;min-width:0}
        .tl .nm b{display:block;font-size:11.5px;font-weight:700;letter-spacing:-.01em}
        .tl .nm em{font-style:normal;font-size:8.5px;color:#9A9EA2;margin-right:6px}
        .tl .nm em.tt{color:#7D8A16;font-weight:700}
        .tl .wt{flex:none;font-size:10.5px;color:#8C9195;width:38px;text-align:right}
        .tl .pr{flex:none;font-size:11.5px;font-weight:700;width:52px;text-align:right}
        .tl.on{border-color:var(--o);background:#FFF3EE}
        .sl{margin-bottom:8px}
        .sl .top{display:flex;justify-content:space-between;align-items:baseline}
        .sl label{font-size:11.5px;font-weight:600}
        .sl output{font-size:13px;font-weight:800}
        .dcs input[type=range]{width:100%;accent-color:var(--o);margin:1px 0 0;height:19px}
        .tg{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:600}
        .tg input{width:15px;height:15px;accent-color:var(--o);flex:none}
        .tgw{display:flex;gap:16px;border-top:1px solid #E2DED8;margin-top:4px;padding-top:8px}
        .go{width:100%;border:0;background:var(--o);color:#fff;font-family:inherit;font-size:16.5px;
            font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:15px 0;cursor:pointer;display:block}
        .go:hover{filter:brightness(1.08)}.go:active{transform:translateY(1px)}
        .go:focus-visible{outline:3px solid var(--ink);outline-offset:-6px}
        .go.dark{background:var(--ink);font-size:12.5px;padding:10px 0}
        .res{background:#fff}
        .res .top{display:flex;justify-content:space-between;align-items:baseline;padding:11px 13px 8px}
        .res .big{font-size:29px;font-weight:800;letter-spacing:-.03em}
        .li{display:flex;justify-content:space-between;gap:12px;padding:7px 13px;border-top:1px solid #EDE9E3;
            animation:si .25s ease-out both}
        @keyframes si{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
        .li s{text-decoration:none;font-size:11.5px;font-weight:650;display:block}
        .li em{font-style:normal;font-size:10px;color:#8C9195;display:block;margin-top:1px}
        .li .a{font-size:13px;font-weight:700;white-space:nowrap}
        .li.f{background:#FFF7F3}.li.f .a{color:var(--o)}
        .fix{background:#FFF;border-top:3px solid var(--ink)}
        .fix .hdr{padding:11px 13px 6px}
        .fix .hdr h2{margin:0;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:-.01em}
        .fix .hdr p{margin:3px 0 0;font-size:10.5px;color:#8C9195;line-height:1.45}
        .pl{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 13px;
            border-top:1px solid #EDE9E3}
        .pl .sku{font-size:10px;font-weight:800;color:var(--o);letter-spacing:.04em}
        .pl s{text-decoration:none;font-size:11.5px;font-weight:650;display:block}
        .pl em{font-style:normal;font-size:9.5px;color:#9A9EA2;display:block;margin-top:1px}
        .pl .a{font-size:12.5px;font-weight:700;white-space:nowrap}
        .tot{display:flex;justify-content:space-between;padding:9px 13px;border-top:2px solid var(--ink);
             font-size:12.5px;font-weight:800}
        .warn{background:#FFF7F3;border-top:1px solid #F5D9CC;padding:9px 13px;font-size:10.5px;
              line-height:1.5;color:#7A4B36}
        .warn b{color:var(--o)}
        .yr{background:var(--ink);color:var(--paper);padding:11px 13px 13px}
        .yr .eb{color:#6B7278}
        .yr .n{font-size:24px;font-weight:800;letter-spacing:-.03em;margin:3px 0}
        .yr p{margin:0;font-size:10.5px;color:var(--con);line-height:1.5}
        .yr .sp{display:flex;gap:14px;margin-top:9px;border-top:1px solid var(--rule);padding-top:9px}
        .yr .sp>div{flex:1}
        .yr .v{font-size:14.5px;font-weight:800;margin-top:2px}
        .grn{color:var(--squid)}.red{color:#F15A22}
        .ft{padding:9px 13px 15px;font-size:9.5px;line-height:1.55;color:#7C8288;background:var(--ink);
            border-top:1px solid var(--rule)}
        .ft b{color:var(--con)}
      `}</style>

      <div className="hd">
        <h1>
          What drops cost
          <br />
          <b>even when nobody gets hurt</b>
        </h1>
      </div>

      <div className="stage">
        <div className="tabs">
          {Object.entries(SITES).map(([k, v]) => (
            <button
              key={k}
              className={"tab" + (k === siteKey ? " on" : "")}
              onClick={() => setSite(k)}
            >
              <b>{v.label}</b>
              <em>{v.access}</em>
            </button>
          ))}
        </div>
        <svg
          width="100%"
          viewBox={`0 0 320 ${VB}`}
          style={{ display: "block" }}
        >
          <Scene site={siteKey} py={py} GY={GY} />
          <g fill="#8C9195">
            <circle
              cx={siteKey === "exterior" ? 131 : 250}
              cy={py - 21}
              r="4"
            />
            <rect
              x={(siteKey === "exterior" ? 131 : 250) - 4}
              y={py - 16}
              width="8"
              height="11"
              rx="2"
            />
          </g>
          <text x="7" y={py - 3} className="mono" fill="#6B7278" fontSize="10">
            {height}′
          </text>
          <line
            x1="7"
            y1={py}
            x2="26"
            y2={py}
            stroke="#3A4046"
            strokeWidth="1"
          />
          <rect x="0" y={GY} width="320" height={VB - GY} fill="#141414" />
          <rect x="0" y={GY} width="320" height="2" fill="#F15A22" />
          <g
            className={"tool-g" + (fall ? "" : " rest")}
            style={{
              transform: fall
                ? `translateY(${GY - 12 - py}px) rotate(340deg)`
                : "none",
              transformOrigin: `${dropX}px ${py}px`,
              transitionDuration: reduced ? "80ms" : "850ms",
              opacity:
                phase === "result" && m.outcome === "Not recovered" ? 0.22 : 1,
            }}
          >
            <g transform={`translate(${dropX - 9}, ${py - 9})`}>
              <Glyph k={toolKey} s={18} />
            </g>
          </g>
        </svg>
      </div>

      {phase === "setup" ? (
        <>
          <div className="ctl">
            <div className="strip">
              {Object.entries(S.tools).map(([k, t]) => (
                <button
                  key={k}
                  className={"tl" + (k === toolKey ? " on" : "")}
                  onClick={() => setTool(k)}
                  title={t.n}
                >
                  <span className="g">
                    <Glyph
                      k={k}
                      s={19}
                      fill={k === toolKey ? "#F15A22" : "#6E7479"}
                    />
                  </span>
                  <span className="nm">
                    <b>{t.s}</b>
                    {t.cat && <em className="mono">{t.cat}</em>}
                    {t.tt && <em className="tt">TT available</em>}
                  </span>
                  <span className="wt mono">{t.lb} lb</span>
                  <span className="pr mono">{fmt(t.v)}</span>
                </button>
              ))}
            </div>

            <div className="sl">
              <div className="top">
                <label htmlFor="h">Working height</label>
                <output className="mono">{height} ft</output>
              </div>
              <input
                id="h"
                type="range"
                min={S.hMin}
                max={S.hMax}
                value={height}
                onChange={(e) => setHeight(+e.target.value)}
              />
            </div>
            <div className="sl">
              <div className="top">
                <label htmlFor="c">Crew at the work point</label>
                <output className="mono">{crew}</output>
              </div>
              <input
                id="c"
                type="range"
                min="1"
                max="5"
                value={crew}
                onChange={(e) => setCrew(+e.target.value)}
              />
            </div>
            <div className="sl">
              <div className="top">
                <label htmlFor="w">Drops per month, this crew</label>
                <output className="mono">{perMonth}</output>
              </div>
              <input
                id="w"
                type="range"
                min="0.25"
                max="4"
                step="0.25"
                value={perMonth}
                onChange={(e) => setMonth(+e.target.value)}
              />
            </div>
            <div className="tgw">
              {S.rentable && (
                <label className="tg">
                  <input
                    type="checkbox"
                    checked={rented}
                    onChange={(e) => setRented(e.target.checked)}
                  />
                  {S.access} is rented
                </label>
              )}
              <label className="tg">
                <input
                  type="checkbox"
                  checked={huddleOn}
                  onChange={(e) => setHuddle(e.target.checked)}
                />
                Foreman stops the crew
              </label>
            </div>
          </div>
          <button className="go" onClick={drop}>
            Drop it
          </button>
        </>
      ) : (
        <>
          <div className="res">
            <div className="top">
              <div>
                <div className="eb">This drop</div>
                <div className="big mono">{fmt(m.thisDrop)}</div>
                <div
                  className="mono"
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#F15A22",
                    marginTop: -2,
                  }}
                >
                  {m.dropMin.toFixed(0)} min gone
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="eb">
                  {m.T.n}
                  {m.T.cat ? ` · ${m.T.cat}` : ""}
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 11, color: "#9A9EA2", marginTop: 2 }}
                >
                  {m.T.lb} lb · {fmt(m.T.v)}
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 12,
                    marginTop: 3,
                    color:
                      m.outcome === "Tool survived" ? "#8C9195" : "#F15A22",
                  }}
                >
                  {m.outcome}
                </div>
              </div>
            </div>
            {m.lines.map((l, i) => (
              <div
                className={"li" + (l.flag ? " f" : "")}
                key={i}
                style={{ animationDelay: `${i * 85}ms` }}
              >
                <div>
                  <s>{l.k}</s>
                  <em className="mono">{l.note}</em>
                </div>
                <div className="a mono">{fmt(l.v)}</div>
              </div>
            ))}
          </div>

          {/* Cheapest adequate fix */}
          <div className="fix">
            <div className="hdr">
              <h2>What stops it</h2>
              <p>
                Rated at or above {m.T.lb} lb. Nothing heavier than the job
                needs.
              </p>
            </div>
            {m.T.tt && (
              <div className="pl" style={{ background: "#F6F8E8" }}>
                <div>
                  <span className="sku" style={{ color: "#7D8A16" }}>
                    KLEIN {m.T.tt.cat}
                  </span>
                  <s>Same wrench, factory tether hole</s>
                  <em>
                    No attachment needed · +{fmt2(m.T.tt.v - m.T.v)} over the{" "}
                    {m.T.cat}
                  </em>
                </div>
                <div className="a mono">{fmt2(m.T.tt.v)}</div>
              </div>
            )}
            {m.att ? (
              <div className="pl">
                <div>
                  <span className="sku">{m.att.sku}</span>
                  <s>{m.att.n}</s>
                  <em>
                    {m.why} · rated {m.att.cap} lb
                  </em>
                  {m.att.note && (
                    <em style={{ color: "#B8722F" }}>{m.att.note}</em>
                  )}
                </div>
                <div className="a mono">{fmt2(m.att.ea)}</div>
              </div>
            ) : null}
            {m.underRated && (
              <div className="pl" style={{ background: "#FFF0EA" }}>
                <div>
                  <span className="sku">NOT RATED</span>
                  <s>Nothing in the line covers {m.T.lb} lb here</s>
                  <em>
                    Hoist it up in a bucket, or anchor it to the structure and
                    leave it there
                  </em>
                </div>
                <div className="a mono">—</div>
              </div>
            )}
            {!m.att && (
              <div className="pl">
                <div>
                  <span className="sku" style={{ color: "#7D8A16" }}>
                    NONE NEEDED
                  </span>
                  <s>No attachment to buy</s>
                  <em>{m.why}</em>
                </div>
                <div className="a mono">—</div>
              </div>
            )}
            <div className="pl">
              <div>
                <span className="sku">{m.lan.sku}</span>
                <s>{m.lan.n}</s>
                <em>Tether · rated {m.lan.cap} lb</em>
              </div>
              <div className="a mono">{fmt2(m.lan.ea)}</div>
            </div>
            <div className="pl">
              <div>
                <span className="sku">{m.anc.sku}</span>
                <s>{m.anc.n}</s>
                <em>
                  {m.anc.structural
                    ? "Anchors to structure — too heavy to wear"
                    : "Worn anchor · one per worker"}{" "}
                  · rated {m.anc.cap} lb
                </em>
              </div>
              <div className="a mono">{fmt2(m.anc.ea)}</div>
            </div>
            <div className="tot">
              <span>One tool rigged</span>
              <span className="mono">
                {fmt2((m.att ? m.att.ea : 0) + m.lan.ea)}
              </span>
            </div>
            <div className="warn">
              <b>After a catch: {m.band.toLowerCase()}.</b> Budgeting{" "}
              {fmt2(m.burnAvg)} per prevented drop in replaced tethers.
              <label className="tg" style={{ marginTop: 7, fontSize: 10.5 }}>
                <input
                  type="checkbox"
                  checked={strict}
                  onChange={(e) => setStrict(e.target.checked)}
                />
                Retire the tether after every catch
              </label>
            </div>
          </div>

          <div className="yr">
            <div className="eb">
              {perMonth}/month · {S.trade} tool mix
            </div>
            <div className="n mono">
              {fmt(m.annual)}
              <span style={{ fontSize: 12, fontWeight: 600, color: "#8C9195" }}>
                {" "}
                / year in drops
              </span>
            </div>
            <div
              className="mono"
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: "#F15A22",
                margin: "0 0 5px",
              }}
            >
              {m.hrsYear.toFixed(1)} hours gone
            </div>
            <p>
              {Math.round(m.drops)} drops averaging {fmt(m.per)} and{" "}
              {m.minAvg.toFixed(0)} minutes each. Nobody hurt in any of them.
            </p>
            <div className="sp">
              <div>
                <div className="eb">Kit, {crew} up</div>
                <div className="v mono">{fmt(m.kit)}</div>
              </div>
              <div>
                <div className="eb">Tethers used</div>
                <div className="v mono">{fmt(m.consumed)}</div>
              </div>
              <div>
                <div className="eb">Year 1</div>
                <div className={"v mono " + (m.net1 > 0 ? "grn" : "red")}>
                  {m.net1 > 0 ? "+" : ""}
                  {fmt(m.net1)}
                </div>
              </div>
              <div>
                <div className="eb">Through yr 2</div>
                <div className={"v mono " + (m.cum2 > 0 ? "grn" : "red")}>
                  {m.cum2 > 0 ? "+" : ""}
                  {fmt(m.cum2)}
                </div>
              </div>
            </div>
            {m.net1 < 0 && (
              <p style={{ marginTop: 9 }}>
                Year one doesn't clear the kit at this frequency. It turns over
                in year two.
              </p>
            )}
          </div>

          <button className="go" onClick={drop}>
            Drop it again
          </button>
          <button className="go dark" onClick={reset}>
            Change the job
          </button>
        </>
      )}

      <div className="ft">
        <b>Basis.</b> Wages BLS May 2025 OEWS (rel. 15 May 2026), burdened 42%.
        Lift rates 2026 national averages. Heights follow real machine limits.
        Squids capacities from Ergodyne product data; prices marked <b>V</b>{" "}
        verified from Ergodyne listings, the rest catalog estimates pending
        confirmation. Ergodyne's inspection criteria retire any product that has
        arrested a drop; by default this prices replacement scaled to how close
        the tool came to the tether's rating, which is what crews actually do.
        Tick the box to price the written rule instead. Tool prices, retrieval
        times, break rates and tool mix are estimates.{" "}
        <b>Injury cost is deliberately excluded</b> — this is what remains after
        the good outcome.
      </div>
    </div>
  );
}
