import {
  ActiveMatchMeta,
  CommanderDoctrineId,
  DEFAULT_UPGRADES,
  DIFFICULTY_PARAMS,
  DailyMission,
  DailyMissionsState,
  LeaderboardRow,
  MAX_WEAPON_UPGRADE_POINTS,
  MatchHistoryItem,
  MatchOutcome,
  MatchReplay,
  OfflineSaveData,
  PlayerProfile,
  PlayerUpgrades,
  RivalCommander,
  UPGRADE_DEFS,
  UpgradeKey,
  WEAPON_TIER_REQUIRED_CLEARS,
  WEAPON_UPGRADE_KEYS,
  getDivisionForRating,
} from './types';

const STORAGE_KEY = 'point_war_offline_save_v1';
const REPLAY_STORAGE_KEY = 'point_war_replays_v1';
const MAX_STORED_REPLAYS = 14;

const INITIAL_RIVALS: RivalCommander[] = [
  { id: 'ai-01', callsign: 'Kestrel_VN', tag: 'VN', rating: 2790, wins: 142, matches: 168, avgTimeSec: 54, totalCaptures: 1840, emblemIndex: 0 },
  { id: 'ai-02', callsign: 'Valkyrie', tag: 'JP', rating: 2685, wins: 128, matches: 156, avgTimeSec: 58, totalCaptures: 1690, emblemIndex: 1 },
  { id: 'ai-03', callsign: 'IronClad', tag: 'KR', rating: 2540, wins: 115, matches: 146, avgTimeSec: 61, totalCaptures: 1510, emblemIndex: 2 },
  { id: 'ai-04', callsign: 'SableFang', tag: 'US', rating: 2420, wins: 104, matches: 138, avgTimeSec: 64, totalCaptures: 1405, emblemIndex: 3 },
  { id: 'ai-05', callsign: 'MekongFox', tag: 'VN', rating: 2310, wins: 96, matches: 131, avgTimeSec: 66, totalCaptures: 1285, emblemIndex: 4 },
  { id: 'ai-06', callsign: 'BastionZero', tag: 'DE', rating: 2215, wins: 91, matches: 129, avgTimeSec: 69, totalCaptures: 1190, emblemIndex: 5 },
  { id: 'ai-07', callsign: 'NordicLance', tag: 'SE', rating: 2110, wins: 84, matches: 122, avgTimeSec: 71, totalCaptures: 1120, emblemIndex: 0 },
  { id: 'ai-08', callsign: 'RedVector', tag: 'SG', rating: 2015, wins: 78, matches: 118, avgTimeSec: 73, totalCaptures: 1030, emblemIndex: 1 },
  { id: 'ai-09', callsign: 'CobaltNine', tag: 'VN', rating: 1920, wins: 73, matches: 113, avgTimeSec: 75, totalCaptures: 970, emblemIndex: 2 },
  { id: 'ai-10', callsign: 'TacticianX', tag: 'FR', rating: 1835, wins: 67, matches: 108, avgTimeSec: 77, totalCaptures: 910, emblemIndex: 3 },
  { id: 'ai-11', callsign: 'StoneWall', tag: 'UK', rating: 1745, wins: 62, matches: 104, avgTimeSec: 81, totalCaptures: 845, emblemIndex: 4 },
  { id: 'ai-12', callsign: 'HaiPhongOps', tag: 'VN', rating: 1660, wins: 58, matches: 98, avgTimeSec: 82, totalCaptures: 790, emblemIndex: 5 },
  { id: 'ai-13', callsign: 'ApexForge', tag: 'AU', rating: 1585, wins: 53, matches: 93, avgTimeSec: 84, totalCaptures: 735, emblemIndex: 0 },
  { id: 'ai-14', callsign: 'RookGambit', tag: 'CA', rating: 1505, wins: 49, matches: 89, avgTimeSec: 87, totalCaptures: 680, emblemIndex: 1 },
  { id: 'ai-15', callsign: 'Vanguard_07', tag: 'TH', rating: 1425, wins: 45, matches: 84, avgTimeSec: 89, totalCaptures: 620, emblemIndex: 2 },
  { id: 'ai-16', callsign: 'DeltaStrike', tag: 'VN', rating: 1350, wins: 41, matches: 79, avgTimeSec: 91, totalCaptures: 575, emblemIndex: 3 },
  { id: 'ai-17', callsign: 'CitadelOps', tag: 'PL', rating: 1280, wins: 37, matches: 74, avgTimeSec: 95, totalCaptures: 520, emblemIndex: 4 },
  { id: 'ai-18', callsign: 'NightSpire', tag: 'JP', rating: 1215, wins: 34, matches: 70, avgTimeSec: 97, totalCaptures: 475, emblemIndex: 5 },
  { id: 'ai-19', callsign: 'FlankPilot', tag: 'BR', rating: 1155, wins: 30, matches: 65, avgTimeSec: 101, totalCaptures: 430, emblemIndex: 0 },
  { id: 'ai-20', callsign: 'SaigonScout', tag: 'VN', rating: 1095, wins: 27, matches: 60, avgTimeSec: 104, totalCaptures: 385, emblemIndex: 1 },
  { id: 'ai-21', callsign: 'GridRunner', tag: 'US', rating: 1025, wins: 24, matches: 56, avgTimeSec: 108, totalCaptures: 340, emblemIndex: 2 },
  { id: 'ai-22', callsign: 'AmberGuard', tag: 'ID', rating: 960, wins: 20, matches: 51, avgTimeSec: 112, totalCaptures: 295, emblemIndex: 3 },
  { id: 'ai-23', callsign: 'Frontline7', tag: 'PH', rating: 895, wins: 16, matches: 45, avgTimeSec: 118, totalCaptures: 240, emblemIndex: 4 },
  { id: 'ai-24', callsign: 'Recruit_Alpha', tag: 'MY', rating: 820, wins: 12, matches: 39, avgTimeSec: 125, totalCaptures: 190, emblemIndex: 5 },
];

