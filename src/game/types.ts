export type FactionId = 'neutral' | 'player' | 'crimson' | 'amber' | 'emerald';

export type NodeKind =
  | 'outpost'
  | 'citadel'
  | 'forge'
  | 'spire'
  | 'artillery'
  | 'bastion'
  | 'sanctuary'
  | 'arsenal'
  | 'laser'
  | 'mortar'
  | 'radar'
  | 'bunker';

export type UnitShape = 'circle' | 'triangle' | 'diamond' | 'crescent';

export type WeaponId = 'airstrike' | 'emp' | 'orbital' | 'paratroop' | 'minefield' | 'frenzy';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'grandmaster';

export type WeatherType = 'clear' | 'rain' | 'snow';

export type MapStyle = 'balanced' | 'fortress' | 'blitz';

export type MapSize = 'small' | 'medium' | 'large';

export type Language = 'vi' | 'en';

export type GameScreenState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'DEFEAT';

export type DispatchRatio = 0.5 | 0.75 | 1;

export type MarchFormation = 'arrow' | 'line' | 'squad';

export type GameSpeed = 0.75 | 1 | 1.5 | 2;

export type MapRenderTheme = 'paper' | 'night' | 'blueprint';

export type NodeSizePreset = 'compact' | 'normal' | 'large';

export type SupplyCrateKind = 'energy' | 'reinforce' | 'morale' | 'overdrive';

export interface SupplyCrate {
  id: number;
  x: number;
  y: number;
  kind: SupplyCrateKind;
  life: number;
  maxLife: number;
  bobPhase: number;
}

export type DivisionId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'grandmaster';

export type CommanderDoctrineId = 'blitz' | 'fortress' | 'artillery' | 'logistics';

export interface CommanderDoctrineDef {
  id: CommanderDoctrineId;
  accent: string;
  nameEn: string;
  nameVi: string;
  shortEn: string;
  shortVi: string;
  summaryEn: string;
  summaryVi: string;
  perksEn: string[];
  perksVi: string[];
}

export const COMMANDER_DOCTRINES: CommanderDoctrineDef[] = [
  {
    id: 'blitz',
    accent: '#2563eb',
    nameEn: 'Blitzkrieg Doctrine',
    nameVi: 'Chớp Nhoáng',
    shortEn: 'Blitzkrieg',
    shortVi: 'Chớp nhoáng',
    summaryEn: 'Tactical flanking & capture morale momentum.',
    summaryVi: 'Đánh úp chiến thuật và tích lũy sĩ khí khi chiếm nhà.',
    perksEn: [
      '+10% troop march speed on all lanes',
      '+9% faster output at Spires, Arsenals & Outposts',
      '+20% Morale earned from capturing bases',
    ],
    perksVi: [
      '+10% tốc độ hành quân cho toàn bộ quân',
      '+9% tốc sinh quân tại Tháp Nhanh, Trại Đột Kích & Tiền Đồn',
      '+20% Sĩ khí nhận thêm mỗi khi chiếm nhà',
    ],
  },
  {
    id: 'fortress',
    accent: '#475569',
    nameEn: 'Iron Bastion Doctrine',
    nameVi: 'Pháo Đài Thép',
    shortEn: 'Bastion',
    shortVi: 'Pháo đài',
    summaryEn: 'Fortified defensive garrisons & steady automated turrets.',
    summaryVi: 'Phòng tuyến kiên cố, sức chứa lớn và tháp pháo vững chắc.',
    perksEn: [
      '+12% defense armor across all owned bases',
      '+12% maximum troop capacity per base',
      '+12% faster & stronger Artillery, Mortar & Laser turrets',
    ],
    perksVi: [
      '+12% giáp phòng thủ cho toàn bộ căn cứ sở hữu',
      '+12% sức chứa tối đa của mỗi ngôi nhà',
      '+12% tốc bắn & sát thương Pháo, Pháo Cối & Tháp Laser',
    ],
  },
  {
    id: 'artillery',
    accent: '#dc2626',
    nameEn: 'Tactical Firepower',
    nameVi: 'Hỏa Lực Chiến Thuật',
    shortEn: 'Firepower',
    shortVi: 'Hỏa lực',
    summaryEn: 'Steadier weapon energy supply & quicker tactical cooldowns.',
    summaryVi: 'Năng lượng vũ khí ổn định và giảm thời gian hồi chiêu.',
    perksEn: [
      'Start every match with +10⚡ bonus Weapon Energy',
      '+15% faster passive Weapon Energy regeneration',
      '-12% cooldown on all 6 tactical weapons (Q–Y)',
    ],
    perksVi: [
      'Khởi đầu mọi trận đấu với +10⚡ Năng Lượng Vũ Khí',
      '+15% tốc độ tự hồi Năng Lượng Vũ Khí',
      'Giảm 12% thời gian hồi chiêu cả 6 vũ khí (Q–Y)',
    ],
  },
  {
    id: 'logistics',
    accent: '#059669',
    nameEn: 'Air & Supply Command',
    nameVi: 'Không Quân & Hậu Cần',
    shortEn: 'Air & Supply',
    shortVi: 'Hậu cần',
    summaryEn: 'Discounted air operations, steady rally lines & richer supply drops.',
    summaryVi: 'Giảm phí Không quân, tiếp tế ổn định và tối ưu hòm tiếp tế.',
    perksEn: [
      'Airlift (5⚡) & Fighter Wing (11⚡) energy cost reduced by ~27%',
      '+20% faster automatic supply rally transfers (L)',
      '+25% bonus rewards from captured Supply Crates',
    ],
    perksVi: [
      'Giảm ~27% năng lượng Không vận (5⚡) & Tiêm kích (11⚡)',
      '+20% tốc độ tiếp tế tự động trên tuyến hậu cần (L)',
      '+25% hiệu quả khi nhặt Hòm Tiếp Tế chiến trường',
    ],
  },
];

export function getCommanderDoctrine(id?: CommanderDoctrineId): CommanderDoctrineDef {
  return COMMANDER_DOCTRINES.find((d) => d.id === id) ?? COMMANDER_DOCTRINES[0];
}

export type DailyMissionMetric =
  | 'wins'
  | 'captures'
  | 'three_stars'
  | 'multi_wins'
  | 'fast_wins'
  | 'special_terrain_wins'
  | 'endless_wins';

export interface DailyMission {
  id: string;
  metric: DailyMissionMetric;
  target: number;
  progress: number;
  rewardGold: number;
  claimed: boolean;
  titleEn: string;
  titleVi: string;
  descEn: string;
  descVi: string;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMission[];
}

