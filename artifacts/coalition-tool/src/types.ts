export interface Party {
  id: string;
  name: string;
  abbreviation: string;
  color: string;
  textColor: string;
  percentage: number;
  economicAxis?: number;
  socialAxis?: number;
  foreignAxis?: number;
}

export type Region = "north" | "west" | "central" | "south";

export interface Constituency {
  id: string;
  name: string;
  region: Region;
  assignedPartyId: string | null;
}

export type CompatibilityRatings = Record<string, Record<string, number>>;

export interface AppState {
  parties: Party[];
  constituencies: Constituency[];
  leftBlocIds: string[];
  rightBlocIds: string[];
  toolTitle: string;
  compatibilityRatings: CompatibilityRatings;
}

export const LIST_SEATS = 48;
export const CONSTITUENCY_SEATS = 51;
export const TOTAL_SEATS = 99;
export const MAJORITY = 50;
export const CURRENT_GLOVELI_PARTY_ID = "alexsandr_gloveli_party";

/**
 * Mixed-Member Proportional allocation:
 * Each party's list seats compensate for constituency seats already won,
 * so their total approaches their proportional vote share.
 *
 * Steps:
 *  1. Calculate each party's entitlement = (pct / sumPct) * TOTAL_SEATS
 *  2. listQuota = max(0, entitlement − constituency seats)  (0 if party has overhang)
 *  3. Scale all listQuotas to sum to exactly LIST_SEATS
 *  4. Apply Largest Remainder Method for integer allocation
 */
export function allocateListSeats(
  parties: Party[],
  constituencySeatsMap: Map<string, number> = new Map(),
): Map<string, number> {
  const THRESHOLD = 1.0;
  const result = new Map<string, number>(parties.map(p => [p.id, 0]));
  const qualifying = parties.filter(p => p.percentage >= THRESHOLD);
  const sumPct = qualifying.reduce((s, p) => s + p.percentage, 0);
  if (!qualifying.length || !sumPct) return result;

  const raw = qualifying.map(p => ({
    id: p.id,
    listQuota: Math.max(
      0,
      (p.percentage / sumPct) * TOTAL_SEATS - (constituencySeatsMap.get(p.id) ?? 0),
    ),
  }));

  const totalQuota = raw.reduce((s, e) => s + e.listQuota, 0);
  if (totalQuota === 0) return result;

  const scale = LIST_SEATS / totalQuota;
  const entries = raw.map(e => {
    const exact = e.listQuota * scale;
    const floor = Math.floor(exact);
    return { id: e.id, floor, remainder: exact - floor };
  });

  const remaining = LIST_SEATS - entries.reduce((s, e) => s + e.floor, 0);
  entries.sort((a, b) => b.remainder - a.remainder);
  entries.forEach((e, i) => { if (i < remaining) e.floor += 1; });
  entries.forEach(e => result.set(e.id, e.floor));
  return result;
}

export function countConstituencySeats(constituencies: Constituency[]): Map<string, number> {
  const result = new Map<string, number>();
  for (const c of constituencies) {
    if (c.assignedPartyId) {
      result.set(c.assignedPartyId, (result.get(c.assignedPartyId) ?? 0) + 1);
    }
  }
  return result;
}

export const DEFAULT_COMPATIBILITY_RATINGS: CompatibilityRatings = {
  lu:   { kd: 5, dlpk: 1, ipa: 3, s: 5, kpp: 3, pddp: 5, teel: 5 },
  kd:   { lu: 3, dlpk: 5, ipa: 4, s: 2, kpp: 1, pddp: 5, teel: 2 },
  dlpk: { lu: 2, kd: 5, ipa: 3, s: 3, kpp: 1, pddp: 5, teel: 3 },
  ipa:  { lu: 2, kd: 4, dlpk: 3, s: 5, kpp: 2, pddp: 5, teel: 3 },
  s:    { lu: 5, kd: 3, dlpk: 3, ipa: 4, kpp: 3, pddp: 2, teel: 4 },
  kpp:  { lu: 4, kd: 1, dlpk: 1, ipa: 4, s: 5, pddp: 1, teel: 5 },
  pddp: { lu: 3, kd: 5, dlpk: 3, ipa: 5, s: 2, kpp: 1, teel: 3 },
  teel: { lu: 5, kd: 2, dlpk: 1, ipa: 2, s: 5, kpp: 5, pddp: 5 },
};