export function createDefaultSave(): OfflineSaveData {
  const defaultProfile: PlayerProfile = {
    callsign: 'Commander',
    emblemIndex: 0,
    clubLogoIndex: 0,
    playerColorId: 'blue',
    rating: 1050,
    peakRating: 1050,
    gold: 150,
    upgrades: { ...DEFAULT_UPGRADES },
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    totalCaptures: 0,
    totalUnitsSent: 0,
    totalScore: 0,
    avgWinTimeSec: 0,
    language: 'vi',
    muted: false,
    musicMuted: false,
    radioMuted: false,
    deviceProfile: 'auto',
    orientationPreference: 'auto',
    batterySaver: false,
    doctrine: 'blitz',
    endlessBestFloor: 0,
    endlessUnlockedFloor: 1,
  };

  return {
    version: 2,
    profile: defaultProfile,
    rivals: INITIAL_RIVALS.map((r) => ({ ...r })),
    mapRecords: {},
    history: [],
    dailyState: generateDailyMissionsForDate(getLocalDateKey()),
  };
}

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const DAILY_MISSION_TEMPLATES: Omit<DailyMission, 'progress' | 'claimed'>[] = [
  {
    id: 'dm-wins-2',
    metric: 'wins',
    target: 2,
    rewardGold: 35,
    titleEn: 'Frontline Victory',
    titleVi: 'Thắng Trận Hôm Nay',
    descEn: 'Win 2 matches in any mode (Campaign, Skirmish, or Endless).',
    descVi: 'Thắng 2 trận ở bất kỳ chế độ nào (Chiến dịch, Đấu nhanh hoặc Vô tận).',
  },
  {
    id: 'dm-captures-16',
    metric: 'captures',
    target: 16,
    rewardGold: 30,
    titleEn: 'Territorial Surge',
    titleVi: 'Bành Trướng Lãnh Thổ',
    descEn: 'Capture 16 neutral or enemy bases across your battles.',
    descVi: 'Chiếm tổng cộng 16 căn cứ trung lập hoặc của địch trong ngày.',
  },
  {
    id: 'dm-special-terrain',
    metric: 'special_terrain_wins',
    target: 1,
    rewardGold: 40,
    titleEn: 'Explorer Commander',
    titleVi: 'Chinh Phục Địa Hình Mới',
    descEn: 'Win 1 match on Urban, Sea, Ocean, Space, Planet, or River maps.',
    descVi: 'Thắng 1 trận trên bản đồ Đô thị, Biển, Đại dương, Vũ trụ, Hành tinh hoặc Sông.',
  },
  {
    id: 'dm-3stars',
    metric: 'three_stars',
    target: 1,
    rewardGold: 40,
    titleEn: 'Three-Star Execution',
    titleVi: 'Chiến Thắng 3 Sao',
    descEn: 'Earn a 3-Star rating by clearing under Par Time.',
    descVi: 'Đạt 3 Sao bằng cách thắng nhanh hơn mốc thời gian chuẩn.',
  },
  {
    id: 'dm-multi-win',
    metric: 'multi_wins',
    target: 1,
    rewardGold: 45,
    titleEn: 'Multi-Front Tactician',
    titleVi: 'Hỗn Chiến Đa Phe',
    descEn: 'Win 1 three-way (3P) or four-way (4P) battle.',
    descVi: 'Giành chiến thắng trong 1 trận hỗn chiến 3 phe hoặc 4 phe.',
  },
  {
    id: 'dm-fast-win',
    metric: 'fast_wins',
    target: 1,
    rewardGold: 35,
    titleEn: 'Lightning Strike',
    titleVi: 'Đánh Nhanh Thắng Gọn',
    descEn: 'Win any battle in 75 seconds or less.',
    descVi: 'Kết thúc và giành chiến thắng trong 75 giây trở xuống.',
  },
  {
    id: 'dm-endless-win',
    metric: 'endless_wins',
    target: 1,
    rewardGold: 45,
    titleEn: 'Infinite Pioneer',
    titleVi: 'Tiên Phong Vô Tận',
    descEn: 'Conquer 1 Endless Frontier sector.',
    descVi: 'Chinh phục thành công 1 bản đồ trong mục Vô Tận ∞.',
  },
];