export interface FactionVisual {
  id: FactionId;
  color: string;
  bright: string;
  dark: string;
  glow: string;
  shape: 'ring' | 'chevron' | 'diamond' | 'hex' | 'square';
  nameEn: string;
  nameVi: string;
}

export const FACTION_VISUALS: Record<FactionId, FactionVisual> = {
  neutral: {
    id: 'neutral',
    color: '#64748b',
    bright: '#e2e8f0',
    dark: '#334155',
    glow: 'rgba(100, 116, 139, 0.18)',
    shape: 'ring',
    nameEn: 'Neutral',
    nameVi: 'Trung lập',
  },
  player: {
    id: 'player',
    color: '#2563eb',
    bright: '#93c5fd',
    dark: '#1e3a8a',
    glow: 'rgba(37, 99, 235, 0.36)',
    shape: 'chevron',
    nameEn: 'Blue Command',
    nameVi: 'Quân Xanh',
  },
  crimson: {
    id: 'crimson',
    color: '#dc2626',
    bright: '#fca5a5',
    dark: '#991b1b',
    glow: 'rgba(220, 38, 38, 0.34)',
    shape: 'diamond',
    nameEn: 'Iron Vanguard',
    nameVi: 'Đoàn Đỏ',
  },
  amber: {
    id: 'amber',
    color: '#eab308',
    bright: '#fef08a',
    dark: '#a16207',
    glow: 'rgba(234, 179, 8, 0.34)',
    shape: 'hex',
    nameEn: 'Gold Syndicate',
    nameVi: 'Hội Vàng',
  },
  emerald: {
    id: 'emerald',
    color: '#16a34a',
    bright: '#86efac',
    dark: '#166534',
    glow: 'rgba(22, 163, 74, 0.34)',
    shape: 'square',
    nameEn: 'Jade Legion',
    nameVi: 'Quân Lục',
  },
};

export interface TeamColorDef {
  id: string;
  nameEn: string;
  nameVi: string;
  color: string;
  bright: string;
  dark: string;
  glow: string;
}

export const PLAYER_TEAM_COLORS: TeamColorDef[] = [
  {
    id: 'blue',
    nameEn: 'Royal Blue',
    nameVi: 'Xanh Hoàng Gia',
    color: '#2563eb',
    bright: '#93c5fd',
    dark: '#1e3a8a',
    glow: 'rgba(37, 99, 235, 0.36)',
  },
  {
    id: 'crimson',
    nameEn: 'Crimson Red',
    nameVi: 'Đỏ Rực Lửa',
    color: '#dc2626',
    bright: '#fca5a5',
    dark: '#991b1b',
    glow: 'rgba(220, 38, 38, 0.36)',
  },
  {
    id: 'gold',
    nameEn: 'Championship Gold',
    nameVi: 'Vàng Hoàng Kim',
    color: '#eab308',
    bright: '#fef08a',
    dark: '#a16207',
    glow: 'rgba(234, 179, 8, 0.36)',
  },
  {
    id: 'emerald',
    nameEn: 'Emerald Green',
    nameVi: 'Xanh Ngọc Lục',
    color: '#16a34a',
    bright: '#86efac',
    dark: '#166534',
    glow: 'rgba(22, 163, 74, 0.36)',
  },
  {
    id: 'violet',
    nameEn: 'Imperial Purple',
    nameVi: 'Tím Đế Vương',
    color: '#7c3aed',
    bright: '#ddd6fe',
    dark: '#4c1d95',
    glow: 'rgba(124, 58, 237, 0.36)',
  },
  {
    id: 'cyan',
    nameEn: 'Sky Cyan',
    nameVi: 'Xanh Thiên Thanh',
    color: '#06b6d4',
    bright: '#a5f3fc',
    dark: '#0e7490',
    glow: 'rgba(6, 182, 212, 0.36)',
  },
  {
    id: 'orange',
    nameEn: 'Flame Orange',
    nameVi: 'Cam Hỏa Tiễn',
    color: '#ea580c',
    bright: '#fed7aa',
    dark: '#9a3412',
    glow: 'rgba(234, 88, 12, 0.36)',
  },
  {
    id: 'obsidian',
    nameEn: 'Midnight Black',
    nameVi: 'Đen Huyền Bí',
    color: '#18181b',
    bright: '#e2e8f0',
    dark: '#09090b',
    glow: 'rgba(24, 24, 27, 0.34)',
  },
];

export interface ClubLogoDef {
  index: number;
  kind: NodeKind;
  code: string;
  nameEn: string;
  nameVi: string;
}

export const CLUB_LOGO_DEFS: ClubLogoDef[] = [
  { index: 0, kind: 'outpost', code: 'ATM', nameEn: 'Striped Shield FC', nameVi: 'Khiên Sọc Atletico' },
  { index: 1, kind: 'citadel', code: 'RMD', nameEn: 'Royal Crown FC', nameVi: 'Hoàng Gia Real' },
  { index: 2, kind: 'forge', code: 'BAY', nameEn: 'Bavaria Diamonds FC', nameVi: 'Hùm Xám Bavaria' },
  { index: 3, kind: 'spire', code: 'JUV', nameEn: 'Turin Oval FC', nameVi: 'Lão Phu Nhân Turin' },
  { index: 4, kind: 'artillery', code: 'ARS', nameEn: 'Gunner Cannon FC', nameVi: 'Pháo Thủ London' },
  { index: 5, kind: 'bastion', code: 'UTD', nameEn: 'Trident Devils FC', nameVi: 'Quỷ Đỏ Đinh Ba' },
  { index: 6, kind: 'sanctuary', code: 'MNC', nameEn: 'Lunar City FC', nameVi: 'Trăng Sao Thành Xanh' },
  { index: 7, kind: 'arsenal', code: 'FCB', nameEn: 'Catalan Cross FC', nameVi: 'Xứ Catalan FC' },
  { index: 8, kind: 'laser', code: 'INT', nameEn: 'Inter Star FC', nameVi: 'Ngôi Sao Inter' },
  { index: 9, kind: 'mortar', code: 'RIV', nameEn: 'Siege Sash FC', nameVi: 'Băng Chéo Dải Bạc' },
  { index: 10, kind: 'radar', code: 'EAG', nameEn: 'Golden Eagle FC', nameVi: 'Đại Bàng Vàng FC' },
  { index: 11, kind: 'bunker', code: 'CHV', nameEn: 'Hex Fortress FC', nameVi: 'Lục Giác Vương Miện' },
];