export const DEFAULT_PARTIES: Party[] = [
  { id: "lu",   name: "Ertobrán! Is Pásiamin",                    abbreviation: "Pásiamin", color: "#FAA813", textColor: "#ffffff", percentage: 19.8, economicAxis:  2, socialAxis: -5, foreignAxis:  5 },
  { id: "kd",   name: "Dimokrámin Xoriva",                       abbreviation: "DX",       color: "#DD1F19", textColor: "#ffffff", percentage: 16.1, economicAxis: -3, socialAxis: -5, foreignAxis:  3 },
  { id: "dlpk", name: "Párti Dimokráva Corva Xoriva",             abbreviation: "PDCX",     color: "#8C0000", textColor: "#ffffff", percentage: 14.9, economicAxis: -5, socialAxis:  2, foreignAxis: -4 },
  { id: "ipa",  name: "Jupi Perdinva Tadamukva",                   abbreviation: "Jupeta",   color: "#008240", textColor: "#ffffff", percentage: 14.5, economicAxis:  2, socialAxis:  3, foreignAxis: -5 },
  { id: "s",    name: "Ertobia-Is Dimokrámin Rilijava",            abbreviation: "Ertobia",  color: "#0045AD", textColor: "#ffffff", percentage: 12.8, economicAxis:  0, socialAxis:  0, foreignAxis:  1 },
  { id: "kpp",  name: "Xori Párti Pinva",                          abbreviation: "XPP",      color: "#FF6200", textColor: "#ffffff", percentage: 12.5, economicAxis:  4, socialAxis:  5, foreignAxis:  1 },
  { id: "pddp", name: "Pinis Párti Dovli Dimokráva",              abbreviation: "PPDD",     color: "#5AAF36", textColor: "#ffffff", percentage:  9.4, economicAxis: -1, socialAxis:  0, foreignAxis: -1 },
  { id: "teel", name: "Tekno-Ekolomin/Jupi Elbrusva",              abbreviation: "Tekolo",   color: "#1CABB0", textColor: "#ffffff", percentage:  0.0, economicAxis:  3, socialAxis:  3, foreignAxis:  5 },
];