export function generateDailyMissionsForDate(dateKey: string): DailyMissionsState {
  const seed = hashDateKey(dateKey);
  const slotA = DAILY_MISSION_TEMPLATES[seed % 2]; // wins or captures
  const slotB = DAILY_MISSION_TEMPLATES[2 + ((seed >> 3) % 3)]; // special_terrain, 3stars, or multi_win
  const slotC = DAILY_MISSION_TEMPLATES[5 + ((seed >> 6) % 2)]; // fast_wins or endless_win
  return {
    dateKey,
    missions: [slotA, slotB, slotC].map((m) => ({
      ...m,
      progress: 0,
      claimed: false,
    })),
  };
}

export function ensureDailyMissions(save: OfflineSaveData): DailyMissionsState {
  const today = getLocalDateKey();
  if (
    save.dailyState &&
    save.dailyState.dateKey === today &&
    Array.isArray(save.dailyState.missions) &&
    save.dailyState.missions.length === 3
  ) {
    return save.dailyState;
  }
  return generateDailyMissionsForDate(today);
}

export function getClaimableDailyCount(save: OfflineSaveData): number {
  const state = ensureDailyMissions(save);
  return state.missions.filter((m) => !m.claimed && m.progress >= m.target).length;
}

export function setPlayerDoctrine(
  currentSave: OfflineSaveData,
  doctrine: CommanderDoctrineId
): OfflineSaveData {
  const updated: OfflineSaveData = {
    ...currentSave,
    profile: {
      ...currentSave.profile,
      doctrine,
    },
  };
  saveOfflineData(updated);
  return updated;
}

export function claimDailyMissionReward(
  currentSave: OfflineSaveData,
  missionId: string
): OfflineSaveData | null {
  const state = ensureDailyMissions(currentSave);
  const idx = state.missions.findIndex((m) => m.id === missionId);
  if (idx < 0) return null;
  const target = state.missions[idx];
  if (target.claimed || target.progress < target.target) return null;

  const nextMissions = state.missions.map((m, i) =>
    i === idx ? { ...m, claimed: true } : m
  );
  const updated: OfflineSaveData = {
    ...currentSave,
    profile: {
      ...currentSave.profile,
      gold: (currentSave.profile.gold ?? 0) + target.rewardGold,
    },
    dailyState: {
      dateKey: state.dateKey,
      missions: nextMissions,
    },
  };
  saveOfflineData(updated);
  return updated;
}

export function getClearedSectorCount(save: OfflineSaveData): number {
  return Object.keys(save.mapRecords).length;
}

export function getWeaponUpgradePointsUsed(upgrades: PlayerUpgrades): number {
  return WEAPON_UPGRADE_KEYS.reduce((sum, key) => sum + (upgrades[key] ?? 0), 0);
}

export interface UpgradeRestrictionStatus {
  allowed: boolean;
  reason: 'maxed' | 'weapon_quota' | 'sector_gate' | 'gold' | null;
  requiredClears: number;
  clearedCount: number;
  weaponPointsUsed: number;
  weaponPointsCap: number;
}