export const NODE_KIND_TO_LOGO_INDEX: Record<NodeKind, number> = {
  outpost: 0,
  citadel: 1,
  forge: 2,
  spire: 3,
  artillery: 4,
  bastion: 5,
  sanctuary: 6,
  arsenal: 7,
  laser: 8,
  mortar: 9,
  radar: 10,
  bunker: 11,
};

export function resolveFactionClubLogoIndex(
  faction: FactionId,
  playerLogoIndex = 0,
  matchSeed = 0
): number {
  const safePlayer = ((Math.floor(playerLogoIndex) % 12) + 12) % 12;
  if (faction === 'player' || faction === 'neutral') return safePlayer;

  const baseShift = Math.abs(Math.floor(matchSeed)) % 12;
  const pickDistinct = (step: number, used: Set<number>): number => {
    let idx = (safePlayer + step + baseShift) % 12;
    for (let guard = 0; guard < 12; guard++) {
      if (!used.has(idx)) {
        used.add(idx);
        return idx;
      }
      idx = (idx + 1) % 12;
    }
    return idx;
  };

  const used = new Set<number>([safePlayer]);
  const crimsonIdx = pickDistinct(4, used);
  if (faction === 'crimson') return crimsonIdx;
  const amberIdx = pickDistinct(8, used);
  if (faction === 'amber') return amberIdx;
  return pickDistinct(10, used);
}

export function getPlayerTeamVisual(colorId?: string): TeamColorDef {
  return PLAYER_TEAM_COLORS.find((c) => c.id === colorId) ?? PLAYER_TEAM_COLORS[0];
}

export function resolveFactionVisual(faction: FactionId, playerColorId?: string): FactionVisual {
  if (faction === 'neutral') return FACTION_VISUALS.neutral;

  const team = getPlayerTeamVisual(playerColorId);
  if (faction === 'player') {
    return {
      ...FACTION_VISUALS.player,
      color: team.color,
      bright: team.bright,
      dark: team.dark,
      glow: team.glow,
      nameEn: team.nameEn,
      nameVi: team.nameVi,
    };
  }

  const royalBlueOverride = {
    color: '#2563eb',
    bright: '#93c5fd',
    dark: '#1e3a8a',
    glow: 'rgba(37, 99, 235, 0.34)',
  };
  const violetOverride = {
    color: '#7c3aed',
    bright: '#ddd6fe',
    dark: '#4c1d95',
    glow: 'rgba(124, 58, 237, 0.34)',
  };

  // Guarantee all 4 factions have maximally distinct, non-clashing hues in every match
  if (faction === 'crimson') {
    if (team.id === 'crimson' || team.id === 'orange') {
      return { ...FACTION_VISUALS.crimson, ...royalBlueOverride };
    }
    return FACTION_VISUALS.crimson;
  }

  if (faction === 'amber') {
    if (team.id === 'gold') {
      return { ...FACTION_VISUALS.amber, ...royalBlueOverride };
    }
    if (team.id === 'orange') {
      return { ...FACTION_VISUALS.amber, ...violetOverride };
    }
    return FACTION_VISUALS.amber;
  }

  if (faction === 'emerald') {
    if (team.id === 'emerald' || team.id === 'cyan') {
      return { ...FACTION_VISUALS.emerald, ...(team.id === 'cyan' ? violetOverride : royalBlueOverride) };
    }
    return FACTION_VISUALS.emerald;
  }

  return FACTION_VISUALS[faction];
}

export interface Point2D {
  x: number;
  y: number;
}

export interface LandmassPolygon {
  points: Point2D[];
  fill?: string;
}

export interface RiverPath {
  points: Point2D[];
  width: number;
}

export interface BridgeSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width?: number;
}

export type TerrainZoneKind = 'highland' | 'forest' | 'marsh';

export interface TerrainZone {
  kind: TerrainZoneKind;
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
}

export type MapTerrainTheme =
  | 'tactical'
  | 'river'
  | 'urban'
  | 'sea'
  | 'ocean'
  | 'space'
  | 'planet';

export interface MapTerrain {
  theme: MapTerrainTheme;
  biome?: BattlefieldBiomeId;
  landmasses?: LandmassPolygon[];
  rivers?: RiverPath[];
  bridges?: BridgeSegment[];
  zones?: TerrainZone[];
  countryCode?: string;
}

export type MapCategory = 'campaign' | 'river' | 'world' | 'conquest' | 'endless';

export type FlexibleTerrainOption =
  | 'original'
  | 'auto_flex'
  | 'urban'
  | 'river_cross'
  | 'sea'
  | 'archipelago'
  | 'highland_ridge'
  | 'space'
  | 'planet';

export type BattlefieldBiomeId =
  | 'parchment'
  | 'meadow'
  | 'alpine'
  | 'desert'
  | 'dusk'
  | 'steel'
  | 'urban'
  | 'sea'
  | 'ocean'
  | 'lagoon'
  | 'space'
  | 'planet';

export interface BattlefieldBiomeDef {
  id: BattlefieldBiomeId;
  nameEn: string;
  nameVi: string;
  bgInner: string;
  bgMid: string;
  bgOuter: string;
  accent: string;
  inkTint: string;
  landFill: string;
  motif: 'rings' | 'contours' | 'dunes' | 'grid' | 'waves' | 'city' | 'space' | 'planet';
  isDark?: boolean;
}