export const DEFAULT_CONSTITUENCIES: Constituency[] = [
  // North (9)
  { id: "hengesh",       name: "Hengesh",       region: "north", assignedPartyId: "pddp" },
  { id: "nidoresh",      name: "Nidoresh",       region: "north", assignedPartyId: "pddp" },
  { id: "nidora",        name: "Nidora",         region: "north", assignedPartyId: "kd"   },
  { id: "nimbesh",       name: "Nimbesh",        region: "north", assignedPartyId: "pddp" },
  { id: "daugesh",       name: "Daugesh",        region: "north", assignedPartyId: "pddp" },
  { id: "bevesh",        name: "Bevesh",         region: "north", assignedPartyId: "pddp" },
  { id: "plushan",       name: "Plushan",        region: "north", assignedPartyId: "pddp" },
  { id: "south-chrollo", name: "South Chrollo",  region: "north", assignedPartyId: "pddp" },
  { id: "chrollo",       name: "Chrollo",        region: "north", assignedPartyId: "pddp" },
  // West (15)
  { id: "arazia",        name: "Arazia",         region: "west", assignedPartyId: "dlpk" },
  { id: "owioh",         name: "Owioh",           region: "west", assignedPartyId: "kpp"  },
  { id: "maturin",       name: "Maturin",         region: "west", assignedPartyId: "kpp"  },
  { id: "avgolka-west",  name: "Avgolka West",    region: "west", assignedPartyId: "kd"   },
  { id: "avgolka-east",  name: "Avgolka East",    region: "west", assignedPartyId: "kd"   },
  { id: "avgolka-south", name: "Avgolka South",   region: "west", assignedPartyId: "lu"   },
  { id: "ortuvum",       name: "Ortuvum",         region: "west", assignedPartyId: "s"    },
  { id: "beraid",        name: "Beraid",          region: "west", assignedPartyId: "lu"   },
  { id: "kafellah-north",name: "Kafellah North",  region: "west", assignedPartyId: "kd"   },
  { id: "kafellah-east", name: "Kafellah East",   region: "west", assignedPartyId: "kd"   },
  { id: "kafellah-south",name: "Kafellah South",  region: "west", assignedPartyId: "kd"   },
  { id: "tambo",         name: "Tambo",           region: "west", assignedPartyId: "lu"   },
  { id: "zond",          name: "Zond",            region: "west", assignedPartyId: "lu"   },
  { id: "travost",       name: "Travost",         region: "west", assignedPartyId: "kpp"  },
  { id: "rendile",       name: "Rendile",         region: "west", assignedPartyId: "ipa"  },
  // Central (11)
  { id: "metear",        name: "Metear",          region: "central", assignedPartyId: "ipa"  },
  { id: "haaktu",        name: "Haaktu",          region: "central", assignedPartyId: "lu"   },
  { id: "tizar",         name: "Tizar",           region: "central", assignedPartyId: "s"    },
  { id: "gebron",        name: "Gebron",          region: "central", assignedPartyId: "ipa"  },
  { id: "botch",         name: "Botch",           region: "central", assignedPartyId: "kd"   },
  { id: "botch-valley",  name: "Botch Valley",    region: "central", assignedPartyId: "lu"   },
  { id: "laberg",        name: "Laberg",          region: "central", assignedPartyId: "lu"   },
  { id: "lorimer-val",   name: "Lorimer Valley",  region: "central", assignedPartyId: "lu"   },
  { id: "lorimer",       name: "Lorimer",         region: "central", assignedPartyId: "kd"   },
  { id: "pellar-east",   name: "Pellar East",     region: "central", assignedPartyId: "ipa"  },
  { id: "pellar-west",   name: "Pellar West",     region: "central", assignedPartyId: "ipa"  },
  // South (16)
  { id: "lubur",         name: "Lubur",           region: "south", assignedPartyId: "ipa"  },
  { id: "arevkey",       name: "Arevkey",         region: "south", assignedPartyId: "kpp"  },
  { id: "kau",           name: "Kau",             region: "south", assignedPartyId: "ipa"  },
  { id: "roms",          name: "Roms",            region: "south", assignedPartyId: "kpp"  },
  { id: "urser",         name: "Urser",           region: "south", assignedPartyId: "ipa"  },
  { id: "rayaz",         name: "Rayaz",           region: "south", assignedPartyId: "lu"   },
  { id: "ofa",           name: "Ofa",             region: "south", assignedPartyId: "ipa"  },
  { id: "egreri",        name: "Egreri",          region: "south", assignedPartyId: "ipa"  },
  { id: "welton",        name: "Welton",          region: "south", assignedPartyId: "ipa"  },
  { id: "zymm",          name: "Zymm",            region: "south", assignedPartyId: "pddp" },
  { id: "fedril",        name: "Fedril",          region: "south", assignedPartyId: "pddp" },
  { id: "tashauz",       name: "Tashauz",         region: "south", assignedPartyId: "ipa"  },
  { id: "daisyn-west",   name: "Daisyn West",     region: "south", assignedPartyId: "kd"   },
  { id: "daisyn-east",   name: "Daisyn East",     region: "south", assignedPartyId: "kd"   },
  { id: "daisyn-city",   name: "Daisyn City",     region: "south", assignedPartyId: "kd"   },
  { id: "apendol",       name: "Apendol",         region: "south", assignedPartyId: "kd"   },
];