export function getUpgradeRestrictionStatus(
  save: OfflineSaveData,
  key: UpgradeKey
): UpgradeRestrictionStatus {
  const def = UPGRADE_DEFS.find((d) => d.key === key);
  const clearedCount = getClearedSectorCount(save);
  const weaponPointsUsed = getWeaponUpgradePointsUsed(save.profile.upgrades);

  if (!def) {
    return {
      allowed: false,
      reason: 'maxed',
      requiredClears: 0,
      clearedCount,
      weaponPointsUsed,
      weaponPointsCap: MAX_WEAPON_UPGRADE_POINTS,
    };
  }

  const currentLvl = save.profile.upgrades[key] ?? 0;
  if (currentLvl >= def.maxLevel) {
    return {
      allowed: false,
      reason: 'maxed',
      requiredClears: 0,
      clearedCount,
      weaponPointsUsed,
      weaponPointsCap: MAX_WEAPON_UPGRADE_POINTS,
    };
  }

  if (def.category === 'weapon') {
    if (weaponPointsUsed >= MAX_WEAPON_UPGRADE_POINTS) {
      return {
        allowed: false,
        reason: 'weapon_quota',
        requiredClears: 0,
        clearedCount,
        weaponPointsUsed,
        weaponPointsCap: MAX_WEAPON_UPGRADE_POINTS,
      };
    }

    const reqIdx = Math.min(currentLvl, WEAPON_TIER_REQUIRED_CLEARS.length - 1);
    const requiredClears = WEAPON_TIER_REQUIRED_CLEARS[reqIdx];
    if (clearedCount < requiredClears) {
      return {
        allowed: false,
        reason: 'sector_gate',
        requiredClears,
        clearedCount,
        weaponPointsUsed,
        weaponPointsCap: MAX_WEAPON_UPGRADE_POINTS,
      };
    }
  }

  const cost = def.costs[currentLvl];
  if ((save.profile.gold ?? 0) < cost) {
    return {
      allowed: false,
      reason: 'gold',
      requiredClears: 0,
      clearedCount,
      weaponPointsUsed,
      weaponPointsCap: MAX_WEAPON_UPGRADE_POINTS,
    };
  }

  return {
    allowed: true,
    reason: null,
    requiredClears: 0,
    clearedCount,
    weaponPointsUsed,
    weaponPointsCap: MAX_WEAPON_UPGRADE_POINTS,
  };
}

export function resetWeaponUpgrades(currentSave: OfflineSaveData): OfflineSaveData | null {
  let refund = 0;
  const nextUpgrades: PlayerUpgrades = { ...currentSave.profile.upgrades };
  let changed = false;

  for (const key of WEAPON_UPGRADE_KEYS) {
    const def = UPGRADE_DEFS.find((d) => d.key === key);
    const lvl = Math.max(0, Math.min(def?.maxLevel ?? 3, nextUpgrades[key] ?? 0));
    if (lvl > 0 && def) {
      changed = true;
      for (let i = 0; i < lvl; i++) {
        refund += def.costs[i] ?? 0;
      }
      nextUpgrades[key] = 0;
    }
  }

  if (!changed) return null;

  const updated: OfflineSaveData = {
    ...currentSave,
    profile: {
      ...currentSave.profile,
      gold: (currentSave.profile.gold ?? 0) + refund,
      upgrades: nextUpgrades,
    },
  };
  saveOfflineData(updated);
  return updated;
}

function sanitizeLoadedUpgrades(
  rawUpgrades: Partial<PlayerUpgrades> | undefined,
  gold: number
): { upgrades: PlayerUpgrades; adjustedGold: number } {
  const upgrades: PlayerUpgrades = {
    ...DEFAULT_UPGRADES,
    ...(rawUpgrades ?? {}),
  };
  let adjustedGold = gold;

  for (const def of UPGRADE_DEFS) {
    const rawLvl = Math.max(0, Math.floor(upgrades[def.key] ?? 0));
    if (rawLvl > def.maxLevel) {
      for (let i = def.maxLevel; i < rawLvl; i++) {
        adjustedGold += def.costs[def.costs.length - 1] ?? 180;
      }
      upgrades[def.key] = def.maxLevel;
    } else {
      upgrades[def.key] = rawLvl;
    }
  }

  // Enforce global weapon point cap (MAX_WEAPON_UPGRADE_POINTS = 5) with fair gold refund
  while (getWeaponUpgradePointsUsed(upgrades) > MAX_WEAPON_UPGRADE_POINTS) {
    let highestKey: UpgradeKey = WEAPON_UPGRADE_KEYS[0];
    let highestLvl = -1;
    for (const k of WEAPON_UPGRADE_KEYS) {
      if ((upgrades[k] ?? 0) > highestLvl) {
        highestLvl = upgrades[k] ?? 0;
        highestKey = k;
      }
    }
    if (highestLvl <= 0) break;
    const def = UPGRADE_DEFS.find((d) => d.key === highestKey);
    upgrades[highestKey] = highestLvl - 1;
    adjustedGold += def?.costs[highestLvl - 1] ?? 220;
  }

  return { upgrades, adjustedGold };
}