export const BATTLEFIELD_BIOMES: Record<BattlefieldBiomeId, BattlefieldBiomeDef> = {
  parchment: {
    id: 'parchment',
    nameEn: 'Sunlit Atlas',
    nameVi: 'Đồng Bằng Nắng',
    bgInner: '#f3efe2',
    bgMid: '#e5e0cf',
    bgOuter: '#cec7b1',
    accent: '#b45309',
    inkTint: 'rgba(82, 74, 56, 0.14)',
    landFill: '#f4f0e3',
    motif: 'rings',
  },
  meadow: {
    id: 'meadow',
    nameEn: 'Verdant Valley',
    nameVi: 'Thảo Nguyên Xanh',
    bgInner: '#edf3e3',
    bgMid: '#dae5cb',
    bgOuter: '#bccba9',
    accent: '#15803d',
    inkTint: 'rgba(38, 72, 42, 0.13)',
    landFill: '#eff4e7',
    motif: 'contours',
  },
  alpine: {
    id: 'alpine',
    nameEn: 'Alpine Tundra',
    nameVi: 'Cao Nguyên Tuyết',
    bgInner: '#f1f6fb',
    bgMid: '#dfe9f4',
    bgOuter: '#c2d3e6',
    accent: '#1d4ed8',
    inkTint: 'rgba(30, 58, 102, 0.13)',
    landFill: '#f4f8fc',
    motif: 'contours',
  },
  desert: {
    id: 'desert',
    nameEn: 'Ochre Dunes',
    nameVi: 'Sa Mạc Nắng Gắt',
    bgInner: '#f8edd8',
    bgMid: '#ebd5b2',
    bgOuter: '#d3b588',
    accent: '#c2410c',
    inkTint: 'rgba(112, 68, 28, 0.14)',
    landFill: '#f9f0df',
    motif: 'dunes',
  },
  dusk: {
    id: 'dusk',
    nameEn: 'Crimson Mesa',
    nameVi: 'Hẻm Núi Hoàng Hôn',
    bgInner: '#f5e7de',
    bgMid: '#e6cdc0',
    bgOuter: '#cbb0a0',
    accent: '#be123c',
    inkTint: 'rgba(104, 42, 48, 0.13)',
    landFill: '#f7ece5',
    motif: 'dunes',
  },
  steel: {
    id: 'steel',
    nameEn: 'Iron Bastion',
    nameVi: 'Thành Lũy Thép',
    bgInner: '#eef2f6',
    bgMid: '#dce2ea',
    bgOuter: '#c1cbd8',
    accent: '#334155',
    inkTint: 'rgba(30, 41, 59, 0.14)',
    landFill: '#f1f5f9',
    motif: 'grid',
  },
  urban: {
    id: 'urban',
    nameEn: 'Metro Grid',
    nameVi: 'Đô Thị Hiện Đại',
    bgInner: '#edf0f4',
    bgMid: '#d9e0e8',
    bgOuter: '#bcc6d2',
    accent: '#334155',
    inkTint: 'rgba(30, 41, 59, 0.16)',
    landFill: '#f4f6f8',
    motif: 'city',
  },
  sea: {
    id: 'sea',
    nameEn: 'Coastal Sea',
    nameVi: 'Biển Duyên Hải',
    bgInner: '#98dce6',
    bgMid: '#63b8c9',
    bgOuter: '#35849c',
    accent: '#0284c7',
    inkTint: 'rgba(14, 58, 76, 0.14)',
    landFill: '#f5efdc',
    motif: 'waves',
  },
  ocean: {
    id: 'ocean',
    nameEn: 'Deep Ocean',
    nameVi: 'Đại Dương Sâu',
    bgInner: '#7cb8d4',
    bgMid: '#4c8bab',
    bgOuter: '#27597a',
    accent: '#0369a1',
    inkTint: 'rgba(14, 34, 54, 0.16)',
    landFill: '#f3efe2',
    motif: 'waves',
  },
  lagoon: {
    id: 'lagoon',
    nameEn: 'Emerald Strait',
    nameVi: 'Eo Biển Ngọc',
    bgInner: '#a8e1dc',
    bgMid: '#70bdb7',
    bgOuter: '#428c88',
    accent: '#0f766e',
    inkTint: 'rgba(17, 58, 56, 0.13)',
    landFill: '#f4f2e8',
    motif: 'waves',
  },
  space: {
    id: 'space',
    nameEn: 'Deep Space',
    nameVi: 'Vũ Trụ Thẳm',
    bgInner: '#131d3d',
    bgMid: '#0a1026',
    bgOuter: '#050814',
    accent: '#0284c7',
    inkTint: 'rgba(148, 197, 255, 0.16)',
    landFill: '#24314f',
    motif: 'space',
    isDark: true,
  },
  planet: {
    id: 'planet',
    nameEn: 'Exoplanet Surface',
    nameVi: 'Hành Tinh Xa Lạ',
    bgInner: '#341e33',
    bgMid: '#211224',
    bgOuter: '#120816',
    accent: '#ea580c',
    inkTint: 'rgba(253, 186, 116, 0.16)',
    landFill: '#4d2f44',
    motif: 'planet',
    isDark: true,
  },
};

export function getBattlefieldBiome(input?: {
  sectorId?: string;
  index?: number;
  category?: MapCategory;
  terrain?: MapTerrain;
}): BattlefieldBiomeDef {
  if (!input) return BATTLEFIELD_BIOMES.parchment;

  if (input.terrain?.biome && BATTLEFIELD_BIOMES[input.terrain.biome]) {
    return BATTLEFIELD_BIOMES[input.terrain.biome];
  }

  let hash = input.index ?? 0;
  if (input.sectorId) {
    for (let i = 0; i < input.sectorId.length; i++) {
      hash = (hash * 31 + input.sectorId.charCodeAt(i)) % 997;
    }
  }

  const theme = input.terrain?.theme;
  if (theme === 'urban') return BATTLEFIELD_BIOMES.urban;
  if (theme === 'sea') return BATTLEFIELD_BIOMES.sea;
  if (theme === 'space') return BATTLEFIELD_BIOMES.space;
  if (theme === 'planet') return BATTLEFIELD_BIOMES.planet;
  if (theme === 'ocean') {
    return hash % 3 === 1 ? BATTLEFIELD_BIOMES.lagoon : BATTLEFIELD_BIOMES.ocean;
  }

  const landPool: BattlefieldBiomeId[] =
    input.category === 'river'
      ? ['meadow', 'parchment', 'alpine', 'dusk', 'desert', 'steel']
      : input.category === 'conquest' || input.category === 'endless'
        ? ['steel', 'desert', 'meadow', 'alpine', 'dusk', 'parchment']
        : ['parchment', 'meadow', 'desert', 'alpine', 'dusk', 'steel'];

  const picked = landPool[Math.abs(hash) % landPool.length];
  return BATTLEFIELD_BIOMES[picked];
}

export type UpgradeKey =
  | 'speed'
  | 'production'
  | 'garrison'
  | 'armor'
  | 'capacity'
  | 'discount'
  | 'artillery'
  | 'weapons'
  | 'laserTech';

export type PlayerUpgrades = Record<UpgradeKey, number>;

export const DEFAULT_UPGRADES: PlayerUpgrades = {
  speed: 0,
  production: 0,
  garrison: 0,
  armor: 0,
  capacity: 0,
  discount: 0,
  artillery: 0,
  weapons: 0,
  laserTech: 0,
};