export const DEFAULT_STATE: AppState = {
  parties: DEFAULT_PARTIES,
  constituencies: DEFAULT_CONSTITUENCIES,
  leftBlocIds: ["kd", "dlpk", "ipa", "pddp"],
  rightBlocIds: ["lu", "s", "kpp"],
  toolTitle: "Khorian National Assembly",
  compatibilityRatings: DEFAULT_COMPATIBILITY_RATINGS,
};

const CURRENT_GLOVELI_INCOMING_RATINGS: Record<string, number> = {
  lu: 5,
  kd: 1,
  dlpk: 1,
  ipa: 1,
  s: 1,
  kpp: 4,
  pddp: 1,
  teel: 2,
};
const CURRENT_COMPATIBILITY_RATINGS: CompatibilityRatings = Object.fromEntries(
  Object.entries(DEFAULT_COMPATIBILITY_RATINGS).map(([partyId, ratings]) => [
    partyId,
    { ...ratings, [CURRENT_GLOVELI_PARTY_ID]: CURRENT_GLOVELI_INCOMING_RATINGS[partyId] },
  ]),
);
CURRENT_COMPATIBILITY_RATINGS[CURRENT_GLOVELI_PARTY_ID] = {
  lu: 5,
  kd: 3,
  dlpk: 1,
  ipa: 1,
  s: 2,
  kpp: 2,
  pddp: 2,
  teel: 2,
};

export const DEFAULT_STATE_CURRENT: AppState = {
  ...DEFAULT_STATE,
  parties: [
    ...DEFAULT_PARTIES.map(party => ({
      ...party,
      percentage:
        party.id === "lu" ? 18.8
          : party.id === "kd" ? 15.6
          : party.id === "dlpk" ? 16.4
          : party.percentage,
    })),
    {
      id: CURRENT_GLOVELI_PARTY_ID,
      name: "Álexsándur Gloveli",
      abbreviation: "Álexsándur Gloveli",
      color: "#626a73",
      textColor: "#ffffff",
      percentage: 0,
      economicAxis: 5,
      socialAxis: -5,
      foreignAxis: 5,
    },
  ],
  constituencies: DEFAULT_CONSTITUENCIES.map(constituency => {
    if (constituency.id === "daisyn-city") return { ...constituency, assignedPartyId: "dlpk" };
    if (constituency.id === "rayaz") return { ...constituency, assignedPartyId: CURRENT_GLOVELI_PARTY_ID };
    return { ...constituency };
  }),
  leftBlocIds: [...DEFAULT_STATE.leftBlocIds],
  rightBlocIds: [...DEFAULT_STATE.rightBlocIds, CURRENT_GLOVELI_PARTY_ID],
  compatibilityRatings: CURRENT_COMPATIBILITY_RATINGS,
};

const NOV1991_PARTIES: Party[] = [
  { id: "dlpk", name: "Democratic Labour Party of Khory",  abbreviation: "DLPK", color: "#8C0000", textColor: "#ffffff", percentage: 14.14, economicAxis: -5, socialAxis:  2, foreignAxis: -4 },
  { id: "kd",   name: "Khorian Democrats",                  abbreviation: "KD",   color: "#DD1F19", textColor: "#ffffff", percentage: 17.18, economicAxis: -3, socialAxis: -5, foreignAxis:  3 },
  { id: "kpp",  name: "Khory People's Party",               abbreviation: "KPP",  color: "#FF6200", textColor: "#ffffff", percentage: 18.18, economicAxis:  4, socialAxis:  5, foreignAxis:  1 },
  { id: "ipa",  name: "Independent Peasants Association",   abbreviation: "IPA",  color: "#008240", textColor: "#ffffff", percentage: 15.15, economicAxis:  2, socialAxis:  3, foreignAxis: -5 },
  { id: "pddp", name: "People's Democratic Dovli Party",    abbreviation: "PDDP", color: "#5AAF36", textColor: "#ffffff", percentage: 10.10, economicAxis: -1, socialAxis:  0, foreignAxis: -1 },
  { id: "lb",   name: "Liberal Bloc",                       abbreviation: "LB",   color: "#FF9100", textColor: "#ffffff", percentage:  8.08, economicAxis:  5, socialAxis:  0, foreignAxis:  4 },
  { id: "lrf",  name: "Unite! Liberal Reform",              abbreviation: "LRF",  color: "#19A1F7", textColor: "#ffffff", percentage:  8.08, economicAxis:  1, socialAxis: -5, foreignAxis:  5 },
  { id: "nm",   name: "National Movement",                  abbreviation: "NM",   color: "#4D1D00", textColor: "#ffffff", percentage:  5.05, economicAxis: -4, socialAxis:  5, foreignAxis: -5 },
  { id: "s",    name: "Solidarity - Religious Democrats", abbreviation: "S",    color: "#0045AD", textColor: "#ffffff", percentage:  4.04, economicAxis:  0, socialAxis:  0, foreignAxis:  1 },
];

