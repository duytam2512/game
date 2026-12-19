import { useCallback, useEffect, useRef, useState } from 'react';
import { CampaignModal } from './components/CampaignModal';
import { ClubCustomizeModal } from './components/ClubCustomizeModal';
import { DailyMissionsModal } from './components/DailyMissionsModal';
import { DoctrineModal } from './components/DoctrineModal';
import { GameHud } from './components/GameHud';
import { GuideModal } from './components/GuideModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MatchModal } from './components/MatchModal';
import { OfflineStatusBanner } from './components/PWAInstallButton';
import { ReplayModal } from './components/ReplayModal';
import { SkirmishModal } from './components/SkirmishModal';
import { TitleOverlay } from './components/TitleOverlay';
import { UpgradesModal } from './components/UpgradesModal';
import { audio } from './game/audio';
import {
  DevicePresetId,
  OrientationPreference,
  applyDeviceProfileToDocument,
} from './game/deviceProfile';
import { PointWarEngine } from './game/engine';
import { useAppUpdateSync } from './hooks/useAppUpdateSync';
import { applyFlexibleTerrainToSector, generateEndlessSector } from './game/mapGenerator';
import { ALL_SECTORS, CAMPAIGN_SECTORS, generateSkirmishMap } from './game/maps';
import {
  claimDailyMissionReward,
  clearAllReplays,
  createDefaultSave,
  ensureDailyMissions,
  loadMatchReplay,
  loadOfflineSave,
  purchaseArmyUpgrade,
  recordMatchResult,
  resetWeaponUpgrades,
  saveMatchReplay,
  saveOfflineData,
  setPlayerDoctrine,
} from './game/storage';
import {
  ActiveMatchMeta,
  CampaignSector,
  CommanderDoctrineId,
  DispatchRatio,
  FlexibleTerrainOption,
  GameScreenState,
  GameSpeed,
  HudSnapshot,
  Language,
  MapRenderTheme,
  MarchFormation,
  MatchOutcome,
  MatchReplay,
  NodeSizePreset,
  OfflineSaveData,
  SkirmishConfig,
  UpgradeKey,
  WeaponId,
} from './game/types';

type ActiveOverlay =
  | 'none'
  | 'campaign'
  | 'skirmish'
  | 'upgrades'
  | 'leaderboard'
  | 'club'
  | 'doctrine'
  | 'daily'
  | 'guide';

const DEFAULT_HUD: HudSnapshot = {
  elapsedSec: 0,
  factionUnits: { neutral: 0, player: 0, crimson: 0, amber: 0, emerald: 0 },
  factionNodes: { neutral: 0, player: 0, crimson: 0, amber: 0, emerald: 0 },
  activeFactions: ['player', 'crimson'],
  selectedCount: 0,
  upgradeableCount: 0,
  playerUnitsSent: 0,
  playerNodesCaptured: 0,
  firstMoveMade: false,
  zoom: 1,
  weaponEnergy: 22,
  maxWeaponEnergy: 100,
  activeWeapon: null,
  weaponCooldowns: { airstrike: 0, emp: 0, orbital: 0, paratroop: 0, minefield: 0, frenzy: 0 },
  weatherType: 'clear',
  weatherIntensity: 0,
  weatherSpeedMultiplier: 1,
  comboCount: 0,
  morale: 0,
  moraleTier: 0,
  rallyArmed: false,
  selectedRallyCount: 0,
  formation: 'arrow',
  airMode: false,
  fighterCooldown: 0,
  activeAircraftCount: 0,
  mapTheme: 'paper',
  nodeSizePreset: 'normal',
  isPortraitRotated: false,
  overdriveSec: 0,
  supplyCrateCount: 0,
  nodeNumberInput: '',
  showNodeNumbers: true,
  doctrine: 'blitz',
  airliftCost: 10,
  fighterCost: 22,
  isLastStand: false,
  isOverextended: false,
  inspectedNode: null,
};