export const WEAPON_UPGRADE_KEYS: UpgradeKey[] = ['artillery', 'weapons', 'laserTech'];
export const MAX_WEAPON_UPGRADE_POINTS = 5;
export const WEAPON_TIER_REQUIRED_CLEARS = [3, 8, 15] as const;

export interface UpgradeDefinition {
  key: UpgradeKey;
  category: 'army' | 'weapon';
  maxLevel: number;
  costs: number[];
  bonusPerLevel: number;
  unitSuffix: string;
  nameEn: string;
  nameVi: string;
  descEn: string;
  descVi: string;
}

export const UPGRADE_DEFS: UpgradeDefinition[] = [
  {
    key: 'speed',
    category: 'army',
    maxLevel: 5,
    costs: [100, 180, 290, 440, 650],
    bonusPerLevel: 4,
    unitSuffix: '%',
    nameEn: 'March Velocity',
    nameVi: 'Tốc Độ Hành Quân',
    descEn: 'Slightly increases movement speed of your marching dots.',
    descVi: 'Tăng nhẹ tốc độ di chuyển của toàn bộ chấm quân khi xuất kích.',
  },
  {
    key: 'production',
    category: 'army',
    maxLevel: 5,
    costs: [120, 220, 340, 500, 720],
    bonusPerLevel: 5,
    unitSuffix: '%',
    nameEn: 'Rapid Mobilization',
    nameVi: 'Tốc Độ Sinh Quân',
    descEn: 'Your houses generate new soldiers steadily faster.',
    descVi: 'Các ngôi nhà căn cứ của bạn sản sinh quân ổn định nhanh hơn.',
  },
  {
    key: 'garrison',
    category: 'army',
    maxLevel: 5,
    costs: [110, 200, 320, 460, 660],
    bonusPerLevel: 2,
    unitSuffix: '',
    nameEn: 'Starting Garrison',
    nameVi: 'Quân Khởi Đầu',
    descEn: 'Adds extra starting soldiers to every blue base at match start.',
    descVi: 'Cộng thêm quân sẵn có cho mọi căn cứ xanh khi bắt đầu trận.',
  },
  {
    key: 'armor',
    category: 'army',
    maxLevel: 5,
    costs: [110, 200, 310, 450, 640],
    bonusPerLevel: 5,
    unitSuffix: '%',
    nameEn: 'Reinforced Walls',
    nameVi: 'Giáp Căn Cứ',
    descEn: 'Your houses resist incoming attacks with stronger defense.',
    descVi: 'Tăng sức phòng thủ cho toàn bộ ngôi nhà căn cứ của bạn.',
  },
  {
    key: 'capacity',
    category: 'army',
    maxLevel: 5,
    costs: [95, 170, 270, 400, 580],
    bonusPerLevel: 7,
    unitSuffix: '%',
    nameEn: 'Expanded Barracks',
    nameVi: 'Sức Chứa Căn Cứ',
    descEn: 'Raises maximum troop capacity across all your houses.',
    descVi: 'Tăng giới hạn chứa quân tối đa của mỗi căn cứ.',
  },
  {
    key: 'discount',
    category: 'army',
    maxLevel: 5,
    costs: [105, 190, 300, 440, 620],
    bonusPerLevel: 2,
    unitSuffix: '',
    nameEn: 'Master Builders',
    nameVi: 'Giảm Phí Nâng Nhà',
    descEn: 'Reduces unit cost needed to upgrade houses to Lv 2 & Lv 3.',
    descVi: 'Giảm số quân cần dùng để nâng cấp nhà lên cấp 2 và cấp 3.',
  },
  {
    key: 'artillery',
    category: 'weapon',
    maxLevel: 3,
    costs: [220, 420, 720],
    bonusPerLevel: 6,
    unitSuffix: '%',
    nameEn: 'Heavy Artillery & Mortar',
    nameVi: 'Pháo Tầm Xa & Pháo Cối',
    descEn: 'Moderately boosts artillery & mortar fire rate, range, and shell power (capped Lv 3).',
    descVi: 'Tăng vừa phải tốc bắn, tầm bắn và sát thương Pháo & Pháo Cối (giới hạn cấp 3).',
  },
  {
    key: 'weapons',
    category: 'weapon',
    maxLevel: 3,
    costs: [260, 480, 820],
    bonusPerLevel: 6,
    unitSuffix: '%',
    nameEn: 'Tactical Ordnance',
    nameVi: 'Kho Vũ Khí Chiến Thuật',
    descEn: 'Moderately tunes tactical weapons & energy recharge without breaking balance (capped Lv 3).',
    descVi: 'Điều chỉnh vừa phải sát thương vũ khí & hồi năng lượng để giữ cân bằng (giới hạn cấp 3).',
  },
  {
    key: 'laserTech',
    category: 'weapon',
    maxLevel: 3,
    costs: [220, 420, 720],
    bonusPerLevel: 6,
    unitSuffix: '%',
    nameEn: 'Prism & Radar Tech',
    nameVi: 'Công Nghệ Laser & Radar',
    descEn: 'Moderately boosts Laser Prism fire cadence and War Beacon allied aura (capped Lv 3).',
    descVi: 'Tăng vừa phải tốc bắn Tháp Laser và hiệu ứng Đài Chỉ Huy (giới hạn cấp 3).',
  },
];

export interface WeaponDefinition {
  id: WeaponId;
  energyCost: number;
  cooldownSec: number;
  radius: number;
  nameEn: string;
  nameVi: string;
  shortEn: string;
  shortVi: string;
  descEn: string;
  descVi: string;
  accent: string;
}