export function loadOfflineSave(): OfflineSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<OfflineSaveData>;
    const defaults = createDefaultSave();
    const rawGold =
      typeof parsed.profile?.gold === 'number' ? parsed.profile.gold : defaults.profile.gold;
    const { upgrades: sanitizedUpgrades, adjustedGold } = sanitizeLoadedUpgrades(
      parsed.profile?.upgrades,
      rawGold
    );
    const mergedProfile: PlayerProfile = {
      ...defaults.profile,
      ...(parsed.profile ?? {}),
      clubLogoIndex:
        typeof parsed.profile?.clubLogoIndex === 'number'
          ? Math.max(0, Math.min(11, parsed.profile.clubLogoIndex))
          : 0,
      playerColorId: parsed.profile?.playerColorId ?? 'blue',
      gold: adjustedGold,
      radioMuted: parsed.profile?.radioMuted ?? false,
      deviceProfile: parsed.profile?.deviceProfile ?? 'auto',
      orientationPreference: parsed.profile?.orientationPreference ?? 'auto',
      batterySaver: parsed.profile?.batterySaver ?? false,
      doctrine: parsed.profile?.doctrine ?? 'blitz',
      endlessBestFloor:
        typeof parsed.profile?.endlessBestFloor === 'number'
          ? Math.max(0, Math.floor(parsed.profile.endlessBestFloor))
          : 0,
      endlessUnlockedFloor:
        typeof parsed.profile?.endlessUnlockedFloor === 'number'
          ? Math.max(1, Math.floor(parsed.profile.endlessUnlockedFloor))
          : 1,
      upgrades: sanitizedUpgrades,
    };
    const today = getLocalDateKey();
    const dailyState =
      parsed.dailyState &&
      parsed.dailyState.dateKey === today &&
      Array.isArray(parsed.dailyState.missions) &&
      parsed.dailyState.missions.length === 3
        ? parsed.dailyState
        : generateDailyMissionsForDate(today);
    return {
      version: 2,
      profile: mergedProfile,
      rivals:
        Array.isArray(parsed.rivals) && parsed.rivals.length >= 20
          ? parsed.rivals
          : defaults.rivals,
      mapRecords: parsed.mapRecords ?? {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
      dailyState,
    };
  } catch {
    return createDefaultSave();
  }
}

export function purchaseArmyUpgrade(
  currentSave: OfflineSaveData,
  key: UpgradeKey
): OfflineSaveData | null {
  const def = UPGRADE_DEFS.find((d) => d.key === key);
  if (!def) return null;
  const status = getUpgradeRestrictionStatus(currentSave, key);
  if (!status.allowed) return null;
  const currentLvl = currentSave.profile.upgrades[key] ?? 0;
  const cost = def.costs[currentLvl];

  const updated: OfflineSaveData = {
    ...currentSave,
    profile: {
      ...currentSave.profile,
      gold: currentSave.profile.gold - cost,
      upgrades: {
        ...currentSave.profile.upgrades,
        [key]: currentLvl + 1,
      },
    },
  };
  saveOfflineData(updated);
  return updated;
}

export function saveOfflineData(data: OfflineSaveData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors in restricted sandboxes
  }
}

function readReplayStore(): MatchReplay[] {
  try {
    const raw = localStorage.getItem(REPLAY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MatchReplay[]) : [];
  } catch {
    return [];
  }
}