const DEFAULT_SKIRMISH: SkirmishConfig = {
  factionsCount: 3,
  mapSize: 'medium',
  difficulty: 'normal',
  mapStyle: 'balanced',
  hasRiver: false,
  terrainPreset: 'auto_flex',
  startingEnergy: 'standard',
  enableCrates: true,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PointWarEngine | null>(null);

  const [save, setSave] = useState<OfflineSaveData>(() => {
    const loaded = loadOfflineSave();
    audio.setMuted(loaded.profile.muted);
    audio.setMusicMuted(loaded.profile.musicMuted ?? false);
    audio.setRadioMuted(loaded.profile.radioMuted ?? false);
    return loaded;
  });

  const [screen, setScreen] = useState<GameScreenState>('TITLE_MENU');
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [activeMeta, setActiveMeta] = useState<ActiveMatchMeta | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(DEFAULT_HUD);
  const [outcome, setOutcome] = useState<MatchOutcome | null>(null);
  const [ratio, setRatio] = useState<DispatchRatio>(0.5);
  const [speed, setSpeed] = useState<GameSpeed>(1);
  const [skirmishConfig, setSkirmishConfig] = useState<SkirmishConfig>(DEFAULT_SKIRMISH);
  const [zenHud, setZenHud] = useState<boolean>(false);
  const [activeReplay, setActiveReplay] = useState<MatchReplay | null>(null);

  const language: Language = save.profile.language;
  const muted: boolean = save.profile.muted;
  const musicMuted: boolean = save.profile.musicMuted ?? false;
  const radioMuted: boolean = save.profile.radioMuted ?? false;
  const clubLogoIndex: number = save.profile.clubLogoIndex ?? 0;
  const playerColorId: string = save.profile.playerColorId ?? 'blue';
  const deviceProfile: DevicePresetId = save.profile.deviceProfile ?? 'auto';
  const orientationPreference: OrientationPreference =
    save.profile.orientationPreference ?? 'auto';
  const batterySaver: boolean = save.profile.batterySaver ?? false;

  const {
    updateAvailable,
    syncState,
    syncNow,
    applyPendingUpdate,
  } = useAppUpdateSync(screen === 'TITLE_MENU' && overlay === 'none');

  // Keep refs for engine callbacks so engine never remounts on React renders
  const saveRef = useRef(save);
  saveRef.current = save;
  const activeMetaRef = useRef(activeMeta);
  activeMetaRef.current = activeMeta;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new PointWarEngine(canvas, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onMatchEnd: (res) => {
        const meta = activeMetaRef.current;
        if (!meta) return;
        const { replay, ...statsResult } = res;
        const { updatedSave, outcome: matchOutcome } = recordMatchResult(saveRef.current, {
          ...statsResult,
          meta,
          hasReplay: Boolean(replay),
          highlightCount: replay?.highlights.length ?? 0,
        });
        if (replay && matchOutcome.matchId) {
          saveMatchReplay({
            ...replay,
            id: matchOutcome.matchId,
            timestamp: Date.now(),
            stars: matchOutcome.stars,
            score: matchOutcome.score,
          });
        }
        if (
          matchOutcome.won &&
          matchOutcome.meta.mode === 'campaign' &&
          matchOutcome.stars === 3
        ) {
          audio.playThreeStarCampaignFanfare();
        }
        setSave(updatedSave);
        setOutcome(matchOutcome);
        setScreen(res.won ? 'VICTORY' : 'DEFEAT');
      },
    });

    engineRef.current = engine;
    engine.setDeviceCompatibility(
      saveRef.current.profile.deviceProfile ?? 'auto',
      saveRef.current.profile.orientationPreference ?? 'auto'
    );
    engine.setPlayerCustomization(
      saveRef.current.profile.clubLogoIndex ?? 0,
      saveRef.current.profile.playerColorId ?? 'blue'
    );
    engine.setBatterySaver(saveRef.current.profile.batterySaver ?? false);
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setBatterySaver(batterySaver);
  }, [batterySaver]);

  const shouldSleepCanvas =
    overlay !== 'none' ||
    activeReplay !== null ||
    ((screen === 'PAUSED' || screen === 'VICTORY' || screen === 'DEFEAT') && overlay === 'none');

  useEffect(() => {
    engineRef.current?.setBackgroundSleep(shouldSleepCanvas);
  }, [shouldSleepCanvas]);

  useEffect(() => {
    engineRef.current?.setPlayerCustomization(clubLogoIndex, playerColorId);
  }, [clubLogoIndex, playerColorId]);

  useEffect(() => {
    audio.setLanguage(language);
  }, [language]);

  useEffect(() => {
    if (screen === 'PLAYING') {
      audio.setMusicMode('battle');
    } else if (screen === 'TITLE_MENU') {
      audio.setMusicMode('menu');
      audio.stopRadio();
    } else {
      audio.setMusicMode('none');
      audio.stopRadio();
    }
  }, [screen]);

  useEffect(() => {
    const apply = () => {
      applyDeviceProfileToDocument(deviceProfile, orientationPreference);
    };
    apply();
    engineRef.current?.setDeviceCompatibility(deviceProfile, orientationPreference);
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
    };
  }, [deviceProfile, orientationPreference]);

  const launchCampaignSector = useCallback(
    (
      sector: CampaignSector,
      flexTerrain: FlexibleTerrainOption = 'original',
      customSeed?: number
    ) => {
      const engine = engineRef.current;
      if (!engine) return;
      audio.playClick();

      const isEndless = sector.category === 'endless';
      const resolved =
        !isEndless && flexTerrain !== 'original'
          ? applyFlexibleTerrainToSector(sector, flexTerrain, customSeed)
          : { nodes: sector.nodes, terrain: sector.terrain };

      const padLen = sector.category === 'conquest' ? 3 : 2;
      const numTag = isEndless
        ? `F${sector.index}`
        : String(sector.index).padStart(padLen, '0');
      const meta: ActiveMatchMeta = {
        mode: isEndless ? 'endless' : 'campaign',
        sectorId: sector.id,
        sectorIndex: sector.index,
        category: sector.category,
        titleEn: isEndless ? sector.nameEn : `${numTag}. ${sector.nameEn}`,
        titleVi: isEndless ? sector.nameVi : `${numTag}. ${sector.nameVi}`,
        difficulty: sector.difficulty,
        parTimeSec: Math.round(sector.parTimeSec * (isEndless ? 1.75 : 1.95)),
        factionsCount: sector.factionsCount,
        terrain: resolved.terrain,
        customSeed,
        flexibleTerrain: flexTerrain,
        doctrine: saveRef.current.profile.doctrine ?? 'blitz',
      };

      setActiveMeta(meta);
      setOutcome(null);
      setOverlay('none');
      setScreen('PLAYING');
      engine.setDispatchRatio(ratio);
      engine.setSpeed(speed);
      engine.startMatch(resolved.nodes, meta, saveRef.current.profile.upgrades);
    },
    [ratio, speed]
  );

  const launchSkirmish = useCallback(
    (cfg: SkirmishConfig) => {
      const engine = engineRef.current;
      if (!engine) return;
      audio.playClick();

      setSkirmishConfig(cfg);
      const { nodes, parTimeSec, terrain } = generateSkirmishMap(cfg);
      const preset = cfg.terrainPreset ?? (cfg.hasRiver ? 'river' : 'plains');
      const presetEn =
        preset === 'all'
          ? ' · Combined'
          : preset === 'urban'
            ? ' · Urban'
            : preset === 'sea'
              ? ' · Sea'
              : preset === 'river'
                ? ' · River'
                : preset === 'archipelago'
                  ? ' · Ocean'
                  : preset === 'space'
                    ? ' · Space'
                    : preset === 'planet'
                      ? ' · Planet'
                      : preset === 'auto_flex'
                        ? ' · Flexible'
                        : preset === 'tactical'
                          ? ' · Highlands'
                          : '';
      const presetVi =
        preset === 'all'
          ? ' · Tổng hợp'
          : preset === 'urban'
            ? ' · Đô thị'
            : preset === 'sea'
              ? ' · Biển'
              : preset === 'river'
                ? ' · Sông'
                : preset === 'archipelago'
                  ? ' · Đại dương'
                  : preset === 'space'
                    ? ' · Vũ trụ'
                    : preset === 'planet'
                      ? ' · Hành tinh'
                      : preset === 'auto_flex'
                        ? ' · Linh hoạt'
                        : preset === 'tactical'
                          ? ' · Địa hình'
                          : '';
      const meta: ActiveMatchMeta = {
        mode: 'skirmish',
        sectorId: `skirmish-${cfg.factionsCount}p-${cfg.mapSize}-${cfg.mapStyle}-${preset}`,
        titleEn: `Skirmish ${cfg.factionsCount}P${presetEn}`,
        titleVi: `Đấu Nhanh ${cfg.factionsCount} Phe${presetVi}`,
        difficulty: cfg.difficulty,
        parTimeSec: Math.round(parTimeSec * 1.75),
        factionsCount: cfg.factionsCount,
        skirmishConfig: cfg,
        terrain,
        doctrine: saveRef.current.profile.doctrine ?? 'blitz',
      };

      setActiveMeta(meta);
      setOutcome(null);
      setOverlay('none');
      setScreen('PLAYING');
      engine.setDispatchRatio(ratio);
      engine.setSpeed(speed);
      engine.startMatch(nodes, meta, saveRef.current.profile.upgrades);
    },
    [ratio, speed]
  );

  const handleRestartMatch = useCallback(() => {
    const meta = activeMetaRef.current;
    if (!meta) return;
    if (meta.mode === 'endless') {
      const floor = meta.sectorIndex ?? 1;
      const flex = meta.flexibleTerrain ?? 'auto_flex';
      const sector = generateEndlessSector(floor, meta.customSeed, flex);
      launchCampaignSector(sector, flex, meta.customSeed);
    } else if (meta.mode === 'campaign') {
      const sector = ALL_SECTORS.find((s) => s.id === meta.sectorId);
      if (sector) {
        launchCampaignSector(
          sector,
          meta.flexibleTerrain ?? 'original',
          meta.customSeed
        );
      }
    } else if (meta.skirmishConfig) {
      launchSkirmish(meta.skirmishConfig);
    }
  }, [launchCampaignSector, launchSkirmish]);

  const handleNextSector = useCallback(() => {
    const meta = activeMetaRef.current;
    if (!meta || !meta.sectorIndex) return;
    if (meta.mode === 'endless') {
      const nextFloor = meta.sectorIndex + 1;
      const flex = meta.flexibleTerrain ?? 'auto_flex';
      const nextSector = generateEndlessSector(nextFloor, undefined, flex);
      launchCampaignSector(nextSector, flex);
      return;
    }
    if (meta.mode !== 'campaign') return;
    const cat = meta.category ?? 'campaign';
    const next = ALL_SECTORS.find(
      (s) => s.category === cat && s.index === meta.sectorIndex! + 1
    );
    if (next) launchCampaignSector(next, meta.flexibleTerrain ?? 'original');
  }, [launchCampaignSector]);

  const handleReturnMenu = useCallback(() => {
    audio.playClick();
    setOverlay('none');
    setOutcome(null);
    setActiveMeta(null);
    setScreen('TITLE_MENU');
    engineRef.current?.startDemo();
  }, []);

  const handleTogglePause = useCallback(() => {
    if (screen === 'PLAYING') {
      audio.playClick();
      audio.stopRadio();
      engineRef.current?.setPaused(true);
      setScreen('PAUSED');
    } else if (screen === 'PAUSED') {
      audio.playClick();
      engineRef.current?.setPaused(false);
      setScreen('PLAYING');
    }
  }, [screen]);

  useEffect(() => {
    engineRef.current?.setDispatchRatio(ratio);
  }, [ratio]);

  useEffect(() => {
    engineRef.current?.setSpeed(speed);
  }, [speed]);

  const handleChangeRatio = useCallback((next: DispatchRatio) => {
    audio.playClick();
    setRatio(next);
    engineRef.current?.setDispatchRatio(next);
  }, []);

  const handleToggleSpeed = useCallback(() => {
    audio.playClick();
    setSpeed((prev) => {
      const next: GameSpeed =
        prev === 1
          ? 0.75
          : prev === 0.75
            ? 1.5
            : prev === 1.5
              ? 2
              : 1;
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const nextMuted = !prev.profile.muted;
      audio.setMuted(nextMuted);
      if (!nextMuted) audio.playClick();
      const updated: OfflineSaveData = {
        ...prev,
        profile: { ...prev.profile, muted: nextMuted },
      };
      saveOfflineData(updated);
      return updated;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setSave((prev) => {
      const nextMusicMuted = !(prev.profile.musicMuted ?? false);
      audio.setMusicMuted(nextMusicMuted);
      if (!prev.profile.muted) audio.playClick();
      const updated: OfflineSaveData = {
        ...prev,
        profile: { ...prev.profile, musicMuted: nextMusicMuted },
      };
      saveOfflineData(updated);
      return updated;
    });
  }, []);

  const handleToggleRadio = useCallback(() => {
    setSave((prev) => {
      const nextRadioMuted = !(prev.profile.radioMuted ?? false);
      audio.setRadioMuted(nextRadioMuted);
      if (!prev.profile.muted) audio.playClick();
      const updated: OfflineSaveData = {
        ...prev,
        profile: { ...prev.profile, radioMuted: nextRadioMuted },
      };
      saveOfflineData(updated);
      return updated;
    });
  }, []);

  const handleToggleBatterySaver = useCallback(() => {
    setSave((prev) => {
      const nextBatterySaver = !(prev.profile.batterySaver ?? false);
      engineRef.current?.setBatterySaver(nextBatterySaver);
      if (!prev.profile.muted) audio.playClick();
      const updated: OfflineSaveData = {
        ...prev,
        profile: { ...prev.profile, batterySaver: nextBatterySaver },
      };
      saveOfflineData(updated);
      return updated;
    });
  }, []);

  const handleChangeLanguage = useCallback((lang: Language) => {
    audio.playClick();
    setSave((prev) => {
      const updated: OfflineSaveData = {
        ...prev,
        profile: { ...prev.profile, language: lang },
      };
      saveOfflineData(updated);
      return updated;
    });
  }, []);

  const handleApplyDeviceCompatibility = useCallback(
    (presetId: DevicePresetId, orientationPref: OrientationPreference) => {
      audio.playClick();
      applyDeviceProfileToDocument(presetId, orientationPref);
      engineRef.current?.setDeviceCompatibility(presetId, orientationPref);
      setSave((prev) => {
        const updated: OfflineSaveData = {
          ...prev,
          profile: {
            ...prev.profile,
            deviceProfile: presetId,
            orientationPreference: orientationPref,
          },
        };
        saveOfflineData(updated);
        return updated;
      });
    },
    []
  );

  const handleCycleOrientation = useCallback(() => {
    const order: OrientationPreference[] = ['auto', 'landscape', 'portrait'];
    const current = saveRef.current.profile.orientationPreference ?? 'auto';
    const next = order[(order.indexOf(current) + 1) % order.length];
    handleApplyDeviceCompatibility(
      saveRef.current.profile.deviceProfile ?? 'auto',
      next
    );
  }, [handleApplyDeviceCompatibility]);

  const handlePurchaseUpgrade = useCallback((key: UpgradeKey) => {
    setSave((prev) => {
      const updated = purchaseArmyUpgrade(prev, key);
      if (!updated) return prev;
      audio.playUpgrade();
      return updated;
    });
  }, []);

  const handleResetWeaponUpgrades = useCallback(() => {
    setSave((prev) => {
      const updated = resetWeaponUpgrades(prev);
      if (!updated) return prev;
      audio.playUpgrade();
      return updated;
    });
  }, []);

  const handleUpdateProfile = useCallback((callsign: string, emblemIndex: number) => {
    audio.playClick();
    setSave((prev) => {
      const updated: OfflineSaveData = {
        ...prev,
        profile: { ...prev.profile, callsign, emblemIndex },
      };
      saveOfflineData(updated);
      return updated;
    });
  }, []);

  const handleUpdateClubIdentity = useCallback(
    (callsign: string, nextLogoIndex: number, nextColorId: string) => {
      audio.playUpgrade();
      engineRef.current?.setPlayerCustomization(nextLogoIndex, nextColorId);
      setSave((prev) => {
        const updated: OfflineSaveData = {
          ...prev,
          profile: {
            ...prev.profile,
            callsign,
            clubLogoIndex: nextLogoIndex,
            playerColorId: nextColorId,
          },
        };
        saveOfflineData(updated);
        return updated;
      });
    },
    []
  );

  const handleResetSave = useCallback(() => {
    audio.playClick();
    clearAllReplays();
    const fresh = createDefaultSave();
    fresh.profile.language = saveRef.current.profile.language;
    fresh.profile.muted = saveRef.current.profile.muted;
    fresh.profile.musicMuted = saveRef.current.profile.musicMuted ?? false;
    fresh.profile.radioMuted = saveRef.current.profile.radioMuted ?? false;
    fresh.profile.deviceProfile = saveRef.current.profile.deviceProfile ?? 'auto';
    fresh.profile.orientationPreference =
      saveRef.current.profile.orientationPreference ?? 'auto';
    fresh.profile.batterySaver = saveRef.current.profile.batterySaver ?? false;
    saveOfflineData(fresh);
    setSave(fresh);
  }, []);

  const handleOpenReplayById = useCallback((matchId: string) => {
    const found = loadMatchReplay(matchId);
    if (!found) return;
    audio.playClick();
    setActiveReplay(found);
  }, []);

  const handleSelectDoctrine = useCallback((doctrineId: CommanderDoctrineId) => {
    audio.playUpgrade();
    setSave((prev) => setPlayerDoctrine(prev, doctrineId));
  }, []);

  const handleClaimDailyMission = useCallback((missionId: string) => {
    setSave((prev) => {
      const updated = claimDailyMissionReward(prev, missionId);
      if (!updated) return prev;
      audio.playUpgrade();
      return updated;
    });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeReplay) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape') {
        if (overlay !== 'none') {
          setOverlay('none');
          return;
        }
        if (screen === 'PLAYING' && engineRef.current?.clearPendingNumberInput()) {
          return;
        }
        if (screen === 'PLAYING' && hud.activeWeapon) {
          engineRef.current?.setActiveWeapon(null);
          return;
        }
        if (screen === 'PLAYING' && hud.airMode) {
          engineRef.current?.toggleAirMode();
          return;
        }
        if (screen === 'PLAYING' && hud.rallyArmed) {
          engineRef.current?.cancelRallyMode();
          return;
        }
        if (screen === 'PLAYING' && hud.selectedCount > 0) {
          engineRef.current?.deselectAll();
          return;
        }
        if (screen === 'PLAYING' || screen === 'PAUSED') {
          handleTogglePause();
        }
        return;
      }

      if (overlay !== 'none') return;

      if (screen === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const nextUncleared =
          CAMPAIGN_SECTORS.find((s) => !saveRef.current.mapRecords[s.id]) ??
          CAMPAIGN_SECTORS[0];
        launchCampaignSector(nextUncleared);
        return;
      }

      if (screen === 'PLAYING' || screen === 'PAUSED') {
        const lower = e.key.toLowerCase();
        if (e.key === ' ') {
          e.preventDefault();
          handleTogglePause();
        } else if (lower === 'z' && !e.ctrlKey && !e.metaKey) {
          handleChangeRatio(0.5);
        } else if (lower === 'x' && !e.ctrlKey && !e.metaKey) {
          handleChangeRatio(0.75);
        } else if (lower === 'v' && !e.ctrlKey && !e.metaKey) {
          handleChangeRatio(1);
        } else if (screen === 'PLAYING' && lower === 'q' && !e.ctrlKey && !e.metaKey) {
          engineRef.current?.triggerWeaponHotkey('airstrike', e.shiftKey);
        } else if (screen === 'PLAYING' && lower === 'w' && !e.ctrlKey && !e.metaKey) {
          engineRef.current?.triggerWeaponHotkey('emp', e.shiftKey);
        } else if (screen === 'PLAYING' && lower === 'e' && !e.ctrlKey && !e.metaKey) {
          engineRef.current?.triggerWeaponHotkey('orbital', e.shiftKey);
        } else if (screen === 'PLAYING' && lower === 'r' && !e.ctrlKey && !e.metaKey) {
          engineRef.current?.triggerWeaponHotkey('paratroop', e.shiftKey);
        } else if (screen === 'PLAYING' && lower === 't' && !e.ctrlKey && !e.metaKey) {
          engineRef.current?.triggerWeaponHotkey('minefield', e.shiftKey);
        } else if (screen === 'PLAYING' && lower === 'y' && !e.ctrlKey && !e.metaKey) {
          engineRef.current?.triggerWeaponHotkey('frenzy', e.shiftKey);
        } else if (lower === 's') {
          handleToggleSpeed();
        } else if (lower === 'h') {
          setZenHud((v) => !v);
        } else if (lower === 'm') {
          handleToggleMute();
        } else if (lower === 'r' && screen === 'PAUSED') {
          handleRestartMatch();
        }
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeReplay,
    overlay,
    screen,
    hud.activeWeapon,
    hud.airMode,
    hud.rallyArmed,
    hud.selectedCount,
    handleTogglePause,
    handleChangeRatio,
    handleToggleSpeed,
    handleToggleMute,
    handleRestartMatch,
    launchCampaignSector,
  ]);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#e5e6df]">
      {/* Isolated Full-Viewport 60fps Canvas Container */}
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          className="block w-full h-full cursor-crosshair touch-none"
        />
      </div>

      {/* Title Menu Overlay */}
      {screen === 'TITLE_MENU' && overlay === 'none' && (
        <TitleOverlay
          save={save}
          language={language}
          muted={muted}
          musicMuted={musicMuted}
          radioMuted={radioMuted}
          deviceProfile={deviceProfile}
          orientationPreference={orientationPreference}
          batterySaver={batterySaver}
          syncState={syncState}
          updateAvailable={updateAvailable}
          onSyncNow={syncNow}
          onApplyUpdate={applyPendingUpdate}
          onApplyDeviceCompatibility={handleApplyDeviceCompatibility}
          onToggleBatterySaver={handleToggleBatterySaver}
          onChangeLanguage={handleChangeLanguage}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleRadio={handleToggleRadio}
          onOpenCampaign={() => {
            audio.playClick();
            setOverlay('campaign');
          }}
          onOpenSkirmish={() => {
            audio.playClick();
            setOverlay('skirmish');
          }}
          onOpenUpgrades={() => {
            audio.playClick();
            setOverlay('upgrades');
          }}
          onOpenLeaderboard={() => {
            audio.playClick();
            setOverlay('leaderboard');
          }}
          onOpenClubCustomize={() => {
            audio.playClick();
            setOverlay('club');
          }}
          onOpenDoctrine={() => {
            audio.playClick();
            setOverlay('doctrine');
          }}
          onOpenDailyMissions={() => {
            audio.playClick();
            setSave((prev) => {
              const nextDaily = ensureDailyMissions(prev);
              if (prev.dailyState?.dateKey === nextDaily.dateKey) return prev;
              const nextSave: OfflineSaveData = { ...prev, dailyState: nextDaily };
              saveOfflineData(nextSave);
              return nextSave;
            });
            setOverlay('daily');
          }}
          onOpenGuide={() => {
            audio.playClick();
            setOverlay('guide');
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {(screen === 'PLAYING' || screen === 'PAUSED') && activeMeta && (
        <GameHud
          meta={activeMeta}
          hud={hud}
          language={language}
          playerColorId={playerColorId}
          playerClubLogoIndex={clubLogoIndex}
          ratio={ratio}
          speed={speed}
          muted={muted}
          musicMuted={musicMuted}
          radioMuted={radioMuted}
          batterySaver={batterySaver}
          zenHud={zenHud}
          onToggleZenHud={() => setZenHud((v) => !v)}
          onChangeRatio={handleChangeRatio}
          onToggleSpeed={handleToggleSpeed}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleRadio={handleToggleRadio}
          onToggleBatterySaver={handleToggleBatterySaver}
          onPause={handleTogglePause}
          onSelectAll={() => engineRef.current?.selectAllPlayerNodes()}
          onDeselectAll={() => engineRef.current?.deselectAll()}
          onUpgradeSelected={() => engineRef.current?.upgradeSelectedNodes()}
          onZoomIn={() => engineRef.current?.stepZoom(0.32)}
          onZoomOut={() => engineRef.current?.stepZoom(-0.32)}
          onResetZoom={() => engineRef.current?.resetViewZoom()}
          onSetMapTheme={(theme: MapRenderTheme) => engineRef.current?.setMapTheme(theme)}
          onSetNodeSizePreset={(preset: NodeSizePreset) =>
            engineRef.current?.setNodeSizePreset(preset)
          }
          onRotateMap={() => engineRef.current?.toggleMatchOrientation()}
          onFocusHome={() => engineRef.current?.focusPlayerHome()}
          onToggleNodeNumbers={() => engineRef.current?.toggleShowNodeNumbers()}
          onSelectWeapon={(w: WeaponId) => {
            audio.playClick();
            engineRef.current?.setActiveWeapon(w);
          }}
          onToggleRally={() => {
            audio.playClick();
            engineRef.current?.toggleRallyMode();
          }}
          onClearRallies={() => {
            engineRef.current?.clearSelectedRallies();
          }}
          onChangeFormation={(f: MarchFormation) => {
            engineRef.current?.setFormation(f);
          }}
          onCycleFormation={() => {
            engineRef.current?.cycleFormation();
          }}
          onToggleAirMode={() => {
            engineRef.current?.toggleAirMode();
          }}
          onLaunchFighter={() => {
            engineRef.current?.launchFighterPatrol();
          }}
        />
      )}

      {/* Pause / Victory / Defeat Modal */}
      {(screen === 'PAUSED' || screen === 'VICTORY' || screen === 'DEFEAT') &&
        overlay === 'none' && (
          <MatchModal
            screen={screen}
            meta={activeMeta}
            outcome={outcome}
            language={language}
            playerCallsign={save.profile.callsign}
            clubLogoIndex={clubLogoIndex}
            playerColorId={playerColorId}
            batterySaver={batterySaver}
            muted={muted}
            musicMuted={musicMuted}
            radioMuted={radioMuted}
            updateAvailable={updateAvailable}
            onApplyUpdate={applyPendingUpdate}
            onToggleMute={handleToggleMute}
            onToggleMusic={handleToggleMusic}
            onToggleRadio={handleToggleRadio}
            onResume={handleTogglePause}
            onRestart={handleRestartMatch}
            onNextSector={handleNextSector}
            onOpenUpgrades={() => {
              audio.playClick();
              setOverlay('upgrades');
            }}
            onOpenLeaderboard={() => {
              audio.playClick();
              setOverlay('leaderboard');
            }}
            onWatchReplay={handleOpenReplayById}
            onOpenGuide={() => {
              audio.playClick();
              setOverlay('guide');
            }}
            onReturnMenu={handleReturnMenu}
          />
        )}

      {/* Campaign / River / World Map Selector Modal */}
      {overlay === 'campaign' && (
        <CampaignModal
          save={save}
          language={language}
          orientationPreference={orientationPreference}
          onCycleOrientation={handleCycleOrientation}
          updateAvailable={updateAvailable}
          onApplyUpdate={applyPendingUpdate}
          onSelectSector={launchCampaignSector}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Custom Offline Skirmish Modal */}
      {overlay === 'skirmish' && (
        <SkirmishModal
          language={language}
          initialConfig={skirmishConfig}
          activeDoctrine={save.profile.doctrine ?? 'blitz'}
          onSelectDoctrine={handleSelectDoctrine}
          onStartSkirmish={launchSkirmish}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Permanent Army Upgrades Modal */}
      {overlay === 'upgrades' && (
        <UpgradesModal
          save={save}
          language={language}
          onPurchaseUpgrade={handlePurchaseUpgrade}
          onResetWeaponUpgrades={handleResetWeaponUpgrades}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Offline Leaderboards & Profile Modal */}
      {overlay === 'leaderboard' && (
        <LeaderboardModal
          save={save}
          language={language}
          onUpdateProfile={handleUpdateProfile}
          onOpenClubCustomize={() => {
            audio.playClick();
            setOverlay('club');
          }}
          onWatchReplay={handleOpenReplayById}
          onResetSave={handleResetSave}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Football Club Logo & Team Color Customizer */}
      {overlay === 'club' && (
        <ClubCustomizeModal
          language={language}
          initialCallsign={save.profile.callsign}
          initialLogoIndex={clubLogoIndex}
          initialColorId={playerColorId}
          onSave={handleUpdateClubIdentity}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Commander Doctrine Selector Modal */}
      {overlay === 'doctrine' && (
        <DoctrineModal
          language={language}
          activeDoctrine={save.profile.doctrine ?? 'blitz'}
          onSelectDoctrine={handleSelectDoctrine}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Daily Tactical Missions Modal */}
      {overlay === 'daily' && (
        <DailyMissionsModal
          language={language}
          dailyState={ensureDailyMissions(save)}
          gold={save.profile.gold ?? 0}
          onClaimMission={handleClaimDailyMission}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Detailed Game & Tactical Guide Modal */}
      {overlay === 'guide' && (
        <GuideModal
          language={language}
          onClose={() => {
            audio.playClick();
            setOverlay('none');
          }}
        />
      )}

      {/* Offline Match Replay & Highlight Theater */}
      {activeReplay && (
        <ReplayModal
          replay={activeReplay}
          language={language}
          playerCallsign={save.profile.callsign}
          onClose={() => {
            audio.playClick();
            setActiveReplay(null);
          }}
        />
      )}

      {/* Offline Mode Indicator only on idle Title Menu so it never overlaps gameplay HUD */}
      {screen === 'TITLE_MENU' && overlay === 'none' && !activeReplay && (
        <OfflineStatusBanner language={language} />
      )}
    </main>
  );
}