export const WEAPON_DEFS: WeaponDefinition[] = [
  {
    id: 'airstrike',
    energyCost: 24,
    cooldownSec: 10,
    radius: 92,
    nameEn: 'Artillery Airstrike',
    nameVi: 'Không Kích Pháo',
    shortEn: 'Strike',
    shortVi: 'Không kích',
    descEn: 'Rains 4 tactical shells on the target zone, disrupting enemy squads and softening garrisons.',
    descVi: 'Trút 4 quả đạn pháo xuống vùng chọn, tiêu diệt đội hình địch và làm suy yếu chốt.',
    accent: '#ef4444',
  },
  {
    id: 'emp',
    energyCost: 20,
    cooldownSec: 11,
    radius: 115,
    nameEn: 'EMP Freeze Pulse',
    nameVi: 'Xung EMP Đóng Băng',
    shortEn: 'EMP',
    shortVi: 'EMP',
    descEn: 'Freezes enemy squads and disables enemy turrets in the blast zone for ~4.2s.',
    descVi: 'Đóng băng quân địch & vô hiệu hóa tháp pháo trong ~4.2 giây.',
    accent: '#06b6d4',
  },
  {
    id: 'orbital',
    energyCost: 34,
    cooldownSec: 15,
    radius: 62,
    nameEn: 'Orbital Laser',
    nameVi: 'Tia Laser Quỹ Đạo',
    shortEn: 'Laser',
    shortVi: 'Laser',
    descEn: 'Focused beam that breaks enemy marching waves and weakens fortified nodes.',
    descVi: 'Chiếu tia laser phá cụm quân địch và bào mòn phòng tuyến đối phương.',
    accent: '#8b5cf6',
  },
  {
    id: 'paratroop',
    energyCost: 26,
    cooldownSec: 12,
    radius: 60,
    nameEn: 'Paratroop Drop',
    nameVi: 'Chi Viện Nhảy Dù',
    shortEn: 'Drop',
    shortVi: 'Nhảy dù',
    descEn: 'Deploys a tactical blue paratroop squad onto any friendly or contested node.',
    descVi: 'Thả biệt đội lính dù xanh xuống tiếp viện hoặc đánh úp mục tiêu.',
    accent: '#2563eb',
  },
  {
    id: 'minefield',
    energyCost: 16,
    cooldownSec: 10,
    radius: 88,
    nameEn: 'Proximity Minefield',
    nameVi: 'Bãi Mìn Cảm Ứng',
    shortEn: 'Mines',
    shortVi: 'Bãi mìn',
    descEn: 'Plants 3 armed proximity mines that detonate when enemy squads cross them.',
    descVi: 'Gài 3 quả mìn cảm ứng phát nổ chặn bước quân địch hành quân đi qua.',
    accent: '#ea580c',
  },
  {
    id: 'frenzy',
    energyCost: 22,
    cooldownSec: 13,
    radius: 110,
    nameEn: 'War Cry & Iron Shield',
    nameVi: 'Xung Phong & Giáp Thép',
    shortEn: 'Frenzy',
    shortVi: 'Xung phong',
    descEn: 'Rallies friendly bases & units in the zone: +28% armor/power and +22% speed for 5.5s.',
    descVi: 'Cường hóa nhà & quân đồng minh trong vùng: +28% giáp/sức đánh và +22% tốc độ trong 5.5s.',
    accent: '#d97706',
  },
];

export interface NodeBlueprint {
  x: number; // virtual 1200 x 680 space
  y: number;
  owner: FactionId;
  units: number;
  kind: NodeKind;
  level?: 1 | 2 | 3;
}

export interface CampaignSector {
  id: string;
  index: number;
  category: MapCategory;
  nameEn: string;
  nameVi: string;
  subtitleEn: string;
  subtitleVi: string;
  difficulty: Difficulty;
  parTimeSec: number;
  factionsCount: 2 | 3 | 4;
  nodes: NodeBlueprint[];
  terrain?: MapTerrain;
}

export type SkirmishTerrainPreset =
  | 'auto_flex'
  | 'plains'
  | 'tactical'
  | 'urban'
  | 'river'
  | 'sea'
  | 'archipelago'
  | 'space'
  | 'planet'
  | 'all';

export interface SkirmishConfig {
  factionsCount: 2 | 3 | 4;
  mapSize: MapSize;
  difficulty: Difficulty;
  mapStyle: MapStyle;
  hasRiver: boolean;
  terrainPreset?: SkirmishTerrainPreset;
  startingEnergy?: 'standard' | 'high';
  enableCrates?: boolean;
}

export interface ActiveMatchMeta {
  mode: 'campaign' | 'skirmish' | 'endless';
  sectorId: string;
  sectorIndex?: number;
  category?: MapCategory;
  titleEn: string;
  titleVi: string;
  difficulty: Difficulty;
  parTimeSec: number;
  factionsCount: 2 | 3 | 4;
  skirmishConfig?: SkirmishConfig;
  terrain?: MapTerrain;
  customSeed?: number;
  flexibleTerrain?: FlexibleTerrainOption;
  doctrine?: CommanderDoctrineId;
}

export interface GameNode {
  id: number;
  x: number;
  y: number;
  radius: number;
  owner: FactionId;
  units: number;
  kind: NodeKind;
  level: 1 | 2 | 3;
  prodProgress: number; // 0..1 visual arc
  pulseScale: number; // spring scale bounce
  hitFlash: number; // 0..1 white impact flash
  captureRing: number; // 0..1 ring expand
  turretAngle?: number; // rotating barrel angle for artillery
  fireCooldown?: number; // seconds until next artillery shell
  recoil?: number; // 0..1 barrel kickback after firing
  muzzleFlash?: number; // 0..1 glowing muzzle blast
  telegraph?: {
    targetId: number;
    remaining: number;
    duration: number;
  };
  rallyTargetId?: number | null;
  rallyTimer?: number;
  fortifySec?: number; // seconds garrisoned without dispatching (entrenchment armor)
  lastHitFromId?: number;
  lastHitAt?: number;
  lastHitFaction?: FactionId;
}

export interface ArtilleryShell {
  id: number;
  owner: FactionId;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetNodeId: number | null;
  progress: number; // 0..1
  duration: number; // flight time in seconds
  arcHeight: number; // visual altitude peak
  damage: number;
  splashRadius: number;
  alive: boolean;
  trail: { x: number; y: number }[];
}