function writeReplayStore(replays: MatchReplay[]): boolean {
  const ordered = [...replays].sort((a, b) => b.timestamp - a.timestamp);
  // Prioritize keeping victories when trimming above MAX_STORED_REPLAYS
  const trimToLimit = (list: MatchReplay[], limit: number): MatchReplay[] => {
    if (list.length <= limit) return list;
    const wins = list.filter((r) => r.won);
    const losses = list.filter((r) => !r.won);
    const maxWinsToKeep = Math.min(wins.length, Math.max(limit - 3, Math.ceil(limit * 0.75)));
    const keptWins = wins.slice(0, maxWinsToKeep);
    const keptLosses = losses.slice(0, Math.max(0, limit - keptWins.length));
    const combined = [...keptWins, ...keptLosses];
    if (combined.length < limit) {
      for (const w of wins.slice(maxWinsToKeep)) {
        if (combined.length >= limit) break;
        combined.push(w);
      }
    }
    return combined.sort((a, b) => b.timestamp - a.timestamp);
  };

  let candidate = trimToLimit(ordered, MAX_STORED_REPLAYS);
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      localStorage.setItem(REPLAY_STORAGE_KEY, JSON.stringify(candidate));
      return true;
    } catch {
      if (candidate.length <= 1) return false;
      candidate = trimToLimit(candidate, Math.max(1, Math.floor(candidate.length * 0.6)));
    }
  }
  return false;
}

export function saveMatchReplay(replay: MatchReplay): boolean {
  const existing = readReplayStore().filter((r) => r.id !== replay.id);
  return writeReplayStore([replay, ...existing]);
}

export function loadMatchReplay(matchId: string): MatchReplay | null {
  if (!matchId) return null;
  const all = readReplayStore();
  return all.find((r) => r.id === matchId) ?? null;
}

export function listMatchReplayIds(): Set<string> {
  return new Set(readReplayStore().map((r) => r.id));
}

