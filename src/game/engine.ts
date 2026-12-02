import { audio } from './audio';
import {
  DevicePresetId,
  OrientationPreference,
  getDevicePreset,
} from './deviceProfile';
import { WORLD_HEIGHT, WORLD_WIDTH, generateTitleDemoMap } from './maps';
import {
  ActiveMatchMeta,
  ArtilleryShell,
  DEFAULT_UPGRADES,
  DIFFICULTY_PARAMS,
  Difficulty,
  DispatchRatio,
  FACTION_VISUALS,
  FactionId,
  FloatingCallout,
  GameNode,
  GameSpeed,
  HudSnapshot,
  LEVEL_MULTIPLIER,
  MapTerrain,
  NODE_STATS,
  NodeBlueprint,
  Particle,
  PendingDispatch,
  PlayerUpgrades,
  Point2D,
  ScorchMark,
  Shockwave,
  SquadUnit,
  UPGRADE_COST,
} from './types';

const MAP_TEXTURE_URL = '/src/assets/images/architectural_ink_sketch_map_1796095754117.jpg';
const BASE_UNIT_SPEED = 152;
const MAX_PARTICLES = 260;
const MAX_SHOCKWAVES = 36;
const MAX_CALLOUTS = 28;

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
  }) => void;
}

interface AiBrainState {
  faction: FactionId;
  timer: number;
  personality: 'rusher' | 'fortress' | 'opportunist';
}