export interface ScorchMark {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface SquadUnit {
  id: number;
  owner: FactionId;
  fromId: number;
  targetId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  angle: number;
  alive: boolean;
  trailX: number;
  trailY: number;
  power: number; // combat strength per unit (diamond/crescent > 1)
  hp: number; // remaining mid-field combat health
  maxHp: number;
  buffed?: boolean; // rallied by War Cry & Iron Shield
  shape: UnitShape;
  formation?: MarchFormation;
  squadId?: number;
  isSquadLeader?: boolean;
  lateralOffset?: number;
  aimOffsetX?: number;
  aimOffsetY?: number;
  waypointX?: number;
  waypointY?: number;
  waypointReached?: boolean;
}

export interface PendingDispatch {
  owner: FactionId;
  fromId: number;
  targetId: number;
  remainingUnits: number;
  totalUnits: number;
  spawnedUnits: number;
  speed: number;
  power: number;
  shape: UnitShape;
  formation: MarchFormation;
  interval: number;
  timer: number;
  laneOffset: number;
  batchId: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface HudSnapshot {
  elapsedSec: number;
  factionUnits: Record<FactionId, number>;
  factionNodes: Record<FactionId, number>;
  activeFactions: FactionId[];
  selectedCount: number;
  upgradeableCount: number;
  playerUnitsSent: number;
  playerNodesCaptured: number;
  firstMoveMade: boolean;
  zoom: number;
  weaponEnergy: number;
  maxWeaponEnergy: number;
  activeWeapon: WeaponId | null;
  weaponCooldowns: Record<WeaponId, number>;
  weatherType: WeatherType;
  weatherIntensity: number;
  weatherSpeedMultiplier: number;
  comboCount: number;
  morale: number;
  moraleTier: 0 | 1 | 2 | 3 | 4;
  rallyArmed: boolean;
  selectedRallyCount: number;
  formation: MarchFormation;
  airMode: boolean;
  fighterCooldown: number;
  activeAircraftCount: number;
  mapTheme: MapRenderTheme;
  nodeSizePreset: NodeSizePreset;
  isPortraitRotated: boolean;
  overdriveSec: number;
  supplyCrateCount: number;
  nodeNumberInput?: string;
  showNodeNumbers?: boolean;
  doctrine?: CommanderDoctrineId;
  airliftCost?: number;
  fighterCost?: number;
  isLastStand?: boolean;
  isOverextended?: boolean;
  inspectedNode: {
    id: number;
    kind: NodeKind;
    level: 1 | 2 | 3;
    units: number;
    cap: number;
    rate: number;
    owner: FactionId;
    hasRally: boolean;
    terrain?: TerrainZoneKind | null;
  } | null;
}

export interface MatchOutcome {
  won: boolean;
  meta: ActiveMatchMeta;
  elapsedSec: number;
  playerUnitsRemaining: number;
  playerNodesRemaining: number;
  totalNodes: number;
  unitsSent: number;
  nodesCaptured: number;
  upgradesDone: number;
  score: number;
  stars: 0 | 1 | 2 | 3;
  coinsEarned: number;
  ratingDelta: number;
  newRating: number;
  previousDivision: DivisionId;
  newDivision: DivisionId;
  newRank: number;
  previousRank: number;
  isNewBestTime: boolean;
  isNewBestScore: boolean;
  matchId?: string;
  hasReplay?: boolean;
  highlightCount?: number;
}

export interface MapRecord {
  sectorId: string;
  bestTimeSec: number;
  bestScore: number;
  stars: 1 | 2 | 3;
  clears: number;
  updatedAt: number;
}

export interface MatchHistoryItem {
  id: string;
  timestamp: number;
  mode: 'campaign' | 'skirmish' | 'endless';
  sectorId: string;
  titleEn: string;
  titleVi: string;
  difficulty: Difficulty;
  won: boolean;
  elapsedSec: number;
  score: number;
  ratingDelta: number;
  nodesCaptured: number;
  unitsSent: number;
  hasReplay?: boolean;
  highlightCount?: number;
}

export type ReplayHighlightKind =
  | 'assault'
  | 'capture'
  | 'heavy_capture'
  | 'weapon'
  | 'crate'
  | 'airlift'
  | 'victory';

export interface ReplayNodeMeta {
  id: number;
  x: number;
  y: number;
  r: number;
  kind: NodeKind;
}

/**
 * Compact node snapshot aligned by index to `nodesMeta`:
 * [ownerCode (0=neutral,1=player,2=crimson,3=amber,4=emerald), unitsInt, level]
 */
export type ReplayNodeTuple = [number, number, 1 | 2 | 3];

export interface ReplayKeyframe {
  t: number;
  n: ReplayNodeTuple[];
}

export interface ReplayDispatchEvent {
  t: number;
  fromId: number;
  toId: number;
  owner: FactionId;
  count: number;
  air?: boolean;
  dur: number;
}

export interface ReplayStrikeEvent {
  t: number;
  weapon: WeaponId;
  owner: FactionId;
  x: number;
  y: number;
  r: number;
}

export interface ReplayHighlight {
  t: number;
  kind: ReplayHighlightKind;
  x: number;
  y: number;
  owner?: FactionId;
  weaponId?: WeaponId;
  units?: number;
  titleEn: string;
  titleVi: string;
}

export interface MatchReplay {
  id: string;
  timestamp: number;
  mode: 'campaign' | 'skirmish' | 'endless';
  sectorId: string;
  sectorIndex?: number;
  category?: MapCategory;
  titleEn: string;
  titleVi: string;
  difficulty: Difficulty;
  won: boolean;
  durationSec: number;
  stars: 0 | 1 | 2 | 3;
  score: number;
  playerColorId: string;
  clubLogoIndex: number;
  matchSeed: number;
  activeFactions: FactionId[];
  worldW: number;
  worldH: number;
  terrain?: MapTerrain;
  terrainZones?: TerrainZone[];
  nodesMeta: ReplayNodeMeta[];
  keyframes: ReplayKeyframe[];
  dispatches: ReplayDispatchEvent[];
  strikes: ReplayStrikeEvent[];
  highlights: ReplayHighlight[];
}

export interface RivalCommander {
  id: string;
  callsign: string;
  tag: string;
  rating: number;
  wins: number;
  matches: number;
  avgTimeSec: number;
  totalCaptures: number;
  emblemIndex: number;
}

export interface PlayerProfile {
  callsign: string;
  emblemIndex: number;
  clubLogoIndex?: number;
  playerColorId?: string;
  rating: number;
  peakRating: number;
  gold: number;
  upgrades: PlayerUpgrades;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  totalCaptures: number;
  totalUnitsSent: number;
  totalScore: number;
  avgWinTimeSec: number;
  language: Language;
  muted: boolean;
  musicMuted?: boolean;
  radioMuted?: boolean;
  deviceProfile?: 'auto' | 'iphone_pro' | 'iphone_standard' | 'android_flagship' | 'tablet_desktop';
  orientationPreference?: 'auto' | 'landscape' | 'portrait';
  batterySaver?: boolean;
  doctrine?: CommanderDoctrineId;
  endlessBestFloor?: number;
  endlessUnlockedFloor?: number;
}

export interface OfflineSaveData {
  version: number;
  profile: PlayerProfile;
  rivals: RivalCommander[];
  mapRecords: Record<string, MapRecord>;
  history: MatchHistoryItem[];
  dailyState?: DailyMissionsState;
}

export interface LeaderboardRow {
  id: string;
  rank: number;
  callsign: string;
  tag: string;
  isPlayer: boolean;
  rating: number;
  division: DivisionId;
  wins: number;
  matches: number;
  winRate: number;
  avgTimeSec: number;
  totalCaptures: number;
  emblemIndex: number;
}

export const NODE_STATS: Record<
  NodeKind,
  {
    baseRadius: number;
    baseCap: number;
    baseRate: number; // units per second
    defenseMult: number; // >1 means harder to capture
    speedMult: number; // flight speed multiplier
    powerMult: number; // combat/capture power per unit
    unitShape: UnitShape;
  }
> = {
  outpost: {
    baseRadius: 31,
    baseCap: 60,
    baseRate: 1.45,
    defenseMult: 1.0,
    speedMult: 1.0,
    powerMult: 1.0,
    unitShape: 'circle',
  },
  citadel: {
    baseRadius: 36,
    baseCap: 90,
    baseRate: 1.35,
    defenseMult: 1.38,
    speedMult: 0.92,
    powerMult: 1.15,
    unitShape: 'diamond',
  },
  forge: {
    baseRadius: 32,
    baseCap: 70,
    baseRate: 2.35,
    defenseMult: 0.92,
    speedMult: 1.0,
    powerMult: 1.0,
    unitShape: 'circle',
  },
  spire: {
    baseRadius: 30,
    baseCap: 55,
    baseRate: 1.35,
    defenseMult: 0.96,
    speedMult: 1.28,
    powerMult: 0.96,
    unitShape: 'triangle',
  },
  artillery: {
    baseRadius: 34,
    baseCap: 65,
    baseRate: 1.12,
    defenseMult: 1.18,
    speedMult: 0.94,
    powerMult: 1.05,
    unitShape: 'circle',
  },
  bastion: {
    baseRadius: 34,
    baseCap: 80,
    baseRate: 1.24,
    defenseMult: 1.28,
    speedMult: 0.88,
    powerMult: 1.24,
    unitShape: 'diamond',
  },
  sanctuary: {
    baseRadius: 32,
    baseCap: 66,
    baseRate: 1.5,
    defenseMult: 1.08,
    speedMult: 1.12,
    powerMult: 1.14,
    unitShape: 'crescent',
  },
  arsenal: {
    baseRadius: 32,
    baseCap: 64,
    baseRate: 1.62,
    defenseMult: 0.98,
    speedMult: 1.22,
    powerMult: 1.06,
    unitShape: 'triangle',
  },
  laser: {
    baseRadius: 33,
    baseCap: 62,
    baseRate: 1.2,
    defenseMult: 1.12,
    speedMult: 1.18,
    powerMult: 1.1,
    unitShape: 'triangle',
  },
  mortar: {
    baseRadius: 35,
    baseCap: 74,
    baseRate: 1.08,
    defenseMult: 1.24,
    speedMult: 0.9,
    powerMult: 1.2,
    unitShape: 'diamond',
  },
  radar: {
    baseRadius: 33,
    baseCap: 68,
    baseRate: 1.48,
    defenseMult: 1.06,
    speedMult: 1.16,
    powerMult: 1.16,
    unitShape: 'crescent',
  },
  bunker: {
    baseRadius: 35,
    baseCap: 100,
    baseRate: 1.18,
    defenseMult: 1.5,
    speedMult: 0.86,
    powerMult: 1.22,
    unitShape: 'diamond',
  },
};

export const UPGRADE_COST: Record<1 | 2, number> = {
  1: 22,
  2: 44,
};

export const LEVEL_MULTIPLIER: Record<1 | 2 | 3, { cap: number; rate: number }> = {
  1: { cap: 1.0, rate: 1.0 },
  2: { cap: 1.32, rate: 1.26 },
  3: { cap: 1.65, rate: 1.52 },
};

export const DIFFICULTY_PARAMS: Record<
  Difficulty,
  {
    aiDecisionInterval: number;
    aiAggression: number;
    aiUpgradeChance: number;
    aiProdMult: number;
    scoreMult: number;
    rpBonus: number;
  }
> = {
  easy: {
    aiDecisionInterval: 4.1,
    aiAggression: 0.48,
    aiUpgradeChance: 0.16,
    aiProdMult: 0.85,
    scoreMult: 1.0,
    rpBonus: 18,
  },
  normal: {
    aiDecisionInterval: 3.1,
    aiAggression: 0.68,
    aiUpgradeChance: 0.3,
    aiProdMult: 0.98,
    scoreMult: 1.35,
    rpBonus: 28,
  },
  hard: {
    aiDecisionInterval: 2.35,
    aiAggression: 0.82,
    aiUpgradeChance: 0.44,
    aiProdMult: 1.05,
    scoreMult: 1.75,
    rpBonus: 42,
  },
  grandmaster: {
    aiDecisionInterval: 1.75,
    aiAggression: 0.94,
    aiUpgradeChance: 0.58,
    aiProdMult: 1.12,
    scoreMult: 2.25,
    rpBonus: 58,
  },
};

export const DIVISIONS: {
  id: DivisionId;
  minRating: number;
  color: string;
  accent: string;
  nameEn: string;
  nameVi: string;
}[] = [
  { id: 'bronze', minRating: 0, color: '#c27849', accent: '#7c4a2a', nameEn: 'Bronze', nameVi: 'Đồng' },
  { id: 'silver', minRating: 1000, color: '#94a3b8', accent: '#475569', nameEn: 'Silver', nameVi: 'Bạc' },
  { id: 'gold', minRating: 1400, color: '#eab308', accent: '#854d0e', nameEn: 'Gold', nameVi: 'Vàng' },
  { id: 'platinum', minRating: 1800, color: '#38bdf8', accent: '#0369a1', nameEn: 'Platinum', nameVi: 'Bạch Kim' },
  { id: 'diamond', minRating: 2200, color: '#818cf8', accent: '#4338ca', nameEn: 'Diamond', nameVi: 'Kim Cương' },
  { id: 'grandmaster', minRating: 2600, color: '#f43f5e', accent: '#9f1239', nameEn: 'Grandmaster', nameVi: 'Đại Cao Thủ' },
];

export function getDivisionForRating(rating: number) {
  for (let i = DIVISIONS.length - 1; i >= 0; i--) {
    if (rating >= DIVISIONS[i].minRating) return DIVISIONS[i];
  }
  return DIVISIONS[0];
}
