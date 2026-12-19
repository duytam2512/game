import { audio } from './audio';
import {
  DevicePresetId,
  OrientationPreference,
  getDevicePreset,
} from './deviceProfile';
import { getSectorSeed, generateTacticalTerrainZones } from './mapGenerator';
import { WORLD_HEIGHT, WORLD_WIDTH, generateTitleDemoMap } from './maps';
import {
  ActiveMatchMeta,
  ArtilleryShell,
  BATTLEFIELD_BIOMES,
  BattlefieldBiomeDef,
  CLUB_LOGO_DEFS,
  CommanderDoctrineId,
  DEFAULT_UPGRADES,
  DIFFICULTY_PARAMS,
  Difficulty,
  DispatchRatio,
  FACTION_VISUALS,
  FactionId,
  FactionVisual,
  FloatingCallout,
  GameNode,
  GameSpeed,
  HudSnapshot,
  LEVEL_MULTIPLIER,
  MapRenderTheme,
  MapTerrain,
  MarchFormation,
  MatchReplay,
  NODE_KIND_TO_LOGO_INDEX,
  NODE_STATS,
  NodeBlueprint,
  NodeSizePreset,
  Particle,
  PendingDispatch,
  PlayerUpgrades,
  Point2D,
  ReplayDispatchEvent,
  ReplayHighlight,
  ReplayHighlightKind,
  ReplayKeyframe,
  ReplayNodeMeta,
  ReplayNodeTuple,
  ReplayStrikeEvent,
  ScorchMark,
  Shockwave,
  SquadUnit,
  SupplyCrate,
  SupplyCrateKind,
  TerrainZone,
  TerrainZoneKind,
  UPGRADE_COST,
  UPGRADE_DEFS,
  WEAPON_DEFS,
  WeaponId,
  WeatherType,
  getBattlefieldBiome,
  resolveFactionClubLogoIndex,
  resolveFactionVisual,
} from './types';

export type EngineRecordedReplay = Omit<MatchReplay, 'id' | 'timestamp' | 'stars' | 'score'>;

import mapTextureUrl from '../assets/images/architectural_ink_sketch_map_1796095754117.jpg';

const BASE_UNIT_SPEED = 23;
const MAP_LAYOUT_SPREAD = 1.34;
const MAX_PARTICLES = 260;
const MAX_SHOCKWAVES = 36;
const MAX_CALLOUTS = 28;
const WEATHER_DROP_COUNT = 180;
const WEATHER_SPLASH_COUNT = 32;

interface WeatherDrop {
  x: number;
  y: number;
  speed: number;
  length: number;
  size: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
}

interface WeatherSplash {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface Aircraft {
  id: number;
  kind: 'transport' | 'bomber' | 'fighter';
  owner: FactionId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetNodeId: number | null;
  angle: number;
  speed: number;
  altitude: number;
  hp: number;
  maxHp: number;
  cargoUnits: number;
  cargoPower: number;
  cargoShape: SquadUnit['shape'];
  fireCooldown: number;
  life: number;
  maxLife: number;
  orbitAngle: number;
  payloadDropped: boolean;
}

interface ParachuteDrop {
  x: number;
  y: number;
  altitude: number;
  owner: FactionId;
  targetNodeId: number;
  units: number;
  power: number;
  shape: SquadUnit['shape'];
  vx: number;
}

interface AaTracer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMatchEnd: (result: {
    won: boolean;
    elapsedSec: number;
    playerUnitsRemaining: number;
    playerNodesRemaining: number;
    totalNodes: number;
    unitsSent: number;
    nodesCaptured: number;
    upgradesDone: number;
    replay?: EngineRecordedReplay;
  }) => void;
}

interface AiBrainState {
  faction: FactionId;
  timer: number;
  personality: 'rusher' | 'fortress' | 'opportunist';
  weaponEnergy: number;
  weaponCooldowns: Record<WeaponId, number>;
  weaponTimer: number;
}

export class PointWarEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private lastStepAt = 0;
  private hudTimer = 0;
  private destroyed = false;
  private batterySaver = false;
  private backgroundSleep = false;
  private isTabHidden = typeof document !== 'undefined' ? document.hidden : false;

  // Viewport transform (world 1200x680 -> canvas CSS pixels)
  private viewWidth = 1280;
  private viewHeight = 720;
  private dpr = 1;
  private baseScale = 1;
  private baseOffsetX = 0;
  private baseOffsetY = 0;
  private scale = 1;
  private userZoom = 1;
  private userPanX = 0;
  private userPanY = 0;
  private mobileVisualBoost = 1;
  private isPortraitRotated = false;
  private manualPortraitOverride: boolean | null = null;
  private mapTheme: MapRenderTheme = 'paper';
  private nodeSizePreset: NodeSizePreset = 'normal';
  private devicePresetId: DevicePresetId = 'auto';
  private orientationPreference: OrientationPreference = 'auto';
  private resizeTimerId: number | null = null;
  private offsetX = 0;
  private offsetY = 0;

  // Background texture & cached ground layer
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;
  private bgCacheCanvas: HTMLCanvasElement | null = null;
  private bgCacheKey = '';

  // Supply crates & tactical overdrive buff
  private crates: SupplyCrate[] = [];
  private nextCrateId = 1;
  private cratesEnabled = true;
  private crateSpawnTimer = 8;
  private playerOverdriveSec = 0;
  private enemyOverdriveSec: Partial<Record<FactionId, number>> = {};

  // Keyboard pan & double-tap smart zoom tracking
  private arrowKeysHeld: Set<string> = new Set();
  private lastEmptyTapTime = 0;
  private lastEmptyTapX = 0;
  private lastEmptyTapY = 0;
  private emptyPointerDownClientX = 0;
  private emptyPointerDownClientY = 0;
  private emptyPointerDidMove = false;

  // Mode & state
  private isDemo = true;
  private matchMode: 'campaign' | 'skirmish' | 'endless' = 'campaign';
  private paused = false;
  private matchEnded = false;
  private difficulty: Difficulty = 'normal';
  private speed: GameSpeed = 1;
  private dispatchRatio: DispatchRatio = 0.5;
  private playerFormation: MarchFormation = 'arrow';
  private shiftHeld = false;

  // Match telemetry
  private elapsedSec = 0;
  private demoRestartTimer = 0;
  private playerUnitsSent = 0;
  private playerNodesCaptured = 0;
  private playerUpgradesDone = 0;
  private firstMoveMade = false;
  private activeFactions: FactionId[] = ['player', 'crimson'];

  // Terrain & permanent player army upgrades
  private terrain: MapTerrain | undefined = undefined;
  private matchSeed = 1;
  private activeBiome: BattlefieldBiomeDef = BATTLEFIELD_BIOMES.parchment;
  private playerUpgrades: PlayerUpgrades = { ...DEFAULT_UPGRADES };
  private playerClubLogoIndex = 0;
  private playerColorId = 'blue';

  // Entities
  private nodes: GameNode[] = [];
  private nodeById: Map<number, GameNode> = new Map();
  private lanes: [number, number][] = [];
  private units: SquadUnit[] = [];
  private shells: ArtilleryShell[] = [];
  private scorches: ScorchMark[] = [];
  private pendingDispatches: PendingDispatch[] = [];
  private aiBrains: AiBrainState[] = [];
  private nextUnitId = 1;
  private nextShellId = 1;
  private nextDispatchBatchId = 1;
  private readyCycleCursor = 0;

  // Performance caches (rebuilt on map load / orientation flip)
  private waterMask: Uint8Array | null = null;
  private terrainZoneMask: Uint8Array | null = null;
  private maskOriginX = -240;
  private maskOriginY = -240;
  private maskCols = 0;
  private maskRows = 0;
  private readonly maskCellSize = 4;
  private terrainCacheCanvas: HTMLCanvasElement | null = null;
  private terrainCacheWorldW = WORLD_WIDTH;
  private terrainCacheWorldH = WORLD_HEIGHT;
  private clashGrid: Map<number, number[]> = new Map();

  // Tactical weapons & special building effects
  private weaponEnergy = 45;
  private readonly maxWeaponEnergy = 100;
  private activeWeapon: WeaponId | null = null;
  private isAimingWeapon = false;
  private hasPointerHover = false;
  private weaponCooldowns: Record<WeaponId, number> = {
    airstrike: 0,
    emp: 0,
    orbital: 0,
    paratroop: 0,
    minefield: 0,
    frenzy: 0,
  };
  private laserBeams: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    color: string;
    life: number;
    maxLife: number;
    width: number;
  }[] = [];
  private empZones: {
    x: number;
    y: number;
    radius: number;
    remaining: number;
    maxLife: number;
    owner: FactionId;
  }[] = [];
  private frenzyZones: {
    x: number;
    y: number;
    radius: number;
    remaining: number;
    maxLife: number;
    owner: FactionId;
  }[] = [];
  private landmines: {
    id: number;
    x: number;
    y: number;
    owner: FactionId;
    triggerRadius: number;
    splashRadius: number;
    damage: number;
    remaining: number;
    maxLife: number;
    armedDelay: number;
  }[] = [];
  private nextMineId = 1;
  private captureComboCount = 0;
  private captureComboTimer = 0;
  private moralePoints = 0;
  private rallyArmed = false;
  private incomingWeaponStrikes: {
    owner: FactionId;
    weapon: 'airstrike' | 'orbital';
    x: number;
    y: number;
    radius: number;
    remaining: number;
    maxLife: number;
    techMult: number;
  }[] = [];
  private airstrikeQueue: {
    x: number;
    y: number;
    delay: number;
    owner: FactionId;
    damage: number;
    splashRadius: number;
  }[] = [];

  // Offline match replay & highlight recorder
  private activeMatchMeta: ActiveMatchMeta | null = null;
  private replayNodesMeta: ReplayNodeMeta[] = [];
  private replayKeyframes: ReplayKeyframe[] = [];
  private replayDispatches: ReplayDispatchEvent[] = [];
  private replayStrikes: ReplayStrikeEvent[] = [];
  private replayHighlights: ReplayHighlight[] = [];
  private replayTerrain: MapTerrain | undefined = undefined;
  private replayTerrainZones: TerrainZone[] | undefined = undefined;
  private replaySampleTimer = 0;
  private lastAssaultHighlightSec = -10;

  // Air Force Wing (Airlift transports, Fighter interceptors, Heavy Bombers, Parachute drops, AA)
  private airMode = false;
  private fighterCooldown = 0;
  private playerDoctrine: CommanderDoctrineId = 'blitz';
  private aircraft: Aircraft[] = [];
  private parachutes: ParachuteDrop[] = [];
  private aaTracers: AaTracer[] = [];
  private nextAircraftId = 1;

  // Pooled FX
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private callouts: FloatingCallout[] = [];

  // Dynamic Weather Layer (persists across all nodes in the map)
  private weatherType: WeatherType = 'clear';
  private targetWeatherType: WeatherType = 'clear';
  private weatherIntensity = 0;
  private weatherEventTimer = 5;
  private nextActiveWeather: 'rain' | 'snow' = 'rain';
  private weatherDrops: WeatherDrop[] = [];
  private weatherSplashes: WeatherSplash[] = [];
  private weatherSplashCooldown = 0;

  // Juice
  private hitstop = 0;
  private shakeIntensity = 0;
  private ambientTime = 0;

  // Pointer, pinch-zoom, box-select & selection state
  private selectedIds: Set<number> = new Set();
  private hoveredNodeId: number | null = null;
  private showNodeNumbers = true;
  private numberInputBuffer = '';
  private numberInputTimer: number | null = null;
  private numberInputShift = false;
  private numberInputAlt = false;
  private isDragging = false;
  private dragDidSweepOrLeave = false;
  private dragStartNodeId: number | null = null;
  private isBoxSelecting = false;
  private boxSelectActive = false;
  private boxStartX = 0;
  private boxStartY = 0;
  private pointerWorldX = 0;
  private pointerWorldY = 0;
  private lastClickNodeId: number | null = null;
  private lastClickTime = 0;
  private activePointerId: number | null = null;
  private activePointers: Map<number, { clientX: number; clientY: number }> = new Map();
  private isPinching = false;
  private isTouchPinching = false;
  private pinchCooldownUntil = 0;
  private isPanningView = false;
  private lastPanClientX = 0;
  private lastPanClientY = 0;
  private lastPinchDist = 0;
  private lastPinchMidX = 0;
  private lastPinchMidY = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    // Pre-allocate object pools
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 2,
        color: '#ffffff',
      });
    }
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      this.shockwaves.push({
        active: false,
        x: 0,
        y: 0,
        radius: 10,
        maxRadius: 60,
        life: 0,
        maxLife: 0.4,
        color: '#ffffff',
        lineWidth: 2,
      });
    }
    for (let i = 0; i < MAX_CALLOUTS; i++) {
      this.callouts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -24,
        text: '',
        color: '#ffffff',
        life: 0,
        maxLife: 0.9,
      });
    }
    for (let i = 0; i < WEATHER_DROP_COUNT; i++) {
      this.weatherDrops.push({
        x: -220 + Math.random() * (WORLD_WIDTH + 440),
        y: -180 + Math.random() * (WORLD_HEIGHT + 360),
        speed: 0.78 + Math.random() * 0.48,
        length: 13 + Math.random() * 11,
        size: 1.6 + Math.random() * 2.3,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 14 + Math.random() * 20,
        alpha: 0.42 + Math.random() * 0.45,
      });
    }
    for (let i = 0; i < WEATHER_SPLASH_COUNT; i++) {
      this.weatherSplashes.push({
        active: false,
        x: 0,
        y: 0,
        life: 0,
        maxLife: 0.45,
        maxRadius: 9,
      });
    }

    // Load bundled cartographic map texture (Vite-hashed for Vercel CDN)
    const img = new Image();
    img.decoding = 'async';
    img.src = mapTextureUrl;
    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
      this.bgCacheKey = '';
      if (!this.destroyed && (this.paused || this.backgroundSleep)) {
        this.render();
      }
    };
    img.onerror = () => {
      this.bgLoaded = false;
    };

    this.bindEvents();
    this.resize();
    this.startDemo();
    this.ensureLoopRunning();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.handleWindowBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    this.canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this.handleTouchEnd, { passive: false });
    this.canvas.addEventListener('touchcancel', this.handleTouchEnd, { passive: false });
    this.canvas.addEventListener('gesturestart', this.handleGesturePrevent, { passive: false });
    this.canvas.addEventListener('gesturechange', this.handleGesturePrevent, { passive: false });
    this.canvas.addEventListener('gestureend', this.handleGesturePrevent, { passive: false });
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeTimerId !== null) {
      window.clearTimeout(this.resizeTimerId);
      this.resizeTimerId = null;
    }
    this.clearNumberInput();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.handleWindowBlur);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.canvas.removeEventListener('touchstart', this.handleTouchStart);
    this.canvas.removeEventListener('touchmove', this.handleTouchMove);
    this.canvas.removeEventListener('touchend', this.handleTouchEnd);
    this.canvas.removeEventListener('touchcancel', this.handleTouchEnd);
    this.canvas.removeEventListener('gesturestart', this.handleGesturePrevent);
    this.canvas.removeEventListener('gesturechange', this.handleGesturePrevent);
    this.canvas.removeEventListener('gestureend', this.handleGesturePrevent);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.terrainCacheCanvas = null;
    this.bgCacheCanvas = null;
    this.waterMask = null;
    this.terrainZoneMask = null;
    this.aircraft = [];
    this.parachutes = [];
    this.aaTracers = [];
    this.crates = [];
    this.arrowKeysHeld.clear();
    this.nodeById.clear();
    this.clashGrid.clear();
  }

  private handleResize = () => {
    this.resize();
  };

  private handleOrientationChange = () => {
    this.resize();
    if (this.resizeTimerId !== null) {
      window.clearTimeout(this.resizeTimerId);
    }
    this.resizeTimerId = window.setTimeout(() => {
      this.resizeTimerId = null;
      if (!this.destroyed) this.resize();
    }, 120);
  };

  setDeviceCompatibility(presetId: DevicePresetId, orientationPref: OrientationPreference) {
    this.devicePresetId = presetId;
    this.orientationPreference = orientationPref;
    this.resize();
  }

  private handleVisibilityChange = () => {
    this.isTabHidden = typeof document !== 'undefined' ? document.hidden : false;
    if (this.isTabHidden) {
      this.handleWindowBlur();
      this.stopLoop();
    } else {
      this.ensureLoopRunning();
    }
  };

  private handleWindowBlur = () => {
    this.shiftHeld = false;
    this.arrowKeysHeld.clear();
    this.isDragging = false;
    this.isBoxSelecting = false;
    this.boxSelectActive = false;
    this.isPanningView = false;
    this.activePointerId = null;
    this.activePointers.clear();
    this.isPinching = false;
    this.isTouchPinching = false;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Shift') {
      this.shiftHeld = true;
    }
    if (this.isDemo || this.paused || this.matchEnded) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    if (e.ctrlKey || e.metaKey) return;

    if (
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown'
    ) {
      e.preventDefault();
      this.arrowKeysHeld.add(e.key);
      return;
    }

    if (this.numberInputBuffer.length > 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const targetId = Number(this.numberInputBuffer);
        const shift = this.numberInputShift;
        const alt = this.numberInputAlt;
        this.clearNumberInput();
        if (targetId > 0) {
          this.commitHouseNumberCommand(targetId, shift, alt);
        }
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        this.numberInputBuffer = this.numberInputBuffer.slice(0, -1);
        if (!this.numberInputBuffer) {
          this.clearNumberInput();
          this.emitHudNow();
        } else {
          this.scheduleNumberInputCommit();
          this.emitHudNow();
        }
        return;
      }
    }

    const digit = this.extractDigitFromKeyEvent(e);
    if (digit !== null) {
      if (digit === '0' && this.numberInputBuffer === '' && !e.shiftKey && !e.altKey) {
        this.resetViewZoom();
        return;
      }
      e.preventDefault();
      this.handleHouseNumberKey(digit, e.shiftKey, e.altKey);
      return;
    }

    const k = e.key.toLowerCase();
    if (e.key === 'Tab') {
      e.preventDefault();
      this.cycleReadyPlayerNode();
    } else if (k === 'a') {
      this.selectAllPlayerNodes();
    } else if (k === 'u') {
      this.upgradeSelectedNodes();
    } else if (k === 'l') {
      this.toggleRallyMode();
    } else if (k === 'f') {
      this.cycleFormation();
    } else if (k === 'k') {
      this.toggleAirMode();
    } else if (k === 'g') {
      this.launchFighterPatrol();
    } else if (k === 'c') {
      this.focusPlayerHome();
    } else if (e.key === '=' || e.key === '+') {
      this.stepZoom(0.28);
    } else if (e.key === '-' || e.key === '_') {
      this.stepZoom(-0.28);
    } else if (e.key === '0') {
      this.resetViewZoom();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Shift') {
      this.shiftHeld = false;
    }
    this.arrowKeysHeld.delete(e.key);
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    if (this.isDemo || this.paused || this.matchEnded) return;
    if (this.activeWeapon || this.rallyArmed) {
      this.activeWeapon = null;
      this.isAimingWeapon = false;
      this.rallyArmed = false;
      this.emitHudNow();
      return;
    }
    const pt = this.screenToWorld(e.clientX, e.clientY);
    const node = this.findNodeAt(pt.x, pt.y, 14);
    if (node && node.owner === 'player') {
      this.tryUpgradeNode(node);
    }
  };

  private isCompactViewport(): boolean {
    return this.viewWidth < 768 || this.viewHeight < 520;
  }

  private isMobilePowerProfile(): boolean {
    const hasTouch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
    return this.devicePresetId !== 'tablet_desktop' && (this.isCompactViewport() || hasTouch);
  }

  private getEffectiveDpr(): number {
    const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (this.batterySaver) {
      return Math.min(raw, 1.15);
    }
    if (this.isMobilePowerProfile()) {
      return Math.min(raw, 1.5);
    }
    return Math.min(raw, 2);
  }

  setBatterySaver(enabled: boolean) {
    if (this.batterySaver === enabled) return;
    this.batterySaver = enabled;
    this.bgCacheKey = '';
    this.resize();
    if (this.terrain) {
      this.rebuildTerrainCaches();
    }
    this.render();
  }

  setBackgroundSleep(sleeping: boolean) {
    if (this.backgroundSleep === sleeping) return;
    this.backgroundSleep = sleeping;
    if (sleeping) {
      this.stopLoop();
    } else {
      this.ensureLoopRunning();
    }
  }

  private getNodeSizeScale(): number {
    return this.nodeSizePreset === 'compact' ? 0.86 : this.nodeSizePreset === 'large' ? 1.18 : 1;
  }

  private getVisualRadius(node: GameNode): number {
    return node.radius * this.mobileVisualBoost * this.getNodeSizeScale();
  }

  setMapTheme(theme: MapRenderTheme) {
    if (this.mapTheme === theme) return;
    this.mapTheme = theme;
    this.bgCacheKey = '';
    this.rebuildTerrainCaches();
    if (this.paused || this.backgroundSleep) {
      this.render();
    }
    if (!this.isDemo) {
      audio.playSelect();
      this.emitHudNow();
    }
  }

  setNodeSizePreset(preset: NodeSizePreset) {
    if (this.nodeSizePreset === preset) return;
    this.nodeSizePreset = preset;
    if (this.paused || this.backgroundSleep) {
      this.render();
    }
    if (!this.isDemo) {
      audio.playSelect();
      this.emitHudNow();
    }
  }

  toggleMatchOrientation() {
    if (this.isDemo) return;
    this.manualPortraitOverride = !this.isPortraitRotated;
    this.resize();
    audio.playSelect();
    this.emitHudNow();
  }

  private syncCanvasViewportSize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(320, Math.floor(rect?.height ?? window.innerHeight));
    this.viewWidth = w;
    this.viewHeight = h;
  }

  private getMatchLayoutSpread(demoMode: boolean): { x: number; y: number } {
    if (demoMode) return { x: 1.16, y: 1.12 };
    const aspect = this.viewWidth / Math.max(1, this.viewHeight);
    if (this.viewWidth >= 768 && aspect > 1.32) {
      const wideExtra = Math.min(0.24, Math.max(0, (aspect - 1.52) * 0.36));
      return { x: 1.46 + wideExtra, y: 1.22 };
    }
    return { x: 1.32, y: 1.32 };
  }

  private cloneTerrain(terrain?: MapTerrain): MapTerrain | undefined {
    if (!terrain) return undefined;
    const cx = WORLD_WIDTH * 0.5;
    const cy = WORLD_HEIGHT * 0.5;
    const spread = this.getMatchLayoutSpread(false);
    const uniformScale = (spread.x + spread.y) * 0.5;
    const spreadX = (x: number) => cx + (x - cx) * spread.x;
    const spreadY = (y: number) => cy + (y - cy) * spread.y;

    return {
      ...terrain,
      landmasses: terrain.landmasses?.map((l) => ({
        ...l,
        points: l.points.map((p) => ({ x: spreadX(p.x), y: spreadY(p.y) })),
      })),
      rivers: terrain.rivers?.map((r) => ({
        ...r,
        width: r.width * uniformScale,
        points: r.points.map((p) => ({ x: spreadX(p.x), y: spreadY(p.y) })),
      })),
      bridges: terrain.bridges?.map((b) => ({
        ...b,
        x1: spreadX(b.x1),
        y1: spreadY(b.y1),
        x2: spreadX(b.x2),
        y2: spreadY(b.y2),
        width: b.width ? b.width * uniformScale : undefined,
      })),
      zones: terrain.zones?.map((z) => ({
        ...z,
        x: spreadX(z.x),
        y: spreadY(z.y),
        rx: z.rx * uniformScale,
        ry: z.ry * uniformScale,
      })),
    };
  }

  private getSafeAreaInsets(isLandscape: boolean): {
    top: number;
    bottom: number;
    left: number;
    right: number;
  } {
    const preset = getDevicePreset(this.devicePresetId);
    const minTop = isLandscape ? 0 : preset.minSafeTop;
    const minBottom = isLandscape ? Math.min(21, preset.minSafeBottom) : preset.minSafeBottom;
    const minSide = isLandscape ? preset.minSafeSideLandscape : 0;

    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
      return { top: minTop, bottom: minBottom, left: minSide, right: minSide };
    }
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);';
    document.body.appendChild(probe);
    const cs = getComputedStyle(probe);
    const insets = {
      top: Math.max(minTop, parseFloat(cs.paddingTop) || 0),
      bottom: Math.max(minBottom, parseFloat(cs.paddingBottom) || 0),
      left: Math.max(minSide, parseFloat(cs.paddingLeft) || 0),
      right: Math.max(minSide, parseFloat(cs.paddingRight) || 0),
    };
    probe.remove();
    return insets;
  }

  private applyPortraitOrientation(availW: number, availH: number) {
    const hasLandmasses = Boolean(this.terrain?.landmasses && this.terrain.landmasses.length > 0);
    let wantPortrait = false;
    if (this.manualPortraitOverride !== null) {
      wantPortrait = this.manualPortraitOverride;
    } else if (!hasLandmasses) {
      if (this.orientationPreference === 'landscape') {
        wantPortrait = false;
      } else if (this.orientationPreference === 'portrait') {
        wantPortrait = availH >= availW * 0.96;
      } else {
        wantPortrait = availH > availW * 1.12;
      }
    }

    if (wantPortrait === this.isPortraitRotated) return;

    const toPortrait = wantPortrait;
    const tx = (x: number, y: number) => (toPortrait ? y : WORLD_WIDTH - y);
    const ty = (x: number, _y: number) => (toPortrait ? WORLD_WIDTH - x : x);
    const rotAngle = (ang: number) => (toPortrait ? ang - Math.PI * 0.5 : ang + Math.PI * 0.5);

    for (const n of this.nodes) {
      const nx = tx(n.x, n.y);
      const ny = ty(n.x, n.y);
      n.x = nx;
      n.y = ny;
      if (typeof n.turretAngle === 'number') {
        n.turretAngle = rotAngle(n.turretAngle);
      }
    }

    if (this.terrain?.landmasses) {
      for (const land of this.terrain.landmasses) {
        for (const pt of land.points) {
          const nx = tx(pt.x, pt.y);
          const ny = ty(pt.x, pt.y);
          pt.x = nx;
          pt.y = ny;
        }
      }
    }

    if (this.terrain?.rivers) {
      for (const river of this.terrain.rivers) {
        for (const pt of river.points) {
          const nx = tx(pt.x, pt.y);
          const ny = ty(pt.x, pt.y);
          pt.x = nx;
          pt.y = ny;
        }
      }
    }

    if (this.terrain?.bridges) {
      for (const br of this.terrain.bridges) {
        const nx1 = tx(br.x1, br.y1);
        const ny1 = ty(br.x1, br.y1);
        const nx2 = tx(br.x2, br.y2);
        const ny2 = ty(br.x2, br.y2);
        br.x1 = nx1;
        br.y1 = ny1;
        br.x2 = nx2;
        br.y2 = ny2;
      }
    }

    if (this.terrain?.zones) {
      for (const z of this.terrain.zones) {
        const nx = tx(z.x, z.y);
        const ny = ty(z.x, z.y);
        z.x = nx;
        z.y = ny;
        z.angle = rotAngle(z.angle);
      }
    }

    for (const cr of this.crates) {
      const nx = tx(cr.x, cr.y);
      const ny = ty(cr.x, cr.y);
      cr.x = nx;
      cr.y = ny;
    }

    for (const m of this.landmines) {
      const nx = tx(m.x, m.y);
      const ny = ty(m.x, m.y);
      m.x = nx;
      m.y = ny;
    }

    for (const ez of this.empZones) {
      const nx = tx(ez.x, ez.y);
      const ny = ty(ez.x, ez.y);
      ez.x = nx;
      ez.y = ny;
    }

    for (const fz of this.frenzyZones) {
      const nx = tx(fz.x, fz.y);
      const ny = ty(fz.x, fz.y);
      fz.x = nx;
      fz.y = ny;
    }

    for (const st of this.incomingWeaponStrikes) {
      const nx = tx(st.x, st.y);
      const ny = ty(st.x, st.y);
      st.x = nx;
      st.y = ny;
    }

    for (const ac of this.aircraft) {
      const nx = tx(ac.x, ac.y);
      const ny = ty(ac.x, ac.y);
      const ntx = tx(ac.targetX, ac.targetY);
      const nty = ty(ac.targetX, ac.targetY);
      ac.x = nx;
      ac.y = ny;
      ac.targetX = ntx;
      ac.targetY = nty;
      ac.angle = rotAngle(ac.angle);
    }

    for (const pd of this.parachutes) {
      const nx = tx(pd.x, pd.y);
      const ny = ty(pd.x, pd.y);
      pd.x = nx;
      pd.y = ny;
    }

    for (const u of this.units) {
      const nx = tx(u.x, u.y);
      const ny = ty(u.x, u.y);
      const ntx = tx(u.trailX, u.trailY);
      const nty = ty(u.trailX, u.trailY);
      u.x = nx;
      u.y = ny;
      u.trailX = ntx;
      u.trailY = nty;
      u.angle = rotAngle(u.angle);
      const vx = toPortrait ? u.vy : -u.vy;
      const vy = toPortrait ? -u.vx : u.vx;
      u.vx = vx;
      u.vy = vy;
    }

    for (const sh of this.shells) {
      const sx = tx(sh.startX, sh.startY);
      const sy = ty(sh.startX, sh.startY);
      const ex = tx(sh.targetX, sh.targetY);
      const ey = ty(sh.targetX, sh.targetY);
      sh.startX = sx;
      sh.startY = sy;
      sh.targetX = ex;
      sh.targetY = ey;
      for (const pt of sh.trail) {
        const px = tx(pt.x, pt.y);
        const py = ty(pt.x, pt.y);
        pt.x = px;
        pt.y = py;
      }
    }

    for (const sc of this.scorches) {
      const nx = tx(sc.x, sc.y);
      const ny = ty(sc.x, sc.y);
      sc.x = nx;
      sc.y = ny;
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      const nx = tx(p.x, p.y);
      const ny = ty(p.x, p.y);
      p.x = nx;
      p.y = ny;
      const vx = toPortrait ? p.vy : -p.vy;
      const vy = toPortrait ? -p.vx : p.vx;
      p.vx = vx;
      p.vy = vy;
    }

    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      const nx = tx(sw.x, sw.y);
      const ny = ty(sw.x, sw.y);
      sw.x = nx;
      sw.y = ny;
    }

    for (const c of this.callouts) {
      if (!c.active) continue;
      const nx = tx(c.x, c.y);
      const ny = ty(c.x, c.y);
      c.x = nx;
      c.y = ny;
    }

    this.isPortraitRotated = wantPortrait;
    this.isDragging = false;
    this.isBoxSelecting = false;
    this.boxSelectActive = false;
    this.dragDidSweepOrLeave = false;
    this.dragStartNodeId = null;
    this.hoveredNodeId = null;
    this.activePointerId = null;
    this.rebuildTerrainCaches();
  }

  private getPlayableBounds() {
    if (this.nodes.length === 0) {
      return this.isPortraitRotated
        ? { minX: 0, maxX: WORLD_HEIGHT, minY: 0, maxY: WORLD_WIDTH }
        : { minX: 0, maxX: WORLD_WIDTH, minY: 0, maxY: WORLD_HEIGHT };
    }

    const compact = this.isCompactViewport();

    if (this.isDemo) {
      const pad = compact ? 38 : 68;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of this.nodes) {
        minX = Math.min(minX, n.x - n.radius - pad);
        maxX = Math.max(maxX, n.x + n.radius + pad);
        minY = Math.min(minY, n.y - n.radius - pad);
        maxY = Math.max(maxY, n.y + n.radius + pad);
      }
      return { minX, maxX, minY, maxY };
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const nodePad = compact ? 34 : 38;

    for (const n of this.nodes) {
      minX = Math.min(minX, n.x - n.radius - nodePad);
      maxX = Math.max(maxX, n.x + n.radius + nodePad);
      minY = Math.min(minY, n.y - n.radius - nodePad);
      maxY = Math.max(maxY, n.y + n.radius + nodePad);
    }

    if (this.terrain?.landmasses) {
      for (const land of this.terrain.landmasses) {
        for (const p of land.points) {
          minX = Math.min(minX, p.x - 10);
          maxX = Math.max(maxX, p.x + 10);
          minY = Math.min(minY, p.y - 10);
          maxY = Math.max(maxY, p.y + 16);
        }
      }
    }

    if (this.terrain?.bridges) {
      for (const br of this.terrain.bridges) {
        minX = Math.min(minX, br.x1 - 16, br.x2 - 16);
        maxX = Math.max(maxX, br.x1 + 16, br.x2 + 16);
        minY = Math.min(minY, br.y1 - 16, br.y2 - 16);
        maxY = Math.max(maxY, br.y1 + 16, br.y2 + 16);
      }
    }

    return { minX, maxX, minY, maxY };
  }

  private applyViewTransform() {
    this.userZoom = Math.max(0.82, Math.min(2.6, this.userZoom));
    if (this.userZoom >= 0.985 && this.userZoom <= 1.015) {
      this.userZoom = 1;
      this.userPanX = 0;
      this.userPanY = 0;
    } else if (this.userZoom < 1) {
      const maxPanX = 90;
      const maxPanY = 80;
      this.userPanX = Math.max(-maxPanX, Math.min(maxPanX, this.userPanX));
      this.userPanY = Math.max(-maxPanY, Math.min(maxPanY, this.userPanY));
    } else {
      const maxPanX = this.viewWidth * 0.5 * (this.userZoom - 1) + 72;
      const maxPanY = this.viewHeight * 0.5 * (this.userZoom - 1) + 72;
      this.userPanX = Math.max(-maxPanX, Math.min(maxPanX, this.userPanX));
      this.userPanY = Math.max(-maxPanY, Math.min(maxPanY, this.userPanY));
    }

    const cx = this.viewWidth * 0.5;
    const cy = this.viewHeight * 0.5;
    this.scale = this.baseScale * this.userZoom;
    this.offsetX = cx + (this.baseOffsetX - cx) * this.userZoom + this.userPanX;
    this.offsetY = cy + (this.baseOffsetY - cy) * this.userZoom + this.userPanY;
  }

  private zoomAroundScreenPoint(
    nextZoom: number,
    sx: number,
    sy: number,
    panDx = 0,
    panDy = 0
  ) {
    if (this.isDemo) return;
    const prevScale = this.scale;
    const worldX = (sx - this.offsetX) / prevScale;
    const worldY = (sy - this.offsetY) / prevScale;

    const clampedZoom = Math.max(0.82, Math.min(2.6, nextZoom));
    const nextScale = this.baseScale * clampedZoom;
    const cx = this.viewWidth * 0.5;
    const cy = this.viewHeight * 0.5;

    this.userZoom = clampedZoom;
    if (clampedZoom >= 0.985 && clampedZoom <= 1.015) {
      this.userZoom = 1;
      this.userPanX = 0;
      this.userPanY = 0;
    } else {
      const baseOffsetAtZoomX = cx + (this.baseOffsetX - cx) * clampedZoom;
      const baseOffsetAtZoomY = cy + (this.baseOffsetY - cy) * clampedZoom;
      this.userPanX = sx + panDx - worldX * nextScale - baseOffsetAtZoomX;
      this.userPanY = sy + panDy - worldY * nextScale - baseOffsetAtZoomY;
    }
    this.applyViewTransform();
    this.emitHudNow();
  }

  stepZoom(delta: number) {
    if (this.isDemo) return;
    this.zoomAroundScreenPoint(
      this.userZoom + delta,
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      0,
      0
    );
  }

  resetViewZoom() {
    this.userZoom = 1;
    this.userPanX = 0;
    this.userPanY = 0;
    this.applyViewTransform();
    this.emitHudNow();
  }

  focusWorldPoint(wx: number, wy: number, targetZoom?: number) {
    if (this.isDemo) return;
    const nextZoom =
      typeof targetZoom === 'number'
        ? Math.max(0.82, Math.min(2.6, targetZoom))
        : Math.max(1.22, this.userZoom);
    const cx = this.viewWidth * 0.5;
    const cy = this.viewHeight * 0.5;
    this.userZoom = nextZoom;
    const nextScale = this.baseScale * nextZoom;
    const baseOffsetAtZoomX = cx + (this.baseOffsetX - cx) * nextZoom;
    const baseOffsetAtZoomY = cy + (this.baseOffsetY - cy) * nextZoom;
    this.userPanX = cx - wx * nextScale - baseOffsetAtZoomX;
    this.userPanY = cy - wy * nextScale - baseOffsetAtZoomY;
    this.applyViewTransform();
    this.emitHudNow();
  }

  focusPlayerHome() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    const home = this.nodes
      .filter((n) => n.owner === 'player')
      .sort((a, b) => b.units - a.units)[0];
    if (!home) return;
    home.pulseScale = 1.2;
    this.focusWorldPoint(home.x, home.y, 1.55);
    this.spawnShockwave(home.x, home.y, home.radius + 32, '#93c5fd', 2.2);
    audio.playSelect();
  }

  resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(320, Math.floor(rect?.height ?? window.innerHeight));
    this.viewWidth = w;
    this.viewHeight = h;
    this.dpr = this.getEffectiveDpr();

    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    // Safe margins accounting for iPhone 15 Pro Dynamic Island, Home Indicator, and selected device profile
    const isLandscape = w > h;
    const safe = this.getSafeAreaInsets(isLandscape);
    const preset = getDevicePreset(this.devicePresetId);
    const isPhonePortrait = w < 640;
    const isCompactLandscape = h < 520 && w <= 960;
    const isCompact = isPhonePortrait || isCompactLandscape || w < 768;
    const padTop = this.isDemo
      ? isPhonePortrait
        ? safe.top + 52
        : isCompactLandscape
          ? safe.top + 46
          : 16
      : isPhonePortrait
        ? safe.top + 86
        : isCompactLandscape
          ? safe.top + 70
          : isCompact
            ? safe.top + 76
            : 56;
    const padBottom = this.isDemo
      ? isPhonePortrait
        ? Math.max(250, h * 0.46)
        : isCompactLandscape
          ? safe.bottom + 24
          : 16
      : isPhonePortrait
        ? safe.bottom + 96
        : isCompactLandscape
          ? safe.bottom + 62
          : isCompact
            ? safe.bottom + 64
            : 52;
    const padLeft = this.isDemo
      ? isPhonePortrait
        ? Math.max(4, safe.left, safe.right)
        : Math.max(14, safe.left, safe.right)
      : isPhonePortrait
        ? Math.max(54, safe.left + 50)
        : isCompact
          ? Math.max(60, safe.left + 54)
          : Math.max(70, safe.left + 64);
    const padRight = this.isDemo
      ? isPhonePortrait
        ? Math.max(4, safe.left, safe.right)
        : Math.max(14, safe.left, safe.right)
      : isPhonePortrait
        ? Math.max(8, safe.right)
        : isCompact
          ? Math.max(14, safe.right)
          : Math.max(20, safe.right);

    const availW = Math.max(200, w - padLeft - padRight);
    const availH = Math.max(180, h - padTop - padBottom);

    this.applyPortraitOrientation(availW, availH);

    const bounds = this.getPlayableBounds();
    const boundsW = Math.max(240, bounds.maxX - bounds.minX);
    const boundsH = Math.max(200, bounds.maxY - bounds.minY);

    this.baseScale = Math.min(isCompact ? 1.48 : 1.68, availW / boundsW, availH / boundsH);
    this.baseOffsetX =
      padLeft + (availW - boundsW * this.baseScale) * 0.5 - bounds.minX * this.baseScale;
    this.baseOffsetY =
      padTop + (availH - boundsH * this.baseScale) * 0.5 - bounds.minY * this.baseScale;
    this.applyViewTransform();

    // Smart spacing-safe visual boost for both compact mobile & wide laptop/desktop screens
    if (!this.isDemo && this.nodes.length > 0) {
      const gapFactor = isCompact ? 1.42 : 1.28;
      const maxCap = isCompact ? 2.0 : 1.72;
      let maxBoostBySpacing = maxCap + 0.05;
      for (let i = 0; i < this.nodes.length; i++) {
        for (let j = i + 1; j < this.nodes.length; j++) {
          const a = this.nodes[i];
          const b = this.nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          const minGap = (a.radius + b.radius) * gapFactor;
          if (minGap > 0) {
            maxBoostBySpacing = Math.min(maxBoostBySpacing, dist / minGap);
          }
        }
      }
      maxBoostBySpacing = Math.max(1, maxBoostBySpacing);
      if (isCompact) {
        const targetScale = 0.94 * preset.houseScaleBias;
        const desiredBoost = Math.max(1, targetScale / Math.max(0.24, this.baseScale));
        this.mobileVisualBoost = Math.max(1, Math.min(desiredBoost, maxBoostBySpacing, maxCap));
      } else {
        const targetScale = 1.28 * preset.houseScaleBias;
        const desiredBoost = Math.max(
          1.24 * preset.houseScaleBias,
          targetScale / Math.max(0.24, this.baseScale)
        );
        this.mobileVisualBoost = Math.max(1, Math.min(desiredBoost, maxBoostBySpacing, maxCap));
      }
    } else if (this.isDemo && isCompact && this.baseScale < 0.72) {
      this.mobileVisualBoost = Math.min(
        1.55,
        Math.max(1, (0.68 * preset.houseScaleBias) / Math.max(0.24, this.baseScale))
      );
    } else {
      this.mobileVisualBoost = 1;
    }
    if (this.paused || this.backgroundSleep) {
      this.render();
    }
  }

  private screenToWorld(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  private findNodeAt(wx: number, wy: number, extraRadius = 16): GameNode | null {
    const touchBonus = this.isCompactViewport() ? 16 : 0;
    let best: GameNode | null = null;
    let bestDistSq = Infinity;
    for (const node of this.nodes) {
      const r = this.getVisualRadius(node) + extraRadius + touchBonus;
      const dx = wx - node.x;
      const dy = wy - node.y;
      const dSq = dx * dx + dy * dy;
      if (dSq <= r * r && dSq < bestDistSq) {
        best = node;
        bestDistSq = dSq;
      }
    }
    return best;
  }

  private handleGesturePrevent = (e: Event) => {
    e.preventDefault();
  };

  private getTouchPinchMetrics(touches: TouchList) {
    const rect = this.canvas.getBoundingClientRect();
    const t1 = touches[0];
    const t2 = touches[1];
    const dx = t2.clientX - t1.clientX;
    const dy = t2.clientY - t1.clientY;
    return {
      dist: Math.max(12, Math.hypot(dx, dy)),
      midX: (t1.clientX + t2.clientX) * 0.5 - rect.left,
      midY: (t1.clientY + t2.clientY) * 0.5 - rect.top,
    };
  }

  private handleTouchStart = (e: TouchEvent) => {
    if (this.isDemo || this.paused || this.matchEnded) return;
    if (e.touches.length >= 2) {
      e.preventDefault();
      this.isTouchPinching = true;
      this.isDragging = false;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.isPanningView = false;
      this.isAimingWeapon = false;
      this.dragDidSweepOrLeave = false;
      this.dragStartNodeId = null;
      this.activePointerId = null;
      this.activePointers.clear();
      this.isPinching = false;
      const metrics = this.getTouchPinchMetrics(e.touches);
      this.lastPinchDist = metrics.dist;
      this.lastPinchMidX = metrics.midX;
      this.lastPinchMidY = metrics.midY;
    }
  };

  private handleTouchMove = (e: TouchEvent) => {
    if (this.isDemo || this.paused || this.matchEnded) return;
    if (e.touches.length >= 2) {
      e.preventDefault();
      if (!this.isTouchPinching) {
        this.isTouchPinching = true;
        this.isDragging = false;
        this.isBoxSelecting = false;
        this.boxSelectActive = false;
        this.isPanningView = false;
        const init = this.getTouchPinchMetrics(e.touches);
        this.lastPinchDist = init.dist;
        this.lastPinchMidX = init.midX;
        this.lastPinchMidY = init.midY;
        return;
      }
      const metrics = this.getTouchPinchMetrics(e.touches);
      const factor = metrics.dist / Math.max(12, this.lastPinchDist);
      const panDx = metrics.midX - this.lastPinchMidX;
      const panDy = metrics.midY - this.lastPinchMidY;
      this.zoomAroundScreenPoint(this.userZoom * factor, metrics.midX, metrics.midY, panDx, panDy);
      this.lastPinchDist = metrics.dist;
      this.lastPinchMidX = metrics.midX;
      this.lastPinchMidY = metrics.midY;
    } else if (this.isDragging || this.isPanningView || this.boxSelectActive) {
      e.preventDefault();
    }
  };

  private handleTouchEnd = (e: TouchEvent) => {
    if (this.isTouchPinching && e.touches.length < 2) {
      this.isTouchPinching = false;
      this.pinchCooldownUntil = performance.now() + 140;
      this.isDragging = false;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.isPanningView = false;
      this.dragDidSweepOrLeave = false;
      this.dragStartNodeId = null;
      this.activePointerId = null;
      this.emitHudNow();
    }
  };

  private getPinchMetrics() {
    const pts = Array.from(this.activePointers.values());
    const rect = this.canvas.getBoundingClientRect();
    const p1 = pts[0];
    const p2 = pts[1];
    const dx = p2.clientX - p1.clientX;
    const dy = p2.clientY - p1.clientY;
    return {
      dist: Math.max(12, Math.hypot(dx, dy)),
      midX: (p1.clientX + p2.clientX) * 0.5 - rect.left,
      midY: (p1.clientY + p2.clientY) * 0.5 - rect.top,
    };
  }

  private handleWheel = (e: WheelEvent) => {
    if (this.isDemo || this.paused || this.matchEnded) return;
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    this.zoomAroundScreenPoint(this.userZoom * factor, sx, sy, 0, 0);
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.isDemo || this.paused || this.matchEnded) return;
    if (e.button === 2) return; // handled by contextmenu for upgrade
    if (this.isTouchPinching || performance.now() < this.pinchCooldownUntil) return;

    if (e.pointerType !== 'touch') {
      this.activePointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
      if (this.activePointers.size >= 2) {
        this.isPinching = true;
        this.isDragging = false;
        this.isBoxSelecting = false;
        this.boxSelectActive = false;
        this.isPanningView = false;
        this.isAimingWeapon = false;
        this.dragDidSweepOrLeave = false;
        this.dragStartNodeId = null;
        this.activePointerId = null;
        const metrics = this.getPinchMetrics();
        this.lastPinchDist = metrics.dist;
        this.lastPinchMidX = metrics.midX;
        this.lastPinchMidY = metrics.midY;
        return;
      }
      if (this.isPinching) return;
    }

    this.activePointerId = e.pointerId;
    const pt = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = pt.x;
    this.pointerWorldY = pt.y;
    this.hasPointerHover = true;

    // If a tactical weapon is armed, enter smooth aim mode and fire on release at the chosen area
    if (this.activeWeapon) {
      this.isAimingWeapon = true;
      this.isDragging = false;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.isPanningView = false;
      this.dragDidSweepOrLeave = false;
      this.dragStartNodeId = null;
      this.selectedIds.clear();
      return;
    }

    if (e.button === 1) {
      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.isPanningView = true;
      this.isDragging = false;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.lastPanClientX = e.clientX;
      this.lastPanClientY = e.clientY;
      this.emptyPointerDidMove = true;
      return;
    }

    const hit = this.findNodeAt(pt.x, pt.y, 18);

    // If Rally Supply Line mode is armed (or Alt-clicking a target with selection), link selected nodes to target
    if ((this.rallyArmed || (e.altKey && this.selectedIds.size > 0)) && this.selectedIds.size > 0) {
      if (hit) {
        this.assignRallyTargetToSelected(hit);
      } else {
        this.rallyArmed = false;
      }
      this.isDragging = false;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.isPanningView = false;
      this.emitHudNow();
      return;
    }

    if (hit && hit.owner === 'player') {
      const now = performance.now();
      // Check double click / double tap for upgrade (generous 340ms touch window)
      if (this.lastClickNodeId === hit.id && now - this.lastClickTime < 340) {
        this.lastClickNodeId = null;
        if (this.tryUpgradeNode(hit)) {
          this.isDragging = false;
          this.dragStartNodeId = null;
          this.dragDidSweepOrLeave = false;
          this.emitHudNow();
          return;
        }
      }
      this.lastClickNodeId = hit.id;
      this.lastClickTime = now;

      this.dragStartNodeId = hit.id;

      if (this.selectedIds.size === 0) {
        this.selectedIds.add(hit.id);
        audio.playSelect();
      }

      this.isDragging = true;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.isPanningView = false;
      this.dragDidSweepOrLeave = false;
      this.emitHudNow();
    } else if (hit && this.selectedIds.size > 0) {
      // Clicked enemy or neutral node while player nodes are selected -> attack immediately!
      this.dispatchFromSelected(hit);
      this.selectedIds.clear();
      this.isDragging = false;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.isPanningView = false;
      this.emitHudNow();
    } else {
      // Empty ground: clear selection; allow Alt+drag or zoomed 1-finger pan, or marquee box-select
      this.selectedIds.clear();
      this.isDragging = false;
      this.emptyPointerDownClientX = e.clientX;
      this.emptyPointerDownClientY = e.clientY;
      this.emptyPointerDidMove = false;
      if ((e.altKey || this.userZoom > 1.03) && !this.shiftHeld) {
        this.isPanningView = true;
        this.isBoxSelecting = false;
        this.boxSelectActive = false;
        this.lastPanClientX = e.clientX;
        this.lastPanClientY = e.clientY;
      } else {
        this.isPanningView = false;
        this.isBoxSelecting = true;
        this.boxSelectActive = false;
        this.boxStartX = pt.x;
        this.boxStartY = pt.y;
      }
      this.emitHudNow();
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.isDemo) return;
    if (this.isTouchPinching) return;

    if (e.pointerType !== 'touch' && this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    }
    if (this.isPinching && this.activePointers.size >= 2 && !this.paused && !this.matchEnded) {
      const metrics = this.getPinchMetrics();
      const factor = metrics.dist / Math.max(12, this.lastPinchDist);
      const panDx = metrics.midX - this.lastPinchMidX;
      const panDy = metrics.midY - this.lastPinchMidY;
      this.zoomAroundScreenPoint(this.userZoom * factor, metrics.midX, metrics.midY, panDx, panDy);
      this.lastPinchDist = metrics.dist;
      this.lastPinchMidX = metrics.midX;
      this.lastPinchMidY = metrics.midY;
      return;
    }
    if (this.isPinching) return;

    if (this.isPanningView && !this.paused && !this.matchEnded) {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      const dx = e.clientX - this.lastPanClientX;
      const dy = e.clientY - this.lastPanClientY;
      if (Math.hypot(e.clientX - this.emptyPointerDownClientX, e.clientY - this.emptyPointerDownClientY) > 7) {
        this.emptyPointerDidMove = true;
      }
      this.lastPanClientX = e.clientX;
      this.lastPanClientY = e.clientY;
      if (this.userZoom >= 0.985 && this.userZoom <= 1.015) {
        this.userZoom = 1.15;
      }
      this.userPanX += dx;
      this.userPanY += dy;
      this.applyViewTransform();
      return;
    }

    const pt = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = pt.x;
    this.pointerWorldY = pt.y;
    this.hasPointerHover = true;

    if (this.isBoxSelecting && !this.paused && !this.matchEnded) {
      if (this.activePointerId === null || e.pointerId === this.activePointerId) {
        const dist = Math.hypot(pt.x - this.boxStartX, pt.y - this.boxStartY);
        if (dist > 10) {
          this.boxSelectActive = true;
        }
      }
      return;
    }

    if (this.isAimingWeapon && this.activeWeapon) {
      return;
    }

    const hit = this.findNodeAt(pt.x, pt.y, 20);
    const nextHoverId = hit ? hit.id : null;
    if (nextHoverId !== this.hoveredNodeId) {
      this.hoveredNodeId = nextHoverId;
      if (!this.isDragging) {
        this.emitHudNow();
      }
    }

    if (!this.isDragging || this.paused || this.matchEnded) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

    // Once pointer leaves start node, confirm drag started from dragStartNodeId
    if (this.dragStartNodeId !== null) {
      const startNode = this.nodeById.get(this.dragStartNodeId);
      if (startNode) {
        const dx = pt.x - startNode.x;
        const dy = pt.y - startNode.y;
        const sweepThreshold = this.getVisualRadius(startNode) + 8;
        if (dx * dx + dy * dy > sweepThreshold * sweepThreshold) {
          if (!this.dragDidSweepOrLeave) {
            this.dragDidSweepOrLeave = true;
            if (!this.selectedIds.has(startNode.id)) {
              this.selectedIds.clear();
              this.selectedIds.add(startNode.id);
              audio.playSelect();
            }
          }
        }
      }
    }

    // Chain-select additional friendly nodes swept over during drag
    if (this.dragDidSweepOrLeave && hit && hit.owner === 'player' && !this.selectedIds.has(hit.id)) {
      this.selectedIds.add(hit.id);
      hit.pulseScale = Math.max(hit.pulseScale, 1.12);
      audio.playChainLink(this.selectedIds.size);
      this.emitHudNow();
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.isPinching) {
      if (this.activePointers.size < 2) {
        this.isPinching = false;
      }
      this.activePointerId = null;
      this.isDragging = false;
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.isPanningView = false;
      this.isAimingWeapon = false;
      this.dragDidSweepOrLeave = false;
      this.dragStartNodeId = null;
      this.emitHudNow();
      return;
    }

    if (this.isAimingWeapon) {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      this.isAimingWeapon = false;
      this.activePointerId = null;
      if (!this.paused && !this.matchEnded && this.activeWeapon) {
        const aimPt = this.screenToWorld(e.clientX, e.clientY);
        this.pointerWorldX = aimPt.x;
        this.pointerWorldY = aimPt.y;
        this.triggerWeaponAt(this.activeWeapon, aimPt.x, aimPt.y);
      }
      return;
    }

    if (this.isPanningView) {
      if (this.activePointerId === null || e.pointerId === this.activePointerId) {
        this.isPanningView = false;
        this.activePointerId = null;
        if (!this.emptyPointerDidMove && !this.paused && !this.matchEnded) {
          this.handleEmptyGroundTap(e.clientX, e.clientY);
        }
      }
      return;
    }

    if (this.isBoxSelecting) {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      this.activePointerId = null;
      if (this.boxSelectActive && !this.paused && !this.matchEnded) {
        const pt = this.screenToWorld(e.clientX, e.clientY);
        const minX = Math.min(this.boxStartX, pt.x);
        const maxX = Math.max(this.boxStartX, pt.x);
        const minY = Math.min(this.boxStartY, pt.y);
        const maxY = Math.max(this.boxStartY, pt.y);
        this.selectedIds.clear();
        let count = 0;
        for (const node of this.nodes) {
          if (
            node.owner === 'player' &&
            node.x >= minX &&
            node.x <= maxX &&
            node.y >= minY &&
            node.y <= maxY
          ) {
            this.selectedIds.add(node.id);
            node.pulseScale = Math.max(node.pulseScale, 1.12);
            count++;
          }
        }
        if (count > 0) {
          audio.playChainLink(Math.min(count, 6));
        }
      } else if (!this.boxSelectActive && !this.paused && !this.matchEnded) {
        this.handleEmptyGroundTap(e.clientX, e.clientY);
      }
      this.isBoxSelecting = false;
      this.boxSelectActive = false;
      this.emitHudNow();
      return;
    }

    if (this.isTouchPinching) return;
    if (!this.isDragging) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;

    const pt = this.screenToWorld(e.clientX, e.clientY);
    const target = this.findNodeAt(pt.x, pt.y, 26);

    if (this.dragDidSweepOrLeave) {
      // Released after dragging -> dispatch to target if valid
      if (target) {
        this.dispatchFromSelected(target);
      }
      this.selectedIds.clear();
    } else if (this.dragStartNodeId !== null) {
      // Quick click on a friendly node without dragging
      const clickedNode = this.nodeById.get(this.dragStartNodeId);
      if (clickedNode && clickedNode.owner === 'player') {
        if (this.selectedIds.size > 0 && !this.selectedIds.has(clickedNode.id)) {
          // Click another friendly node while one or more were selected -> reinforce it!
          this.dispatchFromSelected(clickedNode);
          this.selectedIds.clear();
        } else if (!this.selectedIds.has(clickedNode.id) || this.selectedIds.size !== 1) {
          this.selectedIds.clear();
          this.selectedIds.add(clickedNode.id);
          audio.playSelect();
        }
      }
    }

    this.isDragging = false;
    this.dragDidSweepOrLeave = false;
    this.dragStartNodeId = null;
    this.emitHudNow();
  };

  setDispatchRatio(ratio: DispatchRatio) {
    this.dispatchRatio = ratio;
  }

  setFormation(formation: MarchFormation) {
    if (this.playerFormation === formation) return;
    this.playerFormation = formation;
    if (!this.isDemo) {
      audio.playFormationSwitch();
      this.emitHudNow();
    }
  }

  cycleFormation(): MarchFormation {
    const order: MarchFormation[] = ['arrow', 'line', 'squad'];
    const next = order[(order.indexOf(this.playerFormation) + 1) % order.length];
    this.playerFormation = next;
    if (!this.isDemo) {
      audio.playFormationSwitch();
      this.emitHudNow();
    }
    return next;
  }

  setSpeed(speed: GameSpeed) {
    this.speed = speed;
  }

  setPaused(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.stopLoop();
      this.render();
    } else {
      this.ensureLoopRunning();
    }
  }

  setActiveWeapon(weapon: WeaponId | null) {
    if (this.isDemo || this.paused || this.matchEnded) return;
    this.isAimingWeapon = false;
    this.rallyArmed = false;
    this.airMode = false;
    this.isBoxSelecting = false;
    this.boxSelectActive = false;
    if (!weapon || this.activeWeapon === weapon) {
      this.activeWeapon = null;
      this.emitHudNow();
      return;
    }
    const def = WEAPON_DEFS.find((w) => w.id === weapon);
    if (!def) return;
    if (this.weaponCooldowns[weapon] > 0.05 || this.weaponEnergy < def.energyCost) {
      this.emitHudNow();
      return;
    }
    this.activeWeapon = weapon;
    this.isDragging = false;
    this.isPanningView = false;
    this.selectedIds.clear();

    // Place initial reticle visibly inside the battlefield so mobile/sidebar clicks immediately show blast radius
    const screenX = this.pointerWorldX * this.scale + this.offsetX;
    if (!this.hasPointerHover || screenX < 92) {
      const centerWorld = this.screenToWorld(this.viewWidth * 0.54, this.viewHeight * 0.5);
      this.pointerWorldX = centerWorld.x;
      this.pointerWorldY = centerWorld.y;
    }
    this.emitHudNow();
  }

  private getPlayerAirliftCost(): number {
    return this.playerDoctrine === 'logistics' ? 5 : 7;
  }

  private getPlayerFighterCost(): number {
    return this.playerDoctrine === 'logistics' ? 11 : 15;
  }

  toggleAirMode() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    this.activeWeapon = null;
    this.isAimingWeapon = false;
    this.rallyArmed = false;
    const airliftCost = this.getPlayerAirliftCost();
    if (!this.airMode && this.weaponEnergy < airliftCost) {
      this.emitHudNow();
      return;
    }
    this.airMode = !this.airMode;
    audio.playSelect();
    this.emitHudNow();
  }

  launchFighterPatrol() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    const fighterCost = this.getPlayerFighterCost();
    if (this.fighterCooldown > 0.05 || this.weaponEnergy < fighterCost) {
      this.emitHudNow();
      return;
    }
    const deployed = this.spawnFighterWingForFaction('player', 2);
    if (!deployed) return;

    this.weaponEnergy = Math.max(0, this.weaponEnergy - fighterCost);
    this.fighterCooldown = 9;
    this.firstMoveMade = true;
    audio.playJetFlyby();
    audio.playRadioBark('fighter_launch');
    this.emitHudNow();
  }

  private spawnFighterWingForFaction(owner: FactionId, count = 2): boolean {
    const myNodes = this.nodes
      .filter((n) => n.owner === owner)
      .sort((a, b) => b.units - a.units);
    if (myNodes.length === 0) return false;

    const launchBase = myNodes[0];
    const hostilePlane = this.aircraft.find(
      (a) => a.owner !== owner && a.owner !== 'neutral' && a.hp > 0
    );
    const enemyNodes = this.nodes.filter(
      (n) => n.owner !== owner && n.owner !== 'neutral'
    );
    const worldDims = this.getWorldBoundsDims();
    const frontTarget = hostilePlane
      ? { x: hostilePlane.x, y: hostilePlane.y }
      : enemyNodes.length > 0
        ? enemyNodes.sort(
            (a, b) =>
              Math.hypot(a.x - launchBase.x, a.y - launchBase.y) -
              Math.hypot(b.x - launchBase.x, b.y - launchBase.y)
          )[0]
        : { x: worldDims.width * 0.5, y: worldDims.height * 0.5 };

    const baseAng = Math.atan2(frontTarget.y - launchBase.y, frontTarget.x - launchBase.x);
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) * 0.5) * 32;
      const px = -Math.sin(baseAng) * offset;
      const py = Math.cos(baseAng) * offset;
      this.aircraft.push({
        id: this.nextAircraftId++,
        kind: 'fighter',
        owner,
        x: launchBase.x + px,
        y: launchBase.y + py,
        targetX: frontTarget.x + px,
        targetY: frontTarget.y + py,
        targetNodeId: null,
        angle: baseAng,
        speed: 124,
        altitude: 42,
        hp: 46,
        maxHp: 46,
        cargoUnits: 0,
        cargoPower: 0,
        cargoShape: 'triangle',
        fireCooldown: 0.25 + i * 0.12,
        life: 0,
        maxLife: 10.5,
        orbitAngle: baseAng + i * Math.PI,
        payloadDropped: false,
      });
    }
    const vis = this.getFactionVisual(owner);
    this.spawnShockwave(launchBase.x, launchBase.y, launchBase.radius + 36, '#0284c7', 2.4);
    this.spawnCallout(launchBase.x, launchBase.y - launchBase.radius - 12, 'FIGHTERS x2', vis.bright);
    return true;
  }

  triggerWeaponHotkey(weapon: WeaponId, instantFire = false) {
    if (this.isDemo || this.paused || this.matchEnded) return;
    const def = WEAPON_DEFS.find((w) => w.id === weapon);
    if (!def) return;
    if (this.weaponCooldowns[weapon] > 0.05 || this.weaponEnergy < def.energyCost) {
      this.emitHudNow();
      return;
    }
    if ((this.activeWeapon === weapon || instantFire) && this.hasPointerHover) {
      this.triggerWeaponAt(weapon, this.pointerWorldX, this.pointerWorldY);
      return;
    }
    if (this.activeWeapon === weapon) {
      this.setActiveWeapon(null);
    } else {
      this.setActiveWeapon(weapon);
    }
  }

  cycleReadyPlayerNode() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    const ready = this.nodes
      .filter((n) => n.owner === 'player' && n.units >= 12)
      .sort((a, b) => {
        const aScore = (a.rallyTargetId ? 0 : 25) + a.units;
        const bScore = (b.rallyTargetId ? 0 : 25) + b.units;
        return bScore - aScore;
      });
    if (ready.length === 0) return;

    const chosen = ready[this.readyCycleCursor % ready.length];
    this.readyCycleCursor = (this.readyCycleCursor + 1) % ready.length;
    this.selectedIds.clear();
    this.selectedIds.add(chosen.id);
    this.activeWeapon = null;
    this.rallyArmed = false;
    chosen.pulseScale = 1.22;
    this.spawnShockwave(chosen.x, chosen.y, chosen.radius + 26, '#2563eb', 2.2);
    audio.playSelect();
    this.emitHudNow();
  }

  toggleShowNodeNumbers() {
    this.showNodeNumbers = !this.showNodeNumbers;
    this.emitHudNow();
    this.render();
  }

  clearPendingNumberInput(): boolean {
    if (!this.numberInputBuffer) return false;
    this.clearNumberInput();
    this.emitHudNow();
    return true;
  }

  private clearNumberInput() {
    if (this.numberInputTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.numberInputTimer);
      this.numberInputTimer = null;
    }
    this.numberInputBuffer = '';
    this.numberInputShift = false;
    this.numberInputAlt = false;
  }

  private scheduleNumberInputCommit() {
    if (this.numberInputTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.numberInputTimer);
    }
    if (typeof window === 'undefined') return;
    this.numberInputTimer = window.setTimeout(() => {
      const targetId = Number(this.numberInputBuffer);
      const shift = this.numberInputShift;
      const alt = this.numberInputAlt;
      this.clearNumberInput();
      if (targetId > 0) {
        this.commitHouseNumberCommand(targetId, shift, alt);
      } else {
        this.emitHudNow();
      }
    }, 420);
  }

  private extractDigitFromKeyEvent(e: KeyboardEvent): string | null {
    if (e.key >= '0' && e.key <= '9') return e.key;
    if (e.code.startsWith('Digit') && e.code.length === 6) {
      const d = e.code[5];
      if (d >= '0' && d <= '9') return d;
    }
    if (e.code.startsWith('Numpad') && e.code.length === 7) {
      const d = e.code[6];
      if (d >= '0' && d <= '9') return d;
    }
    return null;
  }

  private handleHouseNumberKey(digit: string, shiftKey: boolean, altKey: boolean) {
    const maxNodeId = this.nodes.length;
    if (maxNodeId <= 0) return;

    if (this.numberInputBuffer === '' && digit === '0') return;

    const candidate = this.numberInputBuffer + digit;
    const candidateNum = Number(candidate);

    if (candidateNum > maxNodeId) {
      if (this.numberInputBuffer.length > 0) {
        const prevId = Number(this.numberInputBuffer);
        const prevShift = this.numberInputShift;
        const prevAlt = this.numberInputAlt;
        this.clearNumberInput();
        if (prevId > 0 && prevId <= maxNodeId) {
          this.commitHouseNumberCommand(prevId, prevShift, prevAlt);
        }
        if (digit !== '0') {
          this.handleHouseNumberKey(digit, shiftKey, altKey);
        }
      }
      return;
    }

    // If no two-digit node starting with `candidate` can exist, execute immediately
    if (candidateNum * 10 > maxNodeId) {
      this.clearNumberInput();
      this.commitHouseNumberCommand(candidateNum, shiftKey, altKey);
      return;
    }

    this.numberInputBuffer = candidate;
    this.numberInputShift = shiftKey;
    this.numberInputAlt = altKey;
    this.scheduleNumberInputCommit();
    this.emitHudNow();
  }

  private commitHouseNumberCommand(nodeId: number, shiftKey: boolean, altKey: boolean) {
    if (this.isDemo || this.paused || this.matchEnded) return;
    const target = this.nodeById.get(nodeId);
    if (!target) {
      this.emitHudNow();
      return;
    }

    if (this.activeWeapon) {
      this.triggerWeaponAt(this.activeWeapon, target.x, target.y);
      return;
    }

    if ((this.rallyArmed || altKey) && this.selectedIds.size > 0) {
      this.assignRallyTargetToSelected(target);
      this.emitHudNow();
      return;
    }

    if (this.selectedIds.size === 0) {
      if (target.owner === 'player') {
        this.selectedIds.add(target.id);
        target.pulseScale = 1.22;
        this.spawnShockwave(target.x, target.y, target.radius + 24, '#2563eb', 2.2);
        audio.playSelect();
      } else {
        this.spawnShockwave(target.x, target.y, target.radius + 14, '#ef4444', 1.6);
      }
      this.emitHudNow();
      return;
    }

    if (this.selectedIds.size === 1 && this.selectedIds.has(target.id)) {
      this.selectedIds.delete(target.id);
      audio.playSelect();
      this.emitHudNow();
      return;
    }

    const prevShift = this.shiftHeld;
    if (shiftKey) this.shiftHeld = true;
    this.dispatchFromSelected(target);
    this.shiftHeld = prevShift;
    this.selectedIds.clear();
    this.emitHudNow();
  }

  toggleRallyMode() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    if (this.selectedIds.size === 0) return;
    this.activeWeapon = null;
    this.isAimingWeapon = false;
    this.rallyArmed = !this.rallyArmed;
    this.emitHudNow();
  }

  cancelRallyMode() {
    if (!this.rallyArmed) return;
    this.rallyArmed = false;
    this.emitHudNow();
  }

  clearSelectedRallies() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    let changed = false;
    for (const id of this.selectedIds) {
      const node = this.nodeById.get(id);
      if (node && node.owner === 'player' && node.rallyTargetId) {
        node.rallyTargetId = null;
        changed = true;
      }
    }
    this.rallyArmed = false;
    if (changed) {
      audio.playSelect();
      this.emitHudNow();
    }
  }

  private assignRallyTargetToSelected(target: GameNode) {
    let linked = 0;
    let cleared = 0;
    for (const id of this.selectedIds) {
      const src = this.nodeById.get(id);
      if (!src || src.owner !== 'player') continue;
      if (src.id === target.id) {
        if (src.rallyTargetId) {
          src.rallyTargetId = null;
          cleared++;
        }
        continue;
      }
      if (src.rallyTargetId === target.id) {
        src.rallyTargetId = null;
        cleared++;
      } else {
        src.rallyTargetId = target.id;
        src.rallyTimer = 0.28;
        src.pulseScale = 1.14;
        linked++;
      }
    }
    this.rallyArmed = false;
    if (linked > 0) {
      audio.playRallyOrder();
      this.spawnShockwave(target.x, target.y, target.radius + 32, '#2563eb', 2.4);
      this.spawnCallout(target.x, target.y - target.radius - 12, 'RALLY', '#93c5fd');
    } else if (cleared > 0) {
      audio.playSelect();
    }
  }

  private triggerWeaponAt(weapon: WeaponId, wx: number, wy: number) {
    const def = WEAPON_DEFS.find((w) => w.id === weapon);
    if (!def) {
      this.activeWeapon = null;
      return;
    }
    if (this.weaponEnergy < def.energyCost || this.weaponCooldowns[weapon] > 0.05) {
      this.activeWeapon = null;
      this.emitHudNow();
      return;
    }

    const weaponLvl = this.playerUpgrades.weapons ?? 0;
    const techMult = 1 + weaponLvl * 0.06;
    const cooldownScale = this.playerDoctrine === 'artillery' ? 0.88 : 1;
    this.weaponEnergy = Math.max(0, this.weaponEnergy - def.energyCost);
    this.weaponCooldowns[weapon] = def.cooldownSec * cooldownScale;
    this.activeWeapon = null;
    this.firstMoveMade = true;

    this.executeWeaponEffect('player', weapon, wx, wy, techMult, weaponLvl);
    this.emitHudNow();
  }

  private executeWeaponEffect(
    owner: FactionId,
    weapon: WeaponId,
    wx: number,
    wy: number,
    techMult: number,
    weaponLvl = 0
  ) {
    const def = WEAPON_DEFS.find((w) => w.id === weapon);
    if (!def) return;
    const ownerVis = this.getFactionVisual(owner);

    if (weapon === 'airstrike') {
      if (!this.isDemo) {
        audio.playAirstrikeDrop();
        audio.playJetFlyby();
      }
      // Spawn visible Heavy Bomber flyover passing across the strike point
      const dims = this.getWorldBoundsDims();
      const entryX = wx < dims.width * 0.5 ? -90 : dims.width + 90;
      const entryY = Math.max(40, Math.min(dims.height - 40, wy - 120));
      const bomberAng = Math.atan2(wy - entryY, wx - entryX);
      this.aircraft.push({
        id: this.nextAircraftId++,
        kind: 'bomber',
        owner,
        x: entryX,
        y: entryY,
        targetX: wx + Math.cos(bomberAng) * 420,
        targetY: wy + Math.sin(bomberAng) * 420,
        targetNodeId: null,
        angle: bomberAng,
        speed: 165,
        altitude: 48,
        hp: 68,
        maxHp: 68,
        cargoUnits: 0,
        cargoPower: 0,
        cargoShape: 'circle',
        fireCooldown: 99,
        life: 0,
        maxLife: 5.5,
        orbitAngle: 0,
        payloadDropped: true,
      });

      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.random() * 0.6;
        const r = i === 0 ? 8 : 26 + Math.random() * 28;
        this.airstrikeQueue.push({
          x: wx + Math.cos(ang) * r,
          y: wy + Math.sin(ang) * r,
          delay: i * 0.22,
          owner,
          damage: (owner === 'player' ? 4.4 : 3.8) * techMult,
          splashRadius: 62,
        });
      }
      this.spawnShockwave(wx, wy, 90, owner === 'player' ? '#ef4444' : ownerVis.color, 2.4);
    } else if (weapon === 'emp') {
      if (!this.isDemo) audio.playEmpBlast();
      const empRadius = def.radius * (1 + weaponLvl * 0.025);
      const dur = (owner === 'player' ? 4.2 : 3.5) * (1 + weaponLvl * 0.03);
      this.empZones.push({
        x: wx,
        y: wy,
        radius: empRadius,
        remaining: dur,
        maxLife: dur,
        owner,
      });
      this.spawnShockwave(wx, wy, empRadius, owner === 'player' ? '#06b6d4' : ownerVis.color, 3.5);
      this.spawnBurst(wx, wy, 18, '#67e8f9', 120);
      this.spawnCallout(wx, wy - 16, `EMP ${dur.toFixed(1)}s`, owner === 'player' ? '#06b6d4' : ownerVis.bright);
    } else if (weapon === 'orbital') {
      if (!this.isDemo) audio.playOrbitalLaser();
      this.shakeIntensity = Math.min(10, this.shakeIntensity + 7.0);
      const beamColor = owner === 'player' ? '#a855f7' : ownerVis.color;
      this.laserBeams.push({
        x1: wx,
        y1: wy - 560,
        x2: wx,
        y2: wy,
        color: beamColor,
        life: 0,
        maxLife: 0.65,
        width: 14,
      });
      this.scorches.push({ x: wx, y: wy, radius: 46, life: 0, maxLife: 8.5 });
      this.spawnShockwave(wx, wy, 78, beamColor, 3.4);
      this.spawnBurst(wx, wy, 24, owner === 'player' ? '#e9d5ff' : ownerVis.bright, 145);

      const hitSq = 68 * 68;
      for (const u of this.units) {
        if (!u.alive || u.owner === owner) continue;
        const dx = u.x - wx;
        const dy = u.y - wy;
        if (dx * dx + dy * dy <= hitSq) {
          u.alive = false;
        }
      }
      const orbitalDmg = (owner === 'player' ? 15 : 12) * techMult;
      for (const node of this.nodes) {
        if (node.owner === owner) continue;
        const d = Math.hypot(node.x - wx, node.y - wy);
        if (d <= 70 + node.radius * 0.65) {
          const armorUpgrade =
            !this.isDemo && node.owner === 'player'
              ? 1 + this.playerUpgrades.armor * 0.05
              : 1;
          const frenzyShield = this.isPointInFrenzyZone(node.x, node.y, node.owner) ? 1.28 : 1;
          const highlandDef = this.getTerrainZoneAt(node.x, node.y) === 'highland' ? 1.18 : 1;
          const defMult = NODE_STATS[node.kind].defenseMult * armorUpgrade * frenzyShield * highlandDef;
          const dealt = Math.max(2, orbitalDmg / defMult);
          const before = Math.floor(node.units);
          node.units = Math.max(1, node.units - dealt);
          node.hitFlash = 1;
          node.pulseScale = 0.85;
          this.spawnCallout(
            node.x,
            node.y - node.radius - 12,
            `-${Math.max(1, before - Math.floor(node.units))}`,
            owner === 'player' ? '#d8b4fe' : ownerVis.bright
          );
        }
      }
    } else if (weapon === 'paratroop') {
      if (!this.isDemo) audio.playParatroopDeploy();
      const targetNode =
        this.findNodeAt(wx, wy, 65) ??
        this.nodes
          .slice()
          .sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))[0];

      const dropCount = Math.round((owner === 'player' ? 10 : 8) * techMult);
      this.spawnShockwave(wx, wy, 62, ownerVis.color, 2.8);
      this.spawnBurst(wx, wy, 14, ownerVis.bright, 95);
      this.spawnCallout(wx, wy - 18, `+${dropCount}`, ownerVis.bright);

      if (targetNode) {
        const dims = this.getWorldBoundsDims();
        const startX = wx < dims.width * 0.5 ? wx - 165 : wx + 165;
        const startY = Math.max(30, Math.min(dims.height - 30, wy - 75));
        const dist = Math.hypot(targetNode.x - startX, targetNode.y - startY);
        const flyAng = Math.atan2(targetNode.y - startY, targetNode.x - startX);
        const speed = 148;
        this.aircraft.push({
          id: this.nextAircraftId++,
          kind: 'transport',
          owner,
          x: startX,
          y: startY,
          targetX: targetNode.x,
          targetY: targetNode.y,
          targetNodeId: targetNode.id,
          angle: flyAng,
          speed,
          altitude: 34,
          hp: 40,
          maxHp: 40,
          cargoUnits: dropCount,
          cargoPower: 1.15,
          cargoShape: 'crescent',
          fireCooldown: 99,
          life: 0,
          maxLife: Math.max(8.5, dist / speed + 4.5),
          orbitAngle: 0,
          payloadDropped: false,
        });
      }
    } else if (weapon === 'minefield') {
      if (!this.isDemo) audio.playMinePlant();
      const splash = 55 * (1 + weaponLvl * 0.025);
      const dmg = (owner === 'player' ? 4.2 : 3.5) * techMult;
      const clusterRadius = 32;
      const baseAngle = Math.random() * Math.PI * 2;
      const mineAccent = owner === 'player' ? '#ea580c' : ownerVis.color;
      for (let i = 0; i < 3; i++) {
        const ang = baseAngle + (i * Math.PI * 2) / 3;
        const mx = wx + Math.cos(ang) * clusterRadius;
        const my = wy + Math.sin(ang) * clusterRadius;
        this.landmines.push({
          id: this.nextMineId++,
          x: mx,
          y: my,
          owner,
          triggerRadius: 27,
          splashRadius: splash,
          damage: dmg,
          remaining: 28,
          maxLife: 28,
          armedDelay: 0.55,
        });
        this.spawnBurst(mx, my, 5, owner === 'player' ? '#fb923c' : ownerVis.bright, 55);
      }
      this.spawnShockwave(wx, wy, 80, mineAccent, 2.4);
      this.spawnCallout(wx, wy - 16, 'MINES x3', mineAccent);
    } else if (weapon === 'frenzy') {
      if (!this.isDemo) audio.playWarHorn();
      const frenzyRadius = def.radius * (1 + weaponLvl * 0.025);
      const duration = (owner === 'player' ? 5.5 : 4.6) * (1 + weaponLvl * 0.03);
      const frenzyAccent = owner === 'player' ? '#d97706' : ownerVis.color;
      this.frenzyZones.push({
        x: wx,
        y: wy,
        radius: frenzyRadius,
        remaining: duration,
        maxLife: duration,
        owner,
      });
      if (owner === 'player' && !this.isDemo) {
        this.moralePoints = Math.min(100, this.moralePoints + 8);
      }
      this.spawnShockwave(wx, wy, frenzyRadius, frenzyAccent, 3.4);
      this.spawnBurst(wx, wy, 20, '#fde047', 115);
      this.spawnCallout(wx, wy - 18, '+28% FURY', frenzyAccent);

      // Immediate morale boost for friendly bases & marching troops inside the zone
      const rSq = frenzyRadius * frenzyRadius;
      for (const node of this.nodes) {
        if (node.owner !== owner) continue;
        const dx = node.x - wx;
        const dy = node.y - wy;
        if (dx * dx + dy * dy <= (frenzyRadius + node.radius * 0.5) ** 2) {
          const cap = this.getNodeCap(node);
          node.units = Math.min(cap + 16, node.units + 1.5);
          node.pulseScale = 1.16;
          node.hitFlash = 0.5;
        }
      }
      for (const u of this.units) {
        if (!u.alive || u.owner !== owner) continue;
        const dx = u.x - wx;
        const dy = u.y - wy;
        if (dx * dx + dy * dy <= rSq) {
          u.buffed = true;
        }
      }
    }

    if (!this.isDemo) {
      const pt = this.toCanonicalCoords(wx, wy);
      const t = Number(this.elapsedSec.toFixed(1));
      if (this.replayStrikes.length < 180) {
        this.replayStrikes.push({
          t,
          weapon,
          owner,
          x: pt.x,
          y: pt.y,
          r: Math.round(def.radius),
        });
      }
      if (owner === 'player' || weapon === 'orbital' || weapon === 'airstrike' || weapon === 'emp') {
        const wDef = WEAPON_DEFS.find((w) => w.id === weapon);
        const ownerLabelEn = owner === 'player' ? 'Player' : this.getFactionVisual(owner).nameEn;
        const ownerLabelVi = owner === 'player' ? 'Bạn' : this.getFactionVisual(owner).nameVi;
        this.pushReplayHighlight({
          t,
          kind: 'weapon',
          x: pt.x,
          y: pt.y,
          owner,
          weaponId: weapon,
          titleEn: `${ownerLabelEn}: ${wDef?.nameEn ?? weapon}`,
          titleVi: `${ownerLabelVi}: ${wDef?.nameVi ?? weapon}`,
        });
      }
    }
  }

  selectAllPlayerNodes() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    this.selectedIds.clear();
    let count = 0;
    for (const node of this.nodes) {
      if (node.owner === 'player' && node.units >= 2) {
        this.selectedIds.add(node.id);
        node.pulseScale = 1.1;
        count++;
      }
    }
    if (count > 0) {
      audio.playChainLink(Math.min(count, 6));
      this.emitHudNow();
    }
  }

  deselectAll() {
    if (
      this.selectedIds.size === 0 &&
      !this.rallyArmed &&
      !this.airMode &&
      !this.activeWeapon &&
      !this.numberInputBuffer
    ) {
      return;
    }
    this.clearNumberInput();
    this.selectedIds.clear();
    this.rallyArmed = false;
    this.airMode = false;
    this.activeWeapon = null;
    this.isAimingWeapon = false;
    this.isDragging = false;
    this.dragDidSweepOrLeave = false;
    this.dragStartNodeId = null;
    audio.playSelect();
    this.emitHudNow();
  }

  upgradeSelectedNodes() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    let upgradedAny = false;
    for (const id of this.selectedIds) {
      const node = this.nodeById.get(id);
      if (node && node.owner === 'player' && this.tryUpgradeNode(node)) {
        upgradedAny = true;
      }
    }
    if (upgradedAny) {
      this.emitHudNow();
    }
  }

  setPlayerCustomization(clubLogoIndex: number, playerColorId: string) {
    this.playerClubLogoIndex = ((Math.floor(clubLogoIndex) % 12) + 12) % 12;
    this.playerColorId = playerColorId || 'blue';
    this.render();
  }

  private getFactionVisual(faction: FactionId): FactionVisual {
    return resolveFactionVisual(faction, this.playerColorId);
  }

  private handleEmptyGroundTap(clientX: number, clientY: number) {
    const now = performance.now();
    if (
      now - this.lastEmptyTapTime < 340 &&
      Math.hypot(clientX - this.lastEmptyTapX, clientY - this.lastEmptyTapY) < 26
    ) {
      this.lastEmptyTapTime = 0;
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      if (Math.abs(this.userZoom - 1) > 0.14) {
        this.resetViewZoom();
      } else {
        this.zoomAroundScreenPoint(1.65, sx, sy, 0, 0);
      }
      return;
    }
    this.lastEmptyTapTime = now;
    this.lastEmptyTapX = clientX;
    this.lastEmptyTapY = clientY;
  }

  startDemo() {
    this.isDemo = true;
    this.paused = false;
    this.matchEnded = false;
    this.difficulty = 'hard';
    this.speed = 1;
    this.userZoom = 1;
    this.userPanX = 0;
    this.userPanY = 0;
    this.manualPortraitOverride = null;
    this.clearNumberInput();
    this.arrowKeysHeld.clear();
    this.activePointers.clear();
    this.isPinching = false;
    this.isTouchPinching = false;
    this.isPanningView = false;
    this.terrain = undefined;
    this.matchSeed = 1337;
    this.activeBiome = BATTLEFIELD_BIOMES.parchment;
    this.playerUpgrades = { ...DEFAULT_UPGRADES };
    this.loadNodes(generateTitleDemoMap(), true);
    this.weaponEnergy = 45;
    this.activeWeapon = null;
    this.weaponCooldowns = { airstrike: 0, emp: 0, orbital: 0, paratroop: 0, minefield: 0, frenzy: 0 };
    this.laserBeams = [];
    this.empZones = [];
    this.frenzyZones = [];
    this.landmines = [];
    this.crates = [];
    this.cratesEnabled = false;
    this.playerOverdriveSec = 0;
    this.enemyOverdriveSec = {};
    this.incomingWeaponStrikes = [];
    this.captureComboCount = 0;
    this.captureComboTimer = 0;
    this.moralePoints = 0;
    this.rallyArmed = false;
    this.airMode = false;
    this.fighterCooldown = 0;
    this.aircraft = [];
    this.parachutes = [];
    this.aaTracers = [];
    this.isBoxSelecting = false;
    this.boxSelectActive = false;
    this.airstrikeQueue = [];
    this.bgCacheKey = '';
    this.initWeatherForMatch(undefined);
    this.resize();
    this.ensureLoopRunning();
  }

  startMatch(blueprints: NodeBlueprint[], meta: ActiveMatchMeta, upgrades?: PlayerUpgrades) {
    this.isDemo = false;
    this.paused = false;
    this.matchEnded = false;
    this.difficulty = meta.difficulty;
    this.matchSeed = getSectorSeed(meta.sectorId);
    this.manualPortraitOverride = null;
    this.syncCanvasViewportSize();
    this.clearNumberInput();
    this.arrowKeysHeld.clear();

    let resolvedTerrain = meta.terrain;
    if (
      meta.sectorId !== 'sector-01' &&
      (!resolvedTerrain?.zones || resolvedTerrain.zones.length === 0)
    ) {
      const baseTerrain: MapTerrain = resolvedTerrain
        ? { ...resolvedTerrain }
        : { theme: 'tactical' };
      baseTerrain.zones = generateTacticalTerrainZones(
        this.matchSeed,
        blueprints,
        baseTerrain,
        'normal'
      );
      resolvedTerrain = baseTerrain;
    }

    this.terrain = this.cloneTerrain(resolvedTerrain);
    this.activeBiome = getBattlefieldBiome({
      sectorId: meta.sectorId,
      index: meta.sectorIndex,
      category: meta.category,
      terrain: resolvedTerrain,
    });
    const clampedUpgrades: PlayerUpgrades = { ...DEFAULT_UPGRADES };
    if (upgrades) {
      for (const def of UPGRADE_DEFS) {
        const raw = upgrades[def.key] ?? 0;
        clampedUpgrades[def.key] = Math.max(0, Math.min(def.maxLevel, Math.floor(raw)));
      }
    }
    this.playerUpgrades = clampedUpgrades;
    this.matchMode = meta.mode;
    this.playerDoctrine = meta.doctrine ?? 'blitz';
    this.elapsedSec = 0;
    this.playerUnitsSent = 0;
    this.playerNodesCaptured = 0;
    this.playerUpgradesDone = 0;
    this.firstMoveMade = false;
    this.userZoom = 1;
    this.userPanX = 0;
    this.userPanY = 0;
    this.activePointers.clear();
    this.isPinching = false;
    this.isTouchPinching = false;
    this.isPanningView = false;
    this.selectedIds.clear();
    this.isDragging = false;
    this.isBoxSelecting = false;
    this.boxSelectActive = false;
    this.rallyArmed = false;
    this.airMode = false;
    this.fighterCooldown = 0;
    this.aircraft = [];
    this.parachutes = [];
    this.aaTracers = [];
    this.crates = [];
    this.cratesEnabled = meta.skirmishConfig?.enableCrates ?? true;
    this.crateSpawnTimer = 7.5;
    this.playerOverdriveSec = 0;
    this.enemyOverdriveSec = {};
    this.hitstop = 0;
    this.shakeIntensity = 0;
    const baseEnergy = meta.skirmishConfig?.startingEnergy === 'high' ? 85 : 45;
    const doctrineEnergyBonus = this.playerDoctrine === 'artillery' ? 10 : 0;
    this.weaponEnergy = Math.min(
      this.maxWeaponEnergy,
      baseEnergy + doctrineEnergyBonus + (this.playerUpgrades.weapons ?? 0) * 2
    );
    this.activeWeapon = null;
    this.weaponCooldowns = { airstrike: 0, emp: 0, orbital: 0, paratroop: 0, minefield: 0, frenzy: 0 };
    this.laserBeams = [];
    this.empZones = [];
    this.frenzyZones = [];
    this.landmines = [];
    this.incomingWeaponStrikes = [];
    this.captureComboCount = 0;
    this.captureComboTimer = 0;
    this.moralePoints = 0;
    this.airstrikeQueue = [];
    this.bgCacheKey = '';

    this.loadNodes(blueprints, false);
    this.initReplayRecorder(meta);
    this.initWeatherForMatch(meta);
    this.resize();
    this.ensureLoopRunning();
    this.emitHudNow();
  }

  private toCanonicalCoords(x: number, y: number): { x: number; y: number } {
    if (!this.isPortraitRotated) {
      return { x: Math.round(x), y: Math.round(y) };
    }
    return {
      x: Math.round(WORLD_WIDTH - y),
      y: Math.round(x),
    };
  }

  private encodeOwnerCode(owner: FactionId): number {
    if (owner === 'player') return 1;
    if (owner === 'crimson') return 2;
    if (owner === 'amber') return 3;
    if (owner === 'emerald') return 4;
    return 0;
  }

  private initReplayRecorder(meta: ActiveMatchMeta) {
    this.activeMatchMeta = meta;
    this.replayNodesMeta = this.nodes.map((n) => ({
      id: n.id,
      x: Math.round(n.x),
      y: Math.round(n.y),
      r: Math.round(n.radius),
      kind: n.kind,
    }));
    this.replayKeyframes = [];
    this.replayDispatches = [];
    this.replayStrikes = [];
    this.replayHighlights = [];
    this.replaySampleTimer = 0;
    this.lastAssaultHighlightSec = -10;

    if (
      this.terrain &&
      (meta.mode === 'skirmish' ||
        meta.mode === 'endless' ||
        (meta.flexibleTerrain && meta.flexibleTerrain !== 'original'))
    ) {
      this.replayTerrain = {
        theme: this.terrain.theme,
        biome: this.terrain.biome,
        landmasses: this.terrain.landmasses?.map((l) => ({
          fill: l.fill,
          points: l.points.map((pt) => ({ x: Math.round(pt.x), y: Math.round(pt.y) })),
        })),
        rivers: this.terrain.rivers?.map((r) => ({
          width: Math.round(r.width),
          points: r.points.map((pt) => ({ x: Math.round(pt.x), y: Math.round(pt.y) })),
        })),
        bridges: this.terrain.bridges?.map((b) => ({
          x1: Math.round(b.x1),
          y1: Math.round(b.y1),
          x2: Math.round(b.x2),
          y2: Math.round(b.y2),
          width: b.width ? Math.round(b.width) : undefined,
        })),
        zones: this.terrain.zones?.map((z) => ({
          kind: z.kind,
          x: Math.round(z.x),
          y: Math.round(z.y),
          rx: Math.round(z.rx),
          ry: Math.round(z.ry),
          angle: Number(z.angle.toFixed(2)),
        })),
      };
      this.replayTerrainZones = undefined;
    } else {
      this.replayTerrain = undefined;
      this.replayTerrainZones = this.terrain?.zones?.map((z) => ({
        kind: z.kind,
        x: Math.round(z.x),
        y: Math.round(z.y),
        rx: Math.round(z.rx),
        ry: Math.round(z.ry),
        angle: Number(z.angle.toFixed(2)),
      }));
    }

    this.captureReplayKeyframe(0);
  }

  private captureReplayKeyframe(tSec: number) {
    if (this.isDemo || this.replayNodesMeta.length === 0) return;
    const tuples: ReplayNodeTuple[] = this.nodes.map((n) => [
      this.encodeOwnerCode(n.owner),
      Math.max(0, Math.round(n.units)),
      n.level,
    ]);
    if (this.replayKeyframes.length >= 550) {
      // Thin oldest keyframes by half above 550 frames (~7+ min matches) to keep localStorage fast
      const thinned: ReplayKeyframe[] = [];
      for (let i = 0; i < this.replayKeyframes.length; i++) {
        if (i === 0 || i % 2 === 0 || i > this.replayKeyframes.length - 40) {
          thinned.push(this.replayKeyframes[i]);
        }
      }
      this.replayKeyframes = thinned;
    }
    this.replayKeyframes.push({
      t: Number(tSec.toFixed(1)),
      n: tuples,
    });
  }

  private pushReplayHighlight(item: ReplayHighlight) {
    if (this.isDemo) return;
    if (this.replayHighlights.length >= 24) {
      // Keep victory + highest priority events; replace oldest standard capture if full
      const dropIdx = this.replayHighlights.findIndex(
        (h) => h.kind === 'capture' || h.kind === 'crate'
      );
      if (dropIdx >= 0) {
        this.replayHighlights.splice(dropIdx, 1);
      } else {
        return;
      }
    }
    this.replayHighlights.push(item);
  }

  private buildMatchReplay(won: boolean): EngineRecordedReplay | undefined {
    if (!this.activeMatchMeta || this.replayNodesMeta.length === 0) return undefined;
    this.captureReplayKeyframe(this.elapsedSec);
    if (won) {
      const playerNodes = this.nodes.filter((n) => n.owner === 'player');
      const cx =
        playerNodes.length > 0
          ? playerNodes.reduce((s, n) => s + n.x, 0) / playerNodes.length
          : WORLD_WIDTH * 0.5;
      const cy =
        playerNodes.length > 0
          ? playerNodes.reduce((s, n) => s + n.y, 0) / playerNodes.length
          : WORLD_HEIGHT * 0.5;
      const pt = this.toCanonicalCoords(cx, cy);
      this.pushReplayHighlight({
        t: Number(this.elapsedSec.toFixed(1)),
        kind: 'victory' as ReplayHighlightKind,
        x: pt.x,
        y: pt.y,
        owner: 'player',
        titleEn: 'Total Conquest Victory!',
        titleVi: 'Chiến Thắng Toàn Diện!',
      });
    }
    return {
      mode: this.activeMatchMeta.mode,
      sectorId: this.activeMatchMeta.sectorId,
      sectorIndex: this.activeMatchMeta.sectorIndex,
      category: this.activeMatchMeta.category,
      titleEn: this.activeMatchMeta.titleEn,
      titleVi: this.activeMatchMeta.titleVi,
      difficulty: this.activeMatchMeta.difficulty,
      won,
      durationSec: Math.max(1, Number(this.elapsedSec.toFixed(1))),
      playerColorId: this.playerColorId,
      clubLogoIndex: this.playerClubLogoIndex,
      matchSeed: this.matchSeed,
      activeFactions: [...this.activeFactions],
      worldW: WORLD_WIDTH,
      worldH: WORLD_HEIGHT,
      terrain: this.replayTerrain,
      terrainZones: this.replayTerrainZones,
      nodesMeta: this.replayNodesMeta,
      keyframes: this.replayKeyframes,
      dispatches: this.replayDispatches,
      strikes: this.replayStrikes,
      highlights: this.replayHighlights,
    };
  }

  private loadNodes(blueprints: NodeBlueprint[], demoMode: boolean) {
    this.isPortraitRotated = false;
    const garrisonBonus = !demoMode ? this.playerUpgrades.garrison * 2 : 0;
    const cx = WORLD_WIDTH * 0.5;
    const cy = WORLD_HEIGHT * 0.5;
    const spread = this.getMatchLayoutSpread(demoMode);

    this.nodes = blueprints.map((bp, idx) => {
      const stats = NODE_STATS[bp.kind];
      const sx = cx + (bp.x - cx) * spread.x;
      const sy = cy + (bp.y - cy) * spread.y;
      return {
        id: idx + 1,
        x: sx,
        y: sy,
        radius: stats.baseRadius,
        owner: bp.owner,
        units: bp.units + (bp.owner === 'player' ? garrisonBonus : 0),
        kind: bp.kind,
        level: bp.level ?? 1,
        prodProgress: Math.random() * 0.4,
        pulseScale: 1,
        hitFlash: 0,
        captureRing: 0,
        turretAngle: sx > cx ? Math.PI : 0,
        fireCooldown: 1.1 + Math.random() * 1.1,
        recoil: 0,
        muzzleFlash: 0,
      };
    });

    // Safe pair-repulsion pass to pull apart tight clusters while preserving landmass & river clearance
    const minPairDist = demoMode ? 172 : 216;
    const boundMinX = cx - (WORLD_WIDTH * 0.5 - 52) * spread.x;
    const boundMaxX = cx + (WORLD_WIDTH * 0.5 - 52) * spread.x;
    const boundMinY = cy - (WORLD_HEIGHT * 0.5 - 48) * spread.y;
    const boundMaxY = cy + (WORLD_HEIGHT * 0.5 - 48) * spread.y;

    const canPlaceSafely = (nx: number, ny: number): boolean => {
      if (nx < boundMinX || nx > boundMaxX || ny < boundMinY || ny > boundMaxY) {
        return false;
      }
      if (!this.terrain) return true;
      if (this.terrain.rivers && this.terrain.rivers.length > 0) {
        for (const river of this.terrain.rivers) {
          const safe = river.width * 0.5 + 42;
          const safeSq = safe * safe;
          for (let k = 0; k < river.points.length - 1; k++) {
            const a = river.points[k];
            const b = river.points[k + 1];
            if (this.pointToSegDistSq(nx, ny, a.x, a.y, b.x, b.y) < safeSq) {
              return false;
            }
          }
        }
      }
      if (this.terrain.landmasses && this.terrain.landmasses.length > 0) {
        let onLand = false;
        for (const land of this.terrain.landmasses) {
          if (this.pointInPolygon(nx, ny, land.points)) {
            onLand = true;
            break;
          }
        }
        if (!onLand) return false;
      }
      return true;
    };

    for (let iter = 0; iter < 18; iter++) {
      let moved = false;
      for (let i = 0; i < this.nodes.length; i++) {
        for (let j = i + 1; j < this.nodes.length; j++) {
          const a = this.nodes[i];
          const b = this.nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist >= minPairDist) continue;

          const push = Math.min(8, (minPairDist - dist) * 0.35);
          const ux = dx / dist;
          const uy = dy / dist;

          const ax = a.x - ux * push;
          const ay = a.y - uy * push;
          if (canPlaceSafely(ax, ay)) {
            a.x = ax;
            a.y = ay;
            moved = true;
          }

          const bx = b.x + ux * push;
          const by = b.y + uy * push;
          if (canPlaceSafely(bx, by)) {
            b.x = bx;
            b.y = by;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }

    this.units = [];
    this.shells = [];
    this.scorches = [];
    this.pendingDispatches = [];
    for (const p of this.particles) p.active = false;
    for (const s of this.shockwaves) s.active = false;
    for (const c of this.callouts) c.active = false;

    // Build visual topology lanes between nearby nodes
    this.lanes = [];
    const laneMaxDist = 315 * Math.max(spread.x, spread.y);
    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const a = this.nodes[i];
        const b = this.nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist <= laneMaxDist) {
          this.lanes.push([a.id, b.id]);
        }
      }
    }

    // Collect active factions & setup AI brains
    const present = new Set<FactionId>();
    for (const n of this.nodes) {
      if (n.owner !== 'neutral') present.add(n.owner);
    }
    this.activeFactions = Array.from(present);

    const personalities: ('rusher' | 'fortress' | 'opportunist')[] = [
      'rusher',
      'opportunist',
      'fortress',
    ];
    this.aiBrains = [];
    let pIdx = 0;
    const initEnergyByDiff: Record<Difficulty, number> = {
      easy: 6,
      normal: 12,
      hard: 18,
      grandmaster: 24,
    };
    const initDelayByDiff: Record<Difficulty, number> = {
      easy: 18,
      normal: 13,
      hard: 9.5,
      grandmaster: 7.5,
    };
    this.nodeById.clear();
    for (const n of this.nodes) {
      n.rallyTargetId = null;
      n.rallyTimer = 0;
      this.nodeById.set(n.id, n);
    }

    for (const faction of this.activeFactions) {
      if (!demoMode && faction === 'player') continue;
      this.aiBrains.push({
        faction,
        timer: 1.0 + Math.random() * 1.1,
        personality: personalities[pIdx++ % personalities.length],
        weaponEnergy: initEnergyByDiff[this.difficulty],
        weaponCooldowns: {
          airstrike: 0,
          emp: 0,
          orbital: 0,
          paratroop: 0,
          minefield: 0,
          frenzy: 0,
        },
        weaponTimer: initDelayByDiff[this.difficulty] + Math.random() * 5.0,
      });
    }

    this.rebuildTerrainCaches();
  }

  private getMoraleTier(): 0 | 1 | 2 | 3 | 4 {
    if (this.isDemo) return 0;
    if (this.moralePoints >= 95) return 4;
    if (this.moralePoints >= 75) return 3;
    if (this.moralePoints >= 45) return 2;
    if (this.moralePoints >= 20) return 1;
    return 0;
  }

  private getMoraleMultipliers(): { speed: number; power: number; prod: number } {
    const tier = this.getMoraleTier();
    if (tier === 1) return { speed: 1.04, power: 1.05, prod: 1.0 };
    if (tier === 2) return { speed: 1.08, power: 1.1, prod: 1.05 };
    if (tier === 3) return { speed: 1.12, power: 1.15, prod: 1.09 };
    if (tier === 4) return { speed: 1.16, power: 1.2, prod: 1.12 };
    return { speed: 1, power: 1, prod: 1 };
  }

  private getEffectiveRatio(): DispatchRatio {
    return this.shiftHeld ? 1 : this.dispatchRatio;
  }

  private dispatchFromSelected(target: GameNode) {
    const ratio = this.getEffectiveRatio();
    let totalSent = 0;
    let totalAirlift = 0;
    let sourcesCount = 0;
    let laneIdx = 0;

    const airliftCost = this.getPlayerAirliftCost();
    for (const id of this.selectedIds) {
      if (id === target.id) continue;
      const src = this.nodeById.get(id);
      if (!src || src.owner !== 'player') continue;

      if (this.airMode && !this.isDemo && this.weaponEnergy >= airliftCost) {
        const sent = this.queueAirliftSortie(src, target, ratio);
        if (sent > 0) {
          this.weaponEnergy = Math.max(0, this.weaponEnergy - airliftCost);
          totalSent += sent;
          totalAirlift += sent;
          sourcesCount++;
          continue;
        }
      }

      const sent = this.queueDispatch(src, target, ratio, laneIdx++);
      if (sent > 0) {
        totalSent += sent;
        sourcesCount++;
      }
    }

    if (this.airMode && this.weaponEnergy < airliftCost) {
      this.airMode = false;
    }

    if (totalSent > 0) {
      const isHostileTarget = target.owner !== 'player';
      const isMajorAssault =
        isHostileTarget && (sourcesCount >= 2 || totalSent >= 26 || ratio >= 0.99 && totalSent >= 16);

      if (totalAirlift > 0) {
        audio.playAirliftTakeoff();
        if (isMajorAssault) {
          audio.playMajorAssault(totalSent, sourcesCount);
          audio.playRadioBark('airlift');
        }
      } else if (isMajorAssault) {
        audio.playMajorAssault(totalSent, sourcesCount);
        audio.playRadioBark('major_assault');
      } else {
        audio.playDispatch(totalSent);
      }

      if (
        !this.isDemo &&
        isMajorAssault &&
        this.elapsedSec - this.lastAssaultHighlightSec >= 3.5
      ) {
        this.lastAssaultHighlightSec = this.elapsedSec;
        const pt = this.toCanonicalCoords(target.x, target.y);
        this.pushReplayHighlight({
          t: Number(this.elapsedSec.toFixed(1)),
          kind: totalAirlift > 0 ? 'airlift' : 'assault',
          x: pt.x,
          y: pt.y,
          owner: 'player',
          units: totalSent,
          titleEn:
            totalAirlift > 0
              ? `Airlift Assault (${totalSent} troops)`
              : sourcesCount >= 2
                ? `${sourcesCount}-Base Combined Push (${totalSent})`
                : `Major Offensive (${totalSent} troops)`,
          titleVi:
            totalAirlift > 0
              ? `Không vận tổng lực (${totalSent} quân)`
              : sourcesCount >= 2
                ? `Hợp kích ${sourcesCount} mũi (${totalSent} quân)`
                : `Tổng công kích (${totalSent} quân)`,
        });
      }

      this.firstMoveMade = true;
      this.playerUnitsSent += totalSent;
    }
  }

  private queueAirliftSortie(src: GameNode, target: GameNode, ratio: number): number {
    if (src.id === target.id) return 0;
    const available = Math.floor(src.units);
    if (available < 2) return 0;

    let count = Math.floor(available * ratio);
    if (ratio >= 0.99) {
      count = Math.max(1, available - 1);
    }
    count = Math.max(1, Math.min(available - 1, count));
    if (count <= 0) return 0;

    src.units -= count;
    src.pulseScale = 0.88;
    src.fortifySec = 0;

    const stats = NODE_STATS[src.kind];
    const morale = src.owner === 'player' ? this.getMoraleMultipliers() : { speed: 1, power: 1, prod: 1 };
    const ang = Math.atan2(target.y - src.y, target.x - src.x);
    const vis = this.getFactionVisual(src.owner);

    const dist = Math.hypot(target.x - src.x, target.y - src.y);
    const transportSpeed = 78;

    this.aircraft.push({
      id: this.nextAircraftId++,
      kind: 'transport',
      owner: src.owner,
      x: src.x,
      y: src.y,
      targetX: target.x,
      targetY: target.y,
      targetNodeId: target.id,
      angle: ang,
      speed: transportSpeed,
      altitude: 34,
      hp: 30 + count * 0.7,
      maxHp: 30 + count * 0.7,
      cargoUnits: count,
      cargoPower: stats.powerMult * morale.power * 1.06,
      cargoShape: stats.unitShape,
      fireCooldown: 99,
      life: 0,
      maxLife: Math.max(10.5, dist / transportSpeed + 5.0),
      orbitAngle: 0,
      payloadDropped: false,
    });
    this.spawnShockwave(src.x, src.y, src.radius + 26, '#0284c7', 2.0);
    this.spawnCallout(src.x, src.y - src.radius - 8, `AIR ${count}`, vis.bright);
    if (!this.isDemo && this.replayDispatches.length < 520) {
      const dist = Math.hypot(target.x - src.x, target.y - src.y);
      this.replayDispatches.push({
        t: Number(this.elapsedSec.toFixed(1)),
        fromId: src.id,
        toId: target.id,
        owner: src.owner,
        count,
        air: true,
        dur: Number(Math.max(0.5, Math.min(12, dist / transportSpeed)).toFixed(2)),
      });
    }
    return count;
  }

  private resolveFormationForOwner(
    owner: FactionId,
    count: number,
    src: GameNode,
    target: GameNode
  ): MarchFormation {
    if (owner === 'player' && !this.isDemo) {
      return this.playerFormation;
    }

    // Check if the direct lane crosses water; tight column crosses bridges cleanly
    if (this.terrain) {
      const midX = (src.x + target.x) * 0.5;
      const midY = (src.y + target.y) * 0.5;
      if (this.isPointOnBridge(midX, midY) || this.isPointInWater(midX, midY)) {
        return 'line';
      }
    }

    const brain = this.aiBrains.find((b) => b.faction === owner);
    if (brain) {
      if (brain.personality === 'rusher') return 'arrow';
      if (brain.personality === 'fortress') return 'squad';
      return count >= 18 ? 'arrow' : 'line';
    }

    return count >= 15 ? 'arrow' : 'squad';
  }

  private queueDispatch(
    src: GameNode,
    target: GameNode,
    ratio: number,
    laneIndex = 0
  ): number {
    if (src.id === target.id) return 0;
    const available = Math.floor(src.units);
    if (available < 2) return 0;

    let count = Math.floor(available * ratio);
    if (ratio >= 0.99) {
      // Leave 1 unit behind so your base doesn't drop to 0 trivially
      count = Math.max(1, available - 1);
    }
    count = Math.max(1, Math.min(available - 1, count));
    if (count <= 0) return 0;

    src.units -= count;
    src.pulseScale = 0.88;
    src.fortifySec = 0;

    const stats = NODE_STATS[src.kind];
    const formation = this.resolveFormationForOwner(src.owner, count, src, target);
    const morale = src.owner === 'player' ? this.getMoraleMultipliers() : { speed: 1, power: 1, prod: 1 };
    const formationSpeedBonus =
      formation === 'line' ? 1.1 : formation === 'arrow' ? 1.05 : 0.98;
    const formationPowerBonus =
      formation === 'arrow' ? 1.1 : formation === 'squad' ? 1.08 : 1.0;

    const overdriveMult = this.isFactionOverdrive(src.owner) ? 1.14 : 1;
    const blitzSpeedMult =
      !this.isDemo && src.owner === 'player' && this.playerDoctrine === 'blitz' ? 1.1 : 1;
    const speedMult =
      (!this.isDemo && src.owner === 'player'
        ? 1 + this.playerUpgrades.speed * 0.04
        : 1) *
      blitzSpeedMult *
      morale.speed *
      formationSpeedBonus *
      overdriveMult;
    const speed = BASE_UNIT_SPEED * stats.speedMult * speedMult;

    // Longitudinal cadence between successive formation ranks so rows stay evenly spaced
    const baseGapPx =
      formation === 'line'
        ? count > 20
          ? 12.5
          : 14.5
        : formation === 'arrow'
          ? count > 24
            ? 10.5
            : 12.5
          : count > 24
            ? 11.5
            : 13.5;
    const arsenalScale = src.kind === 'arsenal' ? 0.88 : 1;
    const intervalBase = Math.max(0.075, Math.min(0.22, (baseGapPx / Math.max(26, speed)) * arsenalScale));

    this.pendingDispatches.push({
      owner: src.owner,
      fromId: src.id,
      targetId: target.id,
      remainingUnits: count,
      totalUnits: count,
      spawnedUnits: 0,
      speed,
      power: stats.powerMult * morale.power * formationPowerBonus * overdriveMult,
      shape: stats.unitShape,
      formation,
      interval: intervalBase,
      timer: 0,
      laneOffset: ((laneIndex % 3) - 1) * 12,
      batchId: this.nextDispatchBatchId++,
    });

    if (!this.isDemo && this.replayDispatches.length < 520) {
      const dist = Math.hypot(target.x - src.x, target.y - src.y);
      this.replayDispatches.push({
        t: Number(this.elapsedSec.toFixed(1)),
        fromId: src.id,
        toId: target.id,
        owner: src.owner,
        count,
        dur: Number(Math.max(0.8, Math.min(14, dist / Math.max(30, speed))).toFixed(2)),
      });
    }

    return count;
  }

  private getNodeUpgradeCost(node: GameNode): number {
    const base = UPGRADE_COST[node.level as 1 | 2];
    if (!this.isDemo && node.owner === 'player') {
      return Math.max(10, base - this.playerUpgrades.discount * 2);
    }
    return base;
  }

  private tryUpgradeNode(node: GameNode): boolean {
    if (node.level >= 3) return false;
    const cost = this.getNodeUpgradeCost(node);
    if (node.units < cost + 1) return false;

    node.units -= cost;
    node.level = (node.level + 1) as 2 | 3;
    node.pulseScale = 1.28;
    node.hitFlash = 0.7;

    const visual = this.getFactionVisual(node.owner);
    this.spawnShockwave(node.x, node.y, node.radius + 36, visual.bright, 2.5);
    this.spawnBurst(node.x, node.y, 14, visual.bright, 95);
    this.spawnCallout(node.x, node.y - node.radius - 8, `LV ${node.level}`, '#fcd34d');

    if (node.owner === 'player' && !this.isDemo) {
      this.playerUpgradesDone += 1;
      this.firstMoveMade = true;
      audio.playUpgrade();
    }
    return true;
  }

  private getNodeCap(node: GameNode): number {
    const base = NODE_STATS[node.kind].baseCap * LEVEL_MULTIPLIER[node.level].cap;
    const fortressCap =
      !this.isDemo && node.owner === 'player' && this.playerDoctrine === 'fortress' ? 1.12 : 1;
    const capMult =
      !this.isDemo && node.owner === 'player'
        ? (1 + this.playerUpgrades.capacity * 0.07) * fortressCap
        : 1;
    return Math.round(base * capMult);
  }

  private getRadarProdMultiplier(node: GameNode): number {
    if (node.owner === 'neutral') return 1;
    let boost = 1;
    for (const other of this.nodes) {
      if (other.id === node.id || other.kind !== 'radar' || other.owner !== node.owner) continue;
      const dist = Math.hypot(other.x - node.x, other.y - node.y);
      const auraRange = 285 + (other.level - 1) * 45;
      if (dist <= auraRange) {
        const techBonus = !this.isDemo && node.owner === 'player' ? (this.playerUpgrades.laserTech ?? 0) * 0.02 : 0;
        boost = Math.max(boost, 1.18 + (other.level - 1) * 0.08 + techBonus);
      }
    }
    return boost;
  }

  private isPointInEmpZone(x: number, y: number, faction: FactionId): boolean {
    if (this.empZones.length === 0) return false;
    for (const z of this.empZones) {
      if (z.owner === faction) continue;
      const dx = x - z.x;
      const dy = y - z.y;
      if (dx * dx + dy * dy <= z.radius * z.radius) return true;
    }
    return false;
  }

  private isPointInFrenzyZone(x: number, y: number, faction: FactionId): boolean {
    if (this.frenzyZones.length === 0 || faction === 'neutral') return false;
    for (const z of this.frenzyZones) {
      if (z.owner !== faction) continue;
      const dx = x - z.x;
      const dy = y - z.y;
      if (dx * dx + dy * dy <= z.radius * z.radius) return true;
    }
    return false;
  }

  private getFactionTacticalBalance(faction: FactionId): {
    isLastStand: boolean;
    isOverextended: boolean;
    prodMult: number;
    armorMult: number;
    myNodes: number;
    leaderNodes: number;
    totalOwned: number;
  } {
    if (faction === 'neutral' || this.isDemo) {
      return {
        isLastStand: false,
        isOverextended: false,
        prodMult: 1,
        armorMult: 1,
        myNodes: 0,
        leaderNodes: 0,
        totalOwned: 0,
      };
    }
    const counts = new Map<FactionId, number>();
    let totalOwned = 0;
    for (const n of this.nodes) {
      if (n.owner === 'neutral') continue;
      totalOwned++;
      counts.set(n.owner, (counts.get(n.owner) ?? 0) + 1);
    }
    const myNodes = counts.get(faction) ?? 0;
    let leaderNodes = 0;
    for (const c of counts.values()) {
      if (c > leaderNodes) leaderNodes = c;
    }

    if (totalOwned < 4 || myNodes === 0) {
      return {
        isLastStand: false,
        isOverextended: false,
        prodMult: 1,
        armorMult: 1,
        myNodes,
        leaderNodes,
        totalOwned,
      };
    }

    // Last-Stand comeback surge when cornered by a dominant leader
    const isLastStand =
      leaderNodes >= 4 &&
      myNodes <= Math.max(2, Math.floor(totalOwned * 0.25)) &&
      leaderNodes >= myNodes * 2;
    // Supply-line overextension when a single empire holds >=58% of captured bases
    const share = myNodes / Math.max(1, totalOwned);
    const isOverextended = totalOwned >= 5 && share >= 0.58 && myNodes > leaderNodes * 0.9;

    const prodMult = isLastStand
      ? myNodes === 1
        ? 1.38
        : 1.28
      : isOverextended
        ? share >= 0.74
          ? 0.76
          : 0.86
        : 1;
    const armorMult = isLastStand ? 1.26 : 1;

    return {
      isLastStand,
      isOverextended,
      prodMult,
      armorMult,
      myNodes,
      leaderNodes,
      totalOwned,
    };
  }

  private getNodeRate(node: GameNode): number {
    const base = NODE_STATS[node.kind].baseRate * LEVEL_MULTIPLIER[node.level].rate;
    const radarMult = this.getRadarProdMultiplier(node);
    const frenzyMult = this.isPointInFrenzyZone(node.x, node.y, node.owner) ? 1.22 : 1;
    if (node.owner === 'neutral') {
      return base;
    }
    const paceMult = this.isDemo
      ? 0.52
      : this.matchMode === 'campaign'
        ? 0.34
        : 0.41;
    const balance = this.getFactionTacticalBalance(node.owner);
    if (node.owner === 'player') {
      const prodMult = !this.isDemo ? 1 + this.playerUpgrades.production * 0.05 : 1;
      const blitzNodeMult =
        !this.isDemo &&
        this.playerDoctrine === 'blitz' &&
        (node.kind === 'spire' || node.kind === 'arsenal' || node.kind === 'outpost')
          ? 1.09
          : 1;
      const moraleProd = this.getMoraleMultipliers().prod;
      return (
        base *
        paceMult *
        prodMult *
        blitzNodeMult *
        moraleProd *
        radarMult *
        frenzyMult *
        balance.prodMult
      );
    }
    return (
      base *
      paceMult *
      DIFFICULTY_PARAMS[this.difficulty].aiProdMult *
      radarMult *
      frenzyMult *
      balance.prodMult
    );
  }

  private pointToSegDistSq(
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

  private pointInPolygon(px: number, py: number, pts: Point2D[]): boolean {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x;
      const yi = pts[i].y;
      const xj = pts[j].x;
      const yj = pts[j].y;
      const intersect =
        yi > py !== yj > py &&
        px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  private getWorldBoundsDims(): { width: number; height: number } {
    return this.isPortraitRotated
      ? { width: WORLD_HEIGHT, height: WORLD_WIDTH }
      : { width: WORLD_WIDTH, height: WORLD_HEIGHT };
  }

  private isPointOnBridge(px: number, py: number): boolean {
    const bridges = this.terrain?.bridges;
    if (!bridges || bridges.length === 0) return false;
    for (const br of bridges) {
      const halfW = (br.width ?? 28) * 0.65;
      if (this.pointToSegDistSq(px, py, br.x1, br.y1, br.x2, br.y2) <= halfW * halfW) {
        return true;
      }
    }
    return false;
  }

  private segmentCrossesWater(x1: number, y1: number, x2: number, y2: number): boolean {
    if (!this.terrain) return false;
    const steps = 7;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isPointInWater(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) {
        return true;
      }
    }
    return false;
  }

  private resolveBridgeWaypoint(
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): { x: number; y: number } | null {
    const bridges = this.terrain?.bridges;
    if (!bridges || bridges.length === 0) return null;
    if (!this.segmentCrossesWater(x1, y1, x2, y2)) return null;

    const directDist = Math.hypot(x2 - x1, y2 - y1);
    if (directDist < 40) return null;

    let best: { x: number; y: number } | null = null;
    let bestPathLen = directDist * 1.65;

    for (const br of bridges) {
      const mx = (br.x1 + br.x2) * 0.5;
      const my = (br.y1 + br.y2) * 0.5;
      const d1 = Math.hypot(mx - x1, my - y1);
      const d2 = Math.hypot(x2 - mx, y2 - my);
      if (d1 < 24 || d2 < 24) continue;
      const total = d1 + d2;
      if (total < bestPathLen) {
        bestPathLen = total;
        best = { x: mx, y: my };
      }
    }
    return best;
  }

  private computeIsPointInWater(px: number, py: number): boolean {
    if (!this.terrain) return false;
    if (this.isPointOnBridge(px, py)) return false;

    if (this.terrain.rivers && this.terrain.rivers.length > 0) {
      for (const river of this.terrain.rivers) {
        const halfW = river.width * 0.5;
        const halfWSq = halfW * halfW;
        for (let i = 0; i < river.points.length - 1; i++) {
          const a = river.points[i];
          const b = river.points[i + 1];
          if (this.pointToSegDistSq(px, py, a.x, a.y, b.x, b.y) <= halfWSq) {
            return true;
          }
        }
      }
    }

    if (
      (this.terrain.theme === 'ocean' ||
        this.terrain.theme === 'sea' ||
        this.terrain.theme === 'urban' ||
        this.terrain.theme === 'space' ||
        this.terrain.theme === 'planet') &&
      this.terrain.landmasses &&
      this.terrain.landmasses.length > 0
    ) {
      for (const land of this.terrain.landmasses) {
        if (this.pointInPolygon(px, py, land.points)) {
          return false;
        }
      }
      return true;
    }

    return false;
  }

  private isPointInWater(px: number, py: number): boolean {
    if (!this.terrain) return false;
    if (this.waterMask) {
      const gx = Math.floor((px - this.maskOriginX) / this.maskCellSize);
      const gy = Math.floor((py - this.maskOriginY) / this.maskCellSize);
      if (gx >= 0 && gx < this.maskCols && gy >= 0 && gy < this.maskRows) {
        return this.waterMask[gy * this.maskCols + gx] === 1;
      }
    }
    return this.computeIsPointInWater(px, py);
  }

  private computeTerrainZoneAt(px: number, py: number): TerrainZoneKind | null {
    const zones = this.terrain?.zones;
    if (!zones || zones.length === 0) return null;
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i];
      const dx = px - z.x;
      const dy = py - z.y;
      const c = Math.cos(-z.angle);
      const s = Math.sin(-z.angle);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      if ((lx * lx) / (z.rx * z.rx) + (ly * ly) / (z.ry * z.ry) <= 1) {
        return z.kind;
      }
    }
    return null;
  }

  private getTerrainZoneAt(px: number, py: number): TerrainZoneKind | null {
    if (!this.terrain?.zones || this.terrain.zones.length === 0) return null;
    if (this.terrainZoneMask) {
      const gx = Math.floor((px - this.maskOriginX) / this.maskCellSize);
      const gy = Math.floor((py - this.maskOriginY) / this.maskCellSize);
      if (gx >= 0 && gx < this.maskCols && gy >= 0 && gy < this.maskRows) {
        const val = this.terrainZoneMask[gy * this.maskCols + gx];
        if (val === 1) return 'highland';
        if (val === 2) return 'forest';
        if (val === 3) return 'marsh';
        return null;
      }
    }
    return this.computeTerrainZoneAt(px, py);
  }

  private rebuildTerrainCaches() {
    if (!this.terrain) {
      this.waterMask = null;
      this.terrainZoneMask = null;
      this.terrainCacheCanvas = null;
      return;
    }

    const wW = this.isPortraitRotated ? WORLD_HEIGHT : WORLD_WIDTH;
    const wH = this.isPortraitRotated ? WORLD_WIDTH : WORLD_HEIGHT;
    const pad = 420;
    const cell = this.maskCellSize;
    this.maskOriginX = -pad;
    this.maskOriginY = -pad;
    this.maskCols = Math.ceil((wW + pad * 2) / cell);
    this.maskRows = Math.ceil((wH + pad * 2) / cell);
    const mask = new Uint8Array(this.maskCols * this.maskRows);
    const hasZones = Boolean(this.terrain.zones && this.terrain.zones.length > 0);
    const zMask = hasZones ? new Uint8Array(this.maskCols * this.maskRows) : null;

    for (let r = 0; r < this.maskRows; r++) {
      const wy = this.maskOriginY + (r + 0.5) * cell;
      const rowOffset = r * this.maskCols;
      for (let c = 0; c < this.maskCols; c++) {
        const wx = this.maskOriginX + (c + 0.5) * cell;
        if (this.computeIsPointInWater(wx, wy)) {
          mask[rowOffset + c] = 1;
        }
        if (zMask) {
          const zk = this.computeTerrainZoneAt(wx, wy);
          if (zk === 'highland') zMask[rowOffset + c] = 1;
          else if (zk === 'forest') zMask[rowOffset + c] = 2;
          else if (zk === 'marsh') zMask[rowOffset + c] = 3;
        }
      }
    }
    this.waterMask = mask;
    this.terrainZoneMask = zMask;

    if (typeof document !== 'undefined') {
      const cacheScale = this.batterySaver ? 1.15 : this.isMobilePowerProfile() ? 1.5 : 1.75;
      const canvas = this.terrainCacheCanvas ?? document.createElement('canvas');
      canvas.width = Math.ceil((wW + pad * 2) * cacheScale);
      canvas.height = Math.ceil((wH + pad * 2) * cacheScale);
      const cctx = canvas.getContext('2d');
      if (cctx) {
        cctx.clearRect(0, 0, canvas.width, canvas.height);
        cctx.save();
        cctx.scale(cacheScale, cacheScale);
        cctx.translate(pad, pad);
        this.renderStaticTerrainToContext(cctx);
        cctx.restore();
        this.terrainCacheCanvas = canvas;
        this.terrainCacheWorldW = wW;
        this.terrainCacheWorldH = wH;
      }
    }
  }

  private shouldSleepLoop(): boolean {
    return this.destroyed || this.isTabHidden || this.paused || this.backgroundSleep;
  }

  private stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private ensureLoopRunning() {
    if (this.shouldSleepLoop()) {
      this.stopLoop();
      return;
    }
    if (this.rafId === null) {
      this.lastFrameTime = performance.now();
      this.lastStepAt = 0;
      this.startLoop();
    }
  }

  private startLoop() {
    this.stopLoop();
    if (this.shouldSleepLoop()) return;
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      if (this.shouldSleepLoop()) {
        this.rafId = null;
        return;
      }

      const targetFrameMs = this.batterySaver
        ? this.isDemo
          ? 50
          : 32
        : this.isDemo
          ? 32
          : this.isMobilePowerProfile()
            ? 15.6
            : 0;

      if (targetFrameMs > 0 && this.lastStepAt > 0 && now - this.lastStepAt < targetFrameMs) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      this.lastStepAt = now;

      const rawDt = Math.min((now - this.lastFrameTime) / 1000, 0.06);
      this.lastFrameTime = now;

      this.ambientTime += rawDt;

      // Smooth arrow-key tactical camera pan
      if (!this.isDemo && !this.paused && !this.matchEnded && this.arrowKeysHeld.size > 0) {
        let panDx = 0;
        let panDy = 0;
        if (this.arrowKeysHeld.has('ArrowLeft')) panDx += 1;
        if (this.arrowKeysHeld.has('ArrowRight')) panDx -= 1;
        if (this.arrowKeysHeld.has('ArrowUp')) panDy += 1;
        if (this.arrowKeysHeld.has('ArrowDown')) panDy -= 1;
        if (panDx !== 0 || panDy !== 0) {
          if (this.userZoom >= 0.985 && this.userZoom <= 1.015) {
            this.userZoom = 1.24;
          }
          const panSpeed = 480 * rawDt;
          this.userPanX += panDx * panSpeed;
          this.userPanY += panDy * panSpeed;
          this.applyViewTransform();
        }
      }

      if (!this.paused) {
        if (this.hitstop > 0) {
          this.hitstop = Math.max(0, this.hitstop - rawDt);
          this.updateFxOnly(rawDt * 0.35);
        } else {
          const simDt = rawDt * (this.isDemo ? 1.15 : this.speed);
          this.updateSimulation(simDt, rawDt);
        }
      }

      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private updateFxOnly(dt: number) {
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);
    for (const s of this.shockwaves) {
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) s.active = false;
      else s.radius = s.maxRadius * (s.life / s.maxLife);
    }
  }

  private updateSimulation(dt: number, realDt: number) {
    if (!this.matchEnded) {
      this.elapsedSec += dt;
    }

    this.shakeIntensity = Math.max(0, this.shakeIntensity - realDt * 24);

    // 1. Node production & spring animation
    for (const node of this.nodes) {
      node.pulseScale += (1 - node.pulseScale) * Math.min(1, realDt * 11);
      node.hitFlash = Math.max(0, node.hitFlash - realDt * 4.5);
      node.captureRing = Math.max(0, node.captureRing - realDt * 2.2);
      if (node.recoil && node.recoil > 0) {
        node.recoil = Math.max(0, node.recoil - realDt * 4.2);
      }
      if (node.muzzleFlash && node.muzzleFlash > 0) {
        node.muzzleFlash = Math.max(0, node.muzzleFlash - realDt * 7.5);
      }

      // Update AI telegraph countdown
      if (node.telegraph) {
        node.telegraph.remaining -= dt;
        if (node.telegraph.remaining <= 0) {
          const tgt = this.nodeById.get(node.telegraph.targetId);
          node.telegraph = undefined;
          if (tgt && node.owner !== 'neutral') {
            this.queueDispatch(node, tgt, 0.65);
          }
        }
      }

      if (node.owner !== 'neutral' && !this.matchEnded) {
        if (!node.telegraph) {
          node.fortifySec = Math.min(10, (node.fortifySec ?? 0) + dt);
        }
        const cap = this.getNodeCap(node);
        if (node.units < cap) {
          const rate = this.getNodeRate(node);
          const inc = rate * dt;
          node.units = Math.min(cap, node.units + inc);
          node.prodProgress = (node.prodProgress + inc) % 1;
        } else if (node.units > cap + 0.5) {
          // Gentle overcap decay above cap
          node.units = Math.max(cap, node.units - 0.65 * dt);
          node.prodProgress = 1;
        } else {
          node.prodProgress = 1;
        }

        // Auto-Rally Supply Lines (player bases steadily forward 50% reserves along configured route)
        if (!this.isDemo && node.owner === 'player' && node.rallyTargetId) {
          const tgt = this.nodeById.get(node.rallyTargetId);
          if (!tgt || tgt.id === node.id) {
            node.rallyTargetId = null;
          } else {
            node.rallyTimer = (node.rallyTimer ?? 1.8) - dt;
            if (node.rallyTimer <= 0) {
              node.rallyTimer = this.playerDoctrine === 'logistics' ? 1.45 : 1.85;
              const minReserve = Math.max(12, Math.min(cap * 0.45, 28));
              if (node.units >= minReserve && !node.telegraph) {
                const sent = this.queueDispatch(node, tgt, 0.5);
                if (sent > 0) {
                  this.firstMoveMade = true;
                  this.playerUnitsSent += sent;
                }
              }
            }
          }
        }
      }
    }

    if (!this.isDemo && !this.matchEnded && this.moralePoints > 0) {
      const decay = this.captureComboTimer > 0 ? 0.65 : 1.55;
      this.moralePoints = Math.max(0, this.moralePoints - decay * dt);
    }

    // 2. Pending dispatch streams -> spawn synchronized formation ranks (Arrow / Line / Squad)
    for (let i = this.pendingDispatches.length - 1; i >= 0; i--) {
      const pd = this.pendingDispatches[i];
      pd.timer -= dt;
      while (pd.timer <= 0 && pd.remainingUnits > 0) {
        const src = this.nodeById.get(pd.fromId);
        const tgt = this.nodeById.get(pd.targetId);
        if (!src || !tgt) {
          pd.remainingUnits = 0;
          break;
        }

        const bridgeWp = this.resolveBridgeWaypoint(src.x, src.y, tgt.x, tgt.y);
        const steerX = bridgeWp ? bridgeWp.x : tgt.x;
        const steerY = bridgeWp ? bridgeWp.y : tgt.y;
        const dx = steerX - src.x;
        const dy = steerY - src.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const px = -ny;
        const py = nx;

        const spawnedSoFar = pd.spawnedUnits;
        const rem = pd.remainingUnits;
        let offsets: number[] = [0];
        let leaderIdx = -1;
        let squadId = pd.batchId * 100;
        let gapMult = 1;

        if (pd.formation === 'arrow') {
          // V-chevron arrowheads of up to 7 units per flight: [0], [-11, 11], [-21, 21], [-31, 31]
          const flightSize = 7;
          const flightIdx = Math.floor(spawnedSoFar / flightSize);
          const posInFlight = spawnedSoFar % flightSize;
          squadId = pd.batchId * 100 + flightIdx;

          if (posInFlight === 0) {
            offsets = [0];
            leaderIdx = 0;
          } else if (posInFlight === 1) {
            offsets = rem >= 2 ? [-10.5, 10.5] : [0];
          } else if (posInFlight === 3) {
            offsets = rem >= 2 ? [-20.5, 20.5] : [0];
          } else {
            offsets = rem >= 2 ? [-30.5, 30.5] : [0];
          }

          if (posInFlight + offsets.length >= flightSize && rem - offsets.length > 0) {
            gapMult = 2.15;
          }
        } else if (pd.formation === 'line') {
          // Disciplined straight single-file (<= 16 units) or tight twin column (> 16 units)
          squadId = pd.batchId * 100 + Math.floor(spawnedSoFar / 8);
          if (pd.totalUnits <= 16) {
            offsets = [0];
            if (spawnedSoFar === 0) leaderIdx = 0;
          } else {
            offsets = rem >= 2 ? [-5.5, 5.5] : [0];
            if (spawnedSoFar === 0) leaderIdx = 0;
          }
        } else {
          // Organized Squad Blocks ('squad'): cohesive 3x2 (<=16) or 3x3 (>16) fire-team platoons
          const squadSize = pd.totalUnits <= 16 ? 6 : 9;
          const squadIdx = Math.floor(spawnedSoFar / squadSize);
          const posInSquad = spawnedSoFar % squadSize;
          const rankInSquad = Math.floor(posInSquad / 3);
          const toSpawn = Math.min(3, rem, squadSize - posInSquad);
          squadId = pd.batchId * 100 + squadIdx;

          if (toSpawn >= 3) {
            offsets = [-11.5, 0, 11.5];
            if (rankInSquad === 0) leaderIdx = 1;
          } else if (toSpawn === 2) {
            offsets = [-7, 7];
            if (rankInSquad === 0) leaderIdx = 0;
          } else {
            offsets = [0];
            if (rankInSquad === 0) leaderIdx = 0;
          }

          if (posInSquad + toSpawn >= squadSize && rem - toSpawn > 0) {
            gapMult = 2.55;
          }
        }

        const baseAng = Math.atan2(ny, nx);
        const spd = pd.speed; // Uniform speed inside formation wave keeps ranks locked cleanly
        const unitHp = pd.power * (pd.formation === 'squad' ? 1.14 : 1.0);

        for (let b = 0; b < offsets.length && pd.remainingUnits > 0; b++) {
          const lat = offsets[b] + pd.laneOffset;
          const startX = src.x + nx * (src.radius - 2) + px * lat;
          const startY = src.y + ny * (src.radius - 2) + py * lat;

          this.units.push({
            id: this.nextUnitId++,
            owner: pd.owner,
            fromId: pd.fromId,
            targetId: pd.targetId,
            x: startX,
            y: startY,
            vx: Math.cos(baseAng) * spd,
            vy: Math.sin(baseAng) * spd,
            speed: spd,
            angle: baseAng,
            alive: true,
            trailX: startX,
            trailY: startY,
            power: pd.power,
            hp: unitHp,
            maxHp: unitHp,
            buffed: this.isPointInFrenzyZone(startX, startY, pd.owner),
            shape: pd.shape,
            formation: pd.formation,
            squadId,
            isSquadLeader: b === leaderIdx,
            lateralOffset: lat,
            aimOffsetX: px * lat,
            aimOffsetY: py * lat,
            waypointX: bridgeWp?.x,
            waypointY: bridgeWp?.y,
            waypointReached: !bridgeWp,
          });
          pd.remainingUnits -= 1;
          pd.spawnedUnits += 1;
        }
        pd.timer += pd.interval * gapMult;
      }
      if (pd.remainingUnits <= 0) {
        this.pendingDispatches.splice(i, 1);
      }
    }

    // 3. Move flying units along locked formation lanes & check arrivals
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.alive) continue;
      const tgt = this.nodeById.get(u.targetId);
      if (!tgt) {
        u.alive = false;
        continue;
      }

      u.trailX = u.x;
      u.trailY = u.y;

      const dx = tgt.x - u.x;
      const dy = tgt.y - u.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= tgt.radius + 4) {
        u.alive = false;
        this.resolveUnitArrival(u, tgt);
        continue;
      }

      if (!u.waypointReached && u.waypointX !== undefined && u.waypointY !== undefined) {
        const wpDist = Math.hypot(u.waypointX - u.x, u.waypointY - u.y);
        if (wpDist <= 26) {
          u.waypointReached = true;
        }
      }

      // Preserve lateral formation alignment across the field, funneling across bridges or onto the base
      const useWaypoint =
        !u.waypointReached && u.waypointX !== undefined && u.waypointY !== undefined;
      const aimScale = useWaypoint
        ? 0.35
        : u.aimOffsetX !== undefined && u.aimOffsetY !== undefined
          ? dist > tgt.radius + 44
            ? 1
            : Math.max(0, (dist - tgt.radius - 8) / 36)
          : 0;
      const baseAimX = useWaypoint ? u.waypointX! : tgt.x;
      const baseAimY = useWaypoint ? u.waypointY! : tgt.y;
      const aimX = baseAimX + (u.aimOffsetX ?? 0) * aimScale;
      const aimY = baseAimY + (u.aimOffsetY ?? 0) * aimScale;
      const desiredAngle = Math.atan2(aimY - u.y, aimX - u.x);

      const waterFactor = this.isPointInWater(u.x, u.y) ? 0.58 : 1;
      const terrainZone = this.getTerrainZoneAt(u.x, u.y);
      const terrainSpeedFactor =
        terrainZone === 'marsh'
          ? 0.64
          : terrainZone === 'highland'
            ? 0.74
            : terrainZone === 'forest'
              ? 0.86
              : 1;
      const weatherFactor = this.getWeatherSpeedMultiplier();
      const empFrozen = this.isPointInEmpZone(u.x, u.y, u.owner);
      const inFrenzy = this.isPointInFrenzyZone(u.x, u.y, u.owner);
      if (inFrenzy) u.buffed = true;
      const frenzySpeedFactor = inFrenzy ? 1.22 : u.buffed ? 1.12 : 1;
      const overdriveFactor = this.isFactionOverdrive(u.owner) ? 1.14 : 1;
      const speedFactor = empFrozen
        ? 0.12
        : waterFactor * terrainSpeedFactor * weatherFactor * frenzySpeedFactor * overdriveFactor;
      u.angle = desiredAngle;
      u.vx = Math.cos(desiredAngle) * u.speed * speedFactor;
      u.vy = Math.sin(desiredAngle) * u.speed * speedFactor;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
    }

    // 4. Spatial-grid accelerated power-weighted mid-air unit skirmishes
    const len = this.units.length;
    if (len > 1) {
      const cellSize = 22;
      const clashDistSq = 16 * 16;
      for (const bucket of this.clashGrid.values()) {
        bucket.length = 0;
      }
      for (let i = 0; i < len; i++) {
        const u = this.units[i];
        if (!u.alive) continue;
        const cx = Math.floor(u.x / cellSize);
        const cy = Math.floor(u.y / cellSize);
        const key = (cx + 2000) * 8192 + (cy + 2000);
        let bucket = this.clashGrid.get(key);
        if (!bucket) {
          bucket = [];
          this.clashGrid.set(key, bucket);
        }
        bucket.push(i);
      }

      for (let i = 0; i < len; i++) {
        const a = this.units[i];
        if (!a.alive) continue;
        const cx = Math.floor(a.x / cellSize);
        const cy = Math.floor(a.y / cellSize);

        for (let oy = -1; oy <= 1 && a.alive; oy++) {
          for (let ox = -1; ox <= 1 && a.alive; ox++) {
            const key = (cx + ox + 2000) * 8192 + (cy + oy + 2000);
            const bucket = this.clashGrid.get(key);
            if (!bucket || bucket.length === 0) continue;

            for (let bi = 0; bi < bucket.length; bi++) {
              const j = bucket[bi];
              if (j <= i) continue;
              const b = this.units[j];
              if (!b.alive || a.owner === b.owner) continue;
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              if (dx * dx + dy * dy <= clashDistSq) {
                const aBuff = a.buffed ? 1.22 : 1;
                const bBuff = b.buffed ? 1.22 : 1;
                const aStrength = a.hp * aBuff;
                const bStrength = b.hp * bBuff;
                a.hp -= bStrength / aBuff;
                b.hp -= aStrength / bBuff;

                if (a.hp <= 0.12) a.alive = false;
                if (b.hp <= 0.12) b.alive = false;

                if (!this.isDemo) {
                  if (a.alive && !b.alive && a.owner === 'player') {
                    this.moralePoints = Math.min(100, this.moralePoints + 0.7);
                  } else if (b.alive && !a.alive && b.owner === 'player') {
                    this.moralePoints = Math.min(100, this.moralePoints + 0.7);
                  }
                }

                const mx = (a.x + b.x) * 0.5;
                const my = (a.y + b.y) * 0.5;
                this.spawnBurst(mx, my, 5, this.getFactionVisual(a.owner).bright, 78);
                this.spawnBurst(mx, my, 4, this.getFactionVisual(b.owner).bright, 78);
                if (a.alive !== b.alive) {
                  const survivor = a.alive ? a : b;
                  this.spawnShockwave(mx, my, 18, this.getFactionVisual(survivor.owner).bright, 1.8);
                }
                if (!this.isDemo) {
                  audio.playSkirmishTick();
                }
                if (!a.alive) break;
              }
            }
          }
        }
      }
    }

    // Compact dead units
    if (this.units.length > 0) {
      let write = 0;
      for (let i = 0; i < this.units.length; i++) {
        if (this.units[i].alive) {
          this.units[write++] = this.units[i];
        }
      }
      this.units.length = write;
    }

    // 4.5 Long-range Artillery, Heavy Mortars, Laser Prisms, Weapons, Supply Crates & Air Force
    if (!this.matchEnded) {
      this.updateArtilleryNodes(dt, realDt);
      this.updateLaserTowers(dt);
      this.updateWeapons(dt, realDt);
      this.updateSupplyCrates(dt);
    }
    this.updateAirForce(dt, realDt);
    this.updateArtilleryShells(dt);
    for (let i = this.scorches.length - 1; i >= 0; i--) {
      this.scorches[i].life += realDt;
      if (this.scorches[i].life >= this.scorches[i].maxLife) {
        this.scorches.splice(i, 1);
      }
    }

    // 5. AI Commanders
    if (!this.matchEnded) {
      this.updateAi(dt);
    }

    // 6. Update particles, shockwaves, floating callouts
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += realDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * realDt;
      p.y += p.vy * realDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    for (const s of this.shockwaves) {
      if (!s.active) continue;
      s.life += realDt;
      if (s.life >= s.maxLife) {
        s.active = false;
        continue;
      }
      const t = s.life / s.maxLife;
      s.radius = s.maxRadius * (1 - Math.pow(1 - t, 3));
    }

    for (const c of this.callouts) {
      if (!c.active) continue;
      c.life += realDt;
      if (c.life >= c.maxLife) {
        c.active = false;
        continue;
      }
      c.y += c.vy * realDt;
    }

    // 6.5 Dynamic weather simulation across map
    this.updateWeather(dt, realDt);

    // 7. Win/loss check
    if (!this.matchEnded) {
      this.checkWinCondition(realDt);
    } else if (this.isDemo) {
      this.demoRestartTimer -= realDt;
      if (this.demoRestartTimer <= 0) {
        this.startDemo();
      }
    }

    // 8. Throttled HUD callback (~10 Hz) & compact replay keyframe sampler
    if (!this.isDemo) {
      if (!this.matchEnded) {
        this.replaySampleTimer += dt;
        if (this.replaySampleTimer >= 0.8) {
          this.replaySampleTimer = 0;
          this.captureReplayKeyframe(this.elapsedSec);
        }
      }
      this.hudTimer += realDt;
      const hudInterval = this.batterySaver
        ? 0.26
        : this.isMobilePowerProfile()
          ? 0.18
          : 0.1;
      if (this.hudTimer >= hudInterval) {
        this.hudTimer = 0;
        this.emitHudNow();
      }
    }
  }

  private resolveUnitArrival(unit: SquadUnit, target: GameNode) {
    const basePower = Math.max(0.25, unit.hp) * (unit.buffed ? 1.22 : 1);
    if (unit.owner === target.owner) {
      // Friendly reinforce
      const cap = this.getNodeCap(target);
      target.units = Math.min(cap + 25, target.units + basePower);
      target.pulseScale = Math.min(1.14, target.pulseScale + 0.032);
    } else {
      // Tactical Flanking (Pincer crossfire +22% when hit from a different origin within 3.5s) & Exposed Garrison (+12%)
      const isPincer =
        !this.isDemo &&
        target.lastHitFaction === unit.owner &&
        target.lastHitFromId !== undefined &&
        target.lastHitFromId !== unit.fromId &&
        this.elapsedSec - (target.lastHitAt ?? -99) <= 3.5;
      const isExposed = target.owner !== 'neutral' && target.units < 8;
      const pincerMult = isPincer ? 1.22 : 1;
      const exposedMult = isExposed ? 1.12 : 1;
      const effectivePower = basePower * pincerMult * exposedMult;

      if (isPincer && Math.random() < 0.22) {
        this.spawnShockwave(target.x, target.y, target.radius + 26, '#f59e0b', 2.0);
        this.spawnCallout(target.x, target.y - target.radius - 10, 'HỢP KÍCH +22%', '#fde047');
      }
      target.lastHitFaction = unit.owner;
      target.lastHitFromId = unit.fromId;
      target.lastHitAt = this.elapsedSec;

      // Combat damage scaled by Citadel armor, Entrenchment, Last-Stand Defense, Iron Shield, and Upgrades
      const armorUpgrade =
        !this.isDemo && target.owner === 'player'
          ? (1 + this.playerUpgrades.armor * 0.05) *
            (this.playerDoctrine === 'fortress' ? 1.12 : 1)
          : 1;
      const entrenchArmor =
        !this.isDemo && target.owner !== 'neutral' && (target.fortifySec ?? 0) >= 4
          ? 1 + Math.min(0.24, (((target.fortifySec ?? 0) - 4) / 6) * 0.24)
          : 1;
      const defenderBalance = this.getFactionTacticalBalance(target.owner);
      const frenzyShield = this.isPointInFrenzyZone(target.x, target.y, target.owner) ? 1.28 : 1;
      const highlandDef = this.getTerrainZoneAt(target.x, target.y) === 'highland' ? 1.18 : 1;
      const defense =
        NODE_STATS[target.kind].defenseMult *
        armorUpgrade *
        entrenchArmor *
        defenderBalance.armorMult *
        frenzyShield *
        highlandDef;
      const damage = effectivePower / defense;
      target.units -= damage;
      target.hitFlash = Math.min(1, target.hitFlash + 0.35);
      target.pulseScale = Math.max(0.9, target.pulseScale - 0.025);

      const attackerColor = this.getFactionVisual(unit.owner).bright;
      this.spawnBurst(unit.x, unit.y, 3, attackerColor, 55);

      if (target.units <= 0) {
        const previousOwner = target.owner;
        const attackerBalance = this.getFactionTacticalBalance(unit.owner);
        const isUnderdogComeback =
          !this.isDemo &&
          previousOwner !== 'neutral' &&
          attackerBalance.leaderNodes >= 3 &&
          attackerBalance.myNodes <= Math.floor(attackerBalance.leaderNodes * 0.65);

        target.owner = unit.owner;
        target.units = Math.max(1, Math.abs(target.units)) + (isUnderdogComeback ? 5 : 0);
        target.prodProgress = 0;
        target.fortifySec = 0;
        target.telegraph = undefined;
        target.rallyTargetId = null;
        target.pulseScale = 1.26;
        target.hitFlash = 0.95;
        target.captureRing = 1;

        // If player lost a selected node, remove from selection
        if (previousOwner === 'player') {
          this.selectedIds.delete(target.id);
        }

        const isHeavy = target.kind === 'citadel' || target.level >= 2;
        const vis = this.getFactionVisual(unit.owner);
        this.spawnShockwave(target.x, target.y, target.radius + (isHeavy ? 54 : 38), vis.bright, isHeavy ? 3 : 2);
        this.spawnBurst(target.x, target.y, isHeavy ? 20 : 12, vis.bright, isHeavy ? 125 : 90);

        if (!this.isDemo) {
          if (unit.owner === 'player') {
            this.playerNodesCaptured += 1;
            const moraleGain = Math.round(
              ((isHeavy ? 18 : 13) + (isUnderdogComeback ? 14 : 0)) *
                (this.playerDoctrine === 'blitz' ? 1.2 : 1)
            );
            this.moralePoints = Math.min(100, this.moralePoints + moraleGain);
            this.captureComboCount =
              this.captureComboTimer > 0 ? Math.min(9, this.captureComboCount + 1) : 1;
            this.captureComboTimer = 9.0;
            const bonusEnergy =
              4 + Math.min(10, (this.captureComboCount - 1) * 2) + (isUnderdogComeback ? 10 : 0);
            this.weaponEnergy = Math.min(this.maxWeaponEnergy, this.weaponEnergy + bonusEnergy);

            if (isUnderdogComeback) {
              this.spawnCallout(
                target.x,
                target.y - target.radius - 16,
                `COMEBACK +5 / +${bonusEnergy}⚡`,
                '#fde047'
              );
              this.spawnShockwave(target.x, target.y, target.radius + 70, '#fde047', 3.0);
            } else if (this.captureComboCount >= 2) {
              this.spawnCallout(
                target.x,
                target.y - target.radius - 14,
                `COMBO x${this.captureComboCount} +${bonusEnergy}⚡`,
                '#fde047'
              );
              this.spawnShockwave(target.x, target.y, target.radius + 64, '#f59e0b', 2.8);
            } else {
              this.spawnCallout(target.x, target.y - target.radius - 10, '+1', vis.bright);
            }
          } else {
            if (isUnderdogComeback) {
              const brain = this.aiBrains.find((b) => b.faction === unit.owner);
              if (brain) {
                brain.weaponEnergy = Math.min(100, brain.weaponEnergy + 12);
              }
              this.spawnCallout(target.x, target.y - target.radius - 14, 'LẬT KÈO!', vis.bright);
            }
            if (previousOwner === 'player') {
              this.moralePoints = Math.max(0, this.moralePoints - 14);
              const playerBal = this.getFactionTacticalBalance('player');
              if (playerBal.isLastStand || playerBal.myNodes <= 2) {
                this.weaponEnergy = Math.min(this.maxWeaponEnergy, this.weaponEnergy + 10);
                this.spawnCallout(target.x, target.y - target.radius - 12, 'QUYẾT TỬ +10⚡', '#fde047');
              }
            }
          }
          if (unit.owner === 'player' || previousOwner === 'player') {
            audio.playCapture(unit.owner === 'player', isHeavy, this.captureComboCount);
            if (unit.owner === 'player') {
              audio.playRadioBark(
                isHeavy || this.captureComboCount >= 2 ? 'capture_heavy' : 'capture_node'
              );
              const pt = this.toCanonicalCoords(target.x, target.y);
              const capKind: ReplayHighlightKind =
                isHeavy || this.captureComboCount >= 2 ? 'heavy_capture' : 'capture';
              const isEnemyTakeover = previousOwner !== 'neutral';
              this.pushReplayHighlight({
                t: Number(this.elapsedSec.toFixed(1)),
                kind: capKind,
                x: pt.x,
                y: pt.y,
                owner: 'player',
                titleEn:
                  this.captureComboCount >= 2
                    ? `Combo x${this.captureComboCount} Capture!`
                    : isHeavy
                      ? `Fortress Captured (${target.kind})`
                      : isEnemyTakeover
                        ? 'Enemy Base Overrun'
                        : 'Sector Captured',
                titleVi:
                  this.captureComboCount >= 2
                    ? `Chuỗi x${this.captureComboCount} Chiếm Căn Cứ!`
                    : isHeavy
                      ? `Hạ Gục Pháo Đài (${target.kind})`
                      : isEnemyTakeover
                        ? 'Chiếm Đóng Căn Cứ Địch'
                        : 'Chiếm Khu Vực Mới',
              });
            } else if (previousOwner === 'player') {
              audio.playRadioBark('node_lost');
            }
            this.shakeIntensity = Math.min(9, this.shakeIntensity + (isHeavy ? 6.5 : 3.2));
            if (isHeavy) {
              this.hitstop = 0.042;
            }
          }
          this.emitHudNow();
        }
      }
    }
  }

  private updateAi(dt: number) {
    const params = DIFFICULTY_PARAMS[this.difficulty];
    for (const brain of this.aiBrains) {
      brain.timer -= dt;
      if (brain.timer > 0) continue;

      const aiBalance = this.getFactionTacticalBalance(brain.faction);
      // Cornered AI thinks faster & fights harder for comebacks; dominant AI pauses between waves
      const cadenceMult = aiBalance.isLastStand ? 0.78 : aiBalance.isOverextended ? 1.15 : 1;
      brain.timer = params.aiDecisionInterval * cadenceMult * (0.76 + Math.random() * 0.48);

      const myNodes = this.nodes.filter((n) => n.owner === brain.faction && !n.telegraph);
      if (myNodes.length === 0) continue;

      // 1. Consider upgrading a strong backline node when holding safely
      if (Math.random() < params.aiUpgradeChance) {
        const upgradeCandidate = myNodes.find(
          (n) => n.level < 3 && n.units >= UPGRADE_COST[n.level as 1 | 2] + 12
        );
        if (upgradeCandidate) {
          this.tryUpgradeNode(upgradeCandidate);
          continue;
        }
      }

      // 2. Check if any friendly node is critically threatened by incoming enemies
      const incomingDanger = new Map<number, number>();
      for (const u of this.units) {
        if (!u.alive || u.owner === brain.faction) continue;
        incomingDanger.set(u.targetId, (incomingDanger.get(u.targetId) ?? 0) + 1);
      }

      const endangered = myNodes
        .filter((n) => (incomingDanger.get(n.id) ?? 0) > n.units * 0.7)
        .sort((a, b) => (incomingDanger.get(b.id) ?? 0) - (incomingDanger.get(a.id) ?? 0))[0];

      if (endangered) {
        const helper = myNodes
          .filter((n) => n.id !== endangered.id && n.units >= 14)
          .sort(
            (a, b) =>
              Math.hypot(a.x - endangered.x, a.y - endangered.y) -
              Math.hypot(b.x - endangered.x, b.y - endangered.y)
          )[0];
        if (helper) {
          this.queueDispatch(helper, endangered, 0.58);
          continue;
        }
      }

      // 3. Pick best offensive source & target (wait for stronger tactical waves unless punishing an exposed node)
      const minLaunchUnits = aiBalance.isLastStand
        ? 11
        : brain.personality === 'fortress'
          ? 24
          : 16;
      const readySources = myNodes
        .filter((n) => n.units >= minLaunchUnits)
        .sort((a, b) => b.units - a.units);

      if (readySources.length === 0) continue;
      const src = readySources[0];

      let bestTarget: GameNode | null = null;
      let bestScore = -Infinity;

      for (const cand of this.nodes) {
        if (cand.id === src.id) continue;
        const dist = Math.hypot(cand.x - src.x, cand.y - src.y);

        if (cand.owner === brain.faction) {
          if (src.units > this.getNodeCap(src) * 0.85 && cand.units < 18) {
            const score = 20 - dist * 0.04;
            if (score > bestScore) {
              bestScore = score;
              bestTarget = cand;
            }
          }
          continue;
        }

        const effectiveDef = cand.units * NODE_STATS[cand.kind].defenseMult;
        const attackForce = src.units * 0.68;
        const canTake = attackForce > effectiveDef + 2;

        const kindValue =
          cand.kind === 'artillery' || cand.kind === 'mortar'
            ? 34
            : cand.kind === 'forge'
              ? 30
              : cand.kind === 'citadel'
                ? 25
                : cand.kind === 'spire'
                  ? 21
                  : 14;

        let score = kindValue - dist * 0.055 - effectiveDef * 0.82;
        if (cand.owner === 'neutral') {
          score += brain.personality === 'rusher' ? 18 : 11;
        } else {
          // Punish exposed / over-emptied frontline bases!
          if (cand.units <= 9) score += 28;
          else if (brain.personality === 'opportunist' && cand.units < 14) score += 22;
        }

        if (canTake) score += 26;
        else if (Math.random() > params.aiAggression) score -= 42;

        if (score > bestScore) {
          bestScore = score;
          bestTarget = cand;
        }
      }

      if (bestTarget && bestScore > -18) {
        const launchUnits = src.units * 0.65;
        if (launchUnits >= 14 && bestTarget.owner !== brain.faction) {
          src.telegraph = {
            targetId: bestTarget.id,
            remaining: 0.62,
            duration: 0.62,
          };
        } else {
          this.queueDispatch(src, bestTarget, 0.62);
        }

        // Coordinated Pincer wave on Hard / Grandmaster OR when AI is fighting for a Last-Stand Comeback!
        const tryPincer =
          readySources.length >= 2 &&
          ((this.difficulty === 'hard' || this.difficulty === 'grandmaster') && Math.random() < 0.45 ||
            (aiBalance.isLastStand && Math.random() < 0.72));
        if (tryPincer) {
          const second = readySources[1];
          if (second.id !== bestTarget.id && second.units >= 12) {
            this.queueDispatch(second, bestTarget, 0.58, 1);
          }
        }
      }
    }

    this.updateAiWeapons(dt);
  }

  private updateAiWeapons(dt: number) {
    const regenMultByDiff: Record<Difficulty, number> = {
      easy: 0.4,
      normal: 0.65,
      hard: 0.88,
      grandmaster: 1.08,
    };
    const decisionIntByDiff: Record<Difficulty, number> = {
      easy: 9.5,
      normal: 7.0,
      hard: 5.2,
      grandmaster: 3.8,
    };
    const techMultByDiff: Record<Difficulty, number> = {
      easy: 0.82,
      normal: 0.92,
      hard: 1.02,
      grandmaster: 1.12,
    };

    const allWeapons: WeaponId[] = ['airstrike', 'emp', 'orbital', 'paratroop', 'minefield', 'frenzy'];

    for (const brain of this.aiBrains) {
      const myNodes = this.nodes.filter((n) => n.owner === brain.faction);
      if (myNodes.length === 0) continue;

      const aiBalance = this.getFactionTacticalBalance(brain.faction);
      const comebackEnergyMult = aiBalance.isLastStand ? 1.35 : 1;
      const regen =
        (1.8 + Math.min(2.0, myNodes.length * 0.2)) *
        regenMultByDiff[this.difficulty] *
        comebackEnergyMult;
      brain.weaponEnergy = Math.min(100, brain.weaponEnergy + regen * dt);

      for (const wk of allWeapons) {
        if (brain.weaponCooldowns[wk] > 0) {
          brain.weaponCooldowns[wk] = Math.max(0, brain.weaponCooldowns[wk] - dt);
        }
      }

      brain.weaponTimer -= dt;
      if (brain.weaponTimer > 0) continue;
      brain.weaponTimer = decisionIntByDiff[this.difficulty] * (0.8 + Math.random() * 0.45);

      const canCast = (w: WeaponId): boolean => {
        const def = WEAPON_DEFS.find((d) => d.id === w);
        return Boolean(def && brain.weaponCooldowns[w] <= 0.05 && brain.weaponEnergy >= def.energyCost);
      };

      const spendAndCast = (w: WeaponId, x: number, y: number, telegraphed = false) => {
        const def = WEAPON_DEFS.find((d) => d.id === w);
        if (!def) return;
        brain.weaponEnergy = Math.max(0, brain.weaponEnergy - def.energyCost);
        brain.weaponCooldowns[w] = def.cooldownSec * 1.15;
        brain.weaponTimer += 2.6;

        const techMult = techMultByDiff[this.difficulty];
        if (telegraphed && (w === 'airstrike' || w === 'orbital')) {
          const warnDuration = w === 'orbital' ? 1.2 : 1.1;
          this.incomingWeaponStrikes.push({
            owner: brain.faction,
            weapon: w,
            x,
            y,
            radius: def.radius,
            remaining: warnDuration,
            maxLife: warnDuration,
            techMult,
          });
          const vis = this.getFactionVisual(brain.faction);
          this.spawnCallout(x, y - 22, w === 'orbital' ? 'LASER!' : 'STRIKE!', vis.bright);
          if (!this.isDemo) {
            audio.playEnemyWarningPing();
            audio.playAirstrikeDrop();
          }
        } else {
          this.executeWeaponEffect(brain.faction, w, x, y, techMult, 0);
        }
      };

      // Count incoming threats per friendly node
      const incomingDanger = new Map<number, number>();
      for (const u of this.units) {
        if (!u.alive || u.owner === brain.faction) continue;
        incomingDanger.set(u.targetId, (incomingDanger.get(u.targetId) ?? 0) + u.hp);
      }

      const endangered = myNodes
        .filter((n) => (incomingDanger.get(n.id) ?? 0) >= Math.max(5, n.units * 0.65))
        .sort((a, b) => (incomingDanger.get(b.id) ?? 0) - (incomingDanger.get(a.id) ?? 0))[0];

      // 1. Emergency Paratroop or War Cry & Iron Shield on endangered base
      if (endangered) {
        if (endangered.units < 11 && canCast('paratroop')) {
          spendAndCast('paratroop', endangered.x, endangered.y);
          continue;
        }
        if (canCast('frenzy') && !this.isPointInFrenzyZone(endangered.x, endangered.y, brain.faction)) {
          spendAndCast('frenzy', endangered.x, endangered.y);
          continue;
        }
      }

      // 2. Find dense hostile marching unit clusters
      const hostileUnits = this.units.filter(
        (u) => u.alive && u.owner !== brain.faction && u.owner !== 'neutral'
      );
      let bestClusterX = 0;
      let bestClusterY = 0;
      let bestClusterCount = 0;
      if (hostileUnits.length >= 6) {
        const sampleLimit = Math.min(hostileUnits.length, 28);
        for (let i = 0; i < sampleLimit; i++) {
          const probe = hostileUnits[i];
          let count = 0;
          let sumX = 0;
          let sumY = 0;
          for (let j = 0; j < hostileUnits.length; j++) {
            const other = hostileUnits[j];
            const dx = other.x - probe.x;
            const dy = other.y - probe.y;
            if (dx * dx + dy * dy <= 95 * 95) {
              count++;
              sumX += other.x;
              sumY += other.y;
            }
          }
          if (count > bestClusterCount) {
            bestClusterCount = count;
            bestClusterX = sumX / count;
            bestClusterY = sumY / count;
          }
        }
      }

      if (bestClusterCount >= 6) {
        const alreadyEmped = this.empZones.some(
          (z) =>
            z.owner === brain.faction &&
            Math.hypot(z.x - bestClusterX, z.y - bestClusterY) <= z.radius * 0.85
        );
        if (canCast('emp') && !alreadyEmped) {
          spendAndCast('emp', bestClusterX, bestClusterY);
          continue;
        }
        if (canCast('airstrike')) {
          spendAndCast('airstrike', bestClusterX, bestClusterY, true);
          continue;
        }
      }

      // 3. Plant Proximity Minefield along threatened choke lane
      if (canCast('minefield')) {
        const frontline = endangered ?? myNodes[Math.floor(Math.random() * myNodes.length)];
        const nearestEnemy = this.nodes
          .filter((n) => n.owner !== 'neutral' && n.owner !== brain.faction)
          .sort(
            (a, b) =>
              Math.hypot(a.x - frontline.x, a.y - frontline.y) -
              Math.hypot(b.x - frontline.x, b.y - frontline.y)
          )[0];
        if (nearestEnemy) {
          const dist = Math.hypot(nearestEnemy.x - frontline.x, nearestEnemy.y - frontline.y) || 1;
          const step = Math.min(95, dist * 0.42);
          const mx = frontline.x + ((nearestEnemy.x - frontline.x) / dist) * step;
          const my = frontline.y + ((nearestEnemy.y - frontline.y) / dist) * step;
          const alreadyMined = this.landmines.some(
            (m) => m.owner === brain.faction && Math.hypot(m.x - mx, m.y - my) < 70
          );
          if (!alreadyMined) {
            spendAndCast('minefield', mx, my);
            continue;
          }
        }
      }

      // 4. Orbital Laser or Airstrike against strong hostile fortifications (telegraphed!)
      const highValueHostile = this.nodes
        .filter((n) => n.owner !== 'neutral' && n.owner !== brain.faction && n.units >= 22)
        .sort((a, b) => {
          const aPri =
            a.units + (a.kind === 'artillery' || a.kind === 'laser' || a.kind === 'mortar' ? 14 : 0);
          const bPri =
            b.units + (b.kind === 'artillery' || b.kind === 'laser' || b.kind === 'mortar' ? 14 : 0);
          return bPri - aPri;
        })[0];

      if (highValueHostile) {
        if (this.difficulty !== 'easy' && highValueHostile.units >= 26 && canCast('orbital')) {
          spendAndCast('orbital', highValueHostile.x, highValueHostile.y, true);
          continue;
        }
        if (canCast('airstrike')) {
          spendAndCast('airstrike', highValueHostile.x, highValueHostile.y, true);
          continue;
        }
      }

      // 5. Frenzy buff over AI's strongest frontline staging base or Paratroop backdoor snipe
      if (canCast('frenzy')) {
        const stagingBase = myNodes.slice().sort((a, b) => b.units - a.units)[0];
        if (stagingBase && stagingBase.units >= 18) {
          spendAndCast('frenzy', stagingBase.x, stagingBase.y);
          continue;
        }
      }

      if ((this.difficulty === 'hard' || this.difficulty === 'grandmaster') && canCast('paratroop')) {
        const weakTarget = this.nodes
          .filter((n) => n.owner !== brain.faction && n.units <= 8)
          .sort((a, b) => a.units - b.units)[0];
        if (weakTarget) {
          spendAndCast('paratroop', weakTarget.x, weakTarget.y);
          continue;
        }
      }

      // 6. AI Air Force: scramble interceptors vs player/hostile flights or execute river/marsh airlifts
      const hostileAircraftInAir = this.aircraft.some(
        (a) => a.owner !== brain.faction && a.owner !== 'neutral'
      );
      if (
        (this.difficulty === 'hard' || this.difficulty === 'grandmaster') &&
        hostileAircraftInAir &&
        brain.weaponEnergy >= 24 &&
        Math.random() < 0.55
      ) {
        if (this.spawnFighterWingForFaction(brain.faction, 2)) {
          brain.weaponEnergy = Math.max(0, brain.weaponEnergy - 22);
          brain.weaponTimer += 3.0;
          if (!this.isDemo) audio.playJetFlyby();
          continue;
        }
      }

      if (brain.weaponEnergy >= 26 && Math.random() < 0.4) {
        const richNode = myNodes
          .filter((n) => n.units >= 22)
          .sort((a, b) => b.units - a.units)[0];
        const distantTarget = this.nodes
          .filter((n) => n.owner !== brain.faction && n.units <= 14)
          .sort(
            (a, b) =>
              Math.hypot(b.x - (richNode?.x ?? 0), b.y - (richNode?.y ?? 0)) -
              Math.hypot(a.x - (richNode?.x ?? 0), a.y - (richNode?.y ?? 0))
          )[0];
        if (richNode && distantTarget) {
          const midX = (richNode.x + distantTarget.x) * 0.5;
          const midY = (richNode.y + distantTarget.y) * 0.5;
          const crossesObstacle =
            this.isPointInWater(midX, midY) || this.getTerrainZoneAt(midX, midY) === 'marsh';
          if (crossesObstacle) {
            const airlifted = this.queueAirliftSortie(richNode, distantTarget, 0.5);
            if (airlifted > 0) {
              brain.weaponEnergy = Math.max(0, brain.weaponEnergy - 10);
              brain.weaponTimer += 2.0;
              if (!this.isDemo) audio.playAirliftTakeoff();
            }
          }
        }
      }
    }
  }

  private checkWinCondition(realDt: number) {
    if (this.elapsedSec < 1.5) return;

    const aliveFactions = new Set<FactionId>();
    for (const n of this.nodes) {
      if (n.owner !== 'neutral') aliveFactions.add(n.owner);
    }
    for (const u of this.units) {
      if (u.alive && u.owner !== 'neutral') aliveFactions.add(u.owner);
    }
    for (const pd of this.pendingDispatches) {
      if (pd.remainingUnits > 0 && pd.owner !== 'neutral') aliveFactions.add(pd.owner);
    }
    for (const ac of this.aircraft) {
      if (
        ac.kind === 'transport' &&
        !ac.payloadDropped &&
        ac.cargoUnits > 0 &&
        ac.hp > 0 &&
        ac.owner !== 'neutral'
      ) {
        aliveFactions.add(ac.owner);
      }
    }
    for (const p of this.parachutes) {
      if (p.units > 0 && p.owner !== 'neutral') {
        aliveFactions.add(p.owner);
      }
    }

    if (this.isDemo) {
      if (aliveFactions.size <= 1) {
        this.matchEnded = true;
        this.demoRestartTimer = 2.6;
      }
      return;
    }

    const playerAlive = aliveFactions.has('player');
    const enemiesAlive = Array.from(aliveFactions).some((f) => f !== 'player');

    if (!playerAlive || !enemiesAlive) {
      this.matchEnded = true;
      const won = playerAlive && !enemiesAlive;
      if (won) {
        audio.playVictory();
        audio.playRadioBark('victory');
      } else {
        audio.playDefeat();
      }

      let playerUnitsRemaining = 0;
      let playerNodesRemaining = 0;
      for (const n of this.nodes) {
        if (n.owner === 'player') {
          playerNodesRemaining++;
          playerUnitsRemaining += Math.floor(n.units);
        }
      }
      for (const u of this.units) {
        if (u.alive && u.owner === 'player') playerUnitsRemaining++;
      }

      // Trigger celebratory burst on player nodes
      if (won) {
        for (const n of this.nodes) {
          if (n.owner === 'player') {
            this.spawnShockwave(n.x, n.y, n.radius + 45, '#93c5fd', 2.5);
          }
        }
      }

      void realDt;
      const recordedReplay = this.buildMatchReplay(won);
      this.emitHudNow();
      this.callbacks.onMatchEnd({
        won,
        elapsedSec: this.elapsedSec,
        playerUnitsRemaining,
        playerNodesRemaining,
        totalNodes: this.nodes.length,
        unitsSent: this.playerUnitsSent,
        nodesCaptured: this.playerNodesCaptured,
        upgradesDone: this.playerUpgradesDone,
        replay: recordedReplay,
      });
    }
  }

  private emitHudNow() {
    if (this.isDemo) return;
    const factionUnits: Record<FactionId, number> = {
      neutral: 0,
      player: 0,
      crimson: 0,
      amber: 0,
      emerald: 0,
    };
    const factionNodes: Record<FactionId, number> = {
      neutral: 0,
      player: 0,
      crimson: 0,
      amber: 0,
      emerald: 0,
    };
    let upgradeableCount = 0;

    for (const n of this.nodes) {
      factionUnits[n.owner] += Math.floor(n.units);
      factionNodes[n.owner] += 1;
      if (
        n.owner === 'player' &&
        n.level < 3 &&
        n.units >= this.getNodeUpgradeCost(n) + 1
      ) {
        upgradeableCount++;
      }
    }
    for (const u of this.units) {
      if (u.alive) factionUnits[u.owner] += 1;
    }

    let selectedRallyCount = 0;
    for (const id of this.selectedIds) {
      const n = this.nodeById.get(id);
      if (n && n.owner === 'player' && n.rallyTargetId) {
        selectedRallyCount++;
      }
    }

    const inspectCandidate =
      this.hoveredNodeId !== null
        ? this.nodeById.get(this.hoveredNodeId) ?? null
        : this.selectedIds.size === 1
          ? this.nodeById.get(Array.from(this.selectedIds)[0]) ?? null
          : null;

    this.callbacks.onHudUpdate({
      elapsedSec: this.elapsedSec,
      factionUnits,
      factionNodes,
      activeFactions: this.activeFactions,
      selectedCount: this.selectedIds.size,
      upgradeableCount,
      playerUnitsSent: this.playerUnitsSent,
      playerNodesCaptured: this.playerNodesCaptured,
      firstMoveMade: this.firstMoveMade,
      zoom: this.userZoom,
      weaponEnergy: Math.floor(this.weaponEnergy),
      maxWeaponEnergy: this.maxWeaponEnergy,
      activeWeapon: this.activeWeapon,
      weaponCooldowns: { ...this.weaponCooldowns },
      weatherType: this.weatherType,
      weatherIntensity: this.weatherIntensity,
      weatherSpeedMultiplier: this.getWeatherSpeedMultiplier(),
      comboCount: this.captureComboTimer > 0 ? this.captureComboCount : 0,
      morale: Math.round(this.moralePoints),
      moraleTier: this.getMoraleTier(),
      rallyArmed: this.rallyArmed,
      selectedRallyCount,
      formation: this.playerFormation,
      airMode: this.airMode,
      fighterCooldown: this.fighterCooldown,
      activeAircraftCount: this.aircraft.length,
      mapTheme: this.mapTheme,
      nodeSizePreset: this.nodeSizePreset,
      isPortraitRotated: this.isPortraitRotated,
      overdriveSec: Math.ceil(this.playerOverdriveSec),
      supplyCrateCount: this.crates.length,
      nodeNumberInput: this.numberInputBuffer,
      showNodeNumbers: this.showNodeNumbers,
      doctrine: this.playerDoctrine,
      airliftCost: this.getPlayerAirliftCost(),
      fighterCost: this.getPlayerFighterCost(),
      isLastStand: this.getFactionTacticalBalance('player').isLastStand,
      isOverextended: this.getFactionTacticalBalance('player').isOverextended,
      inspectedNode: inspectCandidate
        ? {
            id: inspectCandidate.id,
            kind: inspectCandidate.kind,
            level: inspectCandidate.level,
            units: Math.floor(inspectCandidate.units),
            cap: this.getNodeCap(inspectCandidate),
            rate: Number(this.getNodeRate(inspectCandidate).toFixed(1)),
            owner: inspectCandidate.owner,
            hasRally: Boolean(inspectCandidate.rallyTargetId),
            terrain: this.getTerrainZoneAt(inspectCandidate.x, inspectCandidate.y),
          }
        : null,
    });
  }

  private spawnBurst(x: number, y: number, count: number, color: string, speed: number) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.28;
      p.size = 2.6 + Math.random() * 3.0;
      p.color = color;
      spawned++;
    }
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string, lineWidth = 2) {
    for (const s of this.shockwaves) {
      if (s.active) continue;
      s.active = true;
      s.x = x;
      s.y = y;
      s.radius = 12;
      s.maxRadius = maxRadius;
      s.life = 0;
      s.maxLife = 0.42;
      s.color = color;
      s.lineWidth = lineWidth;
      return;
    }
  }

  private spawnCallout(x: number, y: number, text: string, color: string) {
    for (const c of this.callouts) {
      if (c.active) continue;
      c.active = true;
      c.x = x;
      c.y = y;
      c.vy = -26;
      c.text = text;
      c.color = color;
      c.life = 0;
      c.maxLife = 0.85;
      return;
    }
  }

  private getArtilleryRange(node: GameNode): number {
    const base =
      (node.kind === 'mortar'
        ? 455 + (node.level - 1) * 48
        : node.kind === 'laser'
          ? 200 + (node.level - 1) * 28
          : node.kind === 'radar'
            ? 285 + (node.level - 1) * 45
            : 405 + (node.level - 1) * 40) * MAP_LAYOUT_SPREAD;
    const highlandMult = this.getTerrainZoneAt(node.x, node.y) === 'highland' ? 1.18 : 1;
    if (!this.isDemo && node.owner === 'player') {
      const bonus =
        node.kind === 'laser' || node.kind === 'radar'
          ? (this.playerUpgrades.laserTech ?? 0) * 0.04
          : this.playerUpgrades.artillery * 0.04;
      return base * highlandMult * (1 + bonus);
    }
    return base * highlandMult;
  }

  private isFactionOverdrive(faction: FactionId): boolean {
    if (faction === 'neutral') return false;
    if (faction === 'player') return this.playerOverdriveSec > 0;
    return (this.enemyOverdriveSec[faction] ?? 0) > 0;
  }

  private updateSupplyCrates(dt: number) {
    if (this.playerOverdriveSec > 0) {
      this.playerOverdriveSec = Math.max(0, this.playerOverdriveSec - dt);
    }
    for (const f of ['crimson', 'amber', 'emerald'] as FactionId[]) {
      const rem = this.enemyOverdriveSec[f] ?? 0;
      if (rem > 0) {
        this.enemyOverdriveSec[f] = Math.max(0, rem - dt);
      }
    }

    if (this.isDemo || !this.cratesEnabled || this.matchEnded) return;

    // Periodic drop in contested mid-lane territory
    this.crateSpawnTimer -= dt;
    if (this.crateSpawnTimer <= 0 && this.crates.length < 2) {
      this.crateSpawnTimer = 17.5 + Math.random() * 6.5;
      const wW = this.isPortraitRotated ? WORLD_HEIGHT : WORLD_WIDTH;
      const wH = this.isPortraitRotated ? WORLD_WIDTH : WORLD_HEIGHT;

      let chosenX: number | null = null;
      let chosenY: number | null = null;

      for (let attempt = 0; attempt < 22; attempt++) {
        let cx = wW * (0.22 + Math.random() * 0.56);
        let cy = wH * (0.22 + Math.random() * 0.56);
        if (this.nodes.length >= 2) {
          const a = this.nodes[Math.floor(Math.random() * this.nodes.length)];
          const b = this.nodes[Math.floor(Math.random() * this.nodes.length)];
          if (a.id !== b.id && a.owner !== b.owner) {
            const t = 0.35 + Math.random() * 0.3;
            cx = a.x + (b.x - a.x) * t + (Math.random() - 0.5) * 44;
            cy = a.y + (b.y - a.y) * t + (Math.random() - 0.5) * 44;
          }
        }
        if (cx < 80 || cx > wW - 80 || cy < 80 || cy > wH - 80) continue;
        if (this.isPointInWater(cx, cy)) continue;
        const nearNode = this.nodes.some((n) => Math.hypot(n.x - cx, n.y - cy) < n.radius + 46);
        const nearCrate = this.crates.some((c) => Math.hypot(c.x - cx, c.y - cy) < 95);
        if (!nearNode && !nearCrate) {
          chosenX = cx;
          chosenY = cy;
          break;
        }
      }

      if (chosenX !== null && chosenY !== null) {
        const kinds: SupplyCrateKind[] = ['energy', 'reinforce', 'morale', 'overdrive'];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        this.crates.push({
          id: this.nextCrateId++,
          x: chosenX,
          y: chosenY,
          kind,
          life: 0,
          maxLife: 26,
          bobPhase: Math.random() * Math.PI * 2,
        });
        this.spawnShockwave(chosenX, chosenY, 44, '#f59e0b', 2.2);
        this.spawnCallout(chosenX, chosenY - 18, 'SUPPLY!', '#fde047');
        audio.playCrateDrop();
      }
    }

    // Update crate lifetime & check squad collection
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        this.crates.splice(i, 1);
        continue;
      }
      if (c.life < 0.7) continue; // still parachuting down

      let collector: FactionId | null = null;
      for (let ui = 0; ui < this.units.length; ui++) {
        const u = this.units[ui];
        if (!u.alive || u.owner === 'neutral') continue;
        const dx = u.x - c.x;
        const dy = u.y - c.y;
        if (dx * dx + dy * dy <= 24 * 24) {
          collector = u.owner;
          break;
        }
      }

      if (collector) {
        this.collectSupplyCrate(c, collector);
        this.crates.splice(i, 1);
      }
    }
  }

  private collectSupplyCrate(crate: SupplyCrate, owner: FactionId) {
    const vis = this.getFactionVisual(owner);
    this.spawnShockwave(crate.x, crate.y, 58, vis.bright, 2.8);
    this.spawnBurst(crate.x, crate.y, 16, '#fde047', 110);

    if (owner === 'player') {
      audio.playCratePickup();
      const logisticsMult = !this.isDemo && this.playerDoctrine === 'logistics' ? 1.25 : 1;
      const energyGain = Math.round(24 * logisticsMult);
      const reinforceGain = Math.round(8 * logisticsMult);
      const moraleGain = Math.round(14 * logisticsMult);
      const overdriveGain = !this.isDemo && this.playerDoctrine === 'logistics' ? 8.5 : 6.5;
      if (crate.kind === 'energy') {
        this.weaponEnergy = Math.min(this.maxWeaponEnergy, this.weaponEnergy + energyGain);
        this.spawnCallout(crate.x, crate.y - 16, `+${energyGain}⚡ ENERGY`, '#38bdf8');
      } else if (crate.kind === 'reinforce') {
        const nearest = this.nodes
          .filter((n) => n.owner === 'player')
          .sort(
            (a, b) =>
              Math.hypot(a.x - crate.x, a.y - crate.y) - Math.hypot(b.x - crate.x, b.y - crate.y)
          )[0];
        if (nearest) {
          nearest.units = Math.min(this.getNodeCap(nearest) + 16, nearest.units + reinforceGain);
          nearest.pulseScale = 1.24;
          this.spawnShockwave(nearest.x, nearest.y, nearest.radius + 30, vis.bright, 2.4);
          this.spawnCallout(
            nearest.x,
            nearest.y - nearest.radius - 10,
            `+${reinforceGain} UNITS`,
            '#93c5fd'
          );
        }
        this.spawnCallout(crate.x, crate.y - 16, `+${reinforceGain} TROOPS`, '#93c5fd');
      } else if (crate.kind === 'morale') {
        this.moralePoints = Math.min(100, this.moralePoints + moraleGain);
        for (const u of this.units) {
          if (u.alive && u.owner === 'player') u.buffed = true;
        }
        this.spawnCallout(crate.x, crate.y - 16, `+${moraleGain} MORALE!`, '#fde047');
      } else {
        this.playerOverdriveSec = Math.max(this.playerOverdriveSec, overdriveGain);
        this.spawnCallout(
          crate.x,
          crate.y - 16,
          `OVERDRIVE ${Math.round(overdriveGain)}s!`,
          '#fb923c'
        );
      }
      if (!this.isDemo) {
        const pt = this.toCanonicalCoords(crate.x, crate.y);
        const crateTagEn =
          crate.kind === 'energy'
            ? `+${energyGain}⚡ Energy Crate`
            : crate.kind === 'reinforce'
              ? `+${reinforceGain} Troops Crate`
              : crate.kind === 'morale'
                ? 'Morale Surge Crate'
                : 'Overdrive Crate';
        const crateTagVi =
          crate.kind === 'energy'
            ? `Nhặt Hòm +${energyGain}⚡ Năng Lượng`
            : crate.kind === 'reinforce'
              ? `Nhặt Hòm +${reinforceGain} Quân Tiếp Viện`
              : crate.kind === 'morale'
                ? 'Nhặt Hòm Tăng Sĩ Khí'
                : `Nhặt Hòm Siêu Tốc ${Math.round(overdriveGain)}s`;
        this.pushReplayHighlight({
          t: Number(this.elapsedSec.toFixed(1)),
          kind: 'crate',
          x: pt.x,
          y: pt.y,
          owner: 'player',
          titleEn: crateTagEn,
          titleVi: crateTagVi,
        });
      }
      this.emitHudNow();
    } else {
      const brain = this.aiBrains.find((b) => b.faction === owner);
      if (crate.kind === 'energy' && brain) {
        brain.weaponEnergy = Math.min(100, brain.weaponEnergy + 16);
      } else if (crate.kind === 'reinforce') {
        const nearest = this.nodes
          .filter((n) => n.owner === owner)
          .sort(
            (a, b) =>
              Math.hypot(a.x - crate.x, a.y - crate.y) - Math.hypot(b.x - crate.x, b.y - crate.y)
          )[0];
        if (nearest) {
          nearest.units = Math.min(this.getNodeCap(nearest) + 12, nearest.units + 7);
          nearest.pulseScale = 1.2;
        }
      } else {
        this.enemyOverdriveSec[owner] = Math.max(this.enemyOverdriveSec[owner] ?? 0, 6.0);
      }
      this.spawnCallout(crate.x, crate.y - 16, 'CAPTURED', vis.bright);
    }
  }

  private updateWeapons(dt: number, realDt: number) {
    if (!this.isDemo) {
      const playerCount = this.nodes.filter((n) => n.owner === 'player').length;
      const artilleryRegenMult = this.playerDoctrine === 'artillery' ? 1.15 : 1;
      const regen =
        (3.4 + Math.min(3.6, playerCount * 0.36)) *
        (1 + (this.playerUpgrades.weapons ?? 0) * 0.05) *
        artilleryRegenMult;
      this.weaponEnergy = Math.min(this.maxWeaponEnergy, this.weaponEnergy + regen * dt);
      if (this.fighterCooldown > 0) {
        this.fighterCooldown = Math.max(0, this.fighterCooldown - dt);
      }

      (['airstrike', 'emp', 'orbital', 'paratroop', 'minefield', 'frenzy'] as WeaponId[]).forEach((k) => {
        if (this.weaponCooldowns[k] > 0) {
          this.weaponCooldowns[k] = Math.max(0, this.weaponCooldowns[k] - dt);
        }
      });

      if (this.captureComboTimer > 0) {
        this.captureComboTimer = Math.max(0, this.captureComboTimer - dt);
        if (this.captureComboTimer <= 0) {
          this.captureComboCount = 0;
        }
      }
    }

    for (let i = this.laserBeams.length - 1; i >= 0; i--) {
      this.laserBeams[i].life += realDt;
      if (this.laserBeams[i].life >= this.laserBeams[i].maxLife) {
        this.laserBeams.splice(i, 1);
      }
    }

    for (let i = this.empZones.length - 1; i >= 0; i--) {
      this.empZones[i].remaining -= dt;
      if (this.empZones[i].remaining <= 0) {
        this.empZones.splice(i, 1);
      }
    }

    for (let i = this.frenzyZones.length - 1; i >= 0; i--) {
      this.frenzyZones[i].remaining -= dt;
      if (this.frenzyZones[i].remaining <= 0) {
        this.frenzyZones.splice(i, 1);
      }
    }

    // Update armed proximity landmines & detonate when enemy units cross trigger radius
    for (let i = this.landmines.length - 1; i >= 0; i--) {
      const m = this.landmines[i];
      m.remaining -= dt;
      if (m.remaining <= 0) {
        this.landmines.splice(i, 1);
        continue;
      }
      if (m.armedDelay > 0) {
        m.armedDelay = Math.max(0, m.armedDelay - dt);
        continue;
      }
      const trigSq = m.triggerRadius * m.triggerRadius;
      let triggered = false;
      for (const u of this.units) {
        if (!u.alive || u.owner === m.owner || u.owner === 'neutral') continue;
        const dx = u.x - m.x;
        const dy = u.y - m.y;
        if (dx * dx + dy * dy <= trigSq) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        this.detonateLandmine(m);
        this.landmines.splice(i, 1);
      }
    }

    for (let i = this.incomingWeaponStrikes.length - 1; i >= 0; i--) {
      const st = this.incomingWeaponStrikes[i];
      st.remaining -= dt;
      if (st.remaining <= 0) {
        this.executeWeaponEffect(st.owner, st.weapon, st.x, st.y, st.techMult, 0);
        this.incomingWeaponStrikes.splice(i, 1);
      }
    }

    for (let i = this.airstrikeQueue.length - 1; i >= 0; i--) {
      const item = this.airstrikeQueue[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        this.shells.push({
          id: this.nextShellId++,
          owner: item.owner,
          startX: item.x - 160,
          startY: item.y - 340,
          targetX: item.x,
          targetY: item.y,
          targetNodeId: null,
          progress: 0.45,
          duration: 0.55,
          arcHeight: 40,
          damage: item.damage,
          splashRadius: item.splashRadius,
          alive: true,
          trail: [{ x: item.x - 80, y: item.y - 170 }],
        });
        this.airstrikeQueue.splice(i, 1);
      }
    }
  }

  private detonateLandmine(mine: {
    x: number;
    y: number;
    owner: FactionId;
    splashRadius: number;
    damage: number;
  }) {
    this.scorches.push({
      x: mine.x,
      y: mine.y,
      radius: mine.splashRadius * 0.56,
      life: 0,
      maxLife: 8.0,
    });
    if (this.scorches.length > 28) {
      this.scorches.shift();
    }

    this.spawnShockwave(mine.x, mine.y, mine.splashRadius * 1.25, '#ea580c', 3.4);
    this.spawnShockwave(mine.x, mine.y, mine.splashRadius * 0.72, '#fef08a', 2.4);
    this.spawnBurst(mine.x, mine.y, 16, '#fb923c', 135);
    this.spawnBurst(mine.x, mine.y, 10, '#fef08a', 95);
    this.spawnBurst(mine.x, mine.y, 7, '#475569', 60);

    if (!this.isDemo) {
      this.shakeIntensity = Math.min(9.5, this.shakeIntensity + 4.4);
      audio.playBombExplosion(true);
    }

    const splashSq = mine.splashRadius * mine.splashRadius;
    let kills = 0;
    for (const u of this.units) {
      if (!u.alive || u.owner === mine.owner) continue;
      const dx = u.x - mine.x;
      const dy = u.y - mine.y;
      if (dx * dx + dy * dy <= splashSq) {
        u.alive = false;
        kills++;
        this.spawnBurst(u.x, u.y, 3, this.getFactionVisual(u.owner).bright, 68);
      }
    }
    if (kills >= 3) {
      this.spawnCallout(mine.x, mine.y - 14, `BOOM -${kills}`, '#fb923c');
    }

    for (const node of this.nodes) {
      if (node.owner === 'neutral' || node.owner === mine.owner) continue;
      const dx = node.x - mine.x;
      const dy = node.y - mine.y;
      const hitRad = mine.splashRadius + node.radius * 0.55;
      if (dx * dx + dy * dy <= hitRad * hitRad) {
        const frenzyShield = this.isPointInFrenzyZone(node.x, node.y, node.owner) ? 1.45 : 1;
        const highlandDef = this.getTerrainZoneAt(node.x, node.y) === 'highland' ? 1.18 : 1;
        const defense = NODE_STATS[node.kind].defenseMult * frenzyShield * highlandDef;
        const dealt = Math.max(1, mine.damage / defense);
        const before = Math.floor(node.units);
        node.units = Math.max(1, node.units - dealt);
        const lost = Math.max(1, before - Math.floor(node.units));
        node.hitFlash = 0.9;
        node.pulseScale = 0.88;
        this.spawnCallout(node.x, node.y - node.radius - 10, `-${lost}`, '#fdba74');
      }
    }
  }

  private deployParachutesFromTransport(ac: Aircraft, nodeId: number, dropUnits: number) {
    const pods = Math.min(4, Math.max(1, Math.ceil(dropUnits / 6)));
    let remaining = dropUnits;
    for (let i = 0; i < pods; i++) {
      const share = i === pods - 1 ? remaining : Math.max(1, Math.floor(dropUnits / pods));
      remaining = Math.max(0, remaining - share);
      if (share <= 0) continue;
      const spreadX = (i - (pods - 1) * 0.5) * 14;
      const spreadY = ((i % 2) - 0.5) * 10;
      this.parachutes.push({
        x: ac.x + spreadX,
        y: ac.y + spreadY,
        altitude: ac.altitude,
        owner: ac.owner,
        targetNodeId: nodeId,
        units: share,
        power: ac.cargoPower,
        shape: ac.cargoShape,
        vx: (Math.random() - 0.5) * 10,
      });
    }
  }

  private updateAirForce(dt: number, realDt: number) {
    // 1. Decay crisp AA tracer streaks
    for (let i = this.aaTracers.length - 1; i >= 0; i--) {
      this.aaTracers[i].life += realDt;
      if (this.aaTracers[i].life >= this.aaTracers[i].maxLife) {
        this.aaTracers.splice(i, 1);
      }
    }

    // 2. Descending paratrooper capsules
    for (let i = this.parachutes.length - 1; i >= 0; i--) {
      const p = this.parachutes[i];
      p.altitude -= 36 * dt;
      p.x += (p.vx + Math.sin(this.ambientTime * 5 + i) * 7) * dt;
      if (p.altitude <= 0) {
        const tgt = this.nodeById.get(p.targetNodeId);
        if (tgt) {
          for (let k = 0; k < p.units; k++) {
            this.resolveUnitArrival(
              {
                id: this.nextUnitId++,
                owner: p.owner,
                fromId: tgt.id,
                targetId: tgt.id,
                x: tgt.x,
                y: tgt.y,
                vx: 0,
                vy: 0,
                speed: BASE_UNIT_SPEED,
                angle: 0,
                alive: false,
                trailX: tgt.x,
                trailY: tgt.y,
                power: p.power,
                hp: p.power,
                maxHp: p.power,
                shape: p.shape,
                buffed: this.isPointInFrenzyZone(tgt.x, tgt.y, p.owner),
              },
              tgt
            );
          }
          const vis = this.getFactionVisual(p.owner);
          this.spawnBurst(p.x, p.y, 4, vis.bright, 55);
        }
        this.parachutes.splice(i, 1);
      }
    }

    if (this.aircraft.length === 0) return;

    // 3. Anti-Air defensive fire from Radar, Laser, and Fortified Bases
    for (const node of this.nodes) {
      if (node.owner === 'neutral' || node.units < 5) continue;
      const canAa =
        node.kind === 'laser' ||
        node.kind === 'radar' ||
        (node.level >= 2 &&
          (node.kind === 'citadel' || node.kind === 'bunker' || node.kind === 'artillery'));
      if (!canAa) continue;
      if (this.isPointInEmpZone(node.x, node.y, node.owner)) continue;

      const highlandMult = this.getTerrainZoneAt(node.x, node.y) === 'highland' ? 1.18 : 1;
      const aaRange = (node.kind === 'laser' ? 245 : node.kind === 'radar' ? 225 : 185) * highlandMult;
      const aaRangeSq = aaRange * aaRange;

      node.fireCooldown = (node.fireCooldown ?? 0.5) - dt * 0.45;
      if (node.fireCooldown > 0) continue;

      let targetPlane: Aircraft | null = null;
      let bestDistSq = aaRangeSq;
      for (const ac of this.aircraft) {
        if (ac.owner === node.owner || ac.owner === 'neutral' || ac.hp <= 0) continue;
        const dx = ac.x - node.x;
        const dy = ac.y - node.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          targetPlane = ac;
        }
      }

      if (targetPlane) {
        node.fireCooldown = node.kind === 'laser' ? 0.62 : 0.92;
        node.muzzleFlash = 0.75;
        const aaDmg = node.kind === 'laser' ? 11.5 : node.kind === 'radar' ? 8.5 : 7.5;
        targetPlane.hp -= aaDmg;
        const vis = this.getFactionVisual(node.owner);
        this.aaTracers.push({
          x1: node.x,
          y1: node.y - node.radius * 0.45,
          x2: targetPlane.x,
          y2: targetPlane.y - targetPlane.altitude * 0.35,
          color: node.kind === 'laser' ? vis.color : '#f59e0b',
          life: 0,
          maxLife: 0.16,
        });
        this.spawnBurst(
          targetPlane.x,
          targetPlane.y - targetPlane.altitude * 0.35,
          3,
          '#fde047',
          52
        );
        if (!this.isDemo) {
          audio.playAntiAirFire();
        }
      }
    }

    // 4. Move Aircraft, drop cargo, and fire Fighter air-to-air / strafing cannons
    for (let i = this.aircraft.length - 1; i >= 0; i--) {
      const ac = this.aircraft[i];
      ac.life += dt;

      if (ac.hp <= 0) {
        const airY = ac.y - ac.altitude * 0.35;
        this.spawnShockwave(ac.x, airY, 44, '#f97316', 2.4);
        this.spawnBurst(ac.x, airY, 16, '#fb923c', 125);
        this.spawnBurst(ac.x, airY, 10, '#fef08a', 90);
        if (ac.kind === 'transport' && !ac.payloadDropped && ac.cargoUnits > 1 && ac.targetNodeId) {
          const salvaged = Math.max(1, Math.round(ac.cargoUnits * 0.45));
          this.deployParachutesFromTransport(ac, ac.targetNodeId, salvaged);
        }
        if (!this.isDemo) {
          audio.playBombExplosion(false);
        }
        this.aircraft.splice(i, 1);
        continue;
      }

      if (ac.life >= ac.maxLife) {
        if (
          ac.kind === 'transport' &&
          !ac.payloadDropped &&
          ac.cargoUnits > 0 &&
          ac.targetNodeId
        ) {
          this.deployParachutesFromTransport(ac, ac.targetNodeId, ac.cargoUnits);
        }
        this.aircraft.splice(i, 1);
        continue;
      }

      if (ac.kind === 'transport') {
        const tgtNode = ac.targetNodeId ? this.nodeById.get(ac.targetNodeId) : null;
        if (tgtNode && !ac.payloadDropped) {
          ac.targetX = tgtNode.x;
          ac.targetY = tgtNode.y;
        }
        const dx = ac.targetX - ac.x;
        const dy = ac.targetY - ac.y;
        const dist = Math.hypot(dx, dy);

        if (!ac.payloadDropped && dist <= 22) {
          ac.payloadDropped = true;
          if (ac.targetNodeId && ac.cargoUnits > 0) {
            this.deployParachutesFromTransport(ac, ac.targetNodeId, ac.cargoUnits);
          }
          ac.targetX = ac.x + Math.cos(ac.angle) * 520;
          ac.targetY = ac.y + Math.sin(ac.angle) * 520;
          ac.maxLife = Math.min(ac.maxLife, ac.life + 1.8);
        } else if (dist > 4) {
          ac.angle = Math.atan2(dy, dx);
        }
        ac.x += Math.cos(ac.angle) * ac.speed * dt;
        ac.y += Math.sin(ac.angle) * ac.speed * dt;
      } else if (ac.kind === 'bomber') {
        ac.x += Math.cos(ac.angle) * ac.speed * dt;
        ac.y += Math.sin(ac.angle) * ac.speed * dt;
      } else {
        // Fighter: hunt enemy aircraft first, then strafe hostile columns
        let preyPlane: Aircraft | null = null;
        let bestPlaneDistSq = 320 * 320;
        for (const other of this.aircraft) {
          if (other.id === ac.id || other.owner === ac.owner || other.hp <= 0) continue;
          const dx = other.x - ac.x;
          const dy = other.y - ac.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestPlaneDistSq) {
            bestPlaneDistSq = dSq;
            preyPlane = other;
          }
        }

        let desiredX = ac.targetX;
        let desiredY = ac.targetY;
        if (preyPlane) {
          desiredX = preyPlane.x;
          desiredY = preyPlane.y;
        } else {
          ac.orbitAngle += dt * 0.95;
          const patrolUnit = this.units.find(
            (u) => u.alive && u.owner !== ac.owner && u.owner !== 'neutral'
          );
          const dims = this.getWorldBoundsDims();
          const center = patrolUnit
            ? { x: patrolUnit.x, y: patrolUnit.y }
            : { x: dims.width * 0.5, y: dims.height * 0.5 };
          desiredX = center.x + Math.cos(ac.orbitAngle) * 145;
          desiredY = center.y + Math.sin(ac.orbitAngle) * 115;
        }

        const desiredAng = Math.atan2(desiredY - ac.y, desiredX - ac.x);
        let diff = desiredAng - ac.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ac.angle += Math.max(-3.6 * dt, Math.min(3.6 * dt, diff));
        ac.x += Math.cos(ac.angle) * ac.speed * dt;
        ac.y += Math.sin(ac.angle) * ac.speed * dt;

        ac.fireCooldown -= dt;
        if (ac.fireCooldown <= 0) {
          if (preyPlane && bestPlaneDistSq <= 210 * 210) {
            ac.fireCooldown = 0.42;
            preyPlane.hp -= 12;
            this.aaTracers.push({
              x1: ac.x,
              y1: ac.y - ac.altitude * 0.35,
              x2: preyPlane.x,
              y2: preyPlane.y - preyPlane.altitude * 0.35,
              color: this.getFactionVisual(ac.owner).bright,
              life: 0,
              maxLife: 0.16,
            });
            if (!this.isDemo) audio.playAntiAirFire();
          } else {
            // Strafe ground hostile dot within 155px
            let preyUnit: SquadUnit | null = null;
            let bestUDistSq = 155 * 155;
            for (const u of this.units) {
              if (!u.alive || u.owner === ac.owner || u.owner === 'neutral') continue;
              const dx = u.x - ac.x;
              const dy = u.y - ac.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < bestUDistSq) {
                bestUDistSq = dSq;
                preyUnit = u;
              }
            }
            if (preyUnit) {
              ac.fireCooldown = 0.52;
              preyUnit.alive = false;
              this.aaTracers.push({
                x1: ac.x,
                y1: ac.y - ac.altitude * 0.35,
                x2: preyUnit.x,
                y2: preyUnit.y,
                color: '#fde047',
                life: 0,
                maxLife: 0.15,
              });
              this.spawnBurst(preyUnit.x, preyUnit.y, 4, '#fb923c', 65);
            }
          }
        }
      }
    }
  }

  private updateLaserTowers(dt: number) {
    for (const node of this.nodes) {
      if (node.kind !== 'laser' || node.owner === 'neutral') continue;
      if (this.isPointInEmpZone(node.x, node.y, node.owner)) continue;
      if (node.units < 4) continue;

      node.fireCooldown = (node.fireCooldown ?? 0.35) - dt;
      if (node.fireCooldown > 0) continue;

      const range = this.getArtilleryRange(node);
      const rangeSq = range * range;
      let targetUnit: SquadUnit | null = null;
      let bestDistSq = rangeSq;

      for (const u of this.units) {
        if (!u.alive || u.owner === node.owner || u.owner === 'neutral') continue;
        const dx = u.x - node.x;
        const dy = u.y - node.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          targetUnit = u;
        }
      }

      if (targetUnit) {
        const isPlayerLaser = !this.isDemo && node.owner === 'player';
        const techLvl = isPlayerLaser ? this.playerUpgrades.laserTech ?? 0 : 0;
        const fortressFireMult = isPlayerLaser && this.playerDoctrine === 'fortress' ? 0.88 : 1;
        const cd =
          Math.max(0.36, (0.68 - (node.level - 1) * 0.08) / (1 + techLvl * 0.05)) *
          fortressFireMult;
        node.fireCooldown = cd;
        node.muzzleFlash = 0.85;
        targetUnit.alive = false;

        const vis = this.getFactionVisual(node.owner);
        this.laserBeams.push({
          x1: node.x,
          y1: node.y - node.radius * 0.72,
          x2: targetUnit.x,
          y2: targetUnit.y,
          color: vis.color,
          life: 0,
          maxLife: 0.18,
          width: 3.2,
        });
        this.spawnBurst(targetUnit.x, targetUnit.y, 4, vis.bright, 68);
        if (!this.isDemo) {
          audio.playLaserZap();
        }
      }
    }
  }

  private updateArtilleryNodes(dt: number, realDt: number) {
    for (const node of this.nodes) {
      if ((node.kind !== 'artillery' && node.kind !== 'mortar') || node.owner === 'neutral') continue;
      if (this.isPointInEmpZone(node.x, node.y, node.owner)) continue;

      const range = this.getArtilleryRange(node);
      const rangeSq = range * range;

      // Acquire priority hostile target (enemy base or advancing enemy unit cluster)
      let targetX = 0;
      let targetY = 0;
      let targetNodeId: number | null = null;
      let bestScore = -Infinity;

      for (const other of this.nodes) {
        if (other.owner === 'neutral' || other.owner === node.owner) continue;
        if (other.units <= 1.6) continue;
        const dx = other.x - node.x;
        const dy = other.y - node.y;
        const dSq = dx * dx + dy * dy;
        if (dSq > rangeSq) continue;
        const dist = Math.sqrt(dSq);
        const score = other.units * 0.8 + (other.kind === 'artillery' ? 22 : 0) - dist * 0.06;
        if (score > bestScore) {
          bestScore = score;
          targetX = other.x;
          targetY = other.y;
          targetNodeId = other.id;
        }
      }

      // Also check dense advancing enemy marching dots inside range
      if (this.units.length > 0) {
        const stride = this.units.length > 80 ? 3 : 1;
        for (let i = 0; i < this.units.length; i += stride) {
          const u = this.units[i];
          if (!u.alive || u.owner === node.owner || u.owner === 'neutral') continue;
          const dx = u.x - node.x;
          const dy = u.y - node.y;
          const dSq = dx * dx + dy * dy;
          if (dSq > rangeSq || dSq < 60 * 60) continue;
          const dist = Math.sqrt(dSq);
          const score = 19 - dist * 0.035;
          if (score > bestScore) {
            bestScore = score;
            targetX = u.x + u.vx * 0.42;
            targetY = u.y + u.vy * 0.42;
            targetNodeId = null;
          }
        }
      }

      if (bestScore === -Infinity) continue;

      // Smoothly rotate cannon turret toward target
      const desiredAngle = Math.atan2(targetY - node.y, targetX - node.x);
      const currentAngle = node.turretAngle ?? desiredAngle;
      let diff = desiredAngle - currentAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      node.turretAngle = currentAngle + diff * Math.min(1, realDt * 6.5);

      if (node.units < 6) continue;

      node.fireCooldown = (node.fireCooldown ?? 1.8) - dt;
      if (node.fireCooldown <= 0 && Math.abs(diff) < 0.42) {
        const isMortar = node.kind === 'mortar';
        const isPlayerBoost = !this.isDemo && node.owner === 'player';
        const artLvl = isPlayerBoost ? this.playerUpgrades.artillery : 0;
        const fortressTurretCd =
          isPlayerBoost && this.playerDoctrine === 'fortress' ? 0.88 : 1;
        const fortressTurretDmg =
          isPlayerBoost && this.playerDoctrine === 'fortress' ? 1.12 : 1;
        const baseCd = (isMortar ? 4.4 : 3.8) - (node.level - 1) * 0.38;
        node.fireCooldown = (baseCd / (1 + artLvl * 0.05)) * fortressTurretCd;
        node.recoil = 1;
        node.muzzleFlash = 1;

        const muzzleDist = node.radius * (isMortar ? 0.65 : 0.82);
        const turretOriginY = node.y - 8;
        const startX = node.x + Math.cos(node.turretAngle) * muzzleDist;
        const startY = turretOriginY + Math.sin(node.turretAngle) * muzzleDist;

        const scatterX = (Math.random() - 0.5) * (isMortar ? 18 : 14);
        const scatterY = (Math.random() - 0.5) * (isMortar ? 18 : 14);
        const tx = targetX + scatterX;
        const ty = targetY + scatterY;
        const dist = Math.hypot(tx - startX, ty - startY);
        const duration = Math.max(0.75, Math.min(1.65, dist / (isMortar ? 245 : 285)));
        const arcHeight = Math.max(isMortar ? 92 : 62, Math.min(185, dist * (isMortar ? 0.48 : 0.36)));
        const damage =
          ((isMortar ? 3.8 : 2.5) + (node.level - 1) * 1.15) *
          (1 + artLvl * 0.06) *
          fortressTurretDmg;
        const splashRadius = (isMortar ? 62 : 44) + (node.level - 1) * 8;

        this.shells.push({
          id: this.nextShellId++,
          owner: node.owner,
          startX,
          startY,
          targetX: tx,
          targetY: ty,
          targetNodeId,
          progress: 0,
          duration,
          arcHeight,
          damage,
          splashRadius,
          alive: true,
          trail: [{ x: startX, y: startY }],
        });

        // Muzzle blast fire + gunsmoke puff
        this.spawnBurst(startX, startY, 7, '#fde047', 68);
        this.spawnBurst(startX, startY, 5, '#cbd5e1', 42);
        this.spawnShockwave(startX, startY, 22, '#fb923c', 2);

        if (!this.isDemo) {
          audio.playArtilleryFire();
        }
      }
    }
  }

  private updateArtilleryShells(dt: number) {
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      if (!sh.alive) {
        this.shells.splice(i, 1);
        continue;
      }

      sh.progress += dt / sh.duration;
      const p = Math.min(1, sh.progress);
      const lx = sh.startX + (sh.targetX - sh.startX) * p;
      const ly = sh.startY + (sh.targetY - sh.startY) * p;
      const z = 4 * sh.arcHeight * p * (1 - p);
      const vx = lx;
      const vy = ly - z;

      sh.trail.push({ x: vx, y: vy });
      if (sh.trail.length > 16) {
        sh.trail.shift();
      }

      if (Math.random() < 0.45) {
        this.spawnBurst(vx, vy, 1, Math.random() < 0.5 ? '#fb923c' : '#cbd5e1', 18);
      }

      if (sh.progress >= 1) {
        sh.alive = false;
        this.detonateArtilleryShell(sh);
        this.shells.splice(i, 1);
      }
    }
  }

  private detonateArtilleryShell(sh: ArtilleryShell) {
    // 1. Blast crater scorch mark
    this.scorches.push({
      x: sh.targetX,
      y: sh.targetY,
      radius: sh.splashRadius * 0.52,
      life: 0,
      maxLife: 7.5,
    });
    if (this.scorches.length > 26) {
      this.scorches.shift();
    }

    // 2. Fiery war-game explosion FX (double shockwave + golden-red fireball + smoke)
    this.spawnShockwave(sh.targetX, sh.targetY, sh.splashRadius * 1.15, '#f97316', 3.2);
    this.spawnShockwave(sh.targetX, sh.targetY, sh.splashRadius * 0.68, '#fef08a', 2.4);
    this.spawnBurst(sh.targetX, sh.targetY, 13, '#fb923c', 118);
    this.spawnBurst(sh.targetX, sh.targetY, 8, '#fef08a', 85);
    this.spawnBurst(sh.targetX, sh.targetY, 6, '#475569', 55);

    if (!this.isDemo) {
      this.shakeIntensity = Math.min(8.5, this.shakeIntensity + 2.8);
      audio.playBombExplosion(sh.splashRadius >= 62);
    }

    // 3. Splash kill hostile marching dots in blast zone (forest canopy shields squads!)
    const splashSq = sh.splashRadius * sh.splashRadius;
    for (const u of this.units) {
      if (!u.alive || u.owner === sh.owner) continue;
      const dx = u.x - sh.targetX;
      const dy = u.y - sh.targetY;
      if (dx * dx + dy * dy <= splashSq) {
        if (this.getTerrainZoneAt(u.x, u.y) === 'forest') {
          u.hp -= sh.damage * 0.42;
          if (u.hp <= 0.12) {
            u.alive = false;
            this.spawnBurst(u.x, u.y, 3, this.getFactionVisual(u.owner).bright, 64);
          }
        } else {
          u.alive = false;
          this.spawnBurst(u.x, u.y, 3, this.getFactionVisual(u.owner).bright, 64);
        }
      }
    }

    // 4. Bombard hostile enemy bases in blast radius (softens down to minimum 1 unit)
    for (const node of this.nodes) {
      if (node.owner === 'neutral' || node.owner === sh.owner) continue;
      const dx = node.x - sh.targetX;
      const dy = node.y - sh.targetY;
      const hitRad = sh.splashRadius + node.radius * 0.6;
      if (dx * dx + dy * dy <= hitRad * hitRad) {
        const armorUpgrade =
          !this.isDemo && node.owner === 'player'
            ? 1 + this.playerUpgrades.armor * 0.07
            : 1;
        const frenzyShield = this.isPointInFrenzyZone(node.x, node.y, node.owner) ? 1.45 : 1;
        const highlandDef = this.getTerrainZoneAt(node.x, node.y) === 'highland' ? 1.18 : 1;
        const defense = NODE_STATS[node.kind].defenseMult * armorUpgrade * frenzyShield * highlandDef;
        const dealt = Math.max(1, sh.damage / defense);
        const before = Math.floor(node.units);
        node.units = Math.max(1, node.units - dealt);
        const lost = Math.max(1, before - Math.floor(node.units));
        node.hitFlash = 0.85;
        node.pulseScale = 0.88;
        this.spawnCallout(
          node.x,
          node.y - node.radius - 10,
          `-${lost}`,
          '#fdba74'
        );
      }
    }
  }

  // ==================== RENDERING ====================
  private render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Background cartographic war table / sunlit ocean
    this.drawBackground(ctx);

    // Apply world transform + camera shake
    const shakeX = this.shakeIntensity > 0.1 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const shakeY = this.shakeIntensity > 0.1 ? (Math.random() - 0.5) * this.shakeIntensity : 0;

    // Gentle camera drift on title demo
    const demoDriftX = this.isDemo ? Math.sin(this.ambientTime * 0.22) * 14 : 0;
    const demoDriftY = this.isDemo ? Math.cos(this.ambientTime * 0.17) * 9 : 0;

    ctx.translate(this.offsetX + shakeX + demoDriftX, this.offsetY + shakeY + demoDriftY);
    ctx.scale(this.scale, this.scale);

    // 1.5 Terrain layer (World country landmasses, rivers, bridges)
    if (this.terrain) {
      this.drawTerrain(ctx);
    }

    // 1.7 Artillery blast craters / scorch marks & weather ground effects
    this.drawScorches(ctx);
    this.drawWeatherGroundEffects(ctx);

    // 2. Territory influence halos
    this.drawTerritoryAuras(ctx);

    // 3. Tactical network lanes
    this.drawLanes(ctx);

    // 3.5 Tactical firing range rings & radar/EMP zones
    this.drawRadarAndEmpZones(ctx);
    this.drawArtilleryRangeRings(ctx);

    // 4. AI attack telegraphs & Auto-Rally supply lines
    this.drawTelegraphs(ctx);
    if (!this.isDemo) {
      this.drawSupplyRoutes(ctx);
    }

    // 5. Player drag & chain trajectory preview + Marquee Box-Select
    if (!this.isDemo && (this.isDragging || this.selectedIds.size > 0)) {
      this.drawSelectionAndDrag(ctx);
    }
    if (!this.isDemo && this.isBoxSelecting && this.boxSelectActive) {
      this.drawBoxSelect(ctx);
    }

    // 6. Shockwaves & Battlefield Supply Crates
    this.drawShockwaves(ctx);
    this.drawSupplyCrates(ctx);

    // 7. Flying squad units (Circle / Triangle / Diamond / Crescent)
    this.drawUnits(ctx);

    // 8. Nodes (12 distinct building classes)
    this.drawNodes(ctx);

    // 8.5 High-arcing parabolic artillery shells, laser beams & Air Force wing
    this.drawArtilleryShells(ctx);
    this.drawLaserBeams(ctx);
    this.drawAirForce(ctx);

    // 9. Particles & callouts
    this.drawParticles(ctx);
    this.drawCallouts(ctx);

    // 9.5 Dynamic Weather Precipitation Layer (persists across all nodes)
    this.drawWeatherPrecipitation(ctx);

    // 10. Armed tactical weapon targeting zone & affected-node preview
    if (!this.isDemo && !this.paused && this.activeWeapon) {
      const def = WEAPON_DEFS.find((w) => w.id === this.activeWeapon);
      if (def) {
        const tx = this.pointerWorldX;
        const ty = this.pointerWorldY;
        const pulse = 0.5 + 0.5 * Math.sin(this.ambientTime * 6.5);

        // Highlight nodes inside the target zone
        if (def.id === 'paratroop') {
          const dropNode =
            this.findNodeAt(tx, ty, 65) ??
            this.nodes
              .slice()
              .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
          if (dropNode) {
            const nr = this.getVisualRadius(dropNode) + 8 + pulse * 4;
            ctx.save();
            ctx.strokeStyle = def.accent;
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(dropNode.x, dropNode.y, nr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        } else if (def.id === 'frenzy') {
          for (const node of this.nodes) {
            if (node.owner !== 'player') continue;
            const d = Math.hypot(node.x - tx, node.y - ty);
            if (d <= def.radius + node.radius * 0.5) {
              const nr = this.getVisualRadius(node) + 8 + pulse * 3.5;
              ctx.save();
              ctx.strokeStyle = def.accent;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(node.x, node.y, nr, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (def.id !== 'minefield') {
          const hitRangeExtra = def.id === 'emp' ? def.radius : def.id === 'orbital' ? 74 : def.radius + 14;
          for (const node of this.nodes) {
            if (node.owner === 'player') continue;
            const d = Math.hypot(node.x - tx, node.y - ty);
            if (d <= hitRangeExtra + node.radius * 0.55) {
              const nr = this.getVisualRadius(node) + 8 + pulse * 3.5;
              ctx.save();
              ctx.strokeStyle = def.accent;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(node.x, node.y, nr, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        ctx.save();
        ctx.translate(tx, ty);
        ctx.strokeStyle = def.accent;
        ctx.fillStyle = def.accent;
        ctx.globalAlpha = 0.16 + pulse * 0.05;
        ctx.beginPath();
        ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
        ctx.fill();

        if (def.id === 'minefield') {
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          for (let i = 0; i < 3; i++) {
            const ang = (i * Math.PI * 2) / 3;
            const mx = Math.cos(ang) * 32;
            const my = Math.sin(ang) * 32;
            ctx.beginPath();
            ctx.arc(mx, my, 24, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([9, 6]);
        ctx.lineDashOffset = -this.ambientTime * 34;
        ctx.beginPath();
        ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(0, 0, def.radius * (0.45 + pulse * 0.12), 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(-5, 0);
        ctx.moveTo(5, 0);
        ctx.lineTo(16, 0);
        ctx.moveTo(0, -16);
        ctx.lineTo(0, -5);
        ctx.moveTo(0, 5);
        ctx.lineTo(0, 16);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#141920';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D) {
    const biome = this.activeBiome;
    const isOcean =
      this.terrain?.theme === 'ocean' ||
      this.terrain?.theme === 'sea' ||
      biome.motif === 'waves';
    const hasUrbanCanals =
      biome.motif === 'city' &&
      Boolean(this.terrain?.landmasses && this.terrain.landmasses.length > 0);
    const isSpace = biome.motif === 'space';
    const isPlanet = biome.motif === 'planet';
    const theme = this.mapTheme;
    const cacheKey = `${this.viewWidth}x${this.viewHeight}@${this.dpr}|${biome.id}|${theme}|${isOcean ? 1 : 0}|${hasUrbanCanals ? 1 : 0}|${this.bgLoaded ? 1 : 0}`;

    if (typeof document !== 'undefined') {
      if (!this.bgCacheCanvas) {
        this.bgCacheCanvas = document.createElement('canvas');
      }
      if (this.bgCacheKey !== cacheKey) {
        this.bgCacheCanvas.width = Math.max(1, Math.floor(this.viewWidth * this.dpr));
        this.bgCacheCanvas.height = Math.max(1, Math.floor(this.viewHeight * this.dpr));
        const bctx = this.bgCacheCanvas.getContext('2d');
        if (bctx) {
          bctx.save();
          bctx.scale(this.dpr, this.dpr);
          this.renderStaticBackgroundToContext(bctx, isOcean, hasUrbanCanals);
          bctx.restore();
          this.bgCacheKey = cacheKey;
        }
      }
      if (this.bgCacheKey === cacheKey) {
        ctx.drawImage(this.bgCacheCanvas, 0, 0, this.viewWidth, this.viewHeight);
      }
    } else {
      this.renderStaticBackgroundToContext(ctx, isOcean, hasUrbanCanals);
    }

    // Lightweight world-locked grid lines (fast batched path) + subtle animated waves for sea/ocean/canal maps
    ctx.save();
    ctx.strokeStyle =
      theme === 'night' || isSpace
        ? 'rgba(56, 189, 248, 0.11)'
        : theme === 'blueprint'
          ? 'rgba(186, 230, 253, 0.15)'
          : isPlanet
            ? 'rgba(253, 186, 116, 0.12)'
            : biome.inkTint;
    ctx.lineWidth = 1;
    const gridStep =
      theme === 'blueprint' ? 76 : isOcean ? 112 : biome.motif === 'city' ? 68 : 96;
    ctx.beginPath();
    for (let x = ((this.offsetX % gridStep) + gridStep) % gridStep; x < this.viewWidth; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.viewHeight);
    }
    for (let y = ((this.offsetY % gridStep) + gridStep) % gridStep; y < this.viewHeight; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.viewWidth, y);
    }
    ctx.stroke();

    if ((isOcean || hasUrbanCanals) && theme === 'paper') {
      ctx.strokeStyle = hasUrbanCanals
        ? 'rgba(219, 240, 250, 0.25)'
        : 'rgba(235, 248, 255, 0.34)';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      const drift = (this.ambientTime * 11) % 96;
      ctx.beginPath();
      for (let y = 26; y < this.viewHeight; y += 56) {
        for (let x = -96 + drift; x < this.viewWidth + 96; x += 96) {
          const wy = y + (Math.floor(x / 96) % 2) * 14;
          ctx.moveTo(x, wy);
          ctx.quadraticCurveTo(x + 7, wy - 2.8, x + 14, wy);
          ctx.quadraticCurveTo(x + 21, wy + 2.8, x + 28, wy);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderStaticBackgroundToContext(
    ctx: CanvasRenderingContext2D,
    isOcean: boolean,
    hasUrbanCanals = false
  ) {
    const biome = this.activeBiome;
    const theme = this.mapTheme;
    const cx = this.viewWidth * 0.5;
    const cy = this.viewHeight * 0.48;
    const maxR = Math.max(this.viewWidth, this.viewHeight) * 0.85;

    if (theme === 'night') {
      const grad = ctx.createRadialGradient(cx, cy, 30, cx, cy, maxR);
      grad.addColorStop(0, isOcean ? '#0c2238' : '#111a2c');
      grad.addColorStop(0.6, isOcean ? '#071728' : '#0a101d');
      grad.addColorStop(1, '#040812');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1.2;
      for (const frac of [0.18, 0.32, 0.46]) {
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(this.viewWidth, this.viewHeight) * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }

    if (theme === 'blueprint') {
      const grad = ctx.createRadialGradient(cx, cy, 30, cx, cy, maxR);
      grad.addColorStop(0, '#0f3661');
      grad.addColorStop(0.65, '#0b294c');
      grad.addColorStop(1, '#061a33');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(this.viewWidth, this.viewHeight) * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(this.viewWidth, this.viewHeight) * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    if (biome.motif === 'space') {
      const spaceGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, maxR);
      spaceGrad.addColorStop(0, biome.bgInner);
      spaceGrad.addColorStop(0.56, biome.bgMid);
      spaceGrad.addColorStop(1, biome.bgOuter);
      ctx.fillStyle = spaceGrad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      // Subtle cosmic nebula clouds
      const neb1 = ctx.createRadialGradient(
        this.viewWidth * 0.25,
        this.viewHeight * 0.28,
        10,
        this.viewWidth * 0.25,
        this.viewHeight * 0.28,
        this.viewWidth * 0.38
      );
      neb1.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      neb1.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      const neb2 = ctx.createRadialGradient(
        this.viewWidth * 0.78,
        this.viewHeight * 0.72,
        10,
        this.viewWidth * 0.78,
        this.viewHeight * 0.72,
        this.viewWidth * 0.35
      );
      neb2.addColorStop(0, 'rgba(139, 92, 246, 0.16)');
      neb2.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      // Crisp deterministic starfield
      for (let s = 0; s < 96; s++) {
        const sx = ((s * 7919 + 137) % 1009) / 1009 * this.viewWidth;
        const sy = ((s * 6271 + 419) % 997) / 997 * this.viewHeight;
        const sr = s % 9 === 0 ? 1.85 : s % 3 === 0 ? 1.25 : 0.85;
        ctx.fillStyle =
          s % 7 === 0
            ? 'rgba(125, 211, 252, 0.8)'
            : `rgba(241, 245, 249, ${(0.35 + (s % 5) * 0.12).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint orbital telemetry rings
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
      ctx.lineWidth = 1.2;
      for (const frac of [0.22, 0.38]) {
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(this.viewWidth, this.viewHeight) * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }

    if (biome.motif === 'planet') {
      const planetGrad = ctx.createRadialGradient(cx, cy * 0.85, 30, cx, cy, maxR);
      planetGrad.addColorStop(0, biome.bgInner);
      planetGrad.addColorStop(0.58, biome.bgMid);
      planetGrad.addColorStop(1, biome.bgOuter);
      ctx.fillStyle = planetGrad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      // Exoplanet atmospheric rim arc
      ctx.save();
      const rimR = Math.max(this.viewWidth, this.viewHeight) * 0.92;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.24)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, this.viewHeight + rimR * 0.66, rimR, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Crater contour rings
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.13)';
      ctx.lineWidth = 1.3;
      const craters = [
        { x: 0.22, y: 0.28, r: 0.11 },
        { x: 0.78, y: 0.32, r: 0.14 },
        { x: 0.48, y: 0.76, r: 0.12 },
      ];
      for (const cr of craters) {
        const rr = Math.min(this.viewWidth, this.viewHeight) * cr.r;
        ctx.beginPath();
        ctx.ellipse(this.viewWidth * cr.x, this.viewHeight * cr.y, rr * 1.25, rr * 0.85, 0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(this.viewWidth * cr.x, this.viewHeight * cr.y, rr * 0.72, rr * 0.48, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (isOcean || hasUrbanCanals) {
      const oceanGrad = ctx.createRadialGradient(
        this.viewWidth * 0.5,
        this.viewHeight * 0.45,
        40,
        this.viewWidth * 0.5,
        this.viewHeight * 0.5,
        maxR
      );
      if (hasUrbanCanals) {
        oceanGrad.addColorStop(0, '#6a9ab0');
        oceanGrad.addColorStop(0.6, '#4f7d94');
        oceanGrad.addColorStop(1, '#365b6e');
      } else {
        oceanGrad.addColorStop(0, biome.bgInner);
        oceanGrad.addColorStop(0.55, biome.bgMid);
        oceanGrad.addColorStop(1, biome.bgOuter);
      }
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      return;
    }

    // Classic Paper / Parchment / Urban Street Biome Background
    const baseGrad = ctx.createRadialGradient(
      this.viewWidth * 0.5,
      this.viewHeight * 0.46,
      30,
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      Math.max(this.viewWidth, this.viewHeight) * 0.84
    );
    baseGrad.addColorStop(0, biome.bgInner);
    baseGrad.addColorStop(0.58, biome.bgMid);
    baseGrad.addColorStop(1, biome.bgOuter);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    if (this.bgLoaded && this.bgImage) {
      const imgRatio = this.bgImage.width / this.bgImage.height;
      const viewRatio = this.viewWidth / this.viewHeight;
      let drawW = this.viewWidth;
      let drawH = this.viewHeight;
      let dx = 0;
      let dy = 0;
      if (viewRatio > imgRatio) {
        drawH = this.viewWidth / imgRatio;
        dy = (this.viewHeight - drawH) * 0.5;
      } else {
        drawW = this.viewHeight * imgRatio;
        dx = (this.viewWidth - drawW) * 0.5;
      }
      ctx.globalAlpha = biome.id === 'parchment' ? 0.5 : 0.24;
      ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    const r = Math.max(this.viewWidth, this.viewHeight) * 0.78;
    const wash = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    wash.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
    wash.addColorStop(0.66, 'rgba(255, 255, 255, 0.04)');
    wash.addColorStop(1, 'rgba(31, 36, 41, 0.16)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    ctx.save();
    ctx.strokeStyle = biome.inkTint;
    ctx.lineWidth = 1.25;

    if (biome.motif === 'city') {
      // Architectural urban block subdivisions & faint avenue lane dashes
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.14)';
      ctx.lineWidth = 1.3;
      const bxStep = 136;
      const byStep = 136;
      for (let bx = 24; bx < this.viewWidth; bx += bxStep) {
        for (let by = 24; by < this.viewHeight; by += byStep) {
          ctx.strokeRect(bx, by, bxStep - 32, byStep - 32);
        }
      }
    } else if (biome.motif === 'contours') {
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.ellipse(
          cx * 0.35,
          cy * 0.45,
          i * this.viewWidth * 0.12,
          i * this.viewHeight * 0.1,
          -0.25,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(
          cx * 1.68,
          cy * 1.55,
          i * this.viewWidth * 0.11,
          i * this.viewHeight * 0.09,
          0.22,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    } else if (biome.motif === 'dunes') {
      ctx.beginPath();
      for (let y = 44; y < this.viewHeight; y += 72) {
        ctx.moveTo(0, y);
        for (let x = 0; x <= this.viewWidth + 140; x += 140) {
          ctx.quadraticCurveTo(x + 35, y - 12, x + 70, y);
          ctx.quadraticCurveTo(x + 105, y + 12, x + 140, y);
        }
      }
      ctx.stroke();
    } else if (biome.motif !== 'grid') {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(this.viewWidth, this.viewHeight) * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(this.viewWidth, this.viewHeight) * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTerrain(ctx: CanvasRenderingContext2D) {
    const terrain = this.terrain;
    if (!terrain) return;

    if (this.terrainCacheCanvas) {
      const pad = 420;
      ctx.drawImage(
        this.terrainCacheCanvas,
        -pad,
        -pad,
        this.terrainCacheWorldW + pad * 2,
        this.terrainCacheWorldH + pad * 2
      );
    } else {
      this.renderStaticTerrainToContext(ctx);
    }

    // Lightweight animated shimmering water current dashes on top of cached river geometry
    if (terrain.rivers && terrain.rivers.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(235, 249, 255, 0.55)';
      ctx.setLineDash([10, 18]);
      ctx.lineDashOffset = -this.ambientTime * 28;
      for (const river of terrain.rivers) {
        if (river.points.length < 2) continue;
        ctx.lineWidth = Math.max(1.6, river.width * 0.09);
        ctx.beginPath();
        ctx.moveTo(river.points[0].x, river.points[0].y);
        for (let i = 1; i < river.points.length - 1; i++) {
          const xc = (river.points[i].x + river.points[i + 1].x) * 0.5;
          const yc = (river.points[i].y + river.points[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(river.points[i].x, river.points[i].y, xc, yc);
        }
        const last = river.points[river.points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderStaticTerrainToContext(ctx: CanvasRenderingContext2D) {
    const terrain = this.terrain;
    if (!terrain) return;

    // 1. Landmasses & Orbital/Urban Platforms styled per Biome
    const isSpaceTheme = terrain.theme === 'space' || this.activeBiome.id === 'space';
    const isPlanetTheme = terrain.theme === 'planet' || this.activeBiome.id === 'planet';
    const isUrbanTheme = terrain.theme === 'urban' || this.activeBiome.id === 'urban';

    if (terrain.landmasses && terrain.landmasses.length > 0) {
      for (const land of terrain.landmasses) {
        if (land.points.length < 3) continue;

        const traceLand = () => {
          ctx.beginPath();
          ctx.moveTo(land.points[0].x, land.points[0].y);
          for (let i = 1; i < land.points.length; i++) {
            ctx.lineTo(land.points[i].x, land.points[i].y);
          }
          ctx.closePath();
        };

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        traceLand();
        ctx.strokeStyle = isSpaceTheme
          ? 'rgba(56, 189, 248, 0.28)'
          : isPlanetTheme
            ? 'rgba(249, 115, 22, 0.28)'
            : isUrbanTheme
              ? 'rgba(203, 213, 225, 0.46)'
              : 'rgba(186, 232, 245, 0.42)';
        ctx.lineWidth = 18;
        ctx.stroke();

        ctx.save();
        ctx.translate(0, 15);
        traceLand();
        ctx.fillStyle = isSpaceTheme || isPlanetTheme ? 'rgba(2, 6, 16, 0.52)' : 'rgba(15, 36, 54, 0.28)';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(0, 10);
        traceLand();
        ctx.fillStyle = isSpaceTheme
          ? '#162038'
          : isPlanetTheme
            ? '#2b1624'
            : isUrbanTheme
              ? '#94a3b8'
              : '#b9ae95';
        ctx.fill();
        ctx.strokeStyle = isSpaceTheme ? '#0f172a' : '#1f2429';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();

        if (!isSpaceTheme) {
          ctx.save();
          ctx.strokeStyle = isPlanetTheme ? 'rgba(251, 146, 60, 0.28)' : 'rgba(31, 36, 41, 0.45)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (let i = 0; i < land.points.length; i++) {
            const p1 = land.points[i];
            const p2 = land.points[(i + 1) % land.points.length];
            const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            const steps = Math.max(2, Math.floor(segLen / 11));
            for (let s = 0; s < steps; s++) {
              const t = s / steps;
              const px = p1.x + (p2.x - p1.x) * t;
              const py = p1.y + (p2.y - p1.y) * t;
              ctx.moveTo(px, py);
              ctx.lineTo(px, py + 9.5);
            }
          }
          ctx.stroke();
          ctx.restore();
        }

        traceLand();
        ctx.fillStyle = land.fill ?? this.activeBiome.landFill;
        ctx.fill();

        // Urban street grid overlay inside urban city-district platforms
        if (isUrbanTheme) {
          ctx.save();
          traceLand();
          ctx.clip();
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.15)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (let gx = 40; gx < 1200; gx += 72) {
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, 680);
          }
          for (let gy = 40; gy < 680; gy += 72) {
            ctx.moveTo(0, gy);
            ctx.lineTo(1200, gy);
          }
          ctx.stroke();
          ctx.restore();
        }

        traceLand();
        ctx.strokeStyle = isSpaceTheme ? '#38bdf8' : isPlanetTheme ? '#f97316' : '#1f2429';
        ctx.lineWidth = isSpaceTheme || isPlanetTheme ? 2.2 : 2.5;
        ctx.stroke();

        ctx.save();
        traceLand();
        ctx.clip();
        ctx.strokeStyle = isSpaceTheme
          ? 'rgba(125, 211, 252, 0.22)'
          : isPlanetTheme
            ? 'rgba(253, 186, 116, 0.2)'
            : isUrbanTheme
              ? 'rgba(100, 116, 139, 0.25)'
              : 'rgba(130, 142, 108, 0.26)';
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }
    }

    // 1.5 Strategic Terrain Zones (Highland plateaus, Forest canopies, Marsh bogs)
    if (terrain.zones && terrain.zones.length > 0) {
      for (const z of terrain.zones) {
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.rotate(z.angle);

        if (z.kind === 'highland') {
          const hGrad = ctx.createRadialGradient(0, -z.ry * 0.2, 8, 0, 0, Math.max(z.rx, z.ry));
          hGrad.addColorStop(0, 'rgba(218, 193, 145, 0.56)');
          hGrad.addColorStop(0.72, 'rgba(196, 165, 110, 0.40)');
          hGrad.addColorStop(1, 'rgba(196, 165, 110, 0)');
          ctx.fillStyle = hGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, z.rx, z.ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Concentric cartographic elevation contours
          for (const scale of [0.88, 0.62, 0.36]) {
            ctx.strokeStyle = 'rgba(130, 88, 36, 0.42)';
            ctx.lineWidth = scale === 0.88 ? 1.8 : 1.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, z.rx * scale, z.ry * scale, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Hachure ridge slope ticks along outer rim
          ctx.strokeStyle = 'rgba(110, 74, 30, 0.35)';
          ctx.lineWidth = 1.1;
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
            const c = Math.cos(a);
            const s = Math.sin(a);
            ctx.beginPath();
            ctx.moveTo(c * z.rx * 0.84, s * z.ry * 0.84);
            ctx.lineTo(c * z.rx * 0.96, s * z.ry * 0.96);
            ctx.stroke();
          }
        } else if (z.kind === 'forest') {
          ctx.fillStyle = 'rgba(110, 160, 99, 0.26)';
          ctx.beginPath();
          ctx.ellipse(0, 0, z.rx, z.ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(54, 102, 48, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([6, 5]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Deterministic hand-sketched woodland canopy clusters
          const trees = 11;
          for (let ti = 0; ti < trees; ti++) {
            const ang = ti * 2.39996 + z.x * 0.03;
            const rad = Math.sqrt((ti + 0.6) / trees) * 0.72;
            const tx = Math.cos(ang) * z.rx * rad;
            const ty = Math.sin(ang) * z.ry * rad;
            const tr = 9 + ((ti * 5) % 6);
            ctx.fillStyle = 'rgba(20, 42, 22, 0.18)';
            ctx.beginPath();
            ctx.arc(tx + 2, ty + 3, tr, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = ti % 2 === 0 ? '#5c9452' : '#4a8044';
            ctx.strokeStyle = '#1e3a1f';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(tx, ty, tr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = 'rgba(187, 247, 208, 0.36)';
            ctx.beginPath();
            ctx.arc(tx - tr * 0.28, ty - tr * 0.28, tr * 0.34, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Marsh / Bog zone
          ctx.fillStyle = 'rgba(114, 138, 122, 0.28)';
          ctx.beginPath();
          ctx.ellipse(0, 0, z.rx, z.ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(65, 92, 82, 0.42)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([4, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Shallow murky puddles & reed tufts
          for (let pi = 0; pi < 5; pi++) {
            const px = Math.cos(pi * 1.45 + z.y) * z.rx * 0.46;
            const py = Math.sin(pi * 1.45 + z.x) * z.ry * 0.44;
            ctx.fillStyle = 'rgba(68, 114, 126, 0.34)';
            ctx.beginPath();
            ctx.ellipse(px, py, 16 + (pi % 3) * 5, 8 + (pi % 2) * 3, 0.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#2d4a36';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(px - 8, py - 2);
            ctx.lineTo(px - 10, py - 9);
            ctx.moveTo(px - 5, py - 2);
            ctx.lineTo(px - 4, py - 10);
            ctx.stroke();
          }
        }

        ctx.restore();
      }
    }

    // 2. Hand-Inked Rivers / Urban Canals / Exoplanet Magma Rifts
    if (terrain.rivers && terrain.rivers.length > 0) {
      for (const river of terrain.rivers) {
        if (river.points.length < 2) continue;

        const traceRiver = () => {
          ctx.beginPath();
          ctx.moveTo(river.points[0].x, river.points[0].y);
          for (let i = 1; i < river.points.length - 1; i++) {
            const xc = (river.points[i].x + river.points[i + 1].x) * 0.5;
            const yc = (river.points[i].y + river.points[i + 1].y) * 0.5;
            ctx.quadraticCurveTo(river.points[i].x, river.points[i].y, xc, yc);
          }
          const last = river.points[river.points.length - 1];
          ctx.lineTo(last.x, last.y);
        };

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        traceRiver();
        ctx.strokeStyle = isPlanetTheme
          ? 'rgba(249, 115, 22, 0.3)'
          : isSpaceTheme
            ? 'rgba(56, 189, 248, 0.25)'
            : 'rgba(166, 150, 114, 0.28)';
        ctx.lineWidth = river.width + 15;
        ctx.stroke();

        traceRiver();
        ctx.strokeStyle = isPlanetTheme ? '#1a0a10' : isSpaceTheme ? '#020617' : '#1f2933';
        ctx.lineWidth = river.width + 5;
        ctx.stroke();

        traceRiver();
        ctx.strokeStyle = isPlanetTheme
          ? '#c2410c'
          : isSpaceTheme
            ? '#0284c7'
            : isUrbanTheme
              ? '#4f7d94'
              : '#5c9eb8';
        ctx.lineWidth = river.width;
        ctx.stroke();

        traceRiver();
        ctx.strokeStyle = isPlanetTheme
          ? '#fb923c'
          : isSpaceTheme
            ? '#7dd3fc'
            : isUrbanTheme
              ? '#75a8c0'
              : '#89c4dc';
        ctx.lineWidth = river.width * 0.64;
        ctx.stroke();

        ctx.restore();
      }
    }

    // 3. Biome-Matched Bridges (Timber, Urban Asphalt Overpass, Space Plasma Deck, Exoplanet Thermal Span)
    if (terrain.bridges && terrain.bridges.length > 0) {
      for (const br of terrain.bridges) {
        const dx = br.x2 - br.x1;
        const dy = br.y2 - br.y1;
        const len = Math.hypot(dx, dy);
        if (len < 4) continue;
        const ang = Math.atan2(dy, dx);
        const w = br.width ?? 28;

        ctx.save();
        ctx.translate(br.x1, br.y1);
        ctx.rotate(ang);

        ctx.fillStyle = isSpaceTheme || isPlanetTheme ? 'rgba(2, 6, 18, 0.5)' : 'rgba(18, 34, 48, 0.34)';
        ctx.beginPath();
        ctx.roundRect(-2, -w * 0.5 + 4, len + 4, w, 3);
        ctx.fill();

        const deckGrad = ctx.createLinearGradient(0, -w * 0.5, 0, w * 0.5);
        if (isSpaceTheme) {
          deckGrad.addColorStop(0, '#334155');
          deckGrad.addColorStop(0.5, '#1e293b');
          deckGrad.addColorStop(1, '#0f172a');
        } else if (isPlanetTheme) {
          deckGrad.addColorStop(0, '#573645');
          deckGrad.addColorStop(0.5, '#3b232e');
          deckGrad.addColorStop(1, '#26141d');
        } else if (isUrbanTheme) {
          deckGrad.addColorStop(0, '#64748b');
          deckGrad.addColorStop(0.5, '#475569');
          deckGrad.addColorStop(1, '#334155');
        } else {
          deckGrad.addColorStop(0, '#e3b36d');
          deckGrad.addColorStop(0.5, '#d1984d');
          deckGrad.addColorStop(1, '#b57b34');
        }
        ctx.fillStyle = deckGrad;
        ctx.strokeStyle = isSpaceTheme ? '#38bdf8' : isPlanetTheme ? '#f97316' : '#1f2429';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.roundRect(0, -w * 0.5, len, w, 2);
        ctx.fill();
        ctx.stroke();

        if (isUrbanTheme) {
          // Crisp dashed road lane divider
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([8, 7]);
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(len - 6, 0);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (isSpaceTheme || isPlanetTheme) {
          ctx.strokeStyle = isSpaceTheme ? 'rgba(125, 211, 252, 0.5)' : 'rgba(253, 186, 116, 0.45)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (let px = 10; px < len - 6; px += 14) {
            ctx.moveTo(px - 3, -w * 0.32);
            ctx.lineTo(px + 3, 0);
            ctx.lineTo(px - 3, w * 0.32);
          }
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(31, 36, 41, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let px = 8; px < len - 6; px += 9) {
            ctx.moveTo(px, -w * 0.44);
            ctx.lineTo(px, w * 0.44);
          }
          ctx.stroke();
        }

        ctx.fillStyle = isSpaceTheme
          ? '#0284c7'
          : isPlanetTheme
            ? '#ea580c'
            : isUrbanTheme
              ? '#cbd5e1'
              : '#c4863c';
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.1;
        ctx.fillRect(0, -w * 0.5 - 1.5, len, 3.2);
        ctx.strokeRect(0, -w * 0.5 - 1.5, len, 3.2);
        ctx.fillRect(0, w * 0.5 - 1.7, len, 3.2);
        ctx.strokeRect(0, w * 0.5 - 1.7, len, 3.2);

        ctx.fillStyle = isSpaceTheme ? '#38bdf8' : isPlanetTheme ? '#fb923c' : '#e7e1d0';
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-5, -w * 0.56, 8, w * 1.12);
        ctx.strokeRect(-5, -w * 0.56, 8, w * 1.12);
        ctx.fillRect(len - 3, -w * 0.56, 8, w * 1.12);
        ctx.strokeRect(len - 3, -w * 0.56, 8, w * 1.12);

        ctx.restore();
      }
    }
  }

  private drawTerritoryAuras(ctx: CanvasRenderingContext2D) {
    if (this.batterySaver) {
      ctx.save();
      for (const node of this.nodes) {
        if (node.owner === 'neutral') continue;
        const vis = this.getFactionVisual(node.owner);
        const nr = this.getVisualRadius(node);
        const haloR = nr * (2.35 + node.level * 0.22);
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = vis.glow;
        ctx.beginPath();
        ctx.arc(node.x, node.y, haloR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    for (const node of this.nodes) {
      if (node.owner === 'neutral') continue;
      const vis = this.getFactionVisual(node.owner);
      const nr = this.getVisualRadius(node);
      const haloR = nr * (2.6 + node.level * 0.28);
      ctx.save();
      ctx.globalAlpha = 0.55;
      const grad = ctx.createRadialGradient(node.x, node.y, nr * 0.4, node.x, node.y, haloR);
      grad.addColorStop(0, vis.glow);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(node.x, node.y, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawLanes(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const [aId, bId] of this.lanes) {
      const a = this.nodeById.get(aId);
      const b = this.nodeById.get(bId);
      if (!a || !b) continue;

      const isDarkGround = this.mapTheme !== 'paper' || Boolean(this.activeBiome.isDark);
      if (a.owner !== 'neutral' && a.owner === b.owner) {
        const vis = this.getFactionVisual(a.owner);
        ctx.strokeStyle = !isDarkGround ? vis.color : vis.bright;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.42;
        ctx.setLineDash([7, 6]);
      } else {
        // Architectural hand-sketched dashed footpaths (- - -)
        ctx.strokeStyle = !isDarkGround ? '#1f2429' : 'rgba(186, 230, 253, 0.46)';
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = !isDarkGround ? 0.22 : 0.34;
        ctx.setLineDash([6, 8]);
      }

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTelegraphs(ctx: CanvasRenderingContext2D) {
    for (const node of this.nodes) {
      if (!node.telegraph) continue;
      const tgt = this.nodeById.get(node.telegraph.targetId);
      if (!tgt) continue;
      const progress = 1 - node.telegraph.remaining / node.telegraph.duration;
      const angle = Math.atan2(tgt.y - node.y, tgt.x - node.x);
      const vis = this.getFactionVisual(node.owner);
      const nr = this.getVisualRadius(node);

      ctx.save();
      ctx.strokeStyle = vis.color;
      ctx.lineWidth = 2.8;
      ctx.globalAlpha = 0.55 + progress * 0.45;
      ctx.beginPath();
      ctx.arc(node.x, node.y, nr + 9 + progress * 4, angle - 0.55, angle + 0.55);
      ctx.stroke();

      // Inked dotted sightline
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.moveTo(node.x + Math.cos(angle) * (nr + 10), node.y + Math.sin(angle) * (nr + 10));
      ctx.lineTo(node.x + Math.cos(angle) * (nr + 54), node.y + Math.sin(angle) * (nr + 54));
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawSupplyRoutes(ctx: CanvasRenderingContext2D) {
    const playerVis = this.getFactionVisual('player');
    for (const src of this.nodes) {
      if (src.owner !== 'player' || !src.rallyTargetId) continue;
      const tgt = this.nodeById.get(src.rallyTargetId);
      if (!tgt || tgt.id === src.id) continue;

      const sr = this.getVisualRadius(src);
      const tr = this.getVisualRadius(tgt);
      const dx = tgt.x - src.x;
      const dy = tgt.y - src.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= sr + tr + 6) continue;

      const ang = Math.atan2(dy, dx);
      const sx = src.x + Math.cos(ang) * (sr + 5);
      const sy = src.y + Math.sin(ang) * (sr + 5);
      const ex = tgt.x - Math.cos(ang) * (tr + 8);
      const ey = tgt.y - Math.sin(ang) * (tr + 8);
      const isSelected = this.selectedIds.has(src.id);

      ctx.save();
      ctx.strokeStyle = tgt.owner === 'player' ? playerVis.dark : '#0284c7';
      ctx.globalAlpha = isSelected ? 0.85 : 0.52;
      ctx.lineWidth = isSelected ? 2.6 : 1.9;
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -this.ambientTime * 34;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Animated traveling chevron along the supply line
      const flowT = (this.ambientTime * 0.65) % 1;
      const cx = sx + (ex - sx) * flowT;
      const cy = sy + (ey - sy) * flowT;
      ctx.setLineDash([]);
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = tgt.owner === 'player' ? playerVis.color : '#0284c7';
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4.5);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawBoxSelect(ctx: CanvasRenderingContext2D) {
    const x = Math.min(this.boxStartX, this.pointerWorldX);
    const y = Math.min(this.boxStartY, this.pointerWorldY);
    const w = Math.abs(this.pointerWorldX - this.boxStartX);
    const h = Math.abs(this.pointerWorldY - this.boxStartY);
    const vis = this.getFactionVisual('player');

    ctx.save();
    ctx.fillStyle = vis.glow;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x, y, w, h);

    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = vis.dark;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  private drawSelectionAndDrag(ctx: CanvasRenderingContext2D) {
    const hoveredTarget =
      this.hoveredNodeId !== null
        ? this.nodeById.get(this.hoveredNodeId) ?? null
        : null;

    const endX = hoveredTarget ? hoveredTarget.x : this.pointerWorldX;
    const endY = hoveredTarget ? hoveredTarget.y : this.pointerWorldY;
    const ratio = this.getEffectiveRatio();
    let totalPreviewSend = 0;
    let totalPreviewPower = 0;
    const morale = this.getMoraleMultipliers();
    const formPower = this.playerFormation === 'arrow' ? 1.1 : this.playerFormation === 'squad' ? 1.08 : 1.0;
    const odPower = this.playerOverdriveSec > 0 ? 1.14 : 1;

    for (const id of this.selectedIds) {
      const src = this.nodeById.get(id);
      if (!src || src.owner !== 'player') continue;
      const sr = this.getVisualRadius(src);

      const playerVis = this.getFactionVisual('player');

      // Active crisp team selection ring
      ctx.save();
      ctx.strokeStyle = this.mapTheme === 'paper' ? playerVis.dark : playerVis.bright;
      ctx.lineWidth = 2.4 * Math.min(1.4, this.mobileVisualBoost);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(src.x, src.y, sr + 8, this.ambientTime * 1.4, this.ambientTime * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (this.isDragging && this.dragDidSweepOrLeave) {
        if (hoveredTarget && hoveredTarget.id === src.id) continue;

        const available = Math.floor(src.units);
        if (available >= 2) {
          const send =
            ratio >= 0.99 ? Math.max(1, available - 1) : Math.max(1, Math.min(available - 1, Math.floor(available * ratio)));
          totalPreviewSend += send;
          totalPreviewPower += send * NODE_STATS[src.kind].powerMult * morale.power * formPower * odPower;
        }

        const dx = endX - src.x;
        const dy = endY - src.y;
        const dist = Math.hypot(dx, dy);
        if (dist > sr + 6) {
          const bridgeWp = this.airMode
            ? null
            : this.resolveBridgeWaypoint(src.x, src.y, endX, endY);
          const startAng = bridgeWp
            ? Math.atan2(bridgeWp.y - src.y, bridgeWp.x - src.x)
            : Math.atan2(dy, dx);
          const endAng = bridgeWp
            ? Math.atan2(endY - bridgeWp.y, endX - bridgeWp.x)
            : startAng;
          const tr = hoveredTarget ? this.getVisualRadius(hoveredTarget) : 0;
          const sx = src.x + Math.cos(startAng) * (sr + 6);
          const sy = src.y + Math.sin(startAng) * (sr + 6);
          const tx = hoveredTarget ? endX - Math.cos(endAng) * (tr + 8) : endX;
          const ty = hoveredTarget ? endY - Math.sin(endAng) * (tr + 8) : endY;

          const isReinforce = hoveredTarget && hoveredTarget.owner === 'player';
          const lineColor = this.airMode
            ? '#0284c7'
            : isReinforce
              ? this.mapTheme === 'paper'
                ? playerVis.dark
                : playerVis.bright
              : hoveredTarget
                ? '#ef4444'
                : this.mapTheme === 'paper'
                  ? '#1f2429'
                  : '#e2e8f0';

          ctx.save();
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 2.6 * Math.min(1.45, this.mobileVisualBoost);
          ctx.setLineDash(this.airMode ? [10, 6] : [7, 5]);
          ctx.lineDashOffset = -this.ambientTime * (this.airMode ? 56 : 42);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          if (bridgeWp) {
            ctx.lineTo(bridgeWp.x, bridgeWp.y);
          }
          ctx.lineTo(tx, ty);
          ctx.stroke();

          if (bridgeWp) {
            ctx.setLineDash([]);
            ctx.fillStyle = '#0284c7';
            ctx.beginPath();
            ctx.arc(bridgeWp.x, bridgeWp.y, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }

          // Arrowhead & live formation cue along the drag lane
          ctx.setLineDash([]);
          ctx.fillStyle = lineColor;
          ctx.translate(tx, ty);
          ctx.rotate(endAng);
          const ah = Math.min(1.35, this.mobileVisualBoost);
          ctx.beginPath();
          ctx.moveTo(5 * ah, 0);
          ctx.lineTo(-8 * ah, -6 * ah);
          ctx.lineTo(-6 * ah, 0);
          ctx.lineTo(-8 * ah, 6 * ah);
          ctx.closePath();
          ctx.fill();

          // Subtle marching formation pattern glyph along the arrow shaft
          const legStartX = bridgeWp ? bridgeWp.x : sx;
          const legStartY = bridgeWp ? bridgeWp.y : sy;
          const span = Math.hypot(tx - legStartX, ty - legStartY);
          if (span > 54) {
            ctx.translate(-span * 0.42, 0);
            ctx.fillStyle = lineColor;
            ctx.globalAlpha = 0.72;
            const dot = 2.1 * ah;
            if (this.playerFormation === 'arrow') {
              const pts = [
                [6 * ah, 0],
                [0, -5 * ah],
                [0, 5 * ah],
                [-6 * ah, -10 * ah],
                [-6 * ah, 10 * ah],
              ];
              for (const [gx, gy] of pts) {
                ctx.beginPath();
                ctx.arc(gx, gy, dot, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (this.playerFormation === 'line') {
              for (const gx of [7 * ah, 0, -7 * ah, -14 * ah]) {
                ctx.beginPath();
                ctx.arc(gx, 0, dot, 0, Math.PI * 2);
                ctx.fill();
              }
            } else {
              for (const gx of [4 * ah, -4 * ah]) {
                for (const gy of [-5.5 * ah, 0, 5.5 * ah]) {
                  ctx.beginPath();
                  ctx.arc(gx, gy, dot * 0.9, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }
          }
          ctx.restore();
        }
      }
    }

    // Target snap highlight + live combat capture forecast / unit dispatch badge
    if (this.isDragging && this.dragDidSweepOrLeave && totalPreviewSend > 0) {
      const tr = hoveredTarget ? this.getVisualRadius(hoveredTarget) : 0;
      let labelTxt = `${totalPreviewSend}`;
      let strokeTint = '#f6f5ef';
      let textTint = '#f6f5ef';

      if (hoveredTarget) {
        const isFriendly = hoveredTarget.owner === 'player';
        if (isFriendly) {
          labelTxt = `+${totalPreviewSend}`;
          strokeTint = '#38bdf8';
          textTint = '#bae6fd';
        } else {
          const frenzyShield = this.isPointInFrenzyZone(hoveredTarget.x, hoveredTarget.y, hoveredTarget.owner) ? 1.45 : 1;
          const highlandDef = this.getTerrainZoneAt(hoveredTarget.x, hoveredTarget.y) === 'highland' ? 1.18 : 1;
          const effectiveDef = Math.ceil(
            hoveredTarget.units * NODE_STATS[hoveredTarget.kind].defenseMult * frenzyShield * highlandDef
          );
          const atk = Math.round(totalPreviewPower);
          const canCapture = atk >= effectiveDef + 1;
          labelTxt = `${atk} ⚔ ${effectiveDef}`;
          strokeTint = canCapture ? '#22c55e' : '#ef4444';
          textTint = canCapture ? '#bbf7d0' : '#fecaca';
        }

        const ringColor = isFriendly ? this.getFactionVisual('player').dark : '#dc2626';
        ctx.save();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2.8 * Math.min(1.4, this.mobileVisualBoost);
        ctx.beginPath();
        ctx.arc(hoveredTarget.x, hoveredTarget.y, tr + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const badgeScale = !this.isDemo
        ? this.isCompactViewport()
          ? Math.max(this.mobileVisualBoost, Math.min(1.85, 0.76 / Math.max(0.24, this.scale)))
          : Math.max(1, Math.min(1.45, this.mobileVisualBoost * 0.92))
        : 1;
      const labelX = endX;
      const labelY = hoveredTarget ? hoveredTarget.y - tr - 18 * badgeScale : endY - 22 * badgeScale;
      ctx.save();
      ctx.font = `700 ${Math.round(13 * badgeScale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const metrics = ctx.measureText(labelTxt);
      const bw = metrics.width + 14 * badgeScale;
      const bh = 21 * badgeScale;
      ctx.fillStyle = '#141920';
      ctx.strokeStyle = strokeTint;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(labelX - bw * 0.5, labelY - bh * 0.5, bw, bh, 4 * badgeScale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = textTint;
      ctx.fillText(labelTxt, labelX, labelY + 0.5);
      ctx.restore();
    }
  }

  private drawSupplyCrates(ctx: CanvasRenderingContext2D) {
    if (this.crates.length === 0) return;
    for (const c of this.crates) {
      const dropFrac = Math.min(1, c.life / 0.7);
      const altitude = (1 - dropFrac) * 44;
      const bob = Math.sin(this.ambientTime * 4.2 + c.bobPhase) * 2.5;
      const drawY = c.y - altitude + bob;
      const pulse = 0.5 + 0.5 * Math.sin(this.ambientTime * 5 + c.bobPhase);

      const accent =
        c.kind === 'energy'
          ? '#06b6d4'
          : c.kind === 'reinforce'
            ? '#2563eb'
            : c.kind === 'morale'
              ? '#eab308'
              : '#ea580c';
      const glyph =
        c.kind === 'energy' ? '⚡' : c.kind === 'reinforce' ? '+' : c.kind === 'morale' ? '★' : '»';

      ctx.save();
      // Pulsing beacon ring on terrain
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.28 + pulse * 0.25;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 17 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      // Ground drop shadow
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 4, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Parachute canopy while descending
      if (altitude > 2) {
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(c.x - 10, drawY - 14);
        ctx.lineTo(c.x, drawY - 2);
        ctx.moveTo(c.x + 10, drawY - 14);
        ctx.lineTo(c.x, drawY - 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(c.x, drawY - 14, 10, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Armored supply crate box
      ctx.globalAlpha = 1;
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#141920';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(c.x - 10, drawY - 10, 20, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(c.x - 7.5, drawY - 7.5, 15, 15);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, c.x, drawY + 0.5);
      ctx.restore();
    }
  }

  private drawUnits(ctx: CanvasRenderingContext2D) {
    const unitScale = !this.isDemo
      ? this.isCompactViewport()
        ? Math.max(this.mobileVisualBoost, Math.min(1.85, 0.72 / Math.max(0.24, this.scale)))
        : Math.min(1.36, this.mobileVisualBoost)
      : this.mobileVisualBoost;

    // 0. Subtle tactical corner-brackets grouping cohesive 'squad' (tổ đội) fire-teams
    const squadGroups = new Map<
      number,
      { sumX: number; sumY: number; count: number; angle: number; owner: FactionId }
    >();
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.alive || u.formation !== 'squad' || !u.squadId) continue;
      const g = squadGroups.get(u.squadId);
      if (g) {
        g.sumX += u.x;
        g.sumY += u.y;
        g.count += 1;
      } else {
        squadGroups.set(u.squadId, {
          sumX: u.x,
          sumY: u.y,
          count: 1,
          angle: u.angle,
          owner: u.owner,
        });
      }
    }
    if (squadGroups.size > 0) {
      for (const g of squadGroups.values()) {
        if (g.count < 3) continue;
        const cx = g.sumX / g.count;
        const cy = g.sumY / g.count;
        const vis = this.getFactionVisual(g.owner);
        const hw = 18 * unitScale;
        const hh = 19 * unitScale;
        const tick = 5.5 * unitScale;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(g.angle);
        ctx.strokeStyle = vis.dark;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        // Front-left, front-right, rear-left, rear-right tactical platoon brackets
        ctx.moveTo(hw - tick, -hh);
        ctx.lineTo(hw, -hh);
        ctx.lineTo(hw, -hh + tick);
        ctx.moveTo(hw - tick, hh);
        ctx.lineTo(hw, hh);
        ctx.lineTo(hw, hh - tick);
        ctx.moveTo(-hw + tick, -hh);
        ctx.lineTo(-hw, -hh);
        ctx.lineTo(-hw, -hh + tick);
        ctx.moveTo(-hw + tick, hh);
        ctx.lineTo(-hw, hh);
        ctx.lineTo(-hw, hh - tick);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.alive) continue;
      const vis = this.getFactionVisual(u.owner);
      const leaderMult = u.isSquadLeader ? 1.14 : 1;
      const dotR = (u.speed > BASE_UNIT_SPEED * 1.2 ? 8.6 : 8.0) * unitScale * leaderMult;

      // Hand-inked water ripple wake when wading across rivers or sea straits
      if (this.terrain && this.isPointInWater(u.x, u.y)) {
        const ripple = ((this.ambientTime * 2.6 + u.id * 0.27) % 1);
        ctx.save();
        ctx.strokeStyle = '#1f2429';
        ctx.globalAlpha = (1 - ripple) * 0.45;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(u.x, u.y, dotR + 2 + ripple * 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft colored marker wake trail on sketchbook paper
      const tailX = u.x - Math.cos(u.angle) * (dotR * 2.0);
      const tailY = u.y - Math.sin(u.angle) * (dotR * 2.0);
      ctx.save();
      ctx.strokeStyle = vis.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = dotR * 1.02;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(u.x, u.y);
      ctx.stroke();
      ctx.restore();

      const shape = u.shape ?? 'circle';
      ctx.save();
      ctx.translate(u.x, u.y);

      if (u.buffed) {
        ctx.save();
        ctx.strokeStyle = '#f59e0b';
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, dotR + 3.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (shape === 'circle') {
        // Drop shadow
        ctx.fillStyle = 'rgba(31, 36, 41, 0.26)';
        ctx.beginPath();
        ctx.arc(1, 2.5, dotR + 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Circle infantry token
        ctx.fillStyle = vis.color;
        ctx.beginPath();
        ctx.arc(0, 0, dotR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = vis.bright;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, dotR - 1.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(0, 0, dotR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(-dotR * 0.3, -dotR * 0.32, dotR * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'triangle') {
        // Swift Triangle Raider pointed along travel heading
        ctx.rotate(u.angle);
        const traceTriangle = (ox: number, oy: number, s: number) => {
          ctx.beginPath();
          ctx.moveTo(dotR * 1.32 * s + ox, oy);
          ctx.lineTo(-dotR * 0.96 * s + ox, -dotR * 1.02 * s + oy);
          ctx.lineTo(-dotR * 0.56 * s + ox, oy);
          ctx.lineTo(-dotR * 0.96 * s + ox, dotR * 1.02 * s + oy);
          ctx.closePath();
        };

        ctx.fillStyle = 'rgba(31, 36, 41, 0.28)';
        traceTriangle(1, 2.2, 1.03);
        ctx.fill();

        ctx.fillStyle = vis.color;
        traceTriangle(0, 0, 1);
        ctx.fill();

        ctx.strokeStyle = vis.bright;
        ctx.lineWidth = 1.3;
        traceTriangle(0, 0, 0.74);
        ctx.stroke();

        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.85;
        ctx.lineJoin = 'round';
        traceTriangle(0, 0, 1);
        ctx.stroke();
      } else if (shape === 'diamond') {
        // Heavy Armored Diamond Vanguard
        ctx.rotate(u.angle);
        const traceDiamond = (ox: number, oy: number, s: number) => {
          ctx.beginPath();
          ctx.moveTo(dotR * 1.28 * s + ox, oy);
          ctx.lineTo(ox, -dotR * 0.94 * s + oy);
          ctx.lineTo(-dotR * 1.28 * s + ox, oy);
          ctx.lineTo(ox, dotR * 0.94 * s + oy);
          ctx.closePath();
        };

        ctx.fillStyle = 'rgba(31, 36, 41, 0.28)';
        traceDiamond(1, 2.2, 1.03);
        ctx.fill();

        ctx.fillStyle = vis.color;
        traceDiamond(0, 0, 1);
        ctx.fill();

        ctx.fillStyle = vis.bright;
        traceDiamond(0, 0, 0.48);
        ctx.fill();

        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.85;
        ctx.lineJoin = 'round';
        traceDiamond(0, 0, 1);
        ctx.stroke();
      } else {
        // Crescent / Semicircle (Hình bán nguyệt) Moon Blade
        ctx.rotate(u.angle);
        const cr = dotR * 1.15;
        const traceCrescent = (ox: number, oy: number, s: number) => {
          const R = cr * s;
          ctx.beginPath();
          ctx.arc(ox, oy, R, -Math.PI * 0.58, Math.PI * 0.58, false);
          ctx.quadraticCurveTo(ox - R * 0.12, oy, ox + Math.cos(-Math.PI * 0.58) * R, oy + Math.sin(-Math.PI * 0.58) * R);
          ctx.closePath();
        };

        ctx.fillStyle = 'rgba(31, 36, 41, 0.28)';
        traceCrescent(1, 2.2, 1.04);
        ctx.fill();

        ctx.fillStyle = vis.color;
        traceCrescent(0, 0, 1);
        ctx.fill();

        ctx.strokeStyle = vis.bright;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, cr * 0.78, -Math.PI * 0.45, Math.PI * 0.45, false);
        ctx.stroke();

        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.85;
        ctx.lineJoin = 'round';
        traceCrescent(0, 0, 1);
        ctx.stroke();
      }

      // Gold command chevron pip on spearhead / squad leaders
      if (u.isSquadLeader) {
        if (shape === 'circle') ctx.rotate(u.angle);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(dotR + 3.2, 0);
        ctx.lineTo(dotR + 0.2, -3.4);
        ctx.moveTo(dotR + 3.2, 0);
        ctx.lineTo(dotR + 0.2, 3.4);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawNodes(ctx: CanvasRenderingContext2D) {
    const boost = this.mobileVisualBoost * this.getNodeSizeScale();
    const minReadableTextBoost = !this.isDemo
      ? this.isCompactViewport()
        ? Math.min(3.1, 1.08 / Math.max(0.24, this.scale))
        : Math.min(2.3, 1.18 / Math.max(0.28, this.scale))
      : 1;
    const textBoost = Math.max(boost, minReadableTextBoost);
    const starBoost = Math.min(1.6, textBoost);

    // Precompute incoming hostile & allied troop waves per node for live tactical threat indicators
    const incomingEnemy = new Map<number, number>();
    const incomingAlly = new Map<number, number>();
    if (!this.isDemo && this.units.length > 0) {
      for (let i = 0; i < this.units.length; i++) {
        const u = this.units[i];
        if (!u.alive) continue;
        const tgt = this.nodeById.get(u.targetId);
        if (!tgt) continue;
        if (u.owner === tgt.owner) {
          incomingAlly.set(tgt.id, (incomingAlly.get(tgt.id) ?? 0) + 1);
        } else {
          incomingEnemy.set(tgt.id, (incomingEnemy.get(tgt.id) ?? 0) + 1);
        }
      }
    }

    for (const node of this.nodes) {
      const vis = this.getFactionVisual(node.owner);
      const r = node.radius * node.pulseScale * boost;
      const isNeutral = node.owner === 'neutral';

      ctx.save();
      ctx.translate(node.x, node.y);

      // 1. Offset architectural ink shadow + faction aura halo beneath circular base pad
      ctx.fillStyle = 'rgba(20, 25, 32, 0.25)';
      ctx.beginPath();
      ctx.ellipse(2 * boost, 6 * boost, r + 3 * boost, r * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!isNeutral) {
        ctx.fillStyle = vis.glow;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6.5 * boost, 0, Math.PI * 2);
        ctx.fill();

        const tactBalance = !this.isDemo ? this.getFactionTacticalBalance(node.owner) : null;
        if (tactBalance?.isLastStand) {
          const pulse = 0.65 + 0.35 * Math.sin(this.ambientTime * 6.5);
          ctx.save();
          ctx.strokeStyle = node.owner === 'player' ? `rgba(217, 119, 6, ${pulse})` : vis.color;
          ctx.lineWidth = 2.6 * Math.min(1.35, boost);
          ctx.setLineDash([4, 3]);
          ctx.lineDashOffset = -this.ambientTime * 22;
          ctx.beginPath();
          ctx.arc(0, 0, r + 9.2 * boost, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if ((node.fortifySec ?? 0) >= 6) {
          ctx.save();
          ctx.strokeStyle = 'rgba(20, 25, 32, 0.32)';
          ctx.lineWidth = 1.8 * Math.min(1.25, boost);
          ctx.beginPath();
          ctx.arc(0, 0, r + 5.2 * boost, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (this.isPointInFrenzyZone(node.x, node.y, node.owner)) {
          ctx.save();
          ctx.strokeStyle = node.owner === 'player' ? '#f59e0b' : vis.color;
          ctx.lineWidth = 2.6 * Math.min(1.4, boost);
          ctx.setLineDash([6, 4]);
          ctx.lineDashOffset = -this.ambientTime * 28;
          ctx.beginPath();
          ctx.arc(0, 0, r + 8.5 * boost, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. High-contrast faction-tinted foundation pad (flat GPU-friendly fill in Battery Saver)
      if (this.batterySaver) {
        ctx.fillStyle = isNeutral ? '#dfe6ee' : vis.bright;
      } else if (isNeutral) {
        const neutGrad = ctx.createRadialGradient(0, -r * 0.2, 2, 0, 0, r + 1.5 * boost);
        neutGrad.addColorStop(0, '#eef2f6');
        neutGrad.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = neutGrad;
      } else {
        const padGrad = ctx.createRadialGradient(0, -r * 0.15, 2, 0, 0, r + 1.5 * boost);
        padGrad.addColorStop(0, '#ffffff');
        padGrad.addColorStop(0.55, vis.bright);
        padGrad.addColorStop(1, vis.color);
        ctx.fillStyle = padGrad;
      }
      ctx.beginPath();
      ctx.arc(0, 0, r + 1.5 * boost, 0, Math.PI * 2);
      ctx.fill();

      // Bold solid faction perimeter band + crisp dark ink outline
      ctx.strokeStyle = node.hitFlash > 0.15 ? '#ffffff' : isNeutral ? '#64748b' : vis.color;
      ctx.lineWidth = (node.kind === 'citadel' ? 4.8 : 4.1) * Math.min(1.4, boost);
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.8 * boost, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#141920';
      ctx.lineWidth = 2.2 * Math.min(1.4, boost);
      ctx.beginPath();
      ctx.arc(0, 0, r + 1.8 * boost, 0, Math.PI * 2);
      ctx.stroke();

      if (!isNeutral) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.lineWidth = 1.4 * Math.min(1.3, boost);
        ctx.beginPath();
        ctx.arc(0, 0, r - 3.6 * boost, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Production capacity progress arc around inner pad
      const cap = !isNeutral ? this.getNodeCap(node) : 0;
      if (!isNeutral) {
        const fillFrac = Math.min(1, node.units / cap);
        ctx.strokeStyle = fillFrac >= 0.98 && node.owner === 'player' ? '#d97706' : vis.dark;
        ctx.lineWidth = 2.6 * Math.min(1.35, boost);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r - 5.8 * boost, -Math.PI * 0.5, -Math.PI * 0.5 + fillFrac * Math.PI * 2);
        ctx.stroke();
      }

      // 3. Architectural Pen-and-Ink House Structure / Crest
      this.drawHouseStructure(ctx, node, r, vis);

      // Hit flash overlay across pad
      if (node.hitFlash > 0.05) {
        ctx.fillStyle = `rgba(255, 255, 255, ${node.hitFlash * 0.45})`;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Bold High-contrast Charcoal Ink Unit Count Plaque anchored cleanly at the foot of each house
      const countText = String(Math.floor(node.units));
      const fontSize = Math.round((node.kind === 'citadel' ? 14.5 : 14) * textBoost * 10) / 10;
      ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
      const textW = ctx.measureText(countText).width;
      const plaqueW = Math.max(32 * textBoost, textW + 14 * textBoost);
      const plaqueH = 19.5 * textBoost;
      const plaqueY = r * 0.77;

      ctx.fillStyle = isNeutral ? '#334155' : '#141920';
      ctx.strokeStyle = isNeutral ? '#e2e8f0' : vis.color;
      ctx.lineWidth = 2.4 * Math.min(1.4, textBoost);
      ctx.beginPath();
      ctx.roundRect(-plaqueW * 0.5, plaqueY - plaqueH * 0.5, plaqueW, plaqueH, 5.5 * textBoost);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(countText, 0, plaqueY + 0.5);

      // 5. Level gold stars under plaque (Lv 2 / Lv 3)
      if (node.level > 1) {
        const starGap = 10 * starBoost;
        const startX = -((node.level - 1) * starGap) * 0.5;
        const starY = plaqueY + plaqueH * 0.5 + 6.5 * starBoost;
        for (let l = 0; l < node.level; l++) {
          this.drawMiniStar(ctx, startX + l * starGap, starY, 3.9 * starBoost, '#f59e0b');
        }
      }

      // 6. Upgrade-ready amber-ink chevron hovering above the roof peak
      if (
        !this.isDemo &&
        node.owner === 'player' &&
        node.level < 3 &&
        node.units >= this.getNodeUpgradeCost(node) + 1
      ) {
        const bob = Math.sin(this.ambientTime * 5.2) * 2 * boost;
        const tipY = -r - 14 * boost + bob;
        const cw = 5.5 * starBoost;
        const ch = 5 * starBoost;
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 4.4 * Math.min(1.4, starBoost);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-cw, tipY + ch);
        ctx.lineTo(0, tipY);
        ctx.lineTo(cw, tipY + ch);
        ctx.stroke();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2 * Math.min(1.4, starBoost);
        ctx.beginPath();
        ctx.moveTo(-cw, tipY + ch);
        ctx.lineTo(0, tipY);
        ctx.lineTo(cw, tipY + ch);
        ctx.stroke();
      }

      // 7. Live Incoming Wave / Full-Capacity Tactical Callout Chip
      if (!this.isDemo) {
        const enemyIn = incomingEnemy.get(node.id) ?? 0;
        const allyIn = incomingAlly.get(node.id) ?? 0;
        const showThreat = enemyIn >= 5 && (node.owner === 'player' || allyIn > 0);
        const showReinforce = !showThreat && allyIn >= 5 && node.owner === 'player';

        if (showThreat || showReinforce) {
          const badgeTxt = showThreat ? `-${enemyIn}` : `+${allyIn}`;
          const badgeScale = Math.min(1.24, Math.max(0.86, textBoost * 0.78));
          ctx.font = `800 ${Math.round(11 * badgeScale)}px "JetBrains Mono", monospace`;
          const tw = ctx.measureText(badgeTxt).width;
          const bw = tw + 8 * badgeScale;
          const bh = 15 * badgeScale;
          const bx = r * 0.76;
          const by = -r * 0.76;

          ctx.fillStyle = showThreat ? '#dc2626' : '#0284c7';
          ctx.strokeStyle = '#141920';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(bx - bw * 0.5, by - bh * 0.5, bw, bh, 4 * badgeScale);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeTxt, bx, by + 0.5);
        } else if (node.owner === 'player' && cap > 0 && node.units >= cap * 0.98) {
          const badgeScale = Math.min(1.2, Math.max(0.84, textBoost * 0.76));
          const bx = r * 0.76;
          const by = -r * 0.76;
          ctx.font = `800 ${Math.round(9.5 * badgeScale)}px "JetBrains Mono", monospace`;
          const bw = 27 * badgeScale;
          const bh = 14 * badgeScale;
          ctx.fillStyle = '#fef3c7';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(bx - bw * 0.5, by - bh * 0.5, bw, bh, 3.5 * badgeScale);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#92400e';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('MAX', bx, by + 0.5);
        }
      }

      // 8. Numbered Base Keycap Badge (top-left of every house for quick PC keyboard targeting)
      if (!this.isDemo && this.showNodeNumbers) {
        const numLabel = String(node.id);
        const isBufferMatch =
          this.numberInputBuffer.length > 0 && numLabel.startsWith(this.numberInputBuffer);
        const isNodeSelected = this.selectedIds.has(node.id);
        const numScale = Math.min(1.42, Math.max(0.86, textBoost * 0.82));
        ctx.font = `800 ${Math.round(10.5 * numScale)}px "JetBrains Mono", monospace`;
        const tw = ctx.measureText(numLabel).width;
        const bw = Math.max(17 * numScale, tw + 8.5 * numScale);
        const bh = 15.5 * numScale;
        const bx = -r * 0.72;
        const by = -r * 0.72;

        ctx.fillStyle = isBufferMatch
          ? '#fde047'
          : isNodeSelected
            ? '#2563eb'
            : '#f8f7f0';
        ctx.strokeStyle = isBufferMatch
          ? '#b45309'
          : isNodeSelected
            ? '#141920'
            : isNeutral
              ? '#475569'
              : vis.dark;
        ctx.lineWidth = isBufferMatch || isNodeSelected ? 2 : 1.55;
        ctx.beginPath();
        ctx.roundRect(bx - bw * 0.5, by - bh * 0.5, bw, bh, 4 * numScale);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isNodeSelected && !isBufferMatch ? '#ffffff' : '#141920';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(numLabel, bx, by + 0.5);
      }

      ctx.restore();
    }
  }

  private drawHouseStructure(
    ctx: CanvasRenderingContext2D,
    node: GameNode,
    r: number,
    vis: { color: string; bright: string; dark: string }
  ) {
    const isNeutral = node.owner === 'neutral';
    const ivory = isNeutral ? '#e2e8f0' : '#ffffff';
    const silver = isNeutral ? '#cbd5e1' : '#e2e8f0';
    const primary = isNeutral ? '#64748b' : vis.color;
    const secondary = isNeutral ? '#334155' : vis.dark;
    const brightAccent = isNeutral ? '#cbd5e1' : vis.bright;
    const gold = isNeutral ? '#94a3b8' : '#f59e0b';
    const goldBright = isNeutral ? '#e2e8f0' : '#fef08a';
    const ink = '#141920';
    const goldTrim = !isNeutral && node.level >= 2;
    const d = Math.max(0.98, r / 26);
    const lw = Math.min(1.42, d);

    // Each active faction sports a distinct Football Club Crest, while Neutrals retain base archetype icons
    const crestIdx =
      node.owner === 'neutral'
        ? NODE_KIND_TO_LOGO_INDEX[node.kind]
        : resolveFactionClubLogoIndex(node.owner, this.playerClubLogoIndex, this.matchSeed);

    const makeTeamGrad = (span: number) => {
      const g = ctx.createLinearGradient(-span, -span, span, span);
      g.addColorStop(0, brightAccent);
      g.addColorStop(0.24, primary);
      g.addColorStop(1, secondary);
      return g;
    };

    const makeGoldGrad = (span: number) => {
      if (isNeutral) return '#cbd5e1';
      const g = ctx.createLinearGradient(-span, -span, span, span);
      g.addColorStop(0, goldBright);
      g.addColorStop(0.5, gold);
      g.addColorStop(1, '#b45309');
      return g;
    };

    const makeCrestRim = (span: number) => {
      if (isNeutral) return '#e2e8f0';
      if (goldTrim) return makeGoldGrad(span);
      return '#ffffff';
    };

    const drawGlossOverlay = (span: number) => {
      const gloss = ctx.createLinearGradient(-span, -span, span * 0.4, span * 0.4);
      gloss.addColorStop(0, 'rgba(255,255,255,0.34)');
      gloss.addColorStop(0.55, 'rgba(255,255,255,0.05)');
      gloss.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.moveTo(-span, -span);
      ctx.lineTo(span * 0.25, -span);
      ctx.lineTo(-span * 0.45, span);
      ctx.lineTo(-span, span);
      ctx.closePath();
      ctx.fill();
    };

    const drawShieldShape = (w: number, h: number) => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, -h * 0.48);
      ctx.quadraticCurveTo(0, -h * 0.58, w * 0.5, -h * 0.48);
      ctx.lineTo(w * 0.48, h * 0.06);
      ctx.quadraticCurveTo(w * 0.42, h * 0.42, 0, h * 0.58);
      ctx.quadraticCurveTo(-w * 0.42, h * 0.42, -w * 0.48, h * 0.06);
      ctx.closePath();
    };

    const drawBallIcon = (cx: number, cy: number, br: number) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.beginPath();
      ctx.arc(cx, cy, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
        const px = cx + Math.cos(a) * br * 0.46;
        const py = cy + Math.sin(a) * br * 0.46;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.95 * lw;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * br * 0.42, cy + Math.sin(a) * br * 0.42);
        ctx.lineTo(cx + Math.cos(a) * br * 0.96, cy + Math.sin(a) * br * 0.96);
        ctx.stroke();
      }
    };

    const drawCrown = (cx: number, cy: number, cw: number, ch: number) => {
      ctx.fillStyle = makeGoldGrad(cw * 0.6);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - cw * 0.5, cy);
      ctx.lineTo(cx - cw * 0.56, cy - ch * 0.85);
      ctx.lineTo(cx - cw * 0.22, cy - ch * 0.42);
      ctx.lineTo(cx, cy - ch);
      ctx.lineTo(cx + cw * 0.22, cy - ch * 0.42);
      ctx.lineTo(cx + cw * 0.56, cy - ch * 0.85);
      ctx.lineTo(cx + cw * 0.5, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    const drawLaurelSprigs = (span: number) => {
      if (isNeutral || node.level < 2) return;
      ctx.save();
      ctx.strokeStyle = goldBright;
      ctx.lineWidth = 2.2 * lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 1 * d, span, Math.PI * 0.68, Math.PI * 1.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 1 * d, span, -Math.PI * 0.22, Math.PI * 0.32);
      ctx.stroke();
      ctx.restore();
    };

    ctx.save();
    ctx.translate(0, -6.5 * d);
    drawLaurelSprigs(r * 0.74);

    if (crestIdx === 0) {
      // 0: Striped Royal Heater Shield + Banner + Crown Star
      const sw = r * 1.18;
      const sh = r * 1.28;
      drawShieldShape(sw, sh);
      ctx.fillStyle = makeTeamGrad(sw * 0.6);
      ctx.fill();

      ctx.save();
      drawShieldShape(sw, sh);
      ctx.clip();
      ctx.fillStyle = ivory;
      ctx.fillRect(-sw * 0.13, -sh * 0.6, sw * 0.26, sh * 1.3);
      ctx.fillStyle = secondary;
      ctx.fillRect(sw * 0.13, -sh * 0.6, sw * 0.4, sh * 1.3);
      ctx.fillStyle = ink;
      ctx.fillRect(-sw * 0.5, -3.2 * d, sw, 6.4 * d);
      ctx.fillStyle = gold;
      ctx.fillRect(-sw * 0.5, -3.2 * d, sw, 1.3 * d);
      ctx.fillRect(-sw * 0.5, 2.0 * d, sw, 1.3 * d);
      drawGlossOverlay(sw * 0.6);
      ctx.restore();

      drawShieldShape(sw, sh);
      ctx.strokeStyle = makeCrestRim(sw * 0.6);
      ctx.lineWidth = 2.8 * lw;
      ctx.stroke();
      drawShieldShape(sw, sh);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4 * lw;
      ctx.stroke();

      drawBallIcon(0, 0.2 * d, 5.5 * d);
      this.drawMiniStar(ctx, 0, -sh * 0.58, 4.7 * d, goldBright);
    } else if (crestIdx === 1) {
      // 1: Imperial Crowned Medallion (Team Color Field + Crisp White Sash)
      const cr = r * 0.66;
      drawCrown(0, -cr * 0.88, r * 0.78, r * 0.4);

      ctx.fillStyle = makeTeamGrad(cr);
      ctx.strokeStyle = makeCrestRim(cr);
      ctx.lineWidth = 3.1 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, cr - 2.4 * d, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 6.5 * d;
      ctx.beginPath();
      ctx.moveTo(-cr, cr);
      ctx.lineTo(cr, -cr);
      ctx.stroke();
      drawGlossOverlay(cr);
      ctx.restore();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.stroke();

      drawBallIcon(0, 0, cr * 0.44);
    } else if (crestIdx === 2) {
      // 2: Bavaria Bold Diamond Medallion
      const cr = r * 0.65;
      ctx.fillStyle = makeTeamGrad(cr);
      ctx.strokeStyle = makeCrestRim(cr);
      ctx.lineWidth = 2.9 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.stroke();

      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(0, 0, cr * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // 4 Crisp High-Contrast Diamonds
      const dr = 5.0 * d;
      const drawDia = (cx: number, cy: number, fill: string) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(cx, cy - dr);
        ctx.lineTo(cx + dr, cy);
        ctx.lineTo(cx, cy + dr);
        ctx.lineTo(cx - dr, cy);
        ctx.closePath();
        ctx.fill();
      };
      drawDia(0, -dr, ivory);
      drawDia(-dr, 0, primary);
      drawDia(dr, 0, primary);
      drawDia(0, dr, ivory);

      ctx.strokeStyle = ivory;
      ctx.lineWidth = 1.8 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      this.drawMiniStar(ctx, 0, -cr * 0.87, 4.3 * d, goldBright);
    } else if (crestIdx === 3) {
      // 3: Turin Oval Striped Crest + Twin Gold Stars
      const rx = r * 0.53;
      const ry = r * 0.7;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = makeTeamGrad(ry);
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = ivory;
      ctx.fillRect(-rx * 0.58, -ry, rx * 0.3, ry * 2);
      ctx.fillStyle = secondary;
      ctx.fillRect(-rx * 0.15, -ry, rx * 0.3, ry * 2);
      ctx.fillStyle = ivory;
      ctx.fillRect(rx * 0.28, -ry, rx * 0.3, ry * 2);
      drawGlossOverlay(ry);
      ctx.restore();

      ctx.strokeStyle = makeCrestRim(ry);
      ctx.lineWidth = 2.9 * lw;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4 * lw;
      ctx.stroke();

      ctx.fillStyle = makeGoldGrad(rx);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2 * lw;
      ctx.fillRect(-rx * 0.92, -3.2 * d, rx * 1.84, 6.4 * d);
      ctx.strokeRect(-rx * 0.92, -3.2 * d, rx * 1.84, 6.4 * d);
      this.drawMiniStar(ctx, -5.2 * d, -ry * 0.9, 3.6 * d, goldBright);
      this.drawMiniStar(ctx, 5.2 * d, -ry * 0.9, 3.6 * d, goldBright);
    } else if (crestIdx === 4) {
      // 4: Gunner Royal Cannon Club Shield
      const sw = r * 1.18;
      const sh = r * 1.26;
      drawShieldShape(sw, sh);
      ctx.fillStyle = makeTeamGrad(sw * 0.6);
      ctx.fill();

      drawShieldShape(sw * 0.8, sh * 0.8);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 1.3 * lw;
      ctx.stroke();

      ctx.save();
      drawShieldShape(sw, sh);
      ctx.clip();
      drawGlossOverlay(sw * 0.6);
      ctx.restore();

      drawShieldShape(sw, sh);
      ctx.strokeStyle = makeCrestRim(sw * 0.6);
      ctx.lineWidth = 2.8 * lw;
      ctx.stroke();
      drawShieldShape(sw, sh);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4 * lw;
      ctx.stroke();

      if (node.kind !== 'artillery' && node.kind !== 'mortar') {
        ctx.save();
        ctx.rotate(-0.42);
        ctx.fillStyle = makeGoldGrad(10 * d);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.2 * lw;
        ctx.beginPath();
        ctx.roundRect(-8 * d, -3.2 * d, 18 * d, 6.4 * d, 2 * d);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawBallIcon(-3 * d, 2 * d, 4.7 * d);
      }
    } else if (crestIdx === 5) {
      // 5: Trident Devils Shield
      const sw = r * 1.18;
      const sh = r * 1.26;
      drawShieldShape(sw, sh);
      ctx.fillStyle = secondary;
      ctx.fill();

      ctx.save();
      drawShieldShape(sw, sh);
      ctx.clip();
      ctx.fillStyle = makeTeamGrad(sw * 0.6);
      ctx.beginPath();
      ctx.moveTo(-sw * 0.55, -sh * 0.25);
      ctx.lineTo(0, sh * 0.16);
      ctx.lineTo(sw * 0.55, -sh * 0.25);
      ctx.lineTo(sw * 0.55, sh * 0.12);
      ctx.lineTo(0, sh * 0.54);
      ctx.lineTo(-sw * 0.55, sh * 0.12);
      ctx.closePath();
      ctx.fill();
      drawGlossOverlay(sw * 0.6);
      ctx.restore();

      drawShieldShape(sw, sh);
      ctx.strokeStyle = makeCrestRim(sw * 0.6);
      ctx.lineWidth = 2.8 * lw;
      ctx.stroke();
      drawShieldShape(sw, sh);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4 * lw;
      ctx.stroke();

      ctx.strokeStyle = goldBright;
      ctx.lineWidth = 2.5 * lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 10.5 * d);
      ctx.lineTo(0, -11.5 * d);
      ctx.moveTo(-7.2 * d, -9 * d);
      ctx.lineTo(-5 * d, -2 * d);
      ctx.lineTo(5 * d, -2 * d);
      ctx.lineTo(7.2 * d, -9 * d);
      ctx.stroke();
    } else if (crestIdx === 6) {
      // 6: Cosmic Ring & Bright Crescent Crest
      const cr = r * 0.65;
      ctx.fillStyle = secondary;
      ctx.strokeStyle = makeCrestRim(cr);
      ctx.lineWidth = 2.8 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.stroke();

      ctx.strokeStyle = brightAccent;
      ctx.lineWidth = 2.8 * d;
      ctx.beginPath();
      ctx.arc(0, 0, cr * 0.77, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, 0, cr * 0.64, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ivory;
      ctx.beginPath();
      ctx.arc(-1.6 * d, 0.8 * d, 7.8 * d, -Math.PI * 0.65, Math.PI * 0.65, false);
      ctx.quadraticCurveTo(
        -2.6 * d,
        0.8 * d,
        Math.cos(-Math.PI * 0.65) * 7.8 * d - 1.6 * d,
        0.8 * d + Math.sin(-Math.PI * 0.65) * 7.8 * d
      );
      ctx.closePath();
      ctx.fill();
      this.drawMiniStar(ctx, 4.6 * d, -3.4 * d, 4.0 * d, goldBright);
    } else if (crestIdx === 7) {
      // 7: Catalan Quarter Shield
      const sw = r * 1.18;
      const sh = r * 1.26;
      drawShieldShape(sw, sh);
      ctx.fillStyle = makeTeamGrad(sw * 0.6);
      ctx.fill();

      ctx.save();
      drawShieldShape(sw, sh);
      ctx.clip();
      ctx.fillStyle = ivory;
      ctx.fillRect(-sw * 0.52, -sh * 0.55, sw * 0.52, sh * 0.48);
      ctx.fillStyle = secondary;
      ctx.fillRect(0, -sh * 0.55, sw * 0.52, sh * 0.48);
      ctx.fillStyle = primary;
      ctx.fillRect(-sw * 0.31, -sh * 0.52, 4.5 * d, sh * 0.44);
      ctx.fillRect(-sw * 0.5, -sh * 0.34, sw * 0.46, 4.5 * d);
      ctx.fillStyle = goldBright;
      ctx.fillRect(sw * 0.14, -sh * 0.5, 3.2 * d, sh * 0.4);
      ctx.fillRect(sw * 0.32, -sh * 0.5, 3.2 * d, sh * 0.4);
      ctx.fillStyle = ivory;
      ctx.fillRect(-sw * 0.35, -sh * 0.02, sw * 0.22, sh * 0.7);
      ctx.fillRect(sw * 0.13, -sh * 0.02, sw * 0.22, sh * 0.7);
      drawGlossOverlay(sw * 0.6);
      ctx.restore();

      drawShieldShape(sw, sh);
      ctx.strokeStyle = makeCrestRim(sw * 0.6);
      ctx.lineWidth = 2.8 * lw;
      ctx.stroke();
      drawShieldShape(sw, sh);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4 * lw;
      ctx.stroke();

      ctx.fillStyle = makeGoldGrad(sw * 0.5);
      ctx.fillRect(-sw * 0.46, -2.5 * d, sw * 0.92, 5.2 * d);
      drawBallIcon(0, 6.6 * d, 4.9 * d);
    } else if (crestIdx === 8) {
      // 8: Interlocked Star Ring
      const cr = r * 0.65;
      ctx.fillStyle = makeTeamGrad(cr);
      ctx.strokeStyle = makeCrestRim(cr);
      ctx.lineWidth = 2.9 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.stroke();

      ctx.strokeStyle = brightAccent;
      ctx.lineWidth = 1.9 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      const pulse = 0.86 + Math.sin(this.ambientTime * 5 + node.id) * 0.14;
      ctx.fillStyle = isNeutral ? '#e2e8f0' : `rgba(255, 255, 255, ${pulse})`;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.beginPath();
      ctx.moveTo(0, -cr * 0.7);
      ctx.lineTo(4.4 * d, -4.4 * d);
      ctx.lineTo(cr * 0.7, 0);
      ctx.lineTo(4.4 * d, 4.4 * d);
      ctx.lineTo(0, cr * 0.7);
      ctx.lineTo(-4.4 * d, 4.4 * d);
      ctx.lineTo(-cr * 0.7, 0);
      ctx.lineTo(-4.4 * d, -4.4 * d);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (crestIdx === 9) {
      // 9: Siege Sash Medallion (Rich Team Color Base + Contrasting Sash)
      const cr = r * 0.65;
      ctx.fillStyle = makeTeamGrad(cr);
      ctx.strokeStyle = makeCrestRim(cr);
      ctx.lineWidth = 2.9 * lw;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.stroke();

      drawShieldShape(r * 0.76, r * 0.84);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 1.5 * lw;
      ctx.stroke();

      ctx.strokeStyle = goldBright;
      ctx.lineWidth = 3.4 * lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-7 * d, 6 * d);
      ctx.lineTo(7 * d, -6 * d);
      ctx.stroke();

      if (node.kind !== 'mortar' && node.kind !== 'artillery') {
        drawBallIcon(0, 0, 4.6 * d);
      }
    } else if (crestIdx === 10) {
      // 10: Winged Golden Eagle Club Crest
      const sw = r * 1.0;
      const sh = r * 1.18;

      ctx.fillStyle = makeGoldGrad(r);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.beginPath();
      ctx.moveTo(-sw * 0.35, -3 * d);
      ctx.lineTo(-r * 0.94, -12 * d);
      ctx.lineTo(-r * 0.78, -2 * d);
      ctx.lineTo(-r * 0.9, 1 * d);
      ctx.lineTo(-r * 0.72, 6 * d);
      ctx.lineTo(-sw * 0.3, 6 * d);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(sw * 0.35, -3 * d);
      ctx.lineTo(r * 0.94, -12 * d);
      ctx.lineTo(r * 0.78, -2 * d);
      ctx.lineTo(r * 0.9, 1 * d);
      ctx.lineTo(r * 0.72, 6 * d);
      ctx.lineTo(sw * 0.3, 6 * d);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawShieldShape(sw, sh);
      ctx.fillStyle = makeTeamGrad(sw * 0.6);
      ctx.fill();
      ctx.save();
      drawShieldShape(sw, sh);
      ctx.clip();
      drawGlossOverlay(sw * 0.6);
      ctx.restore();
      drawShieldShape(sw, sh);
      ctx.strokeStyle = makeCrestRim(sw * 0.6);
      ctx.lineWidth = 2.7 * lw;
      ctx.stroke();
      drawShieldShape(sw, sh);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.stroke();

      if (node.kind !== 'radar') {
        this.drawMiniStar(ctx, 0, -2 * d, 5.2 * d, ivory);
        drawBallIcon(0, 6.5 * d, 4.2 * d);
      }
    } else {
      // 11: Hexagonal Armored Crown Fortress
      const br = r * 0.67;
      ctx.fillStyle = secondary;
      ctx.strokeStyle = makeCrestRim(br);
      ctx.lineWidth = 3.0 * lw;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI * 0.5;
        const px = Math.cos(a) * br;
        const py = Math.sin(a) * br;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3 * lw;
      ctx.stroke();

      drawShieldShape(br * 1.15, br * 1.2);
      ctx.fillStyle = makeTeamGrad(br);
      ctx.fill();
      ctx.strokeStyle = silver;
      ctx.lineWidth = 1.5 * lw;
      ctx.stroke();
      drawCrown(0, -1 * d, br * 0.82, br * 0.46);
      this.drawMiniStar(ctx, 0, 7 * d, 3.9 * d, '#ffffff');
    }

    // Live Tactical Weapon / Aura Role Overlay (ensures artillery, mortar, radar & laser remain readable regardless of chosen player crest)
    if (node.kind === 'artillery') {
      const turretY = -1 * d;
      const angle = node.turretAngle ?? -0.5;
      const recoilPx = (node.recoil ?? 0) * 6.5 * d;
      ctx.save();
      ctx.translate(0, turretY);
      ctx.rotate(angle);
      const barrelLen = r * 0.84 - recoilPx;
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4 * lw;
      ctx.beginPath();
      ctx.roundRect(-3 * d - recoilPx, -3.6 * d, barrelLen, 7.2 * d, 2 * d);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = gold;
      ctx.fillRect(barrelLen - 5.2 * d, -4.8 * d, 5.2 * d, 9.6 * d);
      ctx.strokeRect(barrelLen - 5.2 * d, -4.8 * d, 5.2 * d, 9.6 * d);

      if (node.muzzleFlash && node.muzzleFlash > 0.05) {
        const mf = node.muzzleFlash;
        ctx.save();
        ctx.translate(barrelLen + 4 * d, 0);
        const flashGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 18 * mf * d);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${mf})`);
        flashGrad.addColorStop(0.4, `rgba(253, 224, 71, ${mf * 0.95})`);
        flashGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 18 * mf * d, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else if (node.kind === 'mortar') {
      const angle = node.turretAngle ?? -0.7;
      const recoil = (node.recoil ?? 0) * 5 * d;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5 * lw;
      ctx.beginPath();
      ctx.roundRect(-2 * d - recoil, -5.4 * d, r * 0.64, 10.8 * d, 2.8 * d);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = gold;
      ctx.fillRect(r * 0.44 - recoil, -6.2 * d, 5.2 * d, 12.4 * d);
      ctx.strokeRect(r * 0.44 - recoil, -6.2 * d, 5.2 * d, 12.4 * d);
      ctx.restore();
    } else if (node.kind === 'radar') {
      const sweep = Math.sin(this.ambientTime * 2.6 + node.id) * 0.55;
      ctx.save();
      ctx.rotate(sweep);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0 * lw;
      ctx.beginPath();
      ctx.arc(0, 3 * d, 8 * d, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      ctx.fillStyle = goldBright;
      ctx.beginPath();
      ctx.arc(0, 3 * d, 2.8 * d, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (node.kind === 'laser') {
      ctx.save();
      ctx.fillStyle = '#06b6d4';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2 * lw;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(4.2 * d, -r * 0.42);
      ctx.lineTo(0, -r * 0.24);
      ctx.lineTo(-4.2 * d, -r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Crisp Football Club 3-letter monogram sash badge on owned bases
    if (!isNeutral && r >= 24) {
      const clubCode = CLUB_LOGO_DEFS[crestIdx]?.code ?? 'FC';
      ctx.save();
      ctx.font = `800 ${Math.round(7.4 * d)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#141920';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1 * lw;
      const bw = 20 * d;
      const bh = 9.5 * d;
      const by = -r * 0.62;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, by - bh * 0.5, bw, bh, 2.5 * d);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillText(clubCode, 0, by + 0.5);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawAirForce(ctx: CanvasRenderingContext2D) {
    // 1. AA Tracer & Fighter laser streaks
    for (const tr of this.aaTracers) {
      const alpha = Math.max(0, 1 - tr.life / tr.maxLife);
      ctx.save();
      ctx.strokeStyle = tr.color;
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tr.x1, tr.y1);
      ctx.lineTo(tr.x2, tr.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Descending Parachute Drops
    for (const p of this.parachutes) {
      const airY = p.y - p.altitude * 0.55;
      const vis = this.getFactionVisual(p.owner);
      ctx.save();
      // Shadow
      ctx.fillStyle = 'rgba(20, 25, 32, 0.25)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Canopy & suspension cords
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(p.x - 9, airY - 6);
      ctx.lineTo(p.x, airY + 6);
      ctx.moveTo(p.x + 9, airY - 6);
      ctx.lineTo(p.x, airY + 6);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, airY - 6, 9.5, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = vis.color;
      ctx.beginPath();
      ctx.arc(p.x, airY - 6, 9.5, Math.PI * 1.32, Math.PI * 1.68, false);
      ctx.lineTo(p.x, airY - 6);
      ctx.closePath();
      ctx.fill();

      // Crate / Paratrooper unit badge
      ctx.fillStyle = vis.color;
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(p.x, airY + 7, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Aircraft (Ground shadows -> Contrails -> Airframe Silhouettes)
    for (const ac of this.aircraft) {
      const vis = this.getFactionVisual(ac.owner);
      const airY = ac.y - ac.altitude * 0.35;
      const sc =
        ac.kind === 'bomber' ? 1.25 : ac.kind === 'transport' ? 1.15 : 0.96;

      // Ground shadow
      ctx.save();
      ctx.translate(ac.x + ac.altitude * 0.28, ac.y + ac.altitude * 0.45);
      ctx.rotate(ac.angle);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 * sc, 5 * sc, 0, 0, Math.PI * 2);
      ctx.ellipse(-2 * sc, 0, 5 * sc, 16 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Wingtip contrails
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = ac.kind === 'fighter' ? 1.8 : 2.1;
      ctx.lineCap = 'round';
      const trailLen = ac.kind === 'fighter' ? 38 : 26;
      const perpX = -Math.sin(ac.angle) * 11 * sc;
      const perpY = Math.cos(ac.angle) * 11 * sc;
      const backX = -Math.cos(ac.angle) * trailLen;
      const backY = -Math.sin(ac.angle) * trailLen;
      ctx.beginPath();
      ctx.moveTo(ac.x + perpX, airY + perpY);
      ctx.lineTo(ac.x + perpX + backX, airY + perpY + backY);
      ctx.moveTo(ac.x - perpX, airY - perpY);
      ctx.lineTo(ac.x - perpX + backX, airY - perpY + backY);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(ac.x, airY);
      ctx.rotate(ac.angle);

      if (ac.kind === 'transport') {
        // C-130 Heavy Prop Airlifter
        ctx.fillStyle = vis.color;
        ctx.strokeStyle = '#141920';
        ctx.lineWidth = 1.7;
        // High straight wings
        ctx.beginPath();
        ctx.roundRect(-5 * sc, -19 * sc, 9 * sc, 38 * sc, 3);
        ctx.fill();
        ctx.stroke();
        // Tailplane
        ctx.beginPath();
        ctx.roundRect(-16 * sc, -8 * sc, 4 * sc, 16 * sc, 1.5);
        ctx.fill();
        ctx.stroke();
        // Fuselage
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(0, 0, 15 * sc, 4.6 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = vis.color;
        ctx.fillRect(-6 * sc, -2.5 * sc, 12 * sc, 5 * sc);
        // Spinning propeller blurs
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.6;
        for (const py of [-11 * sc, 11 * sc]) {
          ctx.beginPath();
          ctx.moveTo(5 * sc, py - 3.5);
          ctx.lineTo(5 * sc, py + 3.5);
          ctx.stroke();
        }
      } else if (ac.kind === 'bomber') {
        // Delta Strategic Bomber
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#141920';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(19 * sc, 0);
        ctx.lineTo(-10 * sc, -18 * sc);
        ctx.lineTo(-6 * sc, 0);
        ctx.lineTo(-10 * sc, 18 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = vis.color;
        ctx.beginPath();
        ctx.moveTo(13 * sc, 0);
        ctx.lineTo(-4 * sc, -6 * sc);
        ctx.lineTo(-4 * sc, 6 * sc);
        ctx.closePath();
        ctx.fill();
      } else {
        // Swept-Wing Supersonic Fighter
        ctx.fillStyle = vis.color;
        ctx.strokeStyle = '#141920';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(16 * sc, 0);
        ctx.lineTo(-5 * sc, -14 * sc);
        ctx.lineTo(-9 * sc, -11 * sc);
        ctx.lineTo(-4 * sc, -3 * sc);
        ctx.lineTo(-12 * sc, -5 * sc);
        ctx.lineTo(-10 * sc, 0);
        ctx.lineTo(-12 * sc, 5 * sc);
        ctx.lineTo(-4 * sc, 3 * sc);
        ctx.lineTo(-9 * sc, 11 * sc);
        ctx.lineTo(-5 * sc, 14 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cockpit canopy + twin afterburner flame
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.ellipse(5 * sc, 0, 4.2 * sc, 1.9 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(-11 * sc, 0, 2.5 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Cargo count chip for airlifts
      if (ac.kind === 'transport' && !ac.payloadDropped && ac.cargoUnits > 0) {
        ctx.save();
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#141920';
        ctx.fillRect(ac.x - 12, airY - 22, 24, 13);
        ctx.fillStyle = '#fde047';
        ctx.fillText(`${ac.cargoUnits}`, ac.x, airY - 15);
        ctx.restore();
      }
    }
  }

  private drawMiniStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    color: string
  ) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI * 0.5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D) {
    for (const s of this.shockwaves) {
      if (!s.active) continue;
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = alpha * 0.78;
      ctx.lineWidth = s.lineWidth;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawScorches(ctx: CanvasRenderingContext2D) {
    if (this.scorches.length === 0) return;
    for (const sc of this.scorches) {
      const fade = Math.max(0, 1 - sc.life / sc.maxLife);
      if (fade <= 0.01) continue;

      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.scale(1, 0.78);

      // Outer blast soot ring
      const grad = ctx.createRadialGradient(0, 0, sc.radius * 0.12, 0, 0, sc.radius);
      grad.addColorStop(0, `rgba(12, 10, 9, ${fade * 0.62})`);
      grad.addColorStop(0.55, `rgba(28, 25, 23, ${fade * 0.42})`);
      grad.addColorStop(1, 'rgba(28, 25, 23, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, sc.radius, 0, Math.PI * 2);
      ctx.fill();

      // Fresh glowing ember center right after detonation
      if (sc.life < 1.35) {
        const emberAlpha = Math.max(0, 1 - sc.life / 1.35) * 0.65;
        const emberGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, sc.radius * 0.55);
        emberGrad.addColorStop(0, `rgba(253, 186, 116, ${emberAlpha})`);
        emberGrad.addColorStop(0.5, `rgba(234, 88, 12, ${emberAlpha * 0.6})`);
        emberGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = emberGrad;
        ctx.beginPath();
        ctx.arc(0, 0, sc.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawRadarAndEmpZones(ctx: CanvasRenderingContext2D) {
    // 1. Radar friendly production aura waves
    for (const node of this.nodes) {
      if (node.kind !== 'radar' || node.owner === 'neutral') continue;
      const range = this.getArtilleryRange(node);
      const vis = this.getFactionVisual(node.owner);
      const pulse = (this.ambientTime * 0.55 + node.id * 0.2) % 1;
      ctx.save();
      ctx.strokeStyle = vis.color;
      ctx.globalAlpha = (1 - pulse) * 0.22;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(node.x, node.y, range * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Active EMP Freeze Zones
    for (const z of this.empZones) {
      const fade = Math.min(1, z.remaining / 0.8);
      const vis = this.getFactionVisual(z.owner);
      ctx.save();
      ctx.fillStyle = z.owner === 'player' ? 'rgba(6, 182, 212, 0.14)' : 'rgba(220, 38, 38, 0.11)';
      ctx.strokeStyle = z.owner === 'player' ? '#06b6d4' : vis.color;
      ctx.globalAlpha = fade * 0.88;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.ambientTime * 36;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Active War Cry & Iron Shield Frenzy Domes
    for (const fz of this.frenzyZones) {
      const fade = Math.min(1, fz.remaining / 0.8);
      const pulse = 0.5 + 0.5 * Math.sin(this.ambientTime * 7.5);
      const vis = this.getFactionVisual(fz.owner);
      ctx.save();
      ctx.fillStyle =
        fz.owner === 'player'
          ? `rgba(245, 158, 11, ${0.11 + pulse * 0.04})`
          : vis.glow;
      ctx.strokeStyle = fz.owner === 'player' ? '#d97706' : vis.color;
      ctx.globalAlpha = fade * 0.9;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 5]);
      ctx.lineDashOffset = this.ambientTime * 32;
      ctx.beginPath();
      ctx.arc(fz.x, fz.y, fz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Armed Proximity Landmines
    for (const m of this.landmines) {
      const fade = Math.min(1, m.remaining / 1.5);
      const blink = 0.5 + 0.5 * Math.sin(this.ambientTime * 9 + m.id * 1.4);
      const vis = this.getFactionVisual(m.owner);
      const mineTint = m.owner === 'player' ? '#ea580c' : vis.color;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.globalAlpha = fade;

      // Subtle dashed proximity trigger ring tinted by owner faction
      ctx.strokeStyle = mineTint;
      ctx.globalAlpha = fade * (0.34 + blink * 0.18);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, m.triggerRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pen-and-Ink spiked metallic naval/land mine glyph
      ctx.globalAlpha = fade;
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 2;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
        ctx.lineTo(Math.cos(a) * 10.5, Math.sin(a) * 10.5);
        ctx.stroke();
      }
      ctx.fillStyle = m.owner === 'player' ? '#292f36' : vis.dark;
      ctx.beginPath();
      ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blinking detonator core
      ctx.fillStyle =
        m.owner === 'player'
          ? blink > 0.55
            ? '#ef4444'
            : '#fbbf24'
          : blink > 0.55
            ? vis.bright
            : vis.color;
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // 5. Incoming Enemy Weapon Lock-On Telegraphs (Airstrike / Orbital Laser warnings)
    for (const st of this.incomingWeaponStrikes) {
      const frac = Math.max(0, Math.min(1, st.remaining / st.maxLife));
      const vis = this.getFactionVisual(st.owner);
      const pulse = 0.5 + 0.5 * Math.sin(this.ambientTime * 18);
      ctx.save();
      ctx.translate(st.x, st.y);

      ctx.fillStyle = st.weapon === 'orbital' ? 'rgba(168, 85, 247, 0.12)' : 'rgba(220, 38, 38, 0.12)';
      ctx.beginPath();
      ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
      ctx.fill();

      // Outer danger ring
      ctx.strokeStyle = vis.color;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -this.ambientTime * 42;
      ctx.beginPath();
      ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Shrinking lock-on countdown ring
      ctx.setLineDash([]);
      ctx.strokeStyle = st.weapon === 'orbital' ? '#a855f7' : '#ef4444';
      ctx.globalAlpha = 0.72 + pulse * 0.25;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, st.radius * frac), 0, Math.PI * 2);
      ctx.stroke();

      // Crosshair & warning exclamation mark
      ctx.fillStyle = '#1f2429';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 0.5);

      ctx.restore();
    }
  }

  private drawLaserBeams(ctx: CanvasRenderingContext2D) {
    if (this.laserBeams.length === 0) return;
    for (const b of this.laserBeams) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * 0.45;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * 2.6;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, b.width * 0.72);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawArtilleryRangeRings(ctx: CanvasRenderingContext2D) {
    if (this.isDemo) return;
    for (const node of this.nodes) {
      if (
        node.kind !== 'artillery' &&
        node.kind !== 'mortar' &&
        node.kind !== 'laser' &&
        node.kind !== 'radar'
      ) {
        continue;
      }
      const isFocused =
        this.selectedIds.has(node.id) || this.hoveredNodeId === node.id;
      if (!isFocused) continue;

      const range = this.getArtilleryRange(node);
      const vis = this.getFactionVisual(node.owner);

      ctx.save();
      ctx.translate(node.x, node.y);

      // Subtle watercolor firing-zone tint
      ctx.fillStyle = vis.glow;
      ctx.globalAlpha = node.owner === 'neutral' ? 0.14 : 0.22;
      ctx.beginPath();
      ctx.arc(0, 0, range, 0, Math.PI * 2);
      ctx.fill();

      // Rotating dashed ink artillery range circle
      ctx.globalAlpha = node.owner === 'neutral' ? 0.45 : 0.72;
      ctx.strokeStyle = node.owner === 'neutral' ? '#1f2429' : vis.dark;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -this.ambientTime * 18;
      ctx.beginPath();
      ctx.arc(0, 0, range, 0, Math.PI * 2);
      ctx.stroke();

      // Inner minimum dead-zone indicator ring
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawArtilleryShells(ctx: CanvasRenderingContext2D) {
    if (this.shells.length === 0) return;

    for (const sh of this.shells) {
      if (!sh.alive) continue;
      const p = Math.min(1, sh.progress);
      const lx = sh.startX + (sh.targetX - sh.startX) * p;
      const ly = sh.startY + (sh.targetY - sh.startY) * p;
      const z = 4 * sh.arcHeight * p * (1 - p);
      const vx = lx;
      const vy = ly - z;
      const vis = this.getFactionVisual(sh.owner);

      // 1. Pulsing ground impact reticle when shell approaches detonation
      if (p > 0.32) {
        const urgency = (p - 0.32) / 0.68;
        const pulse = 0.72 + Math.sin(this.ambientTime * 22) * 0.28;
        const reticleR = Math.max(8, sh.splashRadius * (0.68 - urgency * 0.38));

        ctx.save();
        ctx.translate(sh.targetX, sh.targetY);
        ctx.globalAlpha = urgency * 0.72 * pulse;
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, reticleR, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair ticks
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(6, 0);
        ctx.moveTo(0, -6);
        ctx.lineTo(0, 6);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Ground shadow beneath the high-arcing shell (conveys 3D flight altitude)
      const altRatio = z / Math.max(1, sh.arcHeight);
      const shadowScale = Math.max(0.45, 1 - altRatio * 0.45);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.fillStyle = `rgba(31, 36, 41, ${0.36 - altRatio * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5 * shadowScale, 4.2 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Tapered charcoal smoke & incandescent orange-gold fire trail
      const trailLen = sh.trail.length;
      if (trailLen >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trailLen; i++) {
          const t = i / (trailLen - 1);
          const prev = sh.trail[i - 1];
          const curr = sh.trail[i];

          // Outer gunsmoke & fiery plume
          ctx.strokeStyle = t < 0.48 ? '#475569' : '#ea580c';
          ctx.globalAlpha = t * 0.58;
          ctx.lineWidth = 2 + t * 5.2;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();

          // Bright gold core streak near warhead
          if (t > 0.35) {
            ctx.strokeStyle = '#fde047';
            ctx.globalAlpha = (t - 0.35) * 1.15;
            ctx.lineWidth = 1.2 + t * 2.1;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(curr.x, curr.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 4. Angled glowing artillery shell warhead
      const dx = sh.targetX - sh.startX;
      const dy = (sh.targetY - sh.startY) - 4 * sh.arcHeight * (1 - 2 * p);
      const shellAngle = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(vx, vy);

      // Fiery warhead outer glow
      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 15);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      halo.addColorStop(0.32, 'rgba(250, 204, 21, 0.85)');
      halo.addColorStop(0.68, 'rgba(234, 88, 12, 0.48)');
      halo.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      // Rotated projectile body with crisp ink outline
      ctx.rotate(shellAngle);
      ctx.fillStyle = vis.color;
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Incandescent nose tip
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2.6, 0, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawCallouts(ctx: CanvasRenderingContext2D) {
    const cScale = !this.isDemo
      ? this.isCompactViewport()
        ? Math.max(this.mobileVisualBoost, Math.min(1.88, 0.76 / Math.max(0.24, this.scale)))
        : Math.max(1, Math.min(1.45, this.mobileVisualBoost * 0.92))
      : 1;
    ctx.font = `700 ${Math.round(13 * cScale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const c of this.callouts) {
      if (!c.active) continue;
      const alpha = Math.max(0, 1 - c.life / c.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 3.2 * Math.min(1.4, cScale);
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.globalAlpha = 1;
  }

  private initWeatherForMatch(meta?: ActiveMatchMeta) {
    let seed = Math.floor(Math.random() * 997);
    if (meta?.sectorId) {
      seed = 0;
      for (let i = 0; i < meta.sectorId.length; i++) {
        seed = (seed * 31 + meta.sectorId.charCodeAt(i)) % 10007;
      }
    }

    const theme = meta?.terrain?.theme ?? 'tactical';
    const preferSnow =
      this.activeBiome.id === 'alpine' || this.activeBiome.id === 'steel'
        ? true
        : theme === 'tactical'
          ? seed % 2 === 1
          : seed % 4 === 0;
    this.nextActiveWeather = preferSnow ? 'snow' : 'rain';

    this.weatherType = 'clear';
    this.targetWeatherType = 'clear';
    this.weatherIntensity = 0;
    this.weatherEventTimer = this.isDemo ? 2.4 : 4.2 + (seed % 3);
    this.weatherSplashCooldown = 0;

    for (const s of this.weatherSplashes) {
      s.active = false;
    }
  }

  private getWeatherSpeedMultiplier(): number {
    if (this.weatherType === 'clear' || this.weatherIntensity <= 0.02) {
      return 1;
    }
    const maxPenalty = this.weatherType === 'snow' ? 0.18 : 0.12;
    return 1 - maxPenalty * this.weatherIntensity;
  }

  private updateWeather(dt: number, realDt: number) {
    this.weatherEventTimer -= dt;
    if (this.weatherEventTimer <= 0) {
      if (this.targetWeatherType === 'clear') {
        this.targetWeatherType = this.nextActiveWeather;
        this.nextActiveWeather = this.nextActiveWeather === 'rain' ? 'snow' : 'rain';
        this.weatherEventTimer = 18 + Math.random() * 8;
      } else {
        this.targetWeatherType = 'clear';
        this.weatherEventTimer = 11 + Math.random() * 6;
      }
    }

    if (this.targetWeatherType !== 'clear') {
      this.weatherType = this.targetWeatherType;
      this.weatherIntensity = Math.min(1, this.weatherIntensity + realDt * 0.42);
    } else {
      this.weatherIntensity = Math.max(0, this.weatherIntensity - realDt * 0.42);
      if (this.weatherIntensity <= 0.01) {
        this.weatherType = 'clear';
      }
    }

    if (this.weatherType === 'clear' || this.weatherIntensity <= 0.01) {
      for (const s of this.weatherSplashes) s.active = false;
      return;
    }

    const dims = this.getWorldBoundsDims();
    const minX = -220;
    const maxX = dims.width + 220;
    const spanX = maxX - minX;
    const minY = -180;
    const maxY = dims.height + 180;
    const spanY = maxY - minY;

    const dropStep = this.batterySaver ? 2 : 1;
    if (this.weatherType === 'rain') {
      for (let i = 0; i < this.weatherDrops.length; i += dropStep) {
        const d = this.weatherDrops[i];
        d.x -= 115 * d.speed * realDt;
        d.y += 490 * d.speed * realDt;
        if (d.y > maxY) {
          d.y = minY + (d.y - maxY);
          d.x = minX + Math.random() * spanX;
        }
        if (d.x < minX) {
          d.x += spanX;
        }
      }

      if (this.batterySaver) {
        for (const s of this.weatherSplashes) s.active = false;
        return;
      }

      this.weatherSplashCooldown -= realDt;
      if (this.weatherSplashCooldown <= 0) {
        this.weatherSplashCooldown = 0.045 / Math.max(0.35, this.weatherIntensity);
        for (const s of this.weatherSplashes) {
          if (!s.active) {
            s.active = true;
            // Bias splashes across node neighborhoods & open terrain so rain persists across every node
            if (this.nodes.length > 0 && Math.random() < 0.55) {
              const node = this.nodes[Math.floor(Math.random() * this.nodes.length)];
              const ang = Math.random() * Math.PI * 2;
              const dist = node.radius + 4 + Math.random() * 44;
              s.x = node.x + Math.cos(ang) * dist;
              s.y = node.y + Math.sin(ang) * dist;
            } else {
              s.x = 30 + Math.random() * (dims.width - 60);
              s.y = 30 + Math.random() * (dims.height - 60);
            }
            s.life = 0;
            s.maxLife = 0.34 + Math.random() * 0.2;
            s.maxRadius = 6 + Math.random() * 6;
            break;
          }
        }
      }

      for (const s of this.weatherSplashes) {
        if (!s.active) continue;
        s.life += realDt;
        if (s.life >= s.maxLife) s.active = false;
      }
    } else {
      for (const s of this.weatherSplashes) s.active = false;
      for (let i = 0; i < this.weatherDrops.length; i += dropStep) {
        const d = this.weatherDrops[i];
        const sway = Math.sin(this.ambientTime * 1.5 + d.swayPhase) * d.swayAmp;
        d.x += (-22 + sway) * realDt;
        d.y += 58 * d.speed * realDt;
        if (d.y > maxY) {
          d.y = minY;
          d.x = minX + Math.random() * spanX;
        }
        if (d.x < minX) d.x += spanX;
        else if (d.x > maxX) d.x -= spanX;
      }
    }
  }

  private drawWeatherGroundEffects(ctx: CanvasRenderingContext2D) {
    if (this.weatherType === 'clear' || this.weatherIntensity <= 0.05) return;
    if (this.activeBiome.id === 'space') return;

    if (this.weatherType === 'snow') {
      // Subtle frost & snow-drift halo lingering around every node on the map
      for (const node of this.nodes) {
        const frostR = node.radius + 11;
        ctx.save();
        ctx.globalAlpha = this.weatherIntensity * 0.34;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(node.x, node.y, frostR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = this.weatherIntensity * 0.28;
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.arc(node.x, node.y, frostR + 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    // Raindrop surface splashes across terrain and around nodes (skipped in Battery Saver)
    if (this.batterySaver) return;
    for (const s of this.weatherSplashes) {
      if (!s.active) continue;
      const p = s.life / s.maxLife;
      const r = 1.5 + s.maxRadius * p;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.42 * this.weatherIntensity;
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawWeatherPrecipitation(ctx: CanvasRenderingContext2D) {
    if (this.weatherType === 'clear' || this.weatherIntensity <= 0.02) return;

    const dims = this.getWorldBoundsDims();
    const isSpaceBiome = this.activeBiome.id === 'space';
    // Atmospheric tint wash spanning the entire map & zoomed borders
    ctx.save();
    if (!isSpaceBiome) {
      ctx.fillStyle =
        this.weatherType === 'rain'
          ? `rgba(29, 78, 137, ${(0.095 * this.weatherIntensity).toFixed(3)})`
          : `rgba(226, 238, 249, ${(0.125 * this.weatherIntensity).toFixed(3)})`;
      ctx.fillRect(-460, -460, dims.width + 920, dims.height + 920);
    }

    const step = this.batterySaver ? 2 : 1;
    if (this.weatherType === 'rain') {
      ctx.lineCap = 'round';
      for (let i = 0; i < this.weatherDrops.length; i += step) {
        const d = this.weatherDrops[i];
        const dx = -d.length * 0.23;
        const dy = d.length;
        ctx.globalAlpha = d.alpha * this.weatherIntensity * (isSpaceBiome ? 0.55 : 0.85);
        ctx.strokeStyle = isSpaceBiome
          ? '#7dd3fc'
          : d.alpha > 0.68
            ? '#60a5fa'
            : '#1e3a8a';
        ctx.lineWidth = d.alpha > 0.72 ? 1.55 : 1.15;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + dx, d.y + dy);
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < this.weatherDrops.length; i += step) {
        const d = this.weatherDrops[i];
        ctx.globalAlpha = d.alpha * this.weatherIntensity * 0.92;
        ctx.fillStyle = isSpaceBiome ? '#bae6fd' : '#ffffff';
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
        if (!this.batterySaver && !isSpaceBiome) {
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }
}