const NOV1991_COMPATIBILITY_RATINGS: CompatibilityRatings = {
  kpp:  { kd: 2, ipa: 5, dlpk: 1, pddp: 1, lb: 4, lrf: 2, nm: 4, s: 5 },
  kd:   { kpp: 1, ipa: 4, dlpk: 4, pddp: 5, lb: 3, lrf: 4, nm: 1, s: 3 },
  ipa:  { kpp: 2, kd: 4, dlpk: 2, pddp: 5, lb: 3, lrf: 3, nm: 1, s: 5 },
  dlpk: { kpp: 1, kd: 5, pddp: 4, ipa: 4, lb: 1, lrf: 1, nm: 1, s: 1 },
  pddp: { kpp: 1, kd: 5, ipa: 5, dlpk: 3, lb: 3, lrf: 5, nm: 1, s: 3 },
  lb:   { kpp: 3, kd: 3, ipa: 4, dlpk: 1, pddp: 4, lrf: 5, nm: 1, s: 5 },
  lrf:  { kpp: 1, kd: 5, ipa: 3, dlpk: 1, pddp: 5, lb: 5, nm: 1, s: 4 },
  nm:   { kpp: 5, kd: 1, ipa: 3, dlpk: 2, pddp: 1, lb: 2, lrf: 1, s: 2 },
  s:    { kpp: 4, kd: 2, ipa: 5, dlpk: 1, pddp: 5, lb: 2, lrf: 4, nm: 1 },
};

