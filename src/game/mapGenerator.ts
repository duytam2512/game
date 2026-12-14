import {
  CampaignSector,
  Difficulty,
  FactionId,
  FlexibleTerrainOption,
  MapTerrain,
  NodeBlueprint,
  NodeKind,
  Point2D,
  TerrainZone,
  TerrainZoneKind,
} from './types';

const WORLD_WIDTH = 1200;
const WORLD_HEIGHT = 680;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointToSegDistSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

function isNearRivers(x: number, y: number, terrain?: MapTerrain): boolean {
  if (!terrain?.rivers) return false;
  for (const river of terrain.rivers) {
    const safe = river.width * 0.5 + 48;
    const safeSq = safe * safe;
    for (let i = 0; i < river.points.length - 1; i++) {
      const a = river.points[i];
      const b = river.points[i + 1];
      if (pointToSegDistSq(x, y, a.x, a.y, b.x, b.y) < safeSq) return true;
    }
  }
  return false;
}

function pointInPolygon(px: number, py: number, pts: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isInsideAnyLandmass(x: number, y: number, terrain?: MapTerrain): boolean {
  if (!terrain?.landmasses || terrain.landmasses.length === 0) return true;
  for (const land of terrain.landmasses) {
    if (pointInPolygon(x, y, land.points)) return true;
  }
  return false;
}

export function getSectorSeed(sectorId: string): number {
  let h = 2166136261;
  for (let i = 0; i < sectorId.length; i++) {
    h ^= sectorId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1337;
}

export function generateTacticalTerrainZones(
  seed: number,
  nodes: NodeBlueprint[],
  terrain?: MapTerrain,
  density: 'normal' | 'dense' = 'normal'
): TerrainZone[] {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const zones: TerrainZone[] = [];
  const targetCount = density === 'dense' ? 6 : 4;
  const kinds: TerrainZoneKind[] =
    density === 'dense'
      ? ['highland', 'forest', 'marsh', 'forest', 'highland', 'marsh']
      : ['highland', 'forest', 'marsh', 'forest'];

  const starts = nodes.filter((n) => n.owner !== 'neutral');

  for (let kIdx = 0; kIdx < targetCount; kIdx++) {
    const kind = kinds[(kIdx + Math.floor(rng() * 2)) % kinds.length];
    let placed = false;
    for (let attempt = 0; attempt < 90 && !placed; attempt++) {
      const zx = 175 + rng() * (WORLD_WIDTH - 350);
      const zy = 135 + rng() * (WORLD_HEIGHT - 270);
      if (isNearRivers(zx, zy, terrain)) continue;
      if (!isInsideAnyLandmass(zx, zy, terrain)) continue;

      const rx =
        kind === 'highland'
          ? 86 + rng() * 34
          : kind === 'forest'
            ? 94 + rng() * 42
            : 80 + rng() * 32;
      const ry =
        kind === 'highland'
          ? 64 + rng() * 26
          : kind === 'forest'
            ? 68 + rng() * 32
            : 58 + rng() * 26;

      // Never bog down starting bases directly in marsh
      if (kind === 'marsh') {
        let hitsOwned = false;
        for (const s of starts) {
          if (Math.hypot(s.x - zx, s.y - zy) < rx + 62) {
            hitsOwned = true;
            break;
          }
        }
        if (hitsOwned) continue;
      }

      let overlaps = false;
      for (const ez of zones) {
        const minGap = (ez.rx + rx) * 0.62;
        if (Math.hypot(ez.x - zx, ez.y - zy) < minGap) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      zones.push({
        kind,
        x: Math.round(zx),
        y: Math.round(zy),
        rx: Math.round(rx),
        ry: Math.round(ry),
        angle: Number(((rng() - 0.5) * 1.4).toFixed(2)),
      });
      placed = true;
    }
  }

  return zones;
}

const ALL_KINDS: NodeKind[] = [
  'outpost',
  'citadel',
  'forge',
  'spire',
  'artillery',
  'bastion',
  'sanctuary',
  'arsenal',
  'laser',
  'mortar',
  'radar',
  'bunker',
];

const HEAVY_KINDS: NodeKind[] = ['citadel', 'bastion', 'bunker', 'mortar', 'artillery'];
const TECH_KINDS: NodeKind[] = ['laser', 'radar', 'sanctuary', 'arsenal', 'spire', 'forge'];

function buildSeededNodes(
  rng: () => number,
  factionsCount: 2 | 3 | 4,
  targetCount: number,
  symmetric: boolean,
  terrain?: MapTerrain,
  featuredPool?: NodeKind[]
): NodeBlueprint[] {
  const nodes: NodeBlueprint[] = [];
  const activeFactions: FactionId[] =
    factionsCount === 2
      ? ['player', 'crimson']
      : factionsCount === 3
        ? ['player', 'crimson', 'amber']
        : ['player', 'crimson', 'amber', 'emerald'];

  const startKinds: NodeKind[] = featuredPool ?? [
    'outpost',
    'sanctuary',
    'arsenal',
    'bastion',
    'laser',
    'radar',
    'citadel',
    'bunker',
  ];

  const pickKind = (heavyBias = false): NodeKind => {
    const pool = featuredPool ?? (heavyBias ? HEAVY_KINDS : ALL_KINDS);
    return pool[Math.floor(rng() * pool.length)];
  };

  const pushUnique = (bp: NodeBlueprint, minDist = 136): boolean => {
    const x = Math.max(92, Math.min(WORLD_WIDTH - 92, Math.round(bp.x)));
    const y = Math.max(84, Math.min(WORLD_HEIGHT - 84, Math.round(bp.y)));
    if (isNearRivers(x, y, terrain)) return false;
    if (!isInsideAnyLandmass(x, y, terrain)) return false;
    for (const ex of nodes) {
      const dx = ex.x - x;
      const dy = ex.y - y;
      if (dx * dx + dy * dy < minDist * minDist) return false;
    }
    nodes.push({ ...bp, x, y });
    return true;
  };

  const placeFactionAnchor = (
    owner: FactionId,
    idealX: number,
    idealY: number,
    units: number,
    kind: NodeKind
  ): boolean => {
    if (pushUnique({ x: idealX, y: idealY, owner, units, kind }, 122)) {
      return true;
    }
    const radii = [45, 85, 130, 180, 230];
    for (const r of radii) {
      for (let step = 0; step < 12; step++) {
        const ang = (step / 12) * Math.PI * 2;
        const tx = idealX + Math.cos(ang) * r;
        const ty = idealY + Math.sin(ang) * r;
        if (pushUnique({ x: tx, y: ty, owner, units, kind }, 122)) {
          return true;
        }
      }
    }
    return false;
  };

  // Faction anchors
  const startUnits = 28 + Math.floor(rng() * 14);
  const idealAnchors: { faction: FactionId; x: number; y: number }[] = [];

  if (factionsCount === 2) {
    const yOff = Math.round((rng() - 0.5) * 200);
    const sKind = startKinds[Math.floor(rng() * startKinds.length)];
    idealAnchors.push({ faction: 'player', x: 155, y: 340 + yOff });
    idealAnchors.push({ faction: 'crimson', x: 1045, y: 340 - yOff });
    placeFactionAnchor('player', 155, 340 + yOff, startUnits, sKind);
    placeFactionAnchor('crimson', 1045, 340 - yOff, startUnits, sKind);
  } else if (factionsCount === 3) {
    const flip = rng() > 0.5;
    const pts = flip
      ? [
          { x: 165, y: 155 },
          { x: 1035, y: 155 },
          { x: 600, y: 545 },
        ]
      : [
          { x: 165, y: 525 },
          { x: 1035, y: 525 },
          { x: 600, y: 135 },
        ];
    activeFactions.forEach((f, idx) => {
      const sk = startKinds[(idx + Math.floor(rng() * startKinds.length)) % startKinds.length];
      idealAnchors.push({ faction: f, x: pts[idx].x, y: pts[idx].y });
      placeFactionAnchor(f, pts[idx].x, pts[idx].y, startUnits, sk);
    });
  } else {
    const pts = [
      { x: 155, y: 145 },
      { x: 1045, y: 145 },
      { x: 155, y: 535 },
      { x: 1045, y: 535 },
    ];
    activeFactions.forEach((f, idx) => {
      const sk = startKinds[idx % startKinds.length];
      idealAnchors.push({ faction: f, x: pts[idx].x, y: pts[idx].y });
      placeFactionAnchor(f, pts[idx].x, pts[idx].y, startUnits, sk);
    });
  }

  // Optional center anchor
  if (!isNearRivers(600, 340, terrain) && isInsideAnyLandmass(600, 340, terrain)) {
    const centerKind = pickKind(true);
    pushUnique(
      {
        x: 600,
        y: 340,
        owner: 'neutral',
        units: 22 + Math.floor(rng() * 18),
        kind: centerKind,
        level: rng() > 0.55 ? 2 : 1,
      },
      115
    );
  }

  let attempts = 0;
  const hasLand = Boolean(terrain?.landmasses && terrain.landmasses.length > 0);
  const minSpacing = hasLand
    ? targetCount >= 16
      ? 128
      : 140
    : targetCount >= 16
      ? 142
      : targetCount >= 13
        ? 154
        : 166;

  while (nodes.length < targetCount && attempts < 1400) {
    attempts++;
    const x = 100 + rng() * (WORLD_WIDTH - 200);
    const y = 90 + rng() * (WORLD_HEIGHT - 180);
    const kind = pickKind(rng() < 0.35);
    const units =
      kind === 'citadel' || kind === 'bastion' || kind === 'bunker'
        ? 15 + Math.floor(rng() * 12)
        : kind === 'artillery' || kind === 'mortar' || kind === 'laser'
          ? 12 + Math.floor(rng() * 9)
          : 8 + Math.floor(rng() * 8);

    if (symmetric && nodes.length + 1 < targetCount) {
      const mx = WORLD_WIDTH - x;
      const my = factionsCount === 2 || factionsCount === 4 ? WORLD_HEIGHT - y : y;
      if (Math.hypot(mx - x, my - y) > minSpacing) {
        if (pushUnique({ x, y, owner: 'neutral', units, kind }, minSpacing)) {
          pushUnique({ x: mx, y: my, owner: 'neutral', units, kind }, minSpacing);
        }
        continue;
      }
    }
    pushUnique({ x, y, owner: 'neutral', units, kind }, minSpacing);
  }

  // Final guarantee: every active faction must own at least 1 base
  for (const anchor of idealAnchors) {
    if (nodes.some((n) => n.owner === anchor.faction)) continue;
    let bestNeutral: NodeBlueprint | null = null;
    let bestDist = Infinity;
    for (const n of nodes) {
      if (n.owner !== 'neutral') continue;
      const d = Math.hypot(n.x - anchor.x, n.y - anchor.y);
      if (d < bestDist) {
        bestDist = d;
        bestNeutral = n;
      }
    }
    if (bestNeutral) {
      bestNeutral.owner = anchor.faction;
      bestNeutral.units = startUnits;
      bestNeutral.level = 1;
    } else {
      nodes.push({
        x: Math.max(115, Math.min(WORLD_WIDTH - 115, anchor.x)),
        y: Math.max(105, Math.min(WORLD_HEIGHT - 105, anchor.y)),
        owner: anchor.faction,
        units: startUnits,
        kind: startKinds[0],
      });
    }
  }

  return nodes;
}

export function buildArchipelagoTerrain(
  rng: () => number,
  variant: number
): MapTerrain {
  const layout = Math.abs(variant) % 2;
  if (layout === 0) {
    // Twin grand continents separated by a winding central sea strait with 3 timber bridges
    const gapShift = Math.round((rng() - 0.5) * 60);
    return {
      theme: 'ocean',
      landmasses: [
        {
          fill: '#f2eee0',
          points: [
            { x: 55, y: 72 },
            { x: 515 + gapShift, y: 65 },
            { x: 552 + gapShift, y: 215 },
            { x: 495 + gapShift, y: 365 },
            { x: 548 + gapShift, y: 545 },
            { x: 485 + gapShift, y: 625 },
            { x: 75, y: 610 },
            { x: 45, y: 345 },
          ],
        },
        {
          fill: '#eee9d8',
          points: [
            { x: 675 + gapShift, y: 68 },
            { x: 1135, y: 78 },
            { x: 1158, y: 345 },
            { x: 1125, y: 612 },
            { x: 660 + gapShift, y: 622 },
            { x: 625 + gapShift, y: 455 },
            { x: 685 + gapShift, y: 295 },
            { x: 632 + gapShift, y: 155 },
          ],
        },
      ],
      bridges: [
        { x1: 492 + gapShift, y1: 165, x2: 675 + gapShift, y2: 165, width: 34 },
        { x1: 472 + gapShift, y1: 340, x2: 702 + gapShift, y2: 340, width: 36 },
        { x1: 498 + gapShift, y1: 525, x2: 672 + gapShift, y2: 525, width: 34 },
      ],
    };
  }

  // Tri-island strategic archipelago (West, East, and Central Crown Island)
  const tilt = Math.round((rng() - 0.5) * 34);
  return {
    theme: 'ocean',
    landmasses: [
      {
        fill: '#f3efe2',
        points: [
          { x: 52, y: 80 },
          { x: 410, y: 75 },
          { x: 445, y: 260 },
          { x: 395, y: 595 },
          { x: 72, y: 605 },
          { x: 45, y: 340 },
        ],
      },
      {
        fill: '#efeadd',
        points: [
          { x: 445, y: 120 + tilt },
          { x: 755, y: 120 - tilt },
          { x: 790, y: 340 },
          { x: 745, y: 560 + tilt },
          { x: 455, y: 560 - tilt },
          { x: 415, y: 340 },
        ],
      },
      {
        fill: '#f3efe2',
        points: [
          { x: 795, y: 75 },
          { x: 1142, y: 84 },
          { x: 1158, y: 350 },
          { x: 1130, y: 605 },
          { x: 805, y: 595 },
          { x: 762, y: 340 },
        ],
      },
    ],
    bridges: [
      { x1: 375, y1: 235, x2: 475, y2: 235, width: 34 },
      { x1: 375, y1: 455, x2: 475, y2: 455, width: 34 },
      { x1: 725, y1: 235, x2: 825, y2: 235, width: 34 },
      { x1: 725, y1: 455, x2: 825, y2: 455, width: 34 },
    ],
  };
}

export function buildSeededRiverTerrain(rng: () => number, variant: number): MapTerrain {
  const mode = Math.abs(variant) % 5;
  if (mode === 0) {
    // S-curve central river with 3 bridges
    const b1 = (rng() - 0.5) * 140;
    const b2 = (rng() - 0.5) * 140;
    return {
      theme: 'river',
      rivers: [
        {
          width: 60,
          points: [
            { x: 600 + b1 * 0.4, y: -30 },
            { x: 600 + b1, y: 190 },
            { x: 600 - b2, y: 460 },
            { x: 600 - b2 * 0.4, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 525 + b1 * 0.8, y1: 165, x2: 675 + b1 * 0.8, y2: 165, width: 34 },
        { x1: 525, y1: 340, x2: 675, y2: 340, width: 34 },
        { x1: 525 - b2 * 0.8, y1: 515, x2: 675 - b2 * 0.8, y2: 515, width: 34 },
      ],
    };
  }
  if (mode === 1) {
    // Twin vertical channels forming a rich central island
    const shift = (rng() - 0.5) * 50;
    return {
      theme: 'river',
      rivers: [
        {
          width: 54,
          points: [
            { x: 375 + shift, y: -30 },
            { x: 420 + shift, y: 240 },
            { x: 350 + shift, y: 470 },
            { x: 390 + shift, y: 710 },
          ],
        },
        {
          width: 54,
          points: [
            { x: 825 - shift, y: -30 },
            { x: 780 - shift, y: 240 },
            { x: 850 - shift, y: 470 },
            { x: 810 - shift, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 335 + shift, y1: 205, x2: 465 + shift, y2: 205, width: 32 },
        { x1: 320 + shift, y1: 475, x2: 450 + shift, y2: 475, width: 32 },
        { x1: 735 - shift, y1: 205, x2: 865 - shift, y2: 205, width: 32 },
        { x1: 750 - shift, y1: 475, x2: 880 - shift, y2: 475, width: 32 },
      ],
    };
  }
  if (mode === 2) {
    // Diagonal grand river
    const flip = Math.abs(variant) % 10 >= 5;
    const xStart = flip ? 940 : 260;
    const xEnd = flip ? 260 : 940;
    return {
      theme: 'river',
      rivers: [
        {
          width: 62,
          points: [
            { x: xStart, y: -30 },
            { x: (xStart * 2 + xEnd) / 3, y: 225 },
            { x: (xStart + xEnd * 2) / 3, y: 455 },
            { x: xEnd, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: (xStart * 2 + xEnd) / 3 - 55, y1: 205, x2: (xStart * 2 + xEnd) / 3 + 55, y2: 245, width: 34 },
        { x1: (xStart + xEnd * 2) / 3 - 55, y1: 435, x2: (xStart + xEnd * 2) / 3 + 55, y2: 475, width: 34 },
      ],
    };
  }
  if (mode === 3) {
    // Horizontal meandering river splitting North and South fronts with 3 bridges
    const dy1 = (rng() - 0.5) * 70;
    const dy2 = (rng() - 0.5) * 70;
    return {
      theme: 'river',
      rivers: [
        {
          width: 56,
          points: [
            { x: -30, y: 340 + dy1 * 0.4 },
            { x: 380, y: 340 + dy1 },
            { x: 820, y: 340 - dy2 },
            { x: 1230, y: 340 - dy2 * 0.4 },
          ],
        },
      ],
      bridges: [
        { x1: 255, y1: 270 + dy1 * 0.7, x2: 255, y2: 410 + dy1 * 0.7, width: 34 },
        { x1: 600, y1: 270 + (dy1 - dy2) * 0.25, x2: 600, y2: 410 + (dy1 - dy2) * 0.25, width: 34 },
        { x1: 945, y1: 270 - dy2 * 0.7, x2: 945, y2: 410 - dy2 * 0.7, width: 34 },
      ],
    };
  }
  // Crossroads rivers
  return {
    theme: 'river',
    rivers: [
      {
        width: 52,
        points: [
          { x: 600, y: -30 },
          { x: 600, y: 710 },
        ],
      },
      {
        width: 52,
        points: [
          { x: -30, y: 340 },
          { x: 1230, y: 340 },
        ],
      },
    ],
    bridges: [
      { x1: 550, y1: 175, x2: 650, y2: 175, width: 32 },
      { x1: 550, y1: 505, x2: 650, y2: 505, width: 32 },
      { x1: 300, y1: 290, x2: 300, y2: 390, width: 32 },
      { x1: 900, y1: 290, x2: 900, y2: 390, width: 32 },
    ],
  };
}

// ==================== CAMPAIGN 21..50 (30 NEW NAMED CAMPAIGNS -> TOTAL 50) ====================
const EXTRA_CAMPAIGN_TITLES: {
  en: string;
  vi: string;
  subEn: string;
  subVi: string;
  diff: Difficulty;
  factions: 2 | 3 | 4;
  pool: NodeKind[];
}[] = [
  { en: 'Prism Gate', vi: 'Cổng Tháp Laser', subEn: 'Laser Prisms guard a narrow central approach.', subVi: 'Tháp Laser án ngữ hành lang trung tâm.', diff: 'normal', factions: 2, pool: ['laser', 'outpost', 'forge', 'spire'] },
  { en: 'Mortar Ridge', vi: 'Đồi Pháo Cối', subEn: 'High-arc Heavy Mortars pound entrenched valleys.', subVi: 'Pháo Cối tầm cao dội hỏa lực qua thung lũng.', diff: 'normal', factions: 2, pool: ['mortar', 'citadel', 'forge', 'arsenal'] },
  { en: 'Beacon Relay', vi: 'Mạng Đài Chỉ Huy', subEn: 'Link War Beacons to supercharge unit output.', subVi: 'Chiếm Đài Chỉ Huy để tăng tốc sinh quân toàn vùng.', diff: 'normal', factions: 3, pool: ['radar', 'sanctuary', 'outpost', 'spire'] },
  { en: 'Iron Vault', vi: 'Hầm Ngầm Thép', subEn: 'Crack ultra-armored Iron Bunkers across the frontline.', subVi: 'Công phá chuỗi Hầm Ngầm kiên cố bậc nhất.', diff: 'hard', factions: 3, pool: ['bunker', 'bastion', 'artillery', 'forge'] },
  { en: 'Laser Crossfire', vi: 'Giao Điểm Laser', subEn: 'Twin Laser Prisms sweep approaching Triangle squads.', subVi: 'Hai Tháp Laser khóa chặt đường tiến quân trung tâm.', diff: 'hard', factions: 3, pool: ['laser', 'arsenal', 'sanctuary', 'spire'] },
  { en: 'Siege Crater', vi: 'Hố Bom Pháo Cối', subEn: 'Four Mortar batteries ring a fortified Bunker.', subVi: 'Bốn ổ Pháo Cối vây quanh Hầm Ngầm trung tâm.', diff: 'hard', factions: 3, pool: ['mortar', 'bunker', 'bastion', 'outpost'] },
  { en: 'Crescent Fleet', vi: 'Hạm Đội Bán Nguyệt', subEn: 'High-mobility Crescent legions clash across open plains.', subVi: 'Binh đoàn Bán Nguyệt cơ động giao tranh tốc độ cao.', diff: 'normal', factions: 3, pool: ['sanctuary', 'radar', 'arsenal', 'spire'] },
  { en: 'Diamond Shield', vi: 'Khiên Kim Cương', subEn: 'Bastions and Bunkers forge an unbreakable Diamond line.', subVi: 'Lũy Thép và Hầm Ngầm tạo phòng tuyến hình thoi vững chắc.', diff: 'hard', factions: 3, pool: ['bastion', 'bunker', 'citadel', 'mortar'] },
  { en: 'Shockwave Corridor', vi: 'Hành Lang Xung Kích', subEn: 'Shock Arsenals race against Laser defense towers.', subVi: 'Trại Đột Kích đua tốc độ vượt qua lưới Tháp Laser.', diff: 'hard', factions: 2, pool: ['arsenal', 'laser', 'spire', 'forge'] },
  { en: 'Command Nexus', vi: 'Trung Tâm Tác Chiến', subEn: 'Four factions fight for three clustered War Beacons.', subVi: 'Bốn phe tranh giành cụm Đài Chỉ Huy ở giữa bản đồ.', diff: 'grandmaster', factions: 4, pool: ['radar', 'laser', 'bastion', 'sanctuary'] },
  { en: 'Artillery Gauntlet', vi: 'Hành Lang Hỏa Lực', subEn: 'Combine Artillery and Heavy Mortars to break enemy lines.', subVi: 'Kết hợp Pháo tầm xa và Pháo Cối áp đảo toàn tuyến.', diff: 'hard', factions: 3, pool: ['artillery', 'mortar', 'forge', 'citadel'] },
  { en: 'Triangle Storm', vi: 'Cơn Bão Tam Giác', subEn: 'Spires, Arsenals, and Laser Prisms flood the map with Triangles.', subVi: 'Tháp Nhanh, Trại Đột Kích và Laser tung quân tam giác ồ ạt.', diff: 'hard', factions: 4, pool: ['spire', 'arsenal', 'laser', 'forge'] },
  { en: 'Bunker Bastion', vi: 'Song Thành Bất Bại', subEn: 'Dual Bunkers and Citadels demand coordinated multi-node sweeps.', subVi: 'Đôi Hầm Ngầm đòi hỏi kéo tổng công nhiều nhà cùng lúc.', diff: 'grandmaster', factions: 3, pool: ['bunker', 'citadel', 'bastion', 'mortar'] },
  { en: 'Solar Array', vi: 'Ma Trận Quang Năng', subEn: 'Capture Laser Prisms early to dominate mid-map clashes.', subVi: 'Chiếm Tháp Laser sớm để làm chủ giao tranh trung tuyến.', diff: 'hard', factions: 4, pool: ['laser', 'radar', 'sanctuary', 'arsenal'] },
  { en: 'Hammer & Anvil', vi: 'Búa Và Đe', subEn: 'Mortar fire pins defenders while Diamond squads breach the gates.', subVi: 'Pháo Cối ghìm chân địch để quân Hình Thoi tổng tấn công.', diff: 'hard', factions: 3, pool: ['mortar', 'bastion', 'bunker', 'sanctuary'] },
  { en: 'Starlight Sanctuary', vi: 'Tinh Tú Nguyệt Các', subEn: 'Moon Halls and War Beacons fuel relentless Crescent waves.', subVi: 'Nguyệt Các kết hợp Đài Chỉ Huy tạo sóng quân Bán Nguyệt.', diff: 'normal', factions: 3, pool: ['sanctuary', 'radar', 'forge', 'outpost'] },
  { en: 'Steel Labyrinth', vi: 'Mê Cung Thép', subEn: '16 densely linked bases test rapid reinforcement lines.', subVi: '16 cứ điểm đan xen đòi hỏi tiếp viện liên hoàn chuẩn xác.', diff: 'grandmaster', factions: 4, pool: ['bunker', 'laser', 'artillery', 'arsenal'] },
  { en: 'Thunder Valley', vi: 'Thung Lũng Sấm Sét', subEn: 'Nonstop Mortar and Artillery duels across twin ridges.', subVi: 'Đấu pháo liên thanh giữa Pháo Cối và Pháo tầm xa hai sườn núi.', diff: 'hard', factions: 4, pool: ['mortar', 'artillery', 'bastion', 'radar'] },
  { en: 'Vanguard Blitz', vi: 'Đột Kích Tiền Phương', subEn: 'Fast-paced 2-front sprint with Arsenals and Spires.', subVi: 'Trận đánh chớp nhoáng với Trại Đột Kích và Tháp Nhanh.', diff: 'normal', factions: 2, pool: ['arsenal', 'spire', 'sanctuary', 'laser'] },
  { en: 'Obsidian Keep', vi: 'Thành Hắc Diện', subEn: 'Siege a Level 3 Bunker surrounded by Laser escort towers.', subVi: 'Vây hãm Hầm Ngầm cấp 3 được Tháp Laser bảo vệ vòng ngoài.', diff: 'grandmaster', factions: 3, pool: ['bunker', 'laser', 'mortar', 'bastion'] },
  { en: 'Horizon Signal', vi: 'Tín Hiệu Chân Trời', subEn: 'Radar aura networks accelerate massive late-game armies.', subVi: 'Mạng lưới Đài Chỉ Huy đẩy tốc độ sinh quân lên cực đại.', diff: 'hard', factions: 4, pool: ['radar', 'forge', 'sanctuary', 'citadel'] },
  { en: 'Crimson Crucible', vi: 'Lò Luyện Đỏ', subEn: 'Four rival empires clash over twin Forges and Mortars.', subVi: 'Bốn đế chế quyết chiến vì cặp Xưởng Quân và Pháo Cối.', diff: 'grandmaster', factions: 4, pool: ['forge', 'mortar', 'bastion', 'arsenal'] },
  { en: 'Eclipse Bastion', vi: 'Pháo Đài Nhật Thực', subEn: 'Crescent and Diamond forces battle around central Laser arrays.', subVi: 'Quân Bán Nguyệt và Hình Thoi đụng độ quanh cụm Laser.', diff: 'hard', factions: 3, pool: ['sanctuary', 'bastion', 'laser', 'radar'] },
  { en: 'Omega Ring', vi: 'Vành Đai Omega', subEn: 'Circular fortress ring anchored by Bunkers and Artillery.', subVi: 'Vành đai phòng thủ khép kín với Hầm Ngầm và Pháo tầm xa.', diff: 'grandmaster', factions: 4, pool: ['bunker', 'artillery', 'laser', 'citadel'] },
  { en: 'Skyfall Doctrine', vi: 'Chiến Thuật Thiên Kích', subEn: 'Use Airstrikes and EMP to break high-level Bunkers.', subVi: 'Tận dụng Không kích và EMP để xuyên thủng Hầm Ngầm cấp cao.', diff: 'grandmaster', factions: 4, pool: ['bunker', 'mortar', 'laser', 'radar'] },
  { en: 'Titan Perimeter', vi: 'Vành Đai Titan', subEn: 'All 12 fortress types appear on an expansive 18-node theater.', subVi: 'Cả 12 loại công trình hội tụ trên chiến trường 18 điểm.', diff: 'grandmaster', factions: 4, pool: ALL_KINDS },
  { en: 'Zenith Command', vi: 'Đỉnh Cao Chỉ Huy', subEn: 'Three aggressive AI commanders press from all corners.', subVi: 'Ba chỉ huy AI tấn công dồn dập từ mọi hướng.', diff: 'grandmaster', factions: 4, pool: ['laser', 'mortar', 'radar', 'bunker', 'sanctuary'] },
  { en: 'Sovereign Crown', vi: 'Vương Miện Bá Quyền', subEn: 'Break the central Grand Bunker & War Beacon cluster.', subVi: 'Đánh chiếm cụm Hầm Ngầm và Đài Chỉ Huy hoàng gia.', diff: 'grandmaster', factions: 4, pool: ['bunker', 'bastion', 'radar', 'laser', 'mortar'] },
  { en: 'Final Armistice', vi: 'Hòa Ước Cuối Cùng', subEn: 'High-stakes 18-node clash with mixed geometric armies.', subVi: 'Trận chiến 18 căn cứ với đầy đủ binh chủng hình học.', diff: 'grandmaster', factions: 4, pool: ALL_KINDS },
  { en: 'Grand Marshal Trial', vi: 'Thử Thách Nguyên Soái', subEn: 'Campaign Finale: Conquer the ultimate 19-node fortress grid.', subVi: 'Chung kết Chiến Dịch 50: Chinh phục đại chiến trường 19 căn cứ.', diff: 'grandmaster', factions: 4, pool: ALL_KINDS },
];

export function generateExtraCampaignSectors(): CampaignSector[] {
  return EXTRA_CAMPAIGN_TITLES.map((item, idx) => {
    const index = 21 + idx;
    const rng = mulberry32(10000 + index * 7919);
    const count = Math.min(19, 10 + Math.floor(idx / 3) + (item.factions === 4 ? 2 : 0));
    const nodes = buildSeededNodes(rng, item.factions, count, idx % 2 === 0, undefined, item.pool);
    const sectorId = `sector-${String(index).padStart(2, '0')}`;
    const zones = generateTacticalTerrainZones(10000 + index * 7919, nodes, undefined, idx % 3 === 0 ? 'dense' : 'normal');
    return {
      id: sectorId,
      index,
      category: 'campaign',
      nameEn: item.en,
      nameVi: item.vi,
      subtitleEn: item.subEn,
      subtitleVi: item.subVi,
      difficulty: item.diff,
      parTimeSec: 68 + item.factions * 9 + Math.floor(idx * 1.1),
      factionsCount: item.factions,
      terrain: { theme: 'tactical', zones },
      nodes,
    };
  });
}

// ==================== RIVER 13..50 (38 NEW RIVER MAPS -> TOTAL 50) ====================
const RIVER_PREFIX_EN = ['Emerald', 'Iron', 'Silver', 'Crimson', 'Jade', 'Amber', 'Twin', 'Grand', 'Misty', 'Thunder'];
const RIVER_SUFFIX_EN = ['Crossing', 'Delta', 'Strait', 'Estuary', 'Fjord', 'Locks', 'Rapids', 'Archipelago'];
const RIVER_PREFIX_VI = ['Sông', 'Bến', 'Cửa Biển', 'Eo Sông', 'Đảo', 'Kênh', 'Thác', 'Châu Thổ'];
const RIVER_SUFFIX_VI = ['Bạch Đằng', 'Cửu Long', 'Trường Giang', 'Ngọc Bích', 'Hoàng Hôn', 'Thiết Cầu', 'Long Môn', 'Thái Bình', 'Hồng Hà', 'Vân Đồn'];

export function generateExtraRiverSectors(): CampaignSector[] {
  const list: CampaignSector[] = [];
  for (let index = 13; index <= 50; index++) {
    const rng = mulberry32(25000 + index * 6131);
    const terrain = buildSeededRiverTerrain(rng, index);
    const factions: 2 | 3 | 4 = index % 5 === 0 ? 4 : index % 2 === 0 ? 3 : 2;
    const diff: Difficulty =
      index < 20 ? 'normal' : index < 36 ? 'hard' : 'grandmaster';
    const nodeCount = 9 + (index % 5) + (factions === 4 ? 3 : 0);
    const nodes = buildSeededNodes(rng, factions, nodeCount, false, terrain, ALL_KINDS);
    terrain.zones = generateTacticalTerrainZones(25000 + index * 6131, nodes, terrain, 'normal');
    const enName = `${RIVER_PREFIX_EN[index % RIVER_PREFIX_EN.length]} ${RIVER_SUFFIX_EN[(index * 3) % RIVER_SUFFIX_EN.length]} ${index}`;
    const viName = `${RIVER_PREFIX_VI[index % RIVER_PREFIX_VI.length]} ${RIVER_SUFFIX_VI[(index * 3) % RIVER_SUFFIX_VI.length]} ${index}`;

    list.push({
      id: `river-${String(index).padStart(2, '0')}`,
      index,
      category: 'river',
      nameEn: enName,
      nameVi: viName,
      subtitleEn: `Cross ${terrain.bridges?.length ?? 2} tactical bridges across river channels with ${nodeCount} bases.`,
      subtitleVi: `Vượt ${terrain.bridges?.length ?? 2} cây cầu chiến lược để chiếm ${nodeCount} cứ điểm hai bên bờ.`,
      difficulty: diff,
      parTimeSec: 65 + factions * 10 + (index % 12),
      factionsCount: factions,
      terrain,
      nodes,
    });
  }
  return list;
}

// ==================== WORLD 17..50 (34 NEW COUNTRY MAPS -> TOTAL 50) ====================
interface CountryTemplate {
  code: string;
  en: string;
  vi: string;
  factions: 2 | 3 | 4;
  diff: Difficulty;
  polygon: Point2D[];
  hasRiver?: boolean;
}

const EXTRA_COUNTRIES: CountryTemplate[] = [
  { code: 'TH', en: 'Thailand', vi: 'Thái Lan', factions: 3, diff: 'normal', hasRiver: true, polygon: [{ x: 350, y: 75 }, { x: 640, y: 95 }, { x: 820, y: 210 }, { x: 785, y: 365 }, { x: 565, y: 405 }, { x: 530, y: 605 }, { x: 390, y: 585 }, { x: 365, y: 365 }, { x: 300, y: 190 }] },
  { code: 'PH', en: 'Philippines', vi: 'Philippines', factions: 3, diff: 'hard', polygon: [{ x: 420, y: 75 }, { x: 685, y: 95 }, { x: 775, y: 265 }, { x: 835, y: 455 }, { x: 695, y: 600 }, { x: 455, y: 555 }, { x: 365, y: 365 }] },
  { code: 'MY', en: 'Malaysia', vi: 'Malaysia', factions: 3, diff: 'normal', polygon: [{ x: 185, y: 145 }, { x: 445, y: 125 }, { x: 515, y: 355 }, { x: 465, y: 545 }, { x: 245, y: 515 }, { x: 155, y: 315 }] },
  { code: 'NO', en: 'Norway', vi: 'Na Uy', factions: 2, diff: 'normal', polygon: [{ x: 760, y: 75 }, { x: 965, y: 115 }, { x: 845, y: 255 }, { x: 615, y: 395 }, { x: 525, y: 575 }, { x: 255, y: 555 }, { x: 275, y: 375 }, { x: 535, y: 205 }] },
  { code: 'SE', en: 'Sweden', vi: 'Thụy Điển', factions: 3, diff: 'normal', polygon: [{ x: 520, y: 75 }, { x: 745, y: 115 }, { x: 765, y: 325 }, { x: 665, y: 585 }, { x: 415, y: 565 }, { x: 385, y: 335 }] },
  { code: 'GR', en: 'Greece', vi: 'Hy Lạp', factions: 3, diff: 'hard', polygon: [{ x: 225, y: 115 }, { x: 785, y: 105 }, { x: 845, y: 265 }, { x: 705, y: 465 }, { x: 555, y: 585 }, { x: 315, y: 515 }, { x: 215, y: 305 }] },
  { code: 'TR', en: 'Türkiye', vi: 'Thổ Nhĩ Kỳ', factions: 4, diff: 'hard', hasRiver: true, polygon: [{ x: 145, y: 185 }, { x: 1035, y: 165 }, { x: 1055, y: 445 }, { x: 895, y: 525 }, { x: 175, y: 505 }, { x: 125, y: 345 }] },
  { code: 'MX', en: 'Mexico', vi: 'Mexico', factions: 3, diff: 'hard', polygon: [{ x: 165, y: 115 }, { x: 485, y: 125 }, { x: 685, y: 285 }, { x: 985, y: 395 }, { x: 945, y: 545 }, { x: 615, y: 555 }, { x: 335, y: 405 }, { x: 145, y: 245 }] },
  { code: 'AR', en: 'Argentina', vi: 'Argentina', factions: 3, diff: 'hard', polygon: [{ x: 415, y: 75 }, { x: 785, y: 95 }, { x: 815, y: 285 }, { x: 645, y: 475 }, { x: 525, y: 605 }, { x: 335, y: 565 }, { x: 335, y: 295 }] },
  { code: 'ZA', en: 'South Africa', vi: 'Nam Phi', factions: 3, diff: 'normal', polygon: [{ x: 235, y: 145 }, { x: 895, y: 125 }, { x: 965, y: 305 }, { x: 815, y: 525 }, { x: 465, y: 575 }, { x: 215, y: 435 }] },
  { code: 'NZ', en: 'New Zealand', vi: 'New Zealand', factions: 2, diff: 'normal', polygon: [{ x: 585, y: 85 }, { x: 825, y: 135 }, { x: 765, y: 335 }, { x: 545, y: 565 }, { x: 315, y: 535 }, { x: 385, y: 315 }] },
  { code: 'PL', en: 'Poland', vi: 'Ba Lan', factions: 3, diff: 'normal', hasRiver: true, polygon: [{ x: 245, y: 125 }, { x: 915, y: 115 }, { x: 965, y: 355 }, { x: 865, y: 555 }, { x: 295, y: 545 }, { x: 215, y: 335 }] },
  { code: 'UA', en: 'Ukraine', vi: 'Ukraine', factions: 4, diff: 'hard', hasRiver: true, polygon: [{ x: 155, y: 155 }, { x: 995, y: 135 }, { x: 1045, y: 395 }, { x: 825, y: 545 }, { x: 215, y: 525 }, { x: 145, y: 325 }] },
  { code: 'SA', en: 'Saudi Arabia', vi: 'Ả Rập Xê Út', factions: 3, diff: 'hard', polygon: [{ x: 205, y: 125 }, { x: 735, y: 115 }, { x: 975, y: 295 }, { x: 915, y: 545 }, { x: 395, y: 565 }, { x: 215, y: 345 }] },
  { code: 'IR', en: 'Iran', vi: 'Iran', factions: 3, diff: 'hard', polygon: [{ x: 185, y: 135 }, { x: 835, y: 115 }, { x: 995, y: 305 }, { x: 895, y: 545 }, { x: 375, y: 555 }, { x: 165, y: 335 }] },
  { code: 'PK', en: 'Pakistan', vi: 'Pakistan', factions: 3, diff: 'normal', hasRiver: true, polygon: [{ x: 435, y: 85 }, { x: 845, y: 115 }, { x: 885, y: 345 }, { x: 675, y: 565 }, { x: 275, y: 525 }, { x: 265, y: 275 }] },
  { code: 'NG', en: 'Nigeria', vi: 'Nigeria', factions: 4, diff: 'hard', hasRiver: true, polygon: [{ x: 205, y: 135 }, { x: 965, y: 115 }, { x: 985, y: 395 }, { x: 765, y: 555 }, { x: 265, y: 535 }, { x: 185, y: 325 }] },
  { code: 'ET', en: 'Ethiopia', vi: 'Ethiopia', factions: 3, diff: 'normal', polygon: [{ x: 245, y: 125 }, { x: 785, y: 135 }, { x: 985, y: 345 }, { x: 795, y: 555 }, { x: 285, y: 535 }, { x: 215, y: 325 }] },
  { code: 'MA', en: 'Morocco', vi: 'Ma-rốc', factions: 2, diff: 'normal', polygon: [{ x: 325, y: 105 }, { x: 885, y: 125 }, { x: 925, y: 345 }, { x: 625, y: 565 }, { x: 235, y: 525 }, { x: 235, y: 285 }] },
  { code: 'PE', en: 'Peru', vi: 'Peru', factions: 3, diff: 'hard', polygon: [{ x: 285, y: 95 }, { x: 765, y: 125 }, { x: 845, y: 355 }, { x: 725, y: 575 }, { x: 345, y: 525 }, { x: 235, y: 285 }] },
  { code: 'CO', en: 'Colombia', vi: 'Colombia', factions: 3, diff: 'normal', polygon: [{ x: 325, y: 95 }, { x: 795, y: 115 }, { x: 885, y: 335 }, { x: 765, y: 565 }, { x: 315, y: 535 }, { x: 265, y: 295 }] },
  { code: 'CL', en: 'Chile', vi: 'Chile', factions: 2, diff: 'hard', polygon: [{ x: 435, y: 75 }, { x: 755, y: 85 }, { x: 725, y: 335 }, { x: 675, y: 595 }, { x: 425, y: 585 }, { x: 405, y: 315 }] },
  { code: 'IS', en: 'Iceland', vi: 'Iceland', factions: 2, diff: 'normal', polygon: [{ x: 215, y: 165 }, { x: 645, y: 125 }, { x: 985, y: 215 }, { x: 955, y: 475 }, { x: 565, y: 535 }, { x: 185, y: 435 }] },
  { code: 'IE', en: 'Ireland', vi: 'Ireland', factions: 2, diff: 'normal', polygon: [{ x: 325, y: 95 }, { x: 815, y: 115 }, { x: 865, y: 365 }, { x: 735, y: 575 }, { x: 295, y: 545 }, { x: 265, y: 295 }] },
  { code: 'CH', en: 'Switzerland', vi: 'Thụy Sĩ', factions: 3, diff: 'hard', polygon: [{ x: 185, y: 185 }, { x: 645, y: 135 }, { x: 1015, y: 215 }, { x: 965, y: 495 }, { x: 525, y: 545 }, { x: 165, y: 445 }] },
  { code: 'MN', en: 'Mongolia', vi: 'Mông Cổ', factions: 4, diff: 'grandmaster', polygon: [{ x: 135, y: 175 }, { x: 615, y: 125 }, { x: 1055, y: 195 }, { x: 1015, y: 475 }, { x: 585, y: 535 }, { x: 165, y: 455 }] },
  { code: 'KZ', en: 'Kazakhstan', vi: 'Kazakhstan', factions: 4, diff: 'grandmaster', polygon: [{ x: 135, y: 165 }, { x: 685, y: 115 }, { x: 1065, y: 215 }, { x: 995, y: 505 }, { x: 465, y: 545 }, { x: 155, y: 415 }] },
  { code: 'KH', en: 'Cambodia', vi: 'Campuchia', factions: 3, diff: 'normal', hasRiver: true, polygon: [{ x: 215, y: 145 }, { x: 935, y: 135 }, { x: 985, y: 385 }, { x: 815, y: 545 }, { x: 255, y: 535 }, { x: 185, y: 315 }] },
  { code: 'LA', en: 'Laos', vi: 'Lào', factions: 2, diff: 'normal', polygon: [{ x: 265, y: 85 }, { x: 645, y: 95 }, { x: 865, y: 295 }, { x: 885, y: 565 }, { x: 495, y: 585 }, { x: 255, y: 335 }] },
  { code: 'MM', en: 'Myanmar', vi: 'Myanmar', factions: 3, diff: 'hard', hasRiver: true, polygon: [{ x: 355, y: 75 }, { x: 765, y: 105 }, { x: 845, y: 315 }, { x: 695, y: 585 }, { x: 365, y: 535 }, { x: 265, y: 275 }] },
  { code: 'MG', en: 'Madagascar', vi: 'Madagascar', factions: 3, diff: 'normal', polygon: [{ x: 465, y: 75 }, { x: 785, y: 105 }, { x: 755, y: 365 }, { x: 645, y: 595 }, { x: 345, y: 555 }, { x: 375, y: 275 }] },
  { code: 'CU', en: 'Cuba', vi: 'Cuba', factions: 2, diff: 'normal', polygon: [{ x: 145, y: 205 }, { x: 565, y: 165 }, { x: 1035, y: 255 }, { x: 1005, y: 475 }, { x: 565, y: 495 }, { x: 165, y: 405 }] },
  { code: 'GL', en: 'Greenland', vi: 'Greenland', factions: 4, diff: 'grandmaster', polygon: [{ x: 255, y: 75 }, { x: 865, y: 75 }, { x: 965, y: 265 }, { x: 735, y: 585 }, { x: 435, y: 595 }, { x: 225, y: 325 }] },
  { code: 'AQ', en: 'Antarctica Citadel', vi: 'Nam Cực Băng Đảo', factions: 4, diff: 'grandmaster', polygon: [{ x: 215, y: 135 }, { x: 615, y: 95 }, { x: 995, y: 165 }, { x: 1025, y: 425 }, { x: 735, y: 585 }, { x: 295, y: 565 }, { x: 155, y: 375 }] },
];

export function generateExtraWorldSectors(): CampaignSector[] {
  return EXTRA_COUNTRIES.map((c, idx) => {
    const index = 17 + idx;
    const rng = mulberry32(42000 + index * 4999);
    const terrain: MapTerrain = {
      theme: 'ocean',
      countryCode: c.code,
      landmasses: [{ fill: idx % 2 === 0 ? '#eaeae2' : '#efeade', points: c.polygon }],
    };

    if (c.hasRiver) {
      terrain.rivers = [
        {
          width: 34,
          points: [
            { x: 585, y: 145 },
            { x: 555, y: 340 },
            { x: 615, y: 535 },
          ],
        },
      ];
      terrain.bridges = [{ x1: 505, y1: 340, x2: 635, y2: 340, width: 30 }];
    }

    // Place nodes strictly inside country landmass polygon
    const nodes: NodeBlueprint[] = [];
    const activeFactions: FactionId[] =
      c.factions === 2
        ? ['player', 'crimson']
        : c.factions === 3
          ? ['player', 'crimson', 'amber']
          : ['player', 'crimson', 'amber', 'emerald'];

    // Compute centroid & bounding box of polygon
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of c.polygon) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }

    const candidates: Point2D[] = [];
    let tries = 0;
    while (candidates.length < 18 && tries < 1200) {
      tries++;
      const x = minX + 42 + rng() * Math.max(40, maxX - minX - 84);
      const y = minY + 42 + rng() * Math.max(40, maxY - minY - 84);
      if (!pointInPolygon(x, y, c.polygon)) continue;
      if (isNearRivers(x, y, terrain)) continue;
      if (candidates.some((pt) => Math.hypot(pt.x - x, pt.y - y) < 118)) continue;
      candidates.push({ x: Math.round(x), y: Math.round(y) });
    }

    // Pick spread-out corners for factions
    const chosen: Point2D[] = [];
    if (candidates.length > 0) {
      chosen.push(candidates[0]);
      while (chosen.length < Math.min(activeFactions.length, candidates.length)) {
        let bestPt = candidates[0];
        let bestMinDist = -1;
        for (const cand of candidates) {
          if (chosen.includes(cand)) continue;
          const minD = Math.min(...chosen.map((ch) => Math.hypot(ch.x - cand.x, ch.y - cand.y)));
          if (minD > bestMinDist) {
            bestMinDist = minD;
            bestPt = cand;
          }
        }
        chosen.push(bestPt);
      }
    }

    activeFactions.forEach((f, fIdx) => {
      const pt = chosen[fIdx] ?? { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
      const kind = ALL_KINDS[(idx + fIdx * 3) % ALL_KINDS.length];
      nodes.push({ x: pt.x, y: pt.y, owner: f, units: 34, kind });
    });

    const targetNeutral = Math.min(candidates.length, 9 + (idx % 4));
    for (const cand of candidates) {
      if (nodes.length >= targetNeutral) break;
      if (chosen.includes(cand)) continue;
      const kind = ALL_KINDS[Math.floor(rng() * ALL_KINDS.length)];
      nodes.push({
        x: cand.x,
        y: cand.y,
        owner: 'neutral',
        units: 12 + Math.floor(rng() * 12),
        kind,
      });
    }

    terrain.zones = generateTacticalTerrainZones(42000 + index * 4999, nodes, terrain, 'normal');

    return {
      id: `world-${c.code.toLowerCase()}-${index}`,
      index,
      category: 'world',
      nameEn: c.en,
      nameVi: c.vi,
      subtitleEn: `Conquer ${c.en}'s ${nodes.length} strategic hubs across sovereign territory.`,
      subtitleVi: `Chinh phục ${nodes.length} cứ điểm chiến lược trên bản đồ ${c.vi}.`,
      difficulty: c.diff,
      parTimeSec: 70 + c.factions * 9,
      factionsCount: c.factions,
      terrain,
      nodes,
    };
  });
}

// ==================== 850 CONQUEST MAPS (151..1000 -> TOTAL 1,000 MAPS!) ====================
const ZONE_NAMES_EN = [
  'Ashland', 'Ironhold', 'Starfall', 'Frostgate', 'Sunspire', 'Stormwatch',
  'Verdant', 'Obsidian', 'Cobalt', 'Vanguard', 'Aegis', 'Redoubt',
  'Bastion', 'Crossfire', 'Horizon', 'Apex',
];
const ZONE_NAMES_VI = [
  'Thiết Lũy', 'Tinh Tú', 'Băng Thành', 'Nhật Quang', 'Phong Bão', 'Ngọc Lục',
  'Hắc Diện', 'Lam Thành', 'Tiên Phong', 'Hộ Vệ', 'Pháo Tuyến', 'Đỉnh Cao',
  'Chân Trời', 'Huyết Chiến', 'Lôi Đài', 'Bá Vương',
];

export function generateConquestSectors(count = 850): CampaignSector[] {
  const list: CampaignSector[] = [];
  for (let i = 0; i < count; i++) {
    const mapNumber = 151 + i;
    const index = i + 1;
    const rng = mulberry32(70000 + mapNumber * 3571);
    const factions: 2 | 3 | 4 =
      i % 7 === 0 ? 4 : i % 3 === 0 ? 3 : 2;
    const diff: Difficulty =
      i < 140 ? 'easy' : i < 380 ? 'normal' : i < 650 ? 'hard' : 'grandmaster';

    const hasRiver = i % 3 === 1;
    const terrain: MapTerrain = hasRiver
      ? buildSeededRiverTerrain(rng, i)
      : { theme: 'tactical' };
    const nodeCount = 8 + (i % 9) + (factions === 4 ? 2 : 0);
    const pool = i % 4 === 0 ? HEAVY_KINDS : i % 4 === 2 ? TECH_KINDS : ALL_KINDS;
    const nodes = buildSeededNodes(rng, factions, nodeCount, i % 2 === 0, terrain, pool);
    terrain.zones = generateTacticalTerrainZones(
      70000 + mapNumber * 3571,
      nodes,
      terrain,
      i % 2 === 0 ? 'dense' : 'normal'
    );

    const zEn = ZONE_NAMES_EN[i % ZONE_NAMES_EN.length];
    const zVi = ZONE_NAMES_VI[i % ZONE_NAMES_VI.length];

    list.push({
      id: `map-${String(mapNumber).padStart(4, '0')}`,
      index,
      category: 'conquest',
      nameEn: `${zEn} Sector #${mapNumber}`,
      nameVi: `${zVi} #${mapNumber}`,
      subtitleEn: `${factions}-faction ${hasRiver ? 'river crossing' : 'tactical'} theater · ${nodes.length} nodes.`,
      subtitleVi: `Chiến trường ${factions} phe${hasRiver ? ' vượt sông' : ''} · ${nodes.length} căn cứ.`,
      difficulty: diff,
      parTimeSec: 52 + factions * 10 + (nodeCount - 8) * 3,
      factionsCount: factions,
      terrain,
      nodes,
    });
  }
  return list;
}

function nudgeNodesForTerrain(nodes: NodeBlueprint[], terrain: MapTerrain): NodeBlueprint[] {
  const adjusted = nodes.map((n) => ({ ...n }));
  for (let i = 0; i < adjusted.length; i++) {
    const n = adjusted[i];
    if (!isNearRivers(n.x, n.y, terrain) && isInsideAnyLandmass(n.x, n.y, terrain)) {
      continue;
    }

    let bestX = n.x;
    let bestY = n.y;
    let found = false;
    const radii = [48, 76, 108, 145, 185, 230];
    for (const r of radii) {
      for (let step = 0; step < 16; step++) {
        const ang = (step / 16) * Math.PI * 2;
        const tx = Math.max(90, Math.min(WORLD_WIDTH - 90, Math.round(n.x + Math.cos(ang) * r)));
        const ty = Math.max(82, Math.min(WORLD_HEIGHT - 82, Math.round(n.y + Math.sin(ang) * r)));
        if (isNearRivers(tx, ty, terrain)) continue;
        if (!isInsideAnyLandmass(tx, ty, terrain)) continue;
        const hitsOther = adjusted.some(
          (other, j) => j !== i && Math.hypot(other.x - tx, other.y - ty) < 92
        );
        if (!hitsOther) {
          bestX = tx;
          bestY = ty;
          found = true;
          break;
        }
      }
      if (found) break;
    }
    n.x = bestX;
    n.y = bestY;
  }
  return adjusted;
}

export function applyFlexibleTerrainToSector(
  sector: CampaignSector,
  flexMode: FlexibleTerrainOption,
  seedOverride?: number
): { nodes: NodeBlueprint[]; terrain?: MapTerrain } {
  if (flexMode === 'original') {
    return {
      nodes: sector.nodes.map((n) => ({ ...n })),
      terrain: sector.terrain,
    };
  }

  const baseSeed = (seedOverride ?? getSectorSeed(sector.id)) ^ (flexMode.length * 7919);
  const rng = mulberry32(baseSeed >>> 0);
  const variant = Math.floor(rng() * 100);

  let resolvedStyle: Exclude<FlexibleTerrainOption, 'original' | 'auto_flex'>;
  if (flexMode === 'auto_flex') {
    const pool: Exclude<FlexibleTerrainOption, 'original' | 'auto_flex'>[] = [
      'river_cross',
      'archipelago',
      'highland_ridge',
    ];
    resolvedStyle = pool[variant % pool.length];
  } else {
    resolvedStyle = flexMode;
  }

  // Country maps already have distinctive silhouettes; inject flexible rivers/bridges & fresh dense tactical zones inside them
  if (sector.terrain?.landmasses && sector.terrain.countryCode) {
    const baseTerrain: MapTerrain = {
      theme: sector.terrain.theme,
      countryCode: sector.terrain.countryCode,
      landmasses: sector.terrain.landmasses.map((l) => ({
        fill: l.fill,
        points: l.points.map((p) => ({ ...p })),
      })),
    };
    if (resolvedStyle === 'river_cross' || resolvedStyle === 'archipelago') {
      const riverVariant = buildSeededRiverTerrain(rng, variant % 3);
      baseTerrain.rivers = riverVariant.rivers?.map((r) => ({ ...r, width: Math.min(42, r.width) }));
      baseTerrain.bridges = riverVariant.bridges;
    }
    const nudged = nudgeNodesForTerrain(sector.nodes, baseTerrain);
    baseTerrain.zones = generateTacticalTerrainZones(baseSeed, nudged, baseTerrain, 'dense');
    return { nodes: nudged, terrain: baseTerrain };
  }

  if (resolvedStyle === 'highland_ridge') {
    const nodes = sector.nodes.map((n) => ({ ...n }));
    const terrain: MapTerrain = {
      theme: 'tactical',
      zones: generateTacticalTerrainZones(baseSeed, nodes, undefined, 'dense'),
    };
    return { nodes, terrain };
  }

  if (resolvedStyle === 'archipelago') {
    const terrain = buildArchipelagoTerrain(rng, variant);
    const nudged = nudgeNodesForTerrain(sector.nodes, terrain);
    terrain.zones = generateTacticalTerrainZones(baseSeed, nudged, terrain, 'normal');
    return { nodes: nudged, terrain };
  }

  // river_cross
  const terrain = buildSeededRiverTerrain(rng, variant);
  const nudged = nudgeNodesForTerrain(sector.nodes, terrain);
  terrain.zones = generateTacticalTerrainZones(baseSeed, nudged, terrain, 'dense');
  return { nodes: nudged, terrain };
}

// ==================== ENDLESS MODE GENERATOR ====================
const ENDLESS_THEMES_EN = [
  'Horizon Rift',
  'Archipelago Siege',
  'Twin Locks',
  'Obsidian Pass',
  'Tempest Delta',
  'Crown Highland',
  'Iron Bastion',
  'Sapphire Strait',
];
const ENDLESS_THEMES_VI = [
  'Vành Đai Vô Tận',
  'Eo Biển Quần Đảo',
  'Song Kênh Chiến Lược',
  'Đèo Hắc Diện',
  'Châu Thổ Bão Tố',
  'Cao Nguyên Vương Miện',
  'Pháo Tuyến Thép',
  'Hải Trình Ngọc Bích',
];

export function generateEndlessSector(
  floor: number,
  customSeed?: number,
  flexOverride: FlexibleTerrainOption = 'auto_flex'
): CampaignSector {
  const safeFloor = Math.max(1, Math.floor(floor));
  const seed =
    customSeed !== undefined
      ? customSeed >>> 0
      : (((safeFloor * 2654435761) ^ 0x517cc1b7) >>> 0);
  const rng = mulberry32(seed);

  const factionsCount: 2 | 3 | 4 =
    safeFloor <= 2
      ? 2
      : safeFloor <= 5
        ? 3
        : safeFloor % 3 === 0 || safeFloor >= 9
          ? 4
          : 3;

  const difficulty: Difficulty =
    safeFloor <= 2 ? 'normal' : safeFloor <= 7 ? 'hard' : 'grandmaster';

  const nodeCount = Math.min(
    19,
    8 + Math.floor(safeFloor * 0.65) + (factionsCount === 4 ? 2 : 0)
  );

  // Pick terrain style cleanly unless user explicitly overrides it
  let stylePick: 'river' | 'archipelago' | 'tactical';
  if (flexOverride === 'river_cross') {
    stylePick = 'river';
  } else if (flexOverride === 'archipelago') {
    stylePick = 'archipelago';
  } else if (flexOverride === 'highland_ridge') {
    stylePick = 'tactical';
  } else {
    const roll = (safeFloor + Math.floor(rng() * 3)) % 3;
    stylePick = roll === 0 ? 'river' : roll === 1 ? 'archipelago' : 'tactical';
  }

  const terrain: MapTerrain =
    stylePick === 'river'
      ? buildSeededRiverTerrain(rng, safeFloor + Math.floor(rng() * 5))
      : stylePick === 'archipelago'
        ? buildArchipelagoTerrain(rng, safeFloor + Math.floor(rng() * 2))
        : { theme: 'tactical' };

  const pool =
    safeFloor % 4 === 0
      ? HEAVY_KINDS
      : safeFloor % 4 === 2
        ? TECH_KINDS
        : ALL_KINDS;

  const nodes = buildSeededNodes(
    rng,
    factionsCount,
    nodeCount,
    safeFloor % 2 === 1 && stylePick !== 'archipelago',
    terrain,
    pool
  );

  // Scale endless challenge slightly by floor
  const enemyBonusUnits = Math.min(20, Math.floor((safeFloor - 1) * 1.4));
  const neutralBonusUnits = Math.min(10, Math.floor((safeFloor - 1) * 0.7));
  nodes.forEach((n, idx) => {
    if (n.owner === 'neutral') {
      n.units += neutralBonusUnits;
    } else if (n.owner !== 'player') {
      n.units += enemyBonusUnits;
      if (safeFloor >= 7 && idx % 2 === 1) {
        n.level = 2;
      }
    }
  });

  terrain.zones = generateTacticalTerrainZones(
    seed ^ 0x45d9f3b,
    nodes,
    terrain,
    stylePick === 'tactical' || safeFloor % 2 === 0 ? 'dense' : 'normal'
  );

  const themeIdx = (safeFloor - 1 + (customSeed ? customSeed % 7 : 0)) % ENDLESS_THEMES_EN.length;
  const enTitle = `Endless F${safeFloor} · ${ENDLESS_THEMES_EN[themeIdx]}`;
  const viTitle = `Vô Tận Tầng ${safeFloor} · ${ENDLESS_THEMES_VI[themeIdx]}`;
  const terrainTagVi =
    stylePick === 'archipelago'
      ? 'quần đảo & cầu biển'
      : stylePick === 'river'
        ? 'sông & cầu'
        : 'cao nguyên & rừng rậm';
  const terrainTagEn =
    stylePick === 'archipelago'
      ? 'archipelago straits'
      : stylePick === 'river'
        ? 'river & bridges'
        : 'highlands & forest';

  return {
    id: `endless-f${safeFloor}`,
    index: safeFloor,
    category: 'endless',
    nameEn: enTitle,
    nameVi: viTitle,
    subtitleEn: `Floor ${safeFloor} · ${factionsCount}P · ${terrainTagEn} · ${nodes.length} nodes.`,
    subtitleVi: `Tầng ${safeFloor} · ${factionsCount} phe · ${terrainTagVi} · ${nodes.length} căn cứ.`,
    difficulty,
    parTimeSec: 60 + factionsCount * 10 + Math.min(28, safeFloor * 2),
    factionsCount,
    terrain,
    nodes,
  };
}