export class PointWarEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private hudTimer = 0;
  private destroyed = false;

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
  private devicePresetId: DevicePresetId = 'auto';
  private orientationPreference: OrientationPreference = 'auto';
  private resizeTimerId: number | null = null;
  private offsetX = 0;
  private offsetY = 0;

  // Background texture
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;

  // Mode & state
  private isDemo = true;
  private paused = false;
  private matchEnded = false;
  private difficulty: Difficulty = 'normal';
  private speed: GameSpeed = 1;
  private dispatchRatio: DispatchRatio = 0.5;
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
  private playerUpgrades: PlayerUpgrades = { ...DEFAULT_UPGRADES };

  // Entities
  private nodes: GameNode[] = [];
  private lanes: [number, number][] = [];
  private units: SquadUnit[] = [];
  private shells: ArtilleryShell[] = [];
  private scorches: ScorchMark[] = [];
  private pendingDispatches: PendingDispatch[] = [];
  private aiBrains: AiBrainState[] = [];
  private nextUnitId = 1;
  private nextShellId = 1;

  // Pooled FX
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private callouts: FloatingCallout[] = [];

  // Juice
  private hitstop = 0;
  private shakeIntensity = 0;
  private ambientTime = 0;

  // Pointer, pinch-zoom & selection state
  private selectedIds: Set<number> = new Set();
  private hoveredNodeId: number | null = null;
  private isDragging = false;
  private dragDidSweepOrLeave = false;
  private dragStartNodeId: number | null = null;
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

    // Load generated cartographic map texture
    const img = new Image();
    img.src = MAP_TEXTURE_URL;
    img.onload = () => {
      this.bgImage = img;
      this.bgLoaded = true;
    };

    this.bindEvents();
    this.resize();
    this.startDemo();
    this.startLoop();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.handleWindowBlur);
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
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.handleWindowBlur);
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

  private handleWindowBlur = () => {
    this.shiftHeld = false;
    this.isDragging = false;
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

    const k = e.key.toLowerCase();
    if (k === 'a') {
      this.selectAllPlayerNodes();
    } else if (k === 'u') {
      this.upgradeSelectedNodes();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Shift') {
      this.shiftHeld = false;
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    if (this.isDemo || this.paused || this.matchEnded) return;
    const pt = this.screenToWorld(e.clientX, e.clientY);
    const node = this.findNodeAt(pt.x, pt.y, 14);
    if (node && node.owner === 'player') {
      this.tryUpgradeNode(node);
    }
  };

  private isCompactViewport(): boolean {
    return this.viewWidth < 768 || this.viewHeight < 520;
  }

  private getVisualRadius(node: GameNode): number {
    return node.radius * this.mobileVisualBoost;
  }

  private cloneTerrain(terrain?: MapTerrain): MapTerrain | undefined {
    if (!terrain) return undefined;
    return {
      ...terrain,
      landmasses: terrain.landmasses?.map((l) => ({
        ...l,
        points: l.points.map((p) => ({ x: p.x, y: p.y })),
      })),
      rivers: terrain.rivers?.map((r) => ({
        ...r,
        points: r.points.map((p) => ({ x: p.x, y: p.y })),
      })),
      bridges: terrain.bridges?.map((b) => ({ ...b })),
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
    if (!hasLandmasses) {
      if (this.orientationPreference === 'landscape') {
        wantPortrait = false;
      } else if (this.orientationPreference === 'portrait') {
        wantPortrait = this.viewWidth < 1024 || availH > availW;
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
    this.dragDidSweepOrLeave = false;
    this.dragStartNodeId = null;
    this.hoveredNodeId = null;
    this.activePointerId = null;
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
    const nodePad = compact ? 42 : 58;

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
    this.userZoom = Math.max(1, Math.min(2.4, this.userZoom));
    if (this.userZoom <= 1.01) {
      this.userZoom = 1;
      this.userPanX = 0;
      this.userPanY = 0;
    } else {
      const maxPanX = this.viewWidth * 0.45 * (this.userZoom - 1) + 40;
      const maxPanY = this.viewHeight * 0.45 * (this.userZoom - 1) + 40;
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

    const clampedZoom = Math.max(1, Math.min(2.4, nextZoom));
    const nextScale = this.baseScale * clampedZoom;
    const cx = this.viewWidth * 0.5;
    const cy = this.viewHeight * 0.5;

    this.userZoom = clampedZoom;
    if (clampedZoom <= 1.01) {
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

  resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(320, Math.floor(rect?.height ?? window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewWidth = w;
    this.viewHeight = h;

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
        ? safe.top + 58
        : isCompactLandscape
          ? safe.top + 52
          : isCompact
            ? safe.top + 64
            : 64;
    const padBottom = this.isDemo
      ? isPhonePortrait
        ? Math.max(250, h * 0.46)
        : isCompactLandscape
          ? safe.bottom + 24
          : 16
      : isPhonePortrait
        ? safe.bottom + 52
        : isCompactLandscape
          ? safe.bottom + 48
          : isCompact
            ? safe.bottom + 54
            : 56;
    const padSide = this.isDemo
      ? isPhonePortrait
        ? Math.max(4, safe.left, safe.right)
        : Math.max(14, safe.left, safe.right)
      : isPhonePortrait
        ? Math.max(4, safe.left, safe.right)
        : isCompact
          ? Math.max(10, safe.left, safe.right)
          : Math.max(28, safe.left, safe.right);

    const availW = Math.max(200, w - padSide * 2);
    const availH = Math.max(180, h - padTop - padBottom);

    this.applyPortraitOrientation(availW, availH);

    const bounds = this.getPlayableBounds();
    const boundsW = Math.max(240, bounds.maxX - bounds.minX);
    const boundsH = Math.max(200, bounds.maxY - bounds.minY);

    this.baseScale = Math.min(1.48, availW / boundsW, availH / boundsH);
    this.baseOffsetX =
      padSide + (availW - boundsW * this.baseScale) * 0.5 - bounds.minX * this.baseScale;
    this.baseOffsetY =
      padTop + (availH - boundsH * this.baseScale) * 0.5 - bounds.minY * this.baseScale;
    this.applyViewTransform();

    // Smart spacing-safe visual boost tuned by selected device compatibility profile
    if (!this.isDemo && (isCompact || this.baseScale < 0.92) && this.nodes.length > 0) {
      let maxBoostBySpacing = 2.42;
      for (let i = 0; i < this.nodes.length; i++) {
        for (let j = i + 1; j < this.nodes.length; j++) {
          const a = this.nodes[i];
          const b = this.nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          const minGap = (a.radius + b.radius) * 0.88;
          if (minGap > 0) {
            maxBoostBySpacing = Math.min(maxBoostBySpacing, dist / minGap);
          }
        }
      }
      maxBoostBySpacing = Math.max(1, maxBoostBySpacing);
      const targetScale = 1.12 * preset.houseScaleBias;
      const desiredBoost = Math.max(1, targetScale / Math.max(0.24, this.baseScale));
      this.mobileVisualBoost = Math.max(1, Math.min(desiredBoost, maxBoostBySpacing, 2.38));
    } else if (this.isDemo && this.baseScale < 0.78) {
      this.mobileVisualBoost = Math.min(
        1.75,
        Math.max(1, (0.76 * preset.houseScaleBias) / Math.max(0.24, this.baseScale))
      );
    } else {
      this.mobileVisualBoost = 1;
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
      this.isPanningView = false;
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
    } else if (this.isDragging || this.isPanningView) {
      e.preventDefault();
    }
  };

  private handleTouchEnd = (e: TouchEvent) => {
    if (this.isTouchPinching && e.touches.length < 2) {
      this.isTouchPinching = false;
      this.pinchCooldownUntil = performance.now() + 140;
      this.isDragging = false;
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
        this.isPanningView = false;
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

    const hit = this.findNodeAt(pt.x, pt.y, 18);

    if (hit && hit.owner === 'player') {
      const now = performance.now();
      // Check double click / double tap for upgrade
      if (this.lastClickNodeId === hit.id && now - this.lastClickTime < 320) {
        this.lastClickNodeId = null;
        if (this.tryUpgradeNode(hit)) {
          this.isDragging = false;
          return;
        }
      }
      this.lastClickNodeId = hit.id;
      this.lastClickTime = now;

      this.dragStartNodeId = hit.id;

      if (this.selectedIds.size === 0 || !this.selectedIds.has(hit.id)) {
        if (this.selectedIds.size === 0) {
          this.selectedIds.add(hit.id);
          audio.playSelect();
        }
      }

      this.isDragging = true;
      this.isPanningView = false;
      this.dragDidSweepOrLeave = false;
      this.emitHudNow();
    } else if (hit && this.selectedIds.size > 0) {
      // Clicked enemy or neutral node while player nodes are selected -> attack immediately!
      this.dispatchFromSelected(hit);
      this.selectedIds.clear();
      this.isDragging = false;
      this.isPanningView = false;
      this.emitHudNow();
    } else {
      // Empty ground: clear selection, and allow 1-finger pan if zoomed in
      this.selectedIds.clear();
      this.isDragging = false;
      if (this.userZoom > 1.03) {
        this.isPanningView = true;
        this.lastPanClientX = e.clientX;
        this.lastPanClientY = e.clientY;
      } else {
        this.isPanningView = false;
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
      this.lastPanClientX = e.clientX;
      this.lastPanClientY = e.clientY;
      this.userPanX += dx;
      this.userPanY += dy;
      this.applyViewTransform();
      return;
    }

    const pt = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = pt.x;
    this.pointerWorldY = pt.y;

    const hit = this.findNodeAt(pt.x, pt.y, 20);
    this.hoveredNodeId = hit ? hit.id : null;

    if (!this.isDragging || this.paused || this.matchEnded) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

    // Once pointer leaves start node, confirm drag started from dragStartNodeId
    if (this.dragStartNodeId !== null) {
      const startNode = this.nodes.find((n) => n.id === this.dragStartNodeId);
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
      this.isPanningView = false;
      this.dragDidSweepOrLeave = false;
      this.dragStartNodeId = null;
      this.emitHudNow();
      return;
    }

    if (this.isPanningView) {
      if (this.activePointerId === null || e.pointerId === this.activePointerId) {
        this.isPanningView = false;
        this.activePointerId = null;
      }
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
      const clickedNode = this.nodes.find((n) => n.id === this.dragStartNodeId);
      if (clickedNode && clickedNode.owner === 'player') {
        if (this.selectedIds.size > 0 && !this.selectedIds.has(clickedNode.id)) {
          // Click another friendly node while one or more were selected -> reinforce it!
          this.dispatchFromSelected(clickedNode);
          this.selectedIds.clear();
        } else {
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

  setSpeed(speed: GameSpeed) {
    this.speed = speed;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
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

  upgradeSelectedNodes() {
    if (this.isDemo || this.paused || this.matchEnded) return;
    let upgradedAny = false;
    for (const id of this.selectedIds) {
      const node = this.nodes.find((n) => n.id === id);
      if (node && node.owner === 'player' && this.tryUpgradeNode(node)) {
        upgradedAny = true;
      }
    }
    if (upgradedAny) {
      this.emitHudNow();
    }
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
    this.activePointers.clear();
    this.isPinching = false;
    this.isTouchPinching = false;
    this.isPanningView = false;
    this.terrain = undefined;
    this.playerUpgrades = { ...DEFAULT_UPGRADES };
    this.loadNodes(generateTitleDemoMap(), true);
    this.resize();
  }

  startMatch(blueprints: NodeBlueprint[], meta: ActiveMatchMeta, upgrades?: PlayerUpgrades) {
    this.isDemo = false;
    this.paused = false;
    this.matchEnded = false;
    this.difficulty = meta.difficulty;
    this.terrain = this.cloneTerrain(meta.terrain);
    this.playerUpgrades = upgrades ? { ...upgrades } : { ...DEFAULT_UPGRADES };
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
    this.hitstop = 0;
    this.shakeIntensity = 0;

    this.loadNodes(blueprints, false);
    this.resize();
    this.emitHudNow();
  }

  private loadNodes(blueprints: NodeBlueprint[], demoMode: boolean) {
    this.isPortraitRotated = false;
    const garrisonBonus = !demoMode ? this.playerUpgrades.garrison * 3 : 0;
    this.nodes = blueprints.map((bp, idx) => {
      const stats = NODE_STATS[bp.kind];
      return {
        id: idx + 1,
        x: bp.x,
        y: bp.y,
        radius: stats.baseRadius,
        owner: bp.owner,
        units: bp.units + (bp.owner === 'player' ? garrisonBonus : 0),
        kind: bp.kind,
        level: bp.level ?? 1,
        prodProgress: Math.random() * 0.4,
        pulseScale: 1,
        hitFlash: 0,
        captureRing: 0,
        turretAngle: bp.x > WORLD_WIDTH * 0.5 ? Math.PI : 0,
        fireCooldown: 1.1 + Math.random() * 1.1,
        recoil: 0,
        muzzleFlash: 0,
      };
    });

    this.units = [];
    this.shells = [];
    this.scorches = [];
    this.pendingDispatches = [];
    for (const p of this.particles) p.active = false;
    for (const s of this.shockwaves) s.active = false;
    for (const c of this.callouts) c.active = false;

    // Build visual topology lanes between nearby nodes
    this.lanes = [];
    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const a = this.nodes[i];
        const b = this.nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist <= 315) {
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
    for (const faction of this.activeFactions) {
      if (!demoMode && faction === 'player') continue;
      this.aiBrains.push({
        faction,
        timer: 0.7 + Math.random() * 0.9,
        personality: personalities[pIdx++ % personalities.length],
      });
    }
  }

  private getEffectiveRatio(): DispatchRatio {
    return this.shiftHeld ? 1 : this.dispatchRatio;
  }

  private dispatchFromSelected(target: GameNode) {
    const ratio = this.getEffectiveRatio();
    let totalSent = 0;
    let laneIdx = 0;

    for (const id of this.selectedIds) {
      if (id === target.id) continue;
      const src = this.nodes.find((n) => n.id === id);
      if (!src || src.owner !== 'player') continue;
      const sent = this.queueDispatch(src, target, ratio, laneIdx++);
      totalSent += sent;
    }

    if (totalSent > 0) {
      this.firstMoveMade = true;
      this.playerUnitsSent += totalSent;
      audio.playDispatch(totalSent);
    }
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

    const stats = NODE_STATS[src.kind];
    const speedMult =
      !this.isDemo && src.owner === 'player'
        ? 1 + this.playerUpgrades.speed * 0.07
        : 1;
    const speed = BASE_UNIT_SPEED * stats.speedMult * speedMult;

    const intervalBase = src.kind === 'arsenal' ? (count > 20 ? 0.024 : 0.033) : count > 24 ? 0.032 : 0.045;

    this.pendingDispatches.push({
      owner: src.owner,
      fromId: src.id,
      targetId: target.id,
      remainingUnits: count,
      speed,
      power: stats.powerMult,
      shape: stats.unitShape,
      interval: intervalBase,
      timer: 0,
      laneOffset: ((laneIndex % 3) - 1) * 7,
    });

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

    const visual = FACTION_VISUALS[node.owner];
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
    const capMult =
      !this.isDemo && node.owner === 'player'
        ? 1 + this.playerUpgrades.capacity * 0.1
        : 1;
    return Math.round(base * capMult);
  }

  private getNodeRate(node: GameNode): number {
    const base = NODE_STATS[node.kind].baseRate * LEVEL_MULTIPLIER[node.level].rate;
    if (node.owner === 'neutral') {
      return base;
    }
    if (node.owner === 'player') {
      const prodMult = !this.isDemo ? 1 + this.playerUpgrades.production * 0.08 : 1;
      return base * prodMult;
    }
    return base * DIFFICULTY_PARAMS[this.difficulty].aiProdMult;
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

  private isPointInWater(px: number, py: number): boolean {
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
      this.terrain.theme === 'ocean' &&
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

  private startLoop() {
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const rawDt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
      this.lastFrameTime = now;

      this.ambientTime += rawDt;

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
          const tgt = this.nodes.find((n) => n.id === node.telegraph!.targetId);
          node.telegraph = undefined;
          if (tgt && node.owner !== 'neutral') {
            this.queueDispatch(node, tgt, 0.65);
          }
        }
      }

      if (node.owner !== 'neutral' && !this.matchEnded) {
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
      }
    }

    // 2. Pending dispatch streams -> spawn individual flying squad units
    for (let i = this.pendingDispatches.length - 1; i >= 0; i--) {
      const pd = this.pendingDispatches[i];
      pd.timer -= dt;
      while (pd.timer <= 0 && pd.remainingUnits > 0) {
        const src = this.nodes.find((n) => n.id === pd.fromId);
        const tgt = this.nodes.find((n) => n.id === pd.targetId);
        if (!src || !tgt) {
          pd.remainingUnits = 0;
          break;
        }
        const batch = pd.remainingUnits > 18 ? 2 : 1;
        const dx = tgt.x - src.x;
        const dy = tgt.y - src.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const px = -ny;
        const py = nx;

        for (let b = 0; b < batch && pd.remainingUnits > 0; b++) {
          const spread = (Math.random() - 0.5) * 16 + pd.laneOffset;
          const startX = src.x + nx * (src.radius - 2) + px * spread;
          const startY = src.y + ny * (src.radius - 2) + py * spread;
          const ang = Math.atan2(tgt.y - startY, tgt.x - startX);
          const spd = pd.speed * (0.94 + Math.random() * 0.12);

          this.units.push({
            id: this.nextUnitId++,
            owner: pd.owner,
            fromId: pd.fromId,
            targetId: pd.targetId,
            x: startX,
            y: startY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            speed: spd,
            angle: ang,
            alive: true,
            trailX: startX,
            trailY: startY,
            power: pd.power,
            shape: pd.shape,
          });
          pd.remainingUnits -= 1;
        }
        pd.timer += pd.interval;
      }
      if (pd.remainingUnits <= 0) {
        this.pendingDispatches.splice(i, 1);
      }
    }

    // 3. Move flying units & check arrivals
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.alive) continue;
      const tgt = this.nodes.find((n) => n.id === u.targetId);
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

      const desiredAngle = Math.atan2(dy, dx);
      const waterFactor = this.isPointInWater(u.x, u.y) ? 0.58 : 1;
      u.angle = desiredAngle;
      u.vx = Math.cos(desiredAngle) * u.speed * waterFactor;
      u.vy = Math.sin(desiredAngle) * u.speed * waterFactor;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
    }

    // 4. Mid-air opposing unit skirmishes (spatial fast check)
    const len = this.units.length;
    if (len > 1 && len <= 420) {
      const clashDistSq = 16 * 16;
      for (let i = 0; i < len; i++) {
        const a = this.units[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < len; j++) {
          const b = this.units[j];
          if (!b.alive || a.owner === b.owner) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy <= clashDistSq) {
            a.alive = false;
            b.alive = false;
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            this.spawnBurst(mx, my, 5, FACTION_VISUALS[a.owner].bright, 78);
            this.spawnBurst(mx, my, 4, FACTION_VISUALS[b.owner].bright, 78);
            if (!this.isDemo) {
              audio.playSkirmishTick();
            }
            break;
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

    // 4.5 Long-range Artillery Turrets, Parabolic Shells & Blast Scorches
    if (!this.matchEnded) {
      this.updateArtilleryNodes(dt, realDt);
    }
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

    // 7. Win/loss check
    if (!this.matchEnded) {
      this.checkWinCondition(realDt);
    } else if (this.isDemo) {
      this.demoRestartTimer -= realDt;
      if (this.demoRestartTimer <= 0) {
        this.startDemo();
      }
    }

    // 8. Throttled HUD callback (~10 Hz)
    if (!this.isDemo) {
      this.hudTimer += realDt;
      if (this.hudTimer >= 0.1) {
        this.hudTimer = 0;
        this.emitHudNow();
      }
    }
  }

  private resolveUnitArrival(unit: SquadUnit, target: GameNode) {
    if (unit.owner === target.owner) {
      // Friendly reinforce
      const cap = this.getNodeCap(target);
      target.units = Math.min(cap + 25, target.units + unit.power);
      target.pulseScale = Math.min(1.14, target.pulseScale + 0.032);
    } else {
      // Combat damage scaled by Citadel armor + player Reinforced Walls upgrade
      const armorUpgrade =
        !this.isDemo && target.owner === 'player'
          ? 1 + this.playerUpgrades.armor * 0.07
          : 1;
      const defense = NODE_STATS[target.kind].defenseMult * armorUpgrade;
      const damage = unit.power / defense;
      target.units -= damage;
      target.hitFlash = Math.min(1, target.hitFlash + 0.35);
      target.pulseScale = Math.max(0.9, target.pulseScale - 0.025);

      const attackerColor = FACTION_VISUALS[unit.owner].bright;
      this.spawnBurst(unit.x, unit.y, 3, attackerColor, 55);

      if (target.units <= 0) {
        const previousOwner = target.owner;
        target.owner = unit.owner;
        target.units = Math.max(1, Math.abs(target.units));
        target.prodProgress = 0;
        target.telegraph = undefined;
        target.pulseScale = 1.26;
        target.hitFlash = 0.95;
        target.captureRing = 1;

        // If player lost a selected node, remove from selection
        if (previousOwner === 'player') {
          this.selectedIds.delete(target.id);
        }

        const isHeavy = target.kind === 'citadel' || target.level >= 2;
        const vis = FACTION_VISUALS[unit.owner];
        this.spawnShockwave(target.x, target.y, target.radius + (isHeavy ? 54 : 38), vis.bright, isHeavy ? 3 : 2);
        this.spawnBurst(target.x, target.y, isHeavy ? 20 : 12, vis.bright, isHeavy ? 125 : 90);

        if (!this.isDemo) {
          if (unit.owner === 'player') {
            this.playerNodesCaptured += 1;
            this.spawnCallout(target.x, target.y - target.radius - 10, '+1', vis.bright);
          }
          if (unit.owner === 'player' || previousOwner === 'player') {
            audio.playCapture(unit.owner === 'player', isHeavy);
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

      // Reset timer with organic variance
      brain.timer = params.aiDecisionInterval * (0.72 + Math.random() * 0.56);

      const myNodes = this.nodes.filter((n) => n.owner === brain.faction && !n.telegraph);
      if (myNodes.length === 0) continue;

      // 1. Consider upgrading a strong backline node
      if (Math.random() < params.aiUpgradeChance) {
        const upgradeCandidate = myNodes.find(
          (n) => n.level < 3 && n.units >= UPGRADE_COST[n.level as 1 | 2] + 10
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
        .filter((n) => (incomingDanger.get(n.id) ?? 0) > n.units * 0.75)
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
          this.queueDispatch(helper, endangered, 0.55);
          continue;
        }
      }

      // 3. Pick best offensive source & target
      const readySources = myNodes
        .filter((n) => n.units >= (brain.personality === 'fortress' ? 20 : 12))
        .sort((a, b) => b.units - a.units);

      if (readySources.length === 0) continue;
      const src = readySources[0];

      let bestTarget: GameNode | null = null;
      let bestScore = -Infinity;

      for (const cand of this.nodes) {
        if (cand.id === src.id) continue;
        const dist = Math.hypot(cand.x - src.x, cand.y - src.y);

        if (cand.owner === brain.faction) {
          // Only reinforce frontline friendly nodes if src is near cap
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
        const attackForce = src.units * 0.65;
        const canTake = attackForce > effectiveDef + 2;

        // Value high-priority node kinds
        const kindValue =
          cand.kind === 'artillery'
            ? 32
            : cand.kind === 'forge'
              ? 28
              : cand.kind === 'citadel'
                ? 24
                : cand.kind === 'spire'
                  ? 20
                  : 14;

        let score = kindValue - dist * 0.055 - effectiveDef * 0.85;
        if (cand.owner === 'neutral') {
          score += brain.personality === 'rusher' ? 18 : 12;
        } else if (brain.personality === 'opportunist' && cand.units < 12) {
          score += 24;
        }

        if (canTake) score += 26;
        else if (Math.random() > params.aiAggression) score -= 40;

        if (score > bestScore) {
          bestScore = score;
          bestTarget = cand;
        }
      }

      if (bestTarget && bestScore > -18) {
        const launchUnits = src.units * 0.65;
        // Telegraph major attacks (>14 units) when attacking non-demo player or enemy nodes
        if (launchUnits >= 14 && bestTarget.owner !== brain.faction) {
          src.telegraph = {
            targetId: bestTarget.id,
            remaining: 0.42,
            duration: 0.42,
          };
        } else {
          this.queueDispatch(src, bestTarget, 0.6);
        }

        // Coordinated second prong on Hard / Grandmaster!
        if (
          (this.difficulty === 'hard' || this.difficulty === 'grandmaster') &&
          readySources.length >= 2 &&
          Math.random() < 0.42
        ) {
          const second = readySources[1];
          if (second.id !== bestTarget.id && second.units >= 16) {
            this.queueDispatch(second, bestTarget, 0.55, 1);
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
      if (won) audio.playVictory();
      else audio.playDefeat();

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
    const base = 405 + (node.level - 1) * 40;
    if (!this.isDemo && node.owner === 'player') {
      return base * (1 + this.playerUpgrades.artillery * 0.05);
    }
    return base;
  }

  private updateArtilleryNodes(dt: number, realDt: number) {
    for (const node of this.nodes) {
      if (node.kind !== 'artillery' || node.owner === 'neutral') continue;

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

      node.fireCooldown = (node.fireCooldown ?? 1.5) - dt;
      if (node.fireCooldown <= 0 && Math.abs(diff) < 0.42) {
        const isPlayerBoost = !this.isDemo && node.owner === 'player';
        const artLvl = isPlayerBoost ? this.playerUpgrades.artillery : 0;
        const baseCd = 2.65 - (node.level - 1) * 0.34;
        node.fireCooldown = baseCd / (1 + artLvl * 0.08);
        node.recoil = 1;
        node.muzzleFlash = 1;

        const muzzleDist = node.radius * 0.82;
        const turretOriginY = node.y - 8;
        const startX = node.x + Math.cos(node.turretAngle) * muzzleDist;
        const startY = turretOriginY + Math.sin(node.turretAngle) * muzzleDist;

        const scatterX = (Math.random() - 0.5) * 14;
        const scatterY = (Math.random() - 0.5) * 14;
        const tx = targetX + scatterX;
        const ty = targetY + scatterY;
        const dist = Math.hypot(tx - startX, ty - startY);
        const duration = Math.max(0.58, Math.min(1.25, dist / 335));
        const arcHeight = Math.max(62, Math.min(148, dist * 0.36));
        const damage = (3.4 + (node.level - 1) * 1.45) * (1 + artLvl * 0.12);
        const splashRadius = 46 + (node.level - 1) * 8;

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
      audio.playArtilleryImpact();
    }

    // 3. Splash kill hostile marching dots in blast zone
    const splashSq = sh.splashRadius * sh.splashRadius;
    for (const u of this.units) {
      if (!u.alive || u.owner === sh.owner) continue;
      const dx = u.x - sh.targetX;
      const dy = u.y - sh.targetY;
      if (dx * dx + dy * dy <= splashSq) {
        u.alive = false;
        this.spawnBurst(u.x, u.y, 3, FACTION_VISUALS[u.owner].bright, 64);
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
        const defense = NODE_STATS[node.kind].defenseMult * armorUpgrade;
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

    // 1.7 Artillery blast craters / scorch marks
    this.drawScorches(ctx);

    // 2. Territory influence halos
    this.drawTerritoryAuras(ctx);

    // 3. Tactical network lanes
    this.drawLanes(ctx);

    // 3.5 Tactical firing range rings for hovered/selected artillery forts
    this.drawArtilleryRangeRings(ctx);

    // 4. AI attack telegraphs
    this.drawTelegraphs(ctx);

    // 5. Player drag & chain trajectory preview
    if (!this.isDemo && (this.isDragging || this.selectedIds.size > 0)) {
      this.drawSelectionAndDrag(ctx);
    }

    // 6. Shockwaves
    this.drawShockwaves(ctx);

    // 7. Flying squad units (big colored circular dots)
    this.drawUnits(ctx);

    // 8. Nodes (houses & rotating artillery bunkers)
    this.drawNodes(ctx);

    // 8.5 High-arcing parabolic artillery shells (fly overhead with shadows & fiery trails!)
    this.drawArtilleryShells(ctx);

    // 9. Particles & callouts
    this.drawParticles(ctx);
    this.drawCallouts(ctx);

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D) {
    if (this.terrain?.theme === 'ocean') {
      // Pale archival ink-wash sea matching architectural sketchbook cartography
      const oceanGrad = ctx.createRadialGradient(
        this.viewWidth * 0.5,
        this.viewHeight * 0.45,
        40,
        this.viewWidth * 0.5,
        this.viewHeight * 0.5,
        Math.max(this.viewWidth, this.viewHeight) * 0.8
      );
      oceanGrad.addColorStop(0, '#d2dce0');
      oceanGrad.addColorStop(0.6, '#c4d1d8');
      oceanGrad.addColorStop(1, '#b3c2cb');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

      // Subtle architectural notebook dot-grid across sea chart
      ctx.fillStyle = 'rgba(31, 36, 41, 0.14)';
      const dotStep = 28;
      for (let y = (this.offsetY % dotStep + dotStep) % dotStep; y < this.viewHeight; y += dotStep) {
        for (let x = (this.offsetX % dotStep + dotStep) % dotStep; x < this.viewWidth; x += dotStep) {
          ctx.fillRect(x, y, 1.4, 1.4);
        }
      }

      // Hand-sketched ink wave ripples (~ ~ ~) matching the Pinterest drawing
      ctx.strokeStyle = 'rgba(31, 36, 41, 0.24)';
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      const drift = (this.ambientTime * 10) % 96;
      ctx.beginPath();
      for (let y = 26; y < this.viewHeight; y += 52) {
        for (let x = -96 + drift; x < this.viewWidth + 96; x += 96) {
          const wy = y + ((Math.floor(x / 96) % 2) * 14);
          ctx.moveTo(x, wy);
          ctx.quadraticCurveTo(x + 7, wy - 2.6, x + 14, wy);
          ctx.quadraticCurveTo(x + 21, wy + 2.6, x + 28, wy);
        }
      }
      ctx.stroke();
      return;
    }

    // Warm ivory-sage architectural sketchbook dot-grid paper (#E5E6DF)
    ctx.fillStyle = '#e5e6df';
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    if (this.bgLoaded && this.bgImage) {
      // Cover-fit generated pen-and-ink sketchbook map cleanly across full viewport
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
      ctx.globalAlpha = 0.78;
      ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    // Subtle sketchbook dot-grid overlay + soft warm paper center clarity wash
    const cx = this.viewWidth * 0.5;
    const cy = this.viewHeight * 0.48;
    const r = Math.max(this.viewWidth, this.viewHeight) * 0.75;
    const wash = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    wash.addColorStop(0, 'rgba(236, 236, 229, 0.34)');
    wash.addColorStop(0.65, 'rgba(229, 230, 223, 0.14)');
    wash.addColorStop(1, 'rgba(182, 186, 178, 0.34)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    ctx.fillStyle = 'rgba(31, 36, 41, 0.12)';
    const dotStep = 26;
    for (let y = (this.offsetY % dotStep + dotStep) % dotStep; y < this.viewHeight; y += dotStep) {
      for (let x = (this.offsetX % dotStep + dotStep) % dotStep; x < this.viewWidth; x += dotStep) {
        ctx.fillRect(x, y, 1.3, 1.3);
      }
    }
  }

  private drawTerrain(ctx: CanvasRenderingContext2D) {
    const terrain = this.terrain;
    if (!terrain) return;

    // 1. Country Landmasses (Architectural Sketchbook Raised Plateaus with Vertical Cliff Striations)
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

        // Outer shoreline ink-hatch shadow into the sea
        ctx.save();
        ctx.translate(0, 15);
        traceLand();
        ctx.fillStyle = 'rgba(31, 36, 41, 0.22)';
        ctx.fill();
        ctx.restore();

        // Raised architectural vertical cliff-face extrusion (inspired by the Pinterest sketch plateaus)
        ctx.save();
        ctx.translate(0, 10);
        traceLand();
        ctx.fillStyle = '#c8cbc2';
        ctx.fill();
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();

        // Fine vertical pen-and-ink cliff striation lines connecting top plateau to cliff base
        ctx.save();
        ctx.strokeStyle = 'rgba(31, 36, 41, 0.48)';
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

        // Elevated sketchbook paper plateau top
        traceLand();
        ctx.fillStyle = land.fill ?? '#eaeae2';
        ctx.fill();

        // Crisp dark charcoal fountain-pen coastline border
        traceLand();
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Subtle inner inset ink contour line
        ctx.save();
        traceLand();
        ctx.clip();
        ctx.strokeStyle = 'rgba(31, 36, 41, 0.16)';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }
    }

    // 2. Hand-Inked Rivers (charcoal banks + pale slate-blue ink-wash water + sketched ripples)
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

        // Outer bank cross-hatch shading halo
        traceRiver();
        ctx.strokeStyle = 'rgba(31, 36, 41, 0.18)';
        ctx.lineWidth = river.width + 14;
        ctx.stroke();

        // Crisp architectural ink riverbanks
        traceRiver();
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = river.width + 5;
        ctx.stroke();

        // Recessed stone/cliff riverbank rim
        traceRiver();
        ctx.strokeStyle = '#b4c6d0';
        ctx.lineWidth = river.width;
        ctx.stroke();

        // Pale ink-wash water center
        traceRiver();
        ctx.strokeStyle = '#cfe0e8';
        ctx.lineWidth = river.width * 0.62;
        ctx.stroke();

        // Animated hand-sketched flowing ink ripple dashes
        traceRiver();
        ctx.strokeStyle = 'rgba(31, 36, 41, 0.34)';
        ctx.lineWidth = Math.max(1.5, river.width * 0.08);
        ctx.setLineDash([10, 18]);
        ctx.lineDashOffset = -this.ambientTime * 26;
        ctx.stroke();

        ctx.restore();
      }
    }

    // 3. Architectural Pen-and-Ink Bridges (timber planks & stone abutments)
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

        // Ink shadow on water
        ctx.fillStyle = 'rgba(31, 36, 41, 0.28)';
        ctx.beginPath();
        ctx.roundRect(-2, -w * 0.5 + 4, len + 4, w, 3);
        ctx.fill();

        // Warm parchment-timber bridge deck with crisp ink outline
        ctx.fillStyle = '#e0d6be';
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(0, -w * 0.5, len, w, 2);
        ctx.fill();
        ctx.stroke();

        // Hand-inked wooden plank cross-slats
        ctx.strokeStyle = 'rgba(31, 36, 41, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let px = 8; px < len - 6; px += 9) {
          ctx.moveTo(px, -w * 0.44);
          ctx.lineTo(px, w * 0.44);
        }
        ctx.stroke();

        // Inked bridge guardrails
        ctx.fillStyle = '#c8bc9f';
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.1;
        ctx.fillRect(0, -w * 0.5 - 1.5, len, 3.2);
        ctx.strokeRect(0, -w * 0.5 - 1.5, len, 3.2);
        ctx.fillRect(0, w * 0.5 - 1.7, len, 3.2);
        ctx.strokeRect(0, w * 0.5 - 1.7, len, 3.2);

        // Stone bridgehead posts on both ends
        ctx.fillStyle = '#d4d5cd';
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
    for (const node of this.nodes) {
      if (node.owner === 'neutral') continue;
      const vis = FACTION_VISUALS[node.owner];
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
      const a = this.nodes.find((n) => n.id === aId);
      const b = this.nodes.find((n) => n.id === bId);
      if (!a || !b) continue;

      if (a.owner !== 'neutral' && a.owner === b.owner) {
        const vis = FACTION_VISUALS[a.owner];
        ctx.strokeStyle = vis.color;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.38;
        ctx.setLineDash([7, 6]);
      } else {
        // Architectural hand-sketched dashed footpaths (- - -)
        ctx.strokeStyle = '#1f2429';
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.22;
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
      const tgt = this.nodes.find((n) => n.id === node.telegraph!.targetId);
      if (!tgt) continue;
      const progress = 1 - node.telegraph.remaining / node.telegraph.duration;
      const angle = Math.atan2(tgt.y - node.y, tgt.x - node.x);
      const vis = FACTION_VISUALS[node.owner];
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

  private drawSelectionAndDrag(ctx: CanvasRenderingContext2D) {
    const hoveredTarget =
      this.hoveredNodeId !== null
        ? this.nodes.find((n) => n.id === this.hoveredNodeId) ?? null
        : null;

    const endX = hoveredTarget ? hoveredTarget.x : this.pointerWorldX;
    const endY = hoveredTarget ? hoveredTarget.y : this.pointerWorldY;
    const ratio = this.getEffectiveRatio();
    let totalPreviewSend = 0;

    for (const id of this.selectedIds) {
      const src = this.nodes.find((n) => n.id === id);
      if (!src || src.owner !== 'player') continue;
      const sr = this.getVisualRadius(src);

      // Active crisp blue-ink selection ring
      ctx.save();
      ctx.strokeStyle = '#1d4ed8';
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
        }

        const dx = endX - src.x;
        const dy = endY - src.y;
        const dist = Math.hypot(dx, dy);
        if (dist > sr + 6) {
          const ang = Math.atan2(dy, dx);
          const tr = hoveredTarget ? this.getVisualRadius(hoveredTarget) : 0;
          const sx = src.x + Math.cos(ang) * (sr + 6);
          const sy = src.y + Math.sin(ang) * (sr + 6);
          const tx = hoveredTarget ? endX - Math.cos(ang) * (tr + 8) : endX;
          const ty = hoveredTarget ? endY - Math.sin(ang) * (tr + 8) : endY;

          const isReinforce = hoveredTarget && hoveredTarget.owner === 'player';
          const lineColor = isReinforce ? '#1d4ed8' : hoveredTarget ? '#dc2626' : '#1f2429';

          ctx.save();
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 2.6 * Math.min(1.45, this.mobileVisualBoost);
          ctx.setLineDash([7, 5]);
          ctx.lineDashOffset = -this.ambientTime * 42;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Arrowhead
          ctx.setLineDash([]);
          ctx.fillStyle = lineColor;
          ctx.translate(tx, ty);
          ctx.rotate(ang);
          const ah = Math.min(1.35, this.mobileVisualBoost);
          ctx.beginPath();
          ctx.moveTo(5 * ah, 0);
          ctx.lineTo(-8 * ah, -6 * ah);
          ctx.lineTo(-6 * ah, 0);
          ctx.lineTo(-8 * ah, 6 * ah);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Target snap highlight + unit dispatch count preview
    if (this.isDragging && this.dragDidSweepOrLeave && totalPreviewSend > 0) {
      const tr = hoveredTarget ? this.getVisualRadius(hoveredTarget) : 0;
      if (hoveredTarget) {
        const ringColor = hoveredTarget.owner === 'player' ? '#1d4ed8' : '#dc2626';
        ctx.save();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2.8 * Math.min(1.4, this.mobileVisualBoost);
        ctx.beginPath();
        ctx.arc(hoveredTarget.x, hoveredTarget.y, tr + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const badgeScale =
        !this.isDemo && this.isCompactViewport()
          ? Math.max(this.mobileVisualBoost, Math.min(1.85, 0.76 / Math.max(0.24, this.scale)))
          : 1;
      const labelX = endX;
      const labelY = hoveredTarget ? hoveredTarget.y - tr - 18 * badgeScale : endY - 22 * badgeScale;
      ctx.save();
      ctx.font = `700 ${Math.round(13 * badgeScale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const txt = `${totalPreviewSend}`;
      const metrics = ctx.measureText(txt);
      const bw = metrics.width + 14 * badgeScale;
      const bh = 20 * badgeScale;
      ctx.fillStyle = '#1f2429';
      ctx.strokeStyle = '#f6f5ef';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(labelX - bw * 0.5, labelY - bh * 0.5, bw, bh, 4 * badgeScale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f6f5ef';
      ctx.fillText(txt, labelX, labelY + 0.5);
      ctx.restore();
    }
  }

  private drawUnits(ctx: CanvasRenderingContext2D) {
    const unitScale =
      !this.isDemo && this.isCompactViewport()
        ? Math.max(this.mobileVisualBoost, Math.min(1.85, 0.72 / Math.max(0.24, this.scale)))
        : this.mobileVisualBoost;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.alive) continue;
      const vis = FACTION_VISUALS[u.owner];
      const dotR = (u.speed > BASE_UNIT_SPEED * 1.2 ? 8.6 : 8.0) * unitScale;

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

      ctx.restore();
    }
  }

  private drawNodes(ctx: CanvasRenderingContext2D) {
    const boost = this.mobileVisualBoost;
    const minReadableTextBoost =
      !this.isDemo && this.isCompactViewport()
        ? Math.min(3.1, 1.08 / Math.max(0.24, this.scale))
        : 1;
    const textBoost = Math.max(boost, minReadableTextBoost);
    const starBoost = Math.min(1.6, textBoost);
    for (const node of this.nodes) {
      const vis = FACTION_VISUALS[node.owner];
      const r = node.radius * node.pulseScale * boost;
      const isNeutral = node.owner === 'neutral';

      ctx.save();
      ctx.translate(node.x, node.y);

      // 1. Offset architectural ink shadow beneath circular base pad
      ctx.fillStyle = 'rgba(31, 36, 41, 0.24)';
      ctx.beginPath();
      ctx.ellipse(2 * boost, 6 * boost, r + 2.5 * boost, r * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Crisp ivory-paper circular foundation pad with dark charcoal ink rim
      ctx.fillStyle = isNeutral ? '#ecebe3' : '#f7f6f0';
      ctx.beginPath();
      ctx.arc(0, 0, r + 1.5 * boost, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 2.2 * Math.min(1.4, boost);
      ctx.beginPath();
      ctx.arc(0, 0, r + 1.5 * boost, 0, Math.PI * 2);
      ctx.stroke();

      // Inner colored faction perimeter band
      ctx.strokeStyle = node.hitFlash > 0.15 ? '#ffffff' : vis.color;
      ctx.lineWidth = (node.kind === 'citadel' ? 3.5 : 2.8) * Math.min(1.4, boost);
      ctx.beginPath();
      ctx.arc(0, 0, r - 1.6 * boost, 0, Math.PI * 2);
      ctx.stroke();

      // Production capacity progress arc around inner pad
      if (!isNeutral) {
        const cap = this.getNodeCap(node);
        const fillFrac = Math.min(1, node.units / cap);
        ctx.strokeStyle = vis.dark;
        ctx.lineWidth = 2.5 * Math.min(1.35, boost);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r - 5.2 * boost, -Math.PI * 0.5, -Math.PI * 0.5 + fillFrac * Math.PI * 2);
        ctx.stroke();
      }

      // 3. Architectural Pen-and-Ink House Structure
      this.drawHouseStructure(ctx, node, r, vis);

      // Hit flash overlay across pad
      if (node.hitFlash > 0.05) {
        ctx.fillStyle = `rgba(255, 255, 255, ${node.hitFlash * 0.45})`;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. High-contrast Charcoal Ink Unit Count Plaque anchored cleanly at the foot of each house
      const countText = String(Math.floor(node.units));
      const fontSize = Math.round((node.kind === 'citadel' ? 15 : 14.5) * textBoost * 10) / 10;
      ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
      const textW = ctx.measureText(countText).width;
      const plaqueW = Math.max(34 * textBoost, textW + 16 * textBoost);
      const plaqueH = 22 * textBoost;
      const plaqueY = r * 0.74;

      ctx.fillStyle = isNeutral ? '#2b333b' : '#181d22';
      ctx.strokeStyle = isNeutral ? '#f7f6f0' : vis.color;
      ctx.lineWidth = 2.1 * Math.min(1.4, textBoost);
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
          this.drawMiniStar(ctx, startX + l * starGap, starY, 3.9 * starBoost, '#d97706');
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
    const wallLight = isNeutral ? '#e6e5dc' : '#faf9f4';
    const wallShade = isNeutral ? '#cfcec3' : '#dfddd2';
    const roofMain = vis.color;
    const roofHighlight = '#1f2429';
    const windowGlow = isNeutral ? '#475569' : '#f59e0b';
    const doorFill = isNeutral ? '#475569' : '#1f2429';
    const goldTrim = node.level >= 2;
    const d = Math.max(0.95, r / 27);

    ctx.save();
    // Vertical shift so the enlarged house sits proudly above the foot unit plaque
    ctx.translate(0, -6.5 * d);

    if (node.kind === 'outpost') {
      const w = r * 1.06;
      const wallTop = -r * 0.14;
      const wallBottom = r * 0.44;
      const roofPeak = -r * 0.78;

      // Chimney on right slope
      ctx.fillStyle = wallShade;
      ctx.fillRect(w * 0.16, roofPeak + 4 * d, w * 0.16, r * 0.34);

      // House front walls (split light/shade for crisp 2.5D feel)
      ctx.fillStyle = wallLight;
      ctx.fillRect(-w * 0.46, wallTop, w * 0.46, wallBottom - wallTop);
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, w * 0.46, wallBottom - wallTop);

      // Crisp wall outline
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.5 * Math.min(1.38, d);
      ctx.strokeRect(-w * 0.46, wallTop, w * 0.92, wallBottom - wallTop);

      // Door + warm windows
      ctx.fillStyle = doorFill;
      ctx.beginPath();
      ctx.roundRect(-3.8 * d, wallBottom - 10.5 * d, 7.6 * d, 10.5 * d, [3 * d, 3 * d, 0, 0]);
      ctx.fill();

      ctx.fillStyle = windowGlow;
      ctx.fillRect(-w * 0.35, wallTop + 4 * d, 5.4 * d, 5.4 * d);
      ctx.fillRect(w * 0.35 - 5.4 * d, wallTop + 4 * d, 5.4 * d, 5.4 * d);

      // Pitched gabled roof
      ctx.fillStyle = roofMain;
      ctx.beginPath();
      ctx.moveTo(0, roofPeak);
      ctx.lineTo(w * 0.62, wallTop + 2 * d);
      ctx.lineTo(-w * 0.62, wallTop + 2 * d);
      ctx.closePath();
      ctx.fill();

      // Roof light ridge edge
      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.3 : 1.7) * Math.min(1.38, d);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-w * 0.58, wallTop + 1 * d);
      ctx.lineTo(0, roofPeak);
      ctx.lineTo(w * 0.58, wallTop + 1 * d);
      ctx.stroke();
    } else if (node.kind === 'citadel') {
      // Fortified Manor / Castle-House with twin side battlements & peaked roof
      const w = r * 1.18;
      const wallTop = -r * 0.2;
      const wallBottom = r * 0.44;
      const roofPeak = -r * 0.84;
      const lw = Math.min(1.38, d);

      // Left & right stone corner turrets with crenellations
      const turretW = w * 0.25;
      const turretTop = wallTop - 7 * d;
      for (const side of [-1, 1]) {
        const tx = side === -1 ? -w * 0.52 : w * 0.52 - turretW;
        ctx.fillStyle = side === -1 ? wallLight : wallShade;
        ctx.fillRect(tx, turretTop, turretW, wallBottom - turretTop);
        ctx.strokeStyle = '#0e1726';
        ctx.lineWidth = 1.35 * lw;
        ctx.strokeRect(tx, turretTop, turretW, wallBottom - turretTop);
        // Battlement merlons
        ctx.fillStyle = roofMain;
        ctx.fillRect(tx - 1 * d, turretTop - 3 * d, turretW + 2 * d, 4 * d);
      }

      // Main central manor wall
      ctx.fillStyle = wallLight;
      ctx.fillRect(-w * 0.32, wallTop, w * 0.32, wallBottom - wallTop);
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, w * 0.32, wallBottom - wallTop);
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.45 * lw;
      ctx.strokeRect(-w * 0.32, wallTop, w * 0.64, wallBottom - wallTop);

      // Arched keep gate
      ctx.fillStyle = doorFill;
      ctx.beginPath();
      ctx.roundRect(-5.2 * d, wallBottom - 12.5 * d, 10.4 * d, 12.5 * d, [5 * d, 5 * d, 0, 0]);
      ctx.fill();

      // Lit tower windows
      ctx.fillStyle = windowGlow;
      ctx.fillRect(-w * 0.43, turretTop + 7 * d, 4 * d, 5.8 * d);
      ctx.fillRect(w * 0.43 - 4 * d, turretTop + 7 * d, 4 * d, 5.8 * d);

      // Grand peaked roof
      ctx.fillStyle = roofMain;
      ctx.beginPath();
      ctx.moveTo(0, roofPeak);
      ctx.lineTo(w * 0.44, wallTop + 1 * d);
      ctx.lineTo(-w * 0.44, wallTop + 1 * d);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.4 : 1.75) * lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-w * 0.42, wallTop + 1 * d);
      ctx.lineTo(0, roofPeak);
      ctx.lineTo(w * 0.42, wallTop + 1 * d);
      ctx.stroke();
    } else if (node.kind === 'forge') {
      // Workshop / Factory House with chimney & sawtooth roof
      const w = r * 1.12;
      const wallTop = -r * 0.12;
      const wallBottom = r * 0.44;
      const lw = Math.min(1.38, d);

      // Industrial chimney on right
      ctx.fillStyle = '#475569';
      ctx.fillRect(w * 0.24, -r * 0.76, w * 0.16, r * 0.72);
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.25 * lw;
      ctx.strokeRect(w * 0.24, -r * 0.76, w * 0.16, r * 0.72);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(w * 0.23, -r * 0.78, w * 0.18, 3.2 * d);

      // Subtle rising smoke puff when owned
      if (!isNeutral) {
        const puffPhase = (this.ambientTime * 1.4 + node.id) % 1;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - puffPhase) * 0.42})`;
        ctx.beginPath();
        ctx.arc(w * 0.32 + puffPhase * 5 * d, -r * 0.82 - puffPhase * 10 * d, (2.6 + puffPhase * 2.8) * d, 0, Math.PI * 2);
        ctx.fill();
      }

      // Workshop walls
      ctx.fillStyle = wallLight;
      ctx.fillRect(-w * 0.48, wallTop, w * 0.48, wallBottom - wallTop);
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, w * 0.48, wallBottom - wallTop);
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.45 * lw;
      ctx.strokeRect(-w * 0.48, wallTop, w * 0.96, wallBottom - wallTop);

      // Warm glowing forge windows
      ctx.fillStyle = isNeutral ? '#334155' : '#fbbf24';
      ctx.fillRect(-w * 0.35, wallTop + 4.5 * d, 7.5 * d, 6.2 * d);
      ctx.fillRect(w * 0.05, wallTop + 4.5 * d, 7.5 * d, 6.2 * d);

      // Twin sawtooth workshop roofs
      ctx.fillStyle = roofMain;
      ctx.beginPath();
      ctx.moveTo(-w * 0.54, wallTop + 2 * d);
      ctx.lineTo(-w * 0.14, -r * 0.6);
      ctx.lineTo(w * 0.0, wallTop + 2 * d);
      ctx.lineTo(w * 0.34, -r * 0.54);
      ctx.lineTo(w * 0.54, wallTop + 2 * d);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.2 : 1.6) * lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-w * 0.52, wallTop + 1 * d);
      ctx.lineTo(-w * 0.14, -r * 0.6);
      ctx.lineTo(w * 0.0, wallTop - 1 * d);
      ctx.lineTo(w * 0.34, -r * 0.54);
      ctx.lineTo(w * 0.52, wallTop + 1 * d);
      ctx.stroke();
    } else if (node.kind === 'artillery') {
      // Heavy War-Game Artillery Bunker-House with Rotating Cannon Turret, Recoil & Muzzle Blast
      const w = r * 1.12;
      const wallTop = -r * 0.1;
      const wallBottom = r * 0.44;
      const lw = Math.min(1.38, d);

      // Reinforced sloped armored bunker base walls
      ctx.fillStyle = wallLight;
      ctx.beginPath();
      ctx.moveTo(-w * 0.52, wallBottom);
      ctx.lineTo(-w * 0.44, wallTop);
      ctx.lineTo(0, wallTop);
      ctx.lineTo(0, wallBottom);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = wallShade;
      ctx.beginPath();
      ctx.moveTo(0, wallTop);
      ctx.lineTo(w * 0.44, wallTop);
      ctx.lineTo(w * 0.52, wallBottom);
      ctx.lineTo(0, wallBottom);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.5 * lw;
      ctx.beginPath();
      ctx.moveTo(-w * 0.52, wallBottom);
      ctx.lineTo(-w * 0.44, wallTop);
      ctx.lineTo(w * 0.44, wallTop);
      ctx.lineTo(w * 0.52, wallBottom);
      ctx.closePath();
      ctx.stroke();

      // Armored firing slit window
      ctx.fillStyle = isNeutral ? '#1e293b' : '#f97316';
      ctx.fillRect(-w * 0.24, wallTop + 5 * d, w * 0.48, 3.6 * d);

      // Rotating roof cannon turret assembly
      const turretY = wallTop - 4 * d;
      const angle = node.turretAngle ?? -0.5;
      const recoilPx = (node.recoil ?? 0) * 6.5 * d;

      // Turret ring platform
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.4 * lw;
      ctx.beginPath();
      ctx.ellipse(0, turretY + 2 * d, r * 0.44, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating Heavy Cannon Barrel
      ctx.save();
      ctx.translate(0, turretY);
      ctx.rotate(angle);

      const barrelLen = r * 0.88 - recoilPx;
      // Barrel shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(2 * d - recoilPx, -3.5 * d + 3 * d, barrelLen, 7 * d);

      // Steel artillery cannon tube
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4 * lw;
      ctx.beginPath();
      ctx.roundRect(0 - recoilPx, -4 * d, barrelLen, 8 * d, 2 * d);
      ctx.fill();
      ctx.stroke();

      // Metallic highlight stripe along barrel top
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(3 * d - recoilPx, -2.6 * d, Math.max(4, barrelLen - 8 * d), 2.1 * d);

      // Flared heavy muzzle brake at barrel tip
      ctx.fillStyle = goldTrim ? '#fbbf24' : '#f97316';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2 * lw;
      ctx.fillRect(barrelLen - 5 * d, -5.5 * d, 6.5 * d, 11 * d);
      ctx.strokeRect(barrelLen - 5 * d, -5.5 * d, 6.5 * d, 11 * d);

      // Fiery muzzle flash star when firing!
      if (node.muzzleFlash && node.muzzleFlash > 0.05) {
        const mf = node.muzzleFlash;
        ctx.save();
        ctx.translate(barrelLen + 4 * d, 0);
        const flashGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 18 * mf * d);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${mf})`);
        flashGrad.addColorStop(0.35, `rgba(253, 224, 71, ${mf * 0.95})`);
        flashGrad.addColorStop(0.7, `rgba(249, 115, 22, ${mf * 0.75})`);
        flashGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 18 * mf * d, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Armored faction cupola dome on top of turret
      ctx.fillStyle = roofMain;
      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.2 : 1.7) * lw;
      ctx.beginPath();
      ctx.arc(0, turretY, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Center rangefinder optic bolt
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, turretY, 3 * d, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'bastion') {
      // Bastion: Heavy Geometric Fortress-House with Diamond Crest Roof (spawns Diamond troops)
      const w = r * 1.16;
      const wallTop = -r * 0.1;
      const wallBottom = r * 0.44;
      const lw = Math.min(1.38, d);

      // Sloped stone armored walls
      ctx.fillStyle = wallLight;
      ctx.beginPath();
      ctx.moveTo(-w * 0.54, wallBottom);
      ctx.lineTo(-w * 0.46, wallTop);
      ctx.lineTo(0, wallTop);
      ctx.lineTo(0, wallBottom);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = wallShade;
      ctx.beginPath();
      ctx.moveTo(0, wallTop);
      ctx.lineTo(w * 0.46, wallTop);
      ctx.lineTo(w * 0.54, wallBottom);
      ctx.lineTo(0, wallBottom);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.5 * lw;
      ctx.beginPath();
      ctx.moveTo(-w * 0.54, wallBottom);
      ctx.lineTo(-w * 0.46, wallTop);
      ctx.lineTo(w * 0.46, wallTop);
      ctx.lineTo(w * 0.54, wallBottom);
      ctx.closePath();
      ctx.stroke();

      // Reinforced iron gate
      ctx.fillStyle = doorFill;
      ctx.fillRect(-5 * d, wallBottom - 11 * d, 10 * d, 11 * d);

      // Diamond crest crown roof
      ctx.fillStyle = roofMain;
      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.3 : 1.75) * lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88);
      ctx.lineTo(w * 0.54, wallTop - 1 * d);
      ctx.lineTo(0, wallTop + 9 * d);
      ctx.lineTo(-w * 0.54, wallTop - 1 * d);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing inner diamond gem
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(5.5 * d, -r * 0.36);
      ctx.lineTo(0, -r * 0.1);
      ctx.lineTo(-5.5 * d, -r * 0.36);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'sanctuary') {
      // Sanctuary / Moon Hall: Curved Dome Pavilion with Golden Crescent Finial (spawns Crescent troops)
      const w = r * 1.08;
      const wallTop = -r * 0.08;
      const wallBottom = r * 0.44;
      const lw = Math.min(1.38, d);

      // Pavilion pillars & walls
      ctx.fillStyle = wallLight;
      ctx.fillRect(-w * 0.44, wallTop, w * 0.44, wallBottom - wallTop);
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, w * 0.44, wallBottom - wallTop);
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.45 * lw;
      ctx.strokeRect(-w * 0.44, wallTop, w * 0.88, wallBottom - wallTop);

      // Arched moonlit portal
      ctx.fillStyle = isNeutral ? '#475569' : '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-4.5 * d, wallBottom - 11.5 * d, 9 * d, 11.5 * d, [4.5 * d, 4.5 * d, 0, 0]);
      ctx.fill();

      // Sweeping curved dome roof
      ctx.fillStyle = roofMain;
      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.3 : 1.7) * lw;
      ctx.beginPath();
      ctx.moveTo(-w * 0.58, wallTop + 2 * d);
      ctx.quadraticCurveTo(0, -r * 0.92, w * 0.58, wallTop + 2 * d);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden Crescent Moon Emblem above roof
      const moonY = -r * 0.7;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#1f2429';
      ctx.lineWidth = 1.2 * lw;
      ctx.beginPath();
      ctx.arc(0, moonY, 6.2 * d, -Math.PI * 0.6, Math.PI * 0.6, false);
      ctx.quadraticCurveTo(-1.2 * d, moonY, Math.cos(-Math.PI * 0.6) * 6.2 * d, moonY + Math.sin(-Math.PI * 0.6) * 6.2 * d);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (node.kind === 'arsenal') {
      // Shock Arsenal: Twin-Gable Assault Depot with Triangle Chevron (spawns Triangle shock squads)
      const w = r * 1.1;
      const wallTop = -r * 0.1;
      const wallBottom = r * 0.44;
      const lw = Math.min(1.38, d);

      ctx.fillStyle = wallLight;
      ctx.fillRect(-w * 0.48, wallTop, w * 0.48, wallBottom - wallTop);
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, w * 0.48, wallBottom - wallTop);
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.45 * lw;
      ctx.strokeRect(-w * 0.48, wallTop, w * 0.96, wallBottom - wallTop);

      // Triangle emblem on gate
      ctx.fillStyle = windowGlow;
      ctx.beginPath();
      ctx.moveTo(0, wallTop + 3.5 * d);
      ctx.lineTo(5.5 * d, wallBottom - 3 * d);
      ctx.lineTo(-5.5 * d, wallBottom - 3 * d);
      ctx.closePath();
      ctx.fill();

      // Twin sharp triangular gables
      ctx.fillStyle = roofMain;
      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.2 : 1.65) * lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-w * 0.56, wallTop + 2 * d);
      ctx.lineTo(-w * 0.24, -r * 0.72);
      ctx.lineTo(0, wallTop - 2 * d);
      ctx.lineTo(w * 0.24, -r * 0.72);
      ctx.lineTo(w * 0.56, wallTop + 2 * d);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Spire: Tall Sleek Watchtower House with steep pointed roof & waving flag
      const w = r * 0.84;
      const wallTop = -r * 0.16;
      const wallBottom = r * 0.44;
      const roofPeak = -r * 0.9;
      const lw = Math.min(1.38, d);

      // Tower house walls
      ctx.fillStyle = wallLight;
      ctx.fillRect(-w * 0.46, wallTop, w * 0.46, wallBottom - wallTop);
      ctx.fillStyle = wallShade;
      ctx.fillRect(0, wallTop, w * 0.46, wallBottom - wallTop);
      ctx.strokeStyle = '#0e1726';
      ctx.lineWidth = 1.45 * lw;
      ctx.strokeRect(-w * 0.46, wallTop, w * 0.92, wallBottom - wallTop);

      // Round lookout window + door
      ctx.fillStyle = windowGlow;
      ctx.beginPath();
      ctx.arc(0, wallTop + 7.5 * d, 3.5 * d, 0, Math.PI * 2);
      ctx.fill();

      // Steep spire roof
      ctx.fillStyle = roofMain;
      ctx.beginPath();
      ctx.moveTo(0, roofPeak);
      ctx.lineTo(w * 0.68, wallTop + 2 * d);
      ctx.lineTo(-w * 0.68, wallTop + 2 * d);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = goldTrim ? '#fde047' : roofHighlight;
      ctx.lineWidth = (goldTrim ? 2.2 : 1.6) * lw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-w * 0.64, wallTop + 1 * d);
      ctx.lineTo(0, roofPeak);
      ctx.lineTo(w * 0.64, wallTop + 1 * d);
      ctx.stroke();

      // Animated waving pennant flag on peak
      const wave = Math.sin(this.ambientTime * 6 + node.id) * 2.2 * d;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.4 * lw;
      ctx.beginPath();
      ctx.moveTo(0, roofPeak);
      ctx.lineTo(0, roofPeak - 9 * d);
      ctx.stroke();

      ctx.fillStyle = roofHighlight;
      ctx.beginPath();
      ctx.moveTo(0, roofPeak - 9 * d);
      ctx.lineTo(10 * d, roofPeak - 6.5 * d + wave * 0.6);
      ctx.lineTo(0, roofPeak - 3.5 * d);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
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

  private drawArtilleryRangeRings(ctx: CanvasRenderingContext2D) {
    if (this.isDemo) return;
    for (const node of this.nodes) {
      if (node.kind !== 'artillery') continue;
      const isFocused =
        this.selectedIds.has(node.id) || this.hoveredNodeId === node.id;
      if (!isFocused) continue;

      const range = this.getArtilleryRange(node);
      const vis = FACTION_VISUALS[node.owner];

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
      const vis = FACTION_VISUALS[sh.owner];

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
    const cScale =
      !this.isDemo && this.isCompactViewport()
        ? Math.max(this.mobileVisualBoost, Math.min(1.88, 0.76 / Math.max(0.24, this.scale)))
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
}