export function clearAllReplays() {
  try {
    localStorage.removeItem(REPLAY_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function buildLeaderboard(save: OfflineSaveData): LeaderboardRow[] {
  const p = save.profile;
  const playerMatches = p.wins + p.losses;

  const combined: Omit<LeaderboardRow, 'rank'>[] = [
    {
      id: 'player-self',
      callsign: p.callsign,
      tag: 'YOU',
      isPlayer: true,
      rating: p.rating,
      division: getDivisionForRating(p.rating).id,
      wins: p.wins,
      matches: playerMatches,
      winRate: playerMatches > 0 ? Math.round((p.wins / playerMatches) * 100) : 0,
      avgTimeSec: p.avgWinTimeSec,
      totalCaptures: p.totalCaptures,
      emblemIndex: p.emblemIndex,
    },
    ...save.rivals.map((r) => ({
      id: r.id,
      callsign: r.callsign,
      tag: r.tag,
      isPlayer: false,
      rating: r.rating,
      division: getDivisionForRating(r.rating).id,
      wins: r.wins,
      matches: r.matches,
      winRate: r.matches > 0 ? Math.round((r.wins / r.matches) * 100) : 0,
      avgTimeSec: r.avgTimeSec,
      totalCaptures: r.totalCaptures,
      emblemIndex: r.emblemIndex,
    })),
  ];

  combined.sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.isPlayer ? -1 : 1;
  });

  return combined.map((row, i) => ({
    ...row,
    rank: i + 1,
  }));
}

export function getPlayerRank(save: OfflineSaveData): number {
  const rows = buildLeaderboard(save);
  const found = rows.find((r) => r.isPlayer);
  return found ? found.rank : rows.length;
}

export function recordMatchResult(
  currentSave: OfflineSaveData,
  params: {
    won: boolean;
    meta: ActiveMatchMeta;
    elapsedSec: number;
    playerUnitsRemaining: number;
    playerNodesRemaining: number;
    totalNodes: number;
    unitsSent: number;
    nodesCaptured: number;
    upgradesDone: number;
    hasReplay?: boolean;
    highlightCount?: number;
  }
): { updatedSave: OfflineSaveData; outcome: MatchOutcome } {
  const prevRank = getPlayerRank(currentSave);
  const prevDivision = getDivisionForRating(currentSave.profile.rating).id;
  const diffParams = DIFFICULTY_PARAMS[params.meta.difficulty];

  // Calculate stars, score, gold coins & RP
  let stars: 0 | 1 | 2 | 3 = 0;
  let score = 0;
  let ratingDelta = 0;
  let coinsEarned = 0;

  if (params.won) {
    if (params.elapsedSec <= params.meta.parTimeSec) {
      stars = 3;
    } else if (params.elapsedSec <= params.meta.parTimeSec * 1.4) {
      stars = 2;
    } else {
      stars = 1;
    }

    const baseWin = 1000;
    const speedRatio = Math.max(0, 1.5 - params.elapsedSec / Math.max(15, params.meta.parTimeSec));
    const speedBonus = Math.round(speedRatio * 680);
    const dominanceBonus = Math.round(params.playerUnitsRemaining * 5 + params.nodesCaptured * 45 + params.upgradesDone * 60);
    const factionBonus = (params.meta.factionsCount - 2) * 240;
    const streakBonus = Math.min(currentSave.profile.streak, 6) * 85;
    score = Math.round((baseWin + speedBonus + dominanceBonus + factionBonus + streakBonus) * diffParams.scoreMult);

    const firstClearBonus =
      (params.meta.mode === 'campaign' || params.meta.mode === 'endless') &&
      !currentSave.mapRecords[params.meta.sectorId]
        ? 22
        : 0;
    const endlessFloorBonus =
      params.meta.mode === 'endless'
        ? Math.min(70, (params.meta.sectorIndex ?? 1) * 3)
        : 0;
    coinsEarned = Math.round(
      (28 +
        stars * 10 +
        (params.meta.factionsCount - 2) * 10 +
        Math.min(10, params.nodesCaptured) * 2) *
        diffParams.scoreMult +
        firstClearBonus +
        endlessFloorBonus
    );

    const speedRp = params.elapsedSec <= params.meta.parTimeSec ? 10 : params.elapsedSec <= params.meta.parTimeSec * 1.3 ? 4 : 0;
    const factionRp = (params.meta.factionsCount - 2) * 8;
    const streakRp = Math.min(currentSave.profile.streak, 5) * 3;
    const highRatingFactor = currentSave.profile.rating > 2300 ? 0.78 : currentSave.profile.rating > 1800 ? 0.9 : 1.0;
    ratingDelta = Math.max(12, Math.round((diffParams.rpBonus + speedRp + factionRp + streakRp) * highRatingFactor));
  } else {
    score = Math.round((params.nodesCaptured * 35 + Math.min(params.elapsedSec, 120) * 2) * diffParams.scoreMult);
    coinsEarned = Math.max(5, Math.min(20, Math.round(5 + params.nodesCaptured * 2)));
    const lossBase = params.meta.difficulty === 'easy' ? -18 : params.meta.difficulty === 'normal' ? -14 : params.meta.difficulty === 'hard' ? -11 : -8;
    ratingDelta = currentSave.profile.rating <= 750 ? -4 : lossBase;
  }

  const nextProfile: PlayerProfile = {
    ...currentSave.profile,
    upgrades: { ...currentSave.profile.upgrades },
  };
  nextProfile.rating = Math.max(500, nextProfile.rating + ratingDelta);
  nextProfile.peakRating = Math.max(nextProfile.peakRating, nextProfile.rating);
  nextProfile.gold = (nextProfile.gold ?? 0) + coinsEarned;
  nextProfile.totalCaptures += params.nodesCaptured;
  nextProfile.totalUnitsSent += params.unitsSent;
  nextProfile.totalScore += score;

  if (params.won) {
    const prevWinTotalTime = nextProfile.avgWinTimeSec * nextProfile.wins;
    nextProfile.wins += 1;
    nextProfile.avgWinTimeSec = Math.round((prevWinTotalTime + params.elapsedSec) / nextProfile.wins);
    nextProfile.streak += 1;
    nextProfile.bestStreak = Math.max(nextProfile.bestStreak, nextProfile.streak);

    if (params.meta.mode === 'endless') {
      const clearedFloor = Math.max(1, params.meta.sectorIndex ?? 1);
      nextProfile.endlessBestFloor = Math.max(nextProfile.endlessBestFloor ?? 0, clearedFloor);
      nextProfile.endlessUnlockedFloor = Math.max(
        nextProfile.endlessUnlockedFloor ?? 1,
        clearedFloor + 1
      );
    }
  } else {
    nextProfile.losses += 1;
    nextProfile.streak = 0;
  }

  // Update map records for campaign and endless sectors
  const nextMapRecords = { ...currentSave.mapRecords };
  let isNewBestTime = false;
  let isNewBestScore = false;

  if (params.won && (params.meta.mode === 'campaign' || params.meta.mode === 'endless')) {
    const existing = nextMapRecords[params.meta.sectorId];
    if (!existing) {
      isNewBestTime = true;
      isNewBestScore = true;
      nextMapRecords[params.meta.sectorId] = {
        sectorId: params.meta.sectorId,
        bestTimeSec: Math.round(params.elapsedSec),
        bestScore: score,
        stars: stars as 1 | 2 | 3,
        clears: 1,
        updatedAt: Date.now(),
      };
    } else {
      isNewBestTime = Math.round(params.elapsedSec) < existing.bestTimeSec;
      isNewBestScore = score > existing.bestScore;
      nextMapRecords[params.meta.sectorId] = {
        sectorId: params.meta.sectorId,
        bestTimeSec: Math.min(existing.bestTimeSec, Math.round(params.elapsedSec)),
        bestScore: Math.max(existing.bestScore, score),
        stars: Math.max(existing.stars, stars) as 1 | 2 | 3,
        clears: existing.clears + 1,
        updatedAt: Date.now(),
      };
    }
  }

  // Subtle offline ladder simulation: 3 random rival commanders finish offline matches too
  const nextRivals = currentSave.rivals.map((r) => ({ ...r }));
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(Math.random() * nextRivals.length);
    const rival = nextRivals[idx];
    const rivalWon = Math.random() < 0.56;
    rival.matches += 1;
    if (rivalWon) {
      rival.wins += 1;
      rival.rating = Math.min(2950, rival.rating + Math.floor(6 + Math.random() * 14));
      rival.totalCaptures += Math.floor(8 + Math.random() * 12);
    } else {
      rival.rating = Math.max(760, rival.rating - Math.floor(5 + Math.random() * 12));
    }
  }

  const matchId = `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const historyEntry: MatchHistoryItem = {
    id: matchId,
    timestamp: Date.now(),
    mode: params.meta.mode,
    sectorId: params.meta.sectorId,
    titleEn: params.meta.titleEn,
    titleVi: params.meta.titleVi,
    difficulty: params.meta.difficulty,
    won: params.won,
    elapsedSec: Math.round(params.elapsedSec),
    score,
    ratingDelta,
    nodesCaptured: params.nodesCaptured,
    unitsSent: params.unitsSent,
    hasReplay: params.hasReplay,
    highlightCount: params.highlightCount,
  };

  const prevDaily = ensureDailyMissions(currentSave);
  const theme = params.meta.terrain?.theme;
  const isSpecialTerrainWin =
    params.won &&
    (theme === 'urban' ||
      theme === 'sea' ||
      theme === 'ocean' ||
      theme === 'space' ||
      theme === 'planet' ||
      theme === 'river');

  const nextMissions = prevDaily.missions.map((m) => {
    let delta = 0;
    if (m.metric === 'wins' && params.won) delta = 1;
    else if (m.metric === 'captures') delta = Math.max(0, params.nodesCaptured);
    else if (m.metric === 'three_stars' && params.won && stars === 3) delta = 1;
    else if (m.metric === 'multi_wins' && params.won && params.meta.factionsCount >= 3) delta = 1;
    else if (m.metric === 'fast_wins' && params.won && params.elapsedSec <= 75) delta = 1;
    else if (m.metric === 'special_terrain_wins' && isSpecialTerrainWin) delta = 1;
    else if (m.metric === 'endless_wins' && params.won && params.meta.mode === 'endless') delta = 1;
    if (delta <= 0) return m;
    return {
      ...m,
      progress: Math.min(m.target, m.progress + delta),
    };
  });

  const updatedSave: OfflineSaveData = {
    version: 2,
    profile: nextProfile,
    rivals: nextRivals,
    mapRecords: nextMapRecords,
    history: [historyEntry, ...currentSave.history].slice(0, 50),
    dailyState: {
      dateKey: prevDaily.dateKey,
      missions: nextMissions,
    },
  };

  saveOfflineData(updatedSave);

  const newRank = getPlayerRank(updatedSave);
  const newDivision = getDivisionForRating(nextProfile.rating).id;

  const outcome: MatchOutcome = {
    won: params.won,
    meta: params.meta,
    elapsedSec: Math.round(params.elapsedSec),
    playerUnitsRemaining: params.playerUnitsRemaining,
    playerNodesRemaining: params.playerNodesRemaining,
    totalNodes: params.totalNodes,
    unitsSent: params.unitsSent,
    nodesCaptured: params.nodesCaptured,
    upgradesDone: params.upgradesDone,
    score,
    stars,
    coinsEarned,
    ratingDelta,
    newRating: nextProfile.rating,
    previousDivision: prevDivision,
    newDivision,
    newRank,
    previousRank: prevRank,
    isNewBestTime,
    isNewBestScore,
    matchId,
    hasReplay: params.hasReplay,
    highlightCount: params.highlightCount,
  };

  return { updatedSave, outcome };
}