const NOV1991_CONSTITUENCIES: Constituency[] = [
  // North (9)
  { id: "hengesh",       name: "Hengesh",       region: "north",   assignedPartyId: "pddp" },
  { id: "nidoresh",      name: "Nidoresh",      region: "north",   assignedPartyId: "pddp" },
  { id: "nidora",        name: "Nidora",         region: "north",   assignedPartyId: "pddp" },
  { id: "nimbesh",       name: "Nimbesh",        region: "north",   assignedPartyId: "pddp" },
  { id: "daugesh",       name: "Daugesh",        region: "north",   assignedPartyId: "pddp" },
  { id: "bevesh",        name: "Bevesh",         region: "north",   assignedPartyId: "pddp" },
  { id: "plushan",       name: "Plushan",        region: "north",   assignedPartyId: "pddp" },
  { id: "south-chrollo", name: "South Chrollo",  region: "north",   assignedPartyId: "pddp" },
  { id: "chrollo",       name: "Chrollo",        region: "north",   assignedPartyId: "pddp" },
  // West (15)
  { id: "arazia",        name: "Arazia",         region: "west",    assignedPartyId: "dlpk" },
  { id: "owioh",         name: "Owioh",           region: "west",    assignedPartyId: "kpp"  },
  { id: "maturin",       name: "Maturin",         region: "west",    assignedPartyId: "kpp"  },
  { id: "avgolka-west",  name: "Avgolka West",    region: "west",    assignedPartyId: "kd"   },
  { id: "avgolka-east",  name: "Avgolka East",    region: "west",    assignedPartyId: "kd"   },
  { id: "avgolka-south", name: "Avgolka South",   region: "west",    assignedPartyId: "kd"   },
  { id: "ortuvum",       name: "Ortuvum",         region: "west",    assignedPartyId: "ipa"  },
  { id: "beraid",        name: "Beraid",          region: "west",    assignedPartyId: "kd"   },
  { id: "kafellah-north",name: "Kafellah North",  region: "west",    assignedPartyId: "kd"   },
  { id: "kafellah-east", name: "Kafellah East",   region: "west",    assignedPartyId: "kd"   },
  { id: "kafellah-south",name: "Kafellah South",  region: "west",    assignedPartyId: "kd"   },
  { id: "tambo",         name: "Tambo",           region: "west",    assignedPartyId: "kd"   },
  { id: "zond",          name: "Zond",            region: "west",    assignedPartyId: "kpp"  },
  { id: "travost",       name: "Travost",         region: "west",    assignedPartyId: "kpp"  },
  { id: "rendile",       name: "Rendile",         region: "west",    assignedPartyId: "kpp"  },
  // Central (11)
  { id: "metear",        name: "Metear",          region: "central", assignedPartyId: "kpp"  },
  { id: "haaktu",        name: "Haaktu",          region: "central", assignedPartyId: "kpp"  },
  { id: "tizar",         name: "Tizar",           region: "central", assignedPartyId: "kpp"  },
  { id: "gebron",        name: "Gebron",          region: "central", assignedPartyId: "kpp"  },
  { id: "botch",         name: "Botch",           region: "central", assignedPartyId: "kd"   },
  { id: "botch-valley",  name: "Botch Valley",    region: "central", assignedPartyId: "kd"   },
  { id: "laberg",        name: "Laberg",          region: "central", assignedPartyId: "kd"   },
  { id: "lorimer-val",   name: "Lorimer Valley",  region: "central", assignedPartyId: "dlpk" },
  { id: "lorimer",       name: "Lorimer",         region: "central", assignedPartyId: "kd"   },
  { id: "pellar-east",   name: "Pellar East",     region: "central", assignedPartyId: "kpp"  },
  { id: "pellar-west",   name: "Pellar West",     region: "central", assignedPartyId: "kpp"  },
  // South (16)
  { id: "lubur",         name: "Lubur",           region: "south",   assignedPartyId: "dlpk" },
  { id: "arevkey",       name: "Arevkey",         region: "south",   assignedPartyId: "ipa"  },
  { id: "kau",           name: "Kau",             region: "south",   assignedPartyId: "kpp"  },
  { id: "roms",          name: "Roms",            region: "south",   assignedPartyId: "kpp"  },
  { id: "welton",        name: "Welton",          region: "south",   assignedPartyId: "kpp"  },
  { id: "urser",         name: "Urser",           region: "south",   assignedPartyId: "kpp"  },
  { id: "rayaz",         name: "Rayaz",           region: "south",   assignedPartyId: "kpp"  },
  { id: "ofa",           name: "Ofa",             region: "south",   assignedPartyId: "kpp"  },
  { id: "egreri",        name: "Egreri",          region: "south",   assignedPartyId: "kpp"  },
  { id: "zymm",          name: "Zymm",            region: "south",   assignedPartyId: "ipa"  },
  { id: "fedril",        name: "Fedril",          region: "south",   assignedPartyId: "pddp" },
  { id: "tashauz",       name: "Tashauz",         region: "south",   assignedPartyId: "ipa"  },
  { id: "daisyn-west",   name: "Daisyn West",     region: "south",   assignedPartyId: "kd"   },
  { id: "daisyn-east",   name: "Daisyn East",     region: "south",   assignedPartyId: "kd"   },
  { id: "daisyn-city",   name: "Daisyn City",     region: "south",   assignedPartyId: "kd"   },
  { id: "apendol",       name: "Apendol",         region: "south",   assignedPartyId: "kd"   },
];

export const DEFAULT_STATE_NOV1991: AppState = {
  parties: NOV1991_PARTIES,
  constituencies: NOV1991_CONSTITUENCIES,
  leftBlocIds: ["kd", "dlpk", "ipa", "pddp"],
  rightBlocIds: ["kpp", "lb", "lrf", "nm", "s"],
  toolTitle: "Khorian National Assembly",
  compatibilityRatings: NOV1991_COMPATIBILITY_RATINGS,
};

export function getScoreLabel(score: number): string {
  if (score < 2.0) return "Impossible Arrangement";
  if (score < 2.5) return "Very Unlikely Arrangement";
  if (score < 3.0) return "Unlikely Alternative";
  if (score < 3.5) return "Possible Alternative";
  if (score < 4.0) return "Likely Alternative";
  if (score < 4.5) return "Main Alternative";
  return "Match Made in Heaven";
}

export interface CoalitionScoreResult {
  score: number;
  label: string;
  minorPenaltyPct: number;
  overPenaltyPct: number;
  vetoPairs: number;
  basePairs: { a: string; b: string; avg: number; hasVeto: boolean }[];
}

export function computeCoalitionScore(
  leftBlocIds: string[],
  ratings: CompatibilityRatings | undefined,
  leftBlocPct: number,
  leftBlocSeats: number,
  parties?: Party[],
): CoalitionScoreResult {
  const r = ratings ?? {};
  const partyMap = new Map((parties ?? []).map(p => [p.id, p]));
  const hasAxisData = (parties ?? []).some(p => p.economicAxis !== undefined);

  const pairs: { a: string; b: string; avg: number; hasVeto: boolean }[] = [];

  for (let i = 0; i < leftBlocIds.length; i++) {
    for (let j = i + 1; j < leftBlocIds.length; j++) {
      const a = leftBlocIds[i];
      const b = leftBlocIds[j];
      const ab = r[a]?.[b] ?? 3;
      const ba = r[b]?.[a] ?? 3;
      const hasVeto = ab === 1 || ba === 1;
      const manualAvg = (ab + ba) / 2;

      let blendedAvg = manualAvg;
      if (hasAxisData) {
        const pa = partyMap.get(a);
        const pb = partyMap.get(b);
        if (pa && pb) {
          const econDiff  = Math.abs((pa.economicAxis ?? 0) - (pb.economicAxis ?? 0));
          const socialDiff = Math.abs((pa.socialAxis  ?? 0) - (pb.socialAxis  ?? 0));
          const foreignDiff = Math.abs((pa.foreignAxis ?? 0) - (pb.foreignAxis ?? 0));
          const econSim    = 5 - (econDiff   / 10) * 4;
          const socialSim  = 5 - (socialDiff  / 10) * 4;
          const foreignSim = 5 - (foreignDiff / 10) * 4;
          const axisAvg = (econSim + socialSim + foreignSim) / 3;
          blendedAvg = 0.5 * manualAvg + 0.5 * axisAvg;
        }
      }

      pairs.push({ a, b, avg: blendedAvg, hasVeto });
    }
  }

  const baseScore = pairs.length > 0
    ? pairs.reduce((s, p) => s + p.avg, 0) / pairs.length
    : 3;

  // Minority penalty: quadratic — applies to ≤50 seats (50 = Ohanyan PTSD territory)
  const minorPenaltySeats = Math.max(0, (MAJORITY + 1) - leftBlocSeats);
  const minorPenalty = minorPenaltySeats > 0
    ? 0.15 + 0.012 * minorPenaltySeats * minorPenaltySeats
    : 0;

  // Overmajority penalty: quadratic — trivial near 60%, severe when far above
  const overPenaltyPct = Math.max(0, leftBlocPct - 60);
  const overPenalty = 0.02 * overPenaltyPct * overPenaltyPct;

  // 1-rating veto: ×0.5 per pair where either direction is 1
  const vetoPairs = pairs.filter(p => p.hasVeto).length;

  let score = baseScore - minorPenalty - overPenalty;
  for (let i = 0; i < vetoPairs; i++) score *= 0.5;
  score = Math.max(0, Math.min(5, score));

  return { score, label: getScoreLabel(score), minorPenaltyPct: minorPenaltySeats, overPenaltyPct, vetoPairs, basePairs: pairs };
}
