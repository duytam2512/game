import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  Package,
  Pause,
  Plane,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Star,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { audio } from '../game/audio';
import { I18N, formatTime } from '../game/i18n';
import { ALL_SECTORS } from '../game/maps';
import {
  FactionId,
  Language,
  MapTerrain,
  MatchReplay,
  ReplayHighlight,
  ReplayHighlightKind,
  getBattlefieldBiome,
  resolveFactionVisual,
} from '../game/types';
import { ClubCrestBadge } from './CommanderEmblem';

interface ReplayModalProps {
  replay: MatchReplay;
  language: Language;
  playerCallsign: string;
  onClose: () => void;
}

type ReplaySpeed = 1 | 2 | 4;

const OWNER_FROM_CODE: FactionId[] = ['neutral', 'player', 'crimson', 'amber', 'emerald'];

function decodeOwner(code: number): FactionId {
  return OWNER_FROM_CODE[code] ?? 'neutral';
}

function getHighlightIcon(kind: ReplayHighlightKind) {
  if (kind === 'victory') return Trophy;
  if (kind === 'weapon') return Zap;
  if (kind === 'airlift') return Plane;
  if (kind === 'crate') return Package;
  if (kind === 'heavy_capture') return Flame;
  if (kind === 'assault') return Swords;
  return Crosshair;
}

function getHighlightAccent(kind: ReplayHighlightKind): string {
  if (kind === 'victory') return '#d97706';
  if (kind === 'weapon') return '#7c3aed';
  if (kind === 'airlift') return '#0284c7';
  if (kind === 'crate') return '#ca8a04';
  if (kind === 'heavy_capture') return '#dc2626';
  if (kind === 'assault') return '#ea580c';
  return '#2563eb';
}

export function ReplayModal({
  replay,
  language,
  playerCallsign,
  onClose,
}: ReplayModalProps) {
  const t = I18N[language];
  const isVi = language === 'vi';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgCacheRef = useRef<HTMLCanvasElement | null>(null);

  const [playing, setPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<ReplaySpeed>(2);
  const [playhead, setPlayhead] = useState<number>(0);

  const playheadRef = useRef(0);
  playheadRef.current = playhead;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const duration = Math.max(1, replay.durationSec || replay.keyframes[replay.keyframes.length - 1]?.t || 1);
  const title = isVi ? replay.titleVi : replay.titleEn;
  const playerVis = resolveFactionVisual('player', replay.playerColorId);

  const resolvedTerrain = useMemo<MapTerrain | undefined>(() => {
    const sectorTerrain =
      !replay.terrain && replay.mode === 'campaign'
        ? ALL_SECTORS.find((s) => s.id === replay.sectorId)?.terrain
        : undefined;
    const base = replay.terrain ?? sectorTerrain;
    if (!base && (!replay.terrainZones || replay.terrainZones.length === 0)) {
      return undefined;
    }
    return {
      theme: base?.theme ?? 'tactical',
      biome: base?.biome,
      landmasses: base?.landmasses,
      rivers: base?.rivers,
      bridges: base?.bridges,
      zones: replay.terrainZones ?? base?.zones,
      countryCode: base?.countryCode,
    };
  }, [replay]);

  const biome = useMemo(
    () =>
      getBattlefieldBiome({
        sectorId: replay.sectorId,
        index: replay.sectorIndex,
        category: replay.category,
        terrain: resolvedTerrain,
      }),
    [replay.sectorId, replay.sectorIndex, replay.category, resolvedTerrain]
  );

  // Lookup map from node ID to static node coordinates
  const nodeMetaById = useMemo(() => {
    const map = new Map<number, (typeof replay.nodesMeta)[number]>();
    for (const n of replay.nodesMeta) {
      map.set(n.id, n);
    }
    return map;
  }, [replay.nodesMeta]);

  // Precompute nearby tactical lane connections for crisp visual continuity
  const lanes = useMemo(() => {
    const pairs: [number, number][] = [];
    const maxDist = 315 * 1.24;
    for (let i = 0; i < replay.nodesMeta.length; i++) {
      for (let j = i + 1; j < replay.nodesMeta.length; j++) {
        const a = replay.nodesMeta[i];
        const b = replay.nodesMeta[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) <= maxDist) {
          pairs.push([i, j]);
        }
      }
    }
    return pairs;
  }, [replay.nodesMeta]);

  // Precompute capture flip timestamps so replay renders crisp shockwave rings on base takeovers
  const captureFlips = useMemo(() => {
    const flips: { nodeIdx: number; t: number; newOwner: FactionId }[] = [];
    const kfs = replay.keyframes;
    for (let k = 1; k < kfs.length; k++) {
      const prev = kfs[k - 1];
      const curr = kfs[k];
      for (let i = 0; i < curr.n.length; i++) {
        if (prev.n[i] && curr.n[i][0] !== prev.n[i][0]) {
          flips.push({
            nodeIdx: i,
            t: curr.t,
            newOwner: decodeOwner(curr.n[i][0]),
          });
        }
      }
    }
    return flips;
  }, [replay.keyframes]);

  // Compute interpolated state & faction scoreboard at any time t
  const sampleFrameAt = useCallback(
    (timeSec: number) => {
      const kfs = replay.keyframes;
      if (kfs.length === 0) {
        return {
          nodes: replay.nodesMeta.map(() => ({
            owner: 'neutral' as FactionId,
            units: 0,
            level: 1 as 1 | 2 | 3,
          })),
          factionUnits: { neutral: 0, player: 0, crimson: 0, amber: 0, emerald: 0 } as Record<
            FactionId,
            number
          >,
          factionNodes: { neutral: 0, player: 0, crimson: 0, amber: 0, emerald: 0 } as Record<
            FactionId,
            number
          >,
        };
      }

      if (timeSec <= kfs[0].t || kfs.length === 1) {
        const kf = kfs[0];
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
        const nodes = kf.n.map((tuple) => {
          const owner = decodeOwner(tuple[0]);
          factionUnits[owner] += tuple[1];
          factionNodes[owner] += 1;
          return { owner, units: tuple[1], level: tuple[2] };
        });
        return { nodes, factionUnits, factionNodes };
      }

      const last = kfs[kfs.length - 1];
      if (timeSec >= last.t) {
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
        const nodes = last.n.map((tuple) => {
          const owner = decodeOwner(tuple[0]);
          factionUnits[owner] += tuple[1];
          factionNodes[owner] += 1;
          return { owner, units: tuple[1], level: tuple[2] };
        });
        return { nodes, factionUnits, factionNodes };
      }

      // Binary search for surrounding keyframes
      let lo = 0;
      let hi = kfs.length - 1;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (kfs[mid].t <= timeSec) lo = mid;
        else hi = mid;
      }
      const a = kfs[lo];
      const b = kfs[hi];
      const span = Math.max(0.01, b.t - a.t);
      const alpha = Math.max(0, Math.min(1, (timeSec - a.t) / span));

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

      const nodes = a.n.map((tA, idx) => {
        const tB = b.n[idx] ?? tA;
        const sameOwner = tA[0] === tB[0];
        const useB = alpha >= 0.72;
        const owner = decodeOwner(sameOwner ? tA[0] : useB ? tB[0] : tA[0]);
        const units = sameOwner
          ? Math.round(tA[1] + (tB[1] - tA[1]) * alpha)
          : useB
            ? tB[1]
            : Math.max(1, Math.round(tA[1] * (1 - alpha * 0.75)));
        const level = useB ? tB[2] : tA[2];
        factionUnits[owner] += units;
        factionNodes[owner] += 1;
        return { owner, units, level };
      });

      return { nodes, factionUnits, factionNodes };
    },
    [replay]
  );

  // Build static terrain + lane offscreen cache once
  useEffect(() => {
    const w = replay.worldW || 1200;
    const h = replay.worldH || 680;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    const isSpaceTheme = resolvedTerrain?.theme === 'space' || biome.id === 'space';
    const isPlanetTheme = resolvedTerrain?.theme === 'planet' || biome.id === 'planet';
    const isUrbanTheme = resolvedTerrain?.theme === 'urban' || biome.id === 'urban';
    const hasUrbanCanals =
      isUrbanTheme && Boolean(resolvedTerrain?.landmasses && resolvedTerrain.landmasses.length > 0);

    // 1. Biome gradient ground & atmospheric motif
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.72);
    if (hasUrbanCanals) {
      grad.addColorStop(0, '#6a9ab0');
      grad.addColorStop(0.58, '#4f7d94');
      grad.addColorStop(1, '#365b6e');
    } else {
      grad.addColorStop(0, biome.bgInner);
      grad.addColorStop(0.55, biome.bgMid);
      grad.addColorStop(1, biome.bgOuter);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (biome.motif === 'space') {
      const neb1 = ctx.createRadialGradient(w * 0.25, h * 0.28, 10, w * 0.25, h * 0.28, w * 0.36);
      neb1.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      neb1.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, w, h);

      for (let s = 0; s < 84; s++) {
        const sx = (((s * 7919 + 137) % 1009) / 1009) * w;
        const sy = (((s * 6271 + 419) % 997) / 997) * h;
        const sr = s % 9 === 0 ? 1.8 : s % 3 === 0 ? 1.2 : 0.85;
        ctx.fillStyle =
          s % 7 === 0 ? 'rgba(125, 211, 252, 0.8)' : 'rgba(241, 245, 249, 0.55)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, 0, Math.PI * 2);
      ctx.stroke();
    } else if (biome.motif === 'planet') {
      ctx.save();
      const rimR = Math.max(w, h) * 0.92;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.24)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h + rimR * 0.66, rimR, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.14)';
      ctx.lineWidth = 1.3;
      for (const cr of [
        { x: 0.22, y: 0.28, r: 0.11 },
        { x: 0.78, y: 0.32, r: 0.14 },
        { x: 0.48, y: 0.76, r: 0.12 },
      ]) {
        const rr = Math.min(w, h) * cr.r;
        ctx.beginPath();
        ctx.ellipse(w * cr.x, h * cr.y, rr * 1.25, rr * 0.85, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (biome.motif === 'city' && !hasUrbanCanals) {
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.14)';
      ctx.lineWidth = 1.2;
      for (let bx = 24; bx < w; bx += 136) {
        for (let by = 24; by < h; by += 136) {
          ctx.strokeRect(bx, by, 104, 104);
        }
      }
    } else {
      // Subtle sketchbook dot grid
      ctx.fillStyle = biome.inkTint;
      for (let gx = 40; gx < w; gx += 48) {
        for (let gy = 36; gy < h; gy += 48) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }
    }

    // 2. Ocean, Urban, Space, and Planet landmasses / platforms
    if (resolvedTerrain?.landmasses && resolvedTerrain.landmasses.length > 0) {
      for (const poly of resolvedTerrain.landmasses) {
        if (poly.points.length < 3) continue;
        ctx.beginPath();
        ctx.moveTo(poly.points[0].x, poly.points[0].y);
        for (let i = 1; i < poly.points.length; i++) {
          ctx.lineTo(poly.points[i].x, poly.points[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = poly.fill ?? biome.landFill;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = isSpaceTheme
          ? '#38bdf8'
          : isPlanetTheme
            ? '#f97316'
            : 'rgba(31, 36, 41, 0.45)';
        ctx.stroke();
      }
    }

    // 3. Tactical terrain zones (highland, forest, marsh)
    if (resolvedTerrain?.zones && resolvedTerrain.zones.length > 0) {
      for (const z of resolvedTerrain.zones) {
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.rotate(z.angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, z.rx, z.ry, 0, 0, Math.PI * 2);
        if (z.kind === 'highland') {
          ctx.fillStyle = 'rgba(180, 124, 62, 0.19)';
          ctx.strokeStyle = 'rgba(146, 64, 14, 0.36)';
        } else if (z.kind === 'forest') {
          ctx.fillStyle = 'rgba(34, 139, 68, 0.21)';
          ctx.strokeStyle = 'rgba(22, 101, 52, 0.38)';
        } else {
          ctx.fillStyle = 'rgba(20, 128, 120, 0.22)';
          ctx.strokeStyle = 'rgba(15, 118, 110, 0.38)';
        }
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Rivers / Urban Canals / Plasma Trenches / Magma Rifts
    if (resolvedTerrain?.rivers && resolvedTerrain.rivers.length > 0) {
      for (const r of resolvedTerrain.rivers) {
        if (r.points.length < 2) continue;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(r.points[0].x, r.points[0].y);
        for (let i = 1; i < r.points.length; i++) {
          ctx.lineTo(r.points[i].x, r.points[i].y);
        }
        ctx.strokeStyle = isPlanetTheme
          ? 'rgba(249, 115, 22, 0.32)'
          : isSpaceTheme
            ? 'rgba(56, 189, 248, 0.3)'
            : 'rgba(15, 62, 92, 0.28)';
        ctx.lineWidth = r.width + 6;
        ctx.stroke();

        ctx.strokeStyle = isPlanetTheme
          ? '#fb923c'
          : isSpaceTheme
            ? '#38bdf8'
            : isUrbanTheme
              ? '#679bb3'
              : '#6fb2cf';
        ctx.lineWidth = r.width;
        ctx.stroke();
      }
    }

    // 5. Bridges
    if (resolvedTerrain?.bridges && resolvedTerrain.bridges.length > 0) {
      for (const b of resolvedTerrain.bridges) {
        ctx.save();
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.strokeStyle = isSpaceTheme ? '#38bdf8' : isPlanetTheme ? '#f97316' : '#334155';
        ctx.lineWidth = (b.width ?? 26) + 5;
        ctx.stroke();

        ctx.strokeStyle = isSpaceTheme
          ? '#1e293b'
          : isPlanetTheme
            ? '#3b232e'
            : isUrbanTheme
              ? '#64748b'
              : '#d6c3a3';
        ctx.lineWidth = b.width ?? 26;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Faint dashed strategic network lanes
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = biome.isDark ? 'rgba(186, 230, 253, 0.24)' : 'rgba(31, 36, 41, 0.14)';
    for (const [i, j] of lanes) {
      const a = replay.nodesMeta[i];
      const b = replay.nodesMeta[j];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    bgCacheRef.current = off;
  }, [replay.worldW, replay.worldH, replay.nodesMeta, resolvedTerrain, biome, lanes]);

  // Draw current replay frame onto the visible canvas
  const drawFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const wW = replay.worldW || 1200;
      const wH = replay.worldH || 680;
      const cw = canvas.width;
      const ch = canvas.height;

      ctx.clearRect(0, 0, cw, ch);

      // Compute bounds around nodes so replay always fills canvas gracefully
      let minX = wW;
      let maxX = 0;
      let minY = wH;
      let maxY = 0;
      for (const n of replay.nodesMeta) {
        if (n.x < minX) minX = n.x;
        if (n.x > maxX) maxX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.y > maxY) maxY = n.y;
      }
      const pad = 115;
      minX = Math.min(0, minX - pad);
      maxX = Math.max(wW, maxX + pad);
      minY = Math.min(0, minY - pad);
      maxY = Math.max(wH, maxY + pad);
      const spanW = Math.max(200, maxX - minX);
      const spanH = Math.max(200, maxY - minY);

      const scale = Math.min(cw / spanW, ch / spanH);
      const offX = (cw - spanW * scale) * 0.5 - minX * scale;
      const offY = (ch - spanH * scale) * 0.5 - minY * scale;

      ctx.save();
      ctx.fillStyle = biome.bgOuter;
      ctx.fillRect(0, 0, cw, ch);
      ctx.translate(offX, offY);
      ctx.scale(scale, scale);

      if (bgCacheRef.current) {
        ctx.drawImage(bgCacheRef.current, 0, 0);
      }

      const frame = sampleFrameAt(timeSec);

      // 1. Active Troop Dispatches & Airlifts
      for (const d of replay.dispatches) {
        if (timeSec < d.t || timeSec > d.t + d.dur + 0.2) continue;
        const from = nodeMetaById.get(d.fromId);
        const to = nodeMetaById.get(d.toId);
        if (!from || !to) continue;

        const vis = resolveFactionVisual(d.owner, replay.playerColorId);
        const progress = Math.max(0, Math.min(1, (timeSec - d.t) / Math.max(0.25, d.dur)));
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const ang = Math.atan2(dy, dx);

        // Subtle trajectory vector
        ctx.save();
        ctx.strokeStyle = d.air ? 'rgba(2, 132, 199, 0.42)' : `${vis.color}44`;
        ctx.lineWidth = d.air ? 2.2 : 1.8;
        ctx.setLineDash(d.air ? [8, 5] : [4, 5]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();

        if (d.air) {
          // Animated airlift transport delta wing
          const px = from.x + dx * progress;
          const py = from.y + dy * progress;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.fillStyle = vis.color;
          ctx.strokeStyle = '#141920';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-9, 10);
          ctx.lineTo(-5, 0);
          ctx.lineTo(-9, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          // Animated marching squad column dots
          const pips = Math.min(5, Math.max(2, Math.round(d.count / 7)));
          for (let p = 0; p < pips; p++) {
            const pProg = progress - p * 0.065;
            if (pProg < 0 || pProg > 1) continue;
            const px = from.x + dx * pProg;
            const py = from.y + dy * pProg;
            ctx.beginPath();
            ctx.arc(px, py, p === 0 ? 5.6 : 4.4, 0, Math.PI * 2);
            ctx.fillStyle = vis.color;
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#141920';
            ctx.stroke();
          }
        }
      }

      // 2. Tactical Weapon Strikes
      for (const s of replay.strikes) {
        const age = timeSec - s.t;
        if (age < 0 || age > 2.2) continue;
        const alpha = Math.max(0, 1 - age / 2.2);
        const vis = resolveFactionVisual(s.owner, replay.playerColorId);
        const strikeColor =
          s.weapon === 'emp'
            ? '#06b6d4'
            : s.weapon === 'orbital'
              ? '#8b5cf6'
              : s.weapon === 'airstrike'
                ? '#ef4444'
                : s.weapon === 'frenzy'
                  ? '#d97706'
                  : vis.color;

        if (s.weapon === 'orbital' && age < 0.75) {
          ctx.save();
          ctx.globalAlpha = 1 - age / 0.75;
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 12 * (1 - age / 0.85);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - 420);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
          ctx.restore();
        }

        const ringR = s.r * (0.35 + Math.min(1, age * 1.4) * 0.75);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.beginPath();
        ctx.arc(s.x, s.y, ringR, 0, Math.PI * 2);
        ctx.fillStyle = `${strikeColor}26`;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = strikeColor;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Base Capture Shockwaves
      for (const flip of captureFlips) {
        const age = timeSec - flip.t;
        if (age < 0 || age > 0.85) continue;
        const nMeta = replay.nodesMeta[flip.nodeIdx];
        if (!nMeta) continue;
        const vis = resolveFactionVisual(flip.newOwner, replay.playerColorId);
        const prog = age / 0.85;
        ctx.save();
        ctx.globalAlpha = 1 - prog;
        ctx.beginPath();
        ctx.arc(nMeta.x, nMeta.y, nMeta.r + 48 * prog, 0, Math.PI * 2);
        ctx.strokeStyle = vis.bright;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Bases / Nodes
      for (let i = 0; i < replay.nodesMeta.length; i++) {
        const n = replay.nodesMeta[i];
        const state = frame.nodes[i] ?? { owner: 'neutral' as FactionId, units: 0, level: 1 as 1 | 2 | 3 };
        const vis = resolveFactionVisual(state.owner, replay.playerColorId);

        // Ink shadow
        ctx.beginPath();
        ctx.arc(n.x + 2, n.y + 3.5, n.r + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20, 25, 32, 0.25)';
        ctx.fill();

        // Outer ring + faction body
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = state.owner === 'neutral' ? '#eef0eb' : vis.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#141920';
        ctx.stroke();

        // Inner bright bevel ring
        ctx.beginPath();
        ctx.arc(n.x, n.y, Math.max(8, n.r - 5), 0, Math.PI * 2);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = state.owner === 'neutral' ? 'rgba(51,65,85,0.28)' : vis.bright;
        ctx.stroke();

        // Level pips along top rim
        if (state.level > 1) {
          for (let lv = 0; lv < state.level; lv++) {
            const lx = n.x + (lv - (state.level - 1) * 0.5) * 9;
            const ly = n.y - n.r - 5;
            ctx.beginPath();
            ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = '#fbbf24';
            ctx.fill();
            ctx.lineWidth = 1.1;
            ctx.strokeStyle = '#141920';
            ctx.stroke();
          }
        }

        // Unit count number
        ctx.font = '800 16px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (state.owner !== 'neutral') {
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.strokeText(String(state.units), n.x, n.y + 0.5);
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = '#1e293b';
        }
        ctx.fillText(String(state.units), n.x, n.y + 0.5);
      }

      // 5. Active Highlight Target Reticle (matched strictly to closest activeHighlight)
      let reticleHl: ReplayHighlight | null = null;
      let bestReticleDiff = 999;
      for (const h of replay.highlights) {
        const diff = timeSec - h.t;
        if (diff >= -0.4 && diff <= 2.2 && Math.abs(diff) < bestReticleDiff) {
          bestReticleDiff = Math.abs(diff);
          reticleHl = h;
        }
      }
      if (reticleHl) {
        const pulse = 0.5 + 0.5 * Math.sin((timeSec - reticleHl.t) * 8);
        const accent = getHighlightAccent(reticleHl.kind);
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.arc(reticleHl.x, reticleHl.y, 44 + pulse * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    },
    [replay, biome, sampleFrameAt, nodeMetaById, captureFlips]
  );

  // Playback animation loop — only ticks RAF while playing so paused replay drains zero CPU/battery
  useEffect(() => {
    drawFrame(playheadRef.current);
    if (!playing) return;

    let rafId = 0;
    let lastNow = performance.now();

    const step = (now: number) => {
      if (!playingRef.current) return;
      const rawDt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const next = playheadRef.current + rawDt * speedRef.current;
      if (next >= duration) {
        playheadRef.current = duration;
        setPlayhead(duration);
        setPlaying(false);
        drawFrame(duration);
        return;
      }

      playheadRef.current = next;
      setPlayhead(next);
      drawFrame(next);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [playing, duration, drawFrame]);

  // Redraw immediately when scrubbing while paused
  useEffect(() => {
    if (!playing) {
      drawFrame(playhead);
    }
  }, [playhead, playing, drawFrame]);

  const currentFrameStats = useMemo(() => sampleFrameAt(playhead), [sampleFrameAt, playhead]);

  // Build compact Battle Force Advantage polyline paths from recorded keyframes
  const forceTimelineChart = useMemo(() => {
    const kfs = replay.keyframes;
    if (kfs.length < 2) return null;

    const maxSamples = 44;
    const step = Math.max(1, Math.floor((kfs.length - 1) / maxSamples));
    const sampled: typeof kfs = [];
    for (let i = 0; i < kfs.length; i += step) {
      sampled.push(kfs[i]);
    }
    if (sampled[sampled.length - 1] !== kfs[kfs.length - 1]) {
      sampled.push(kfs[kfs.length - 1]);
    }

    let maxUnits = 10;
    const totalsByPoint = sampled.map((kf) => {
      const map: Record<FactionId, number> = {
        neutral: 0,
        player: 0,
        crimson: 0,
        amber: 0,
        emerald: 0,
      };
      for (const tuple of kf.n) {
        const owner = decodeOwner(tuple[0]);
        map[owner] += tuple[1];
      }
      for (const f of replay.activeFactions) {
        if (map[f] > maxUnits) maxUnits = map[f];
      }
      return { t: kf.t, counts: map };
    });

    const w = 320;
    const h = 44;
    const series = replay.activeFactions.map((f) => {
      const vis = resolveFactionVisual(f, replay.playerColorId);
      const pts = totalsByPoint
        .map((pt) => {
          const x = Math.max(0, Math.min(w, (pt.t / duration) * w));
          const y = h - 4 - (pt.counts[f] / maxUnits) * (h - 8);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
      return { faction: f, color: vis.color, pts };
    });

    return { w, h, series };
  }, [replay.keyframes, replay.activeFactions, replay.playerColorId, duration]);

  const activeHighlightIndex = useMemo(() => {
    let bestIdx = -1;
    let bestDiff = 999;
    replay.highlights.forEach((h, idx) => {
      const diff = playhead - h.t;
      if (diff >= -0.4 && diff <= 2.2 && Math.abs(diff) < bestDiff) {
        bestDiff = Math.abs(diff);
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [replay.highlights, playhead]);

  const activeHighlight: ReplayHighlight | null =
    activeHighlightIndex >= 0 ? replay.highlights[activeHighlightIndex] : null;

  const jumpToTime = useCallback(
    (sec: number, autoPlay = true) => {
      const clamped = Math.max(0, Math.min(duration, sec));
      playheadRef.current = clamped;
      setPlayhead(clamped);
      if (autoPlay) setPlaying(true);
    },
    [duration]
  );

  const jumpToAdjacentHighlight = useCallback(
    (dir: -1 | 1) => {
      if (replay.highlights.length === 0) return;
      audio.playClick();
      if (dir > 0) {
        const next = replay.highlights.find((h) => h.t > playhead + 0.6);
        if (next) jumpToTime(Math.max(0, next.t - 0.5), true);
        else jumpToTime(Math.max(0, replay.highlights[0].t - 0.5), true);
      } else {
        const prevCandidates = replay.highlights.filter((h) => h.t < playhead - 0.8);
        const target =
          prevCandidates[prevCandidates.length - 1] ?? replay.highlights[0];
        jumpToTime(Math.max(0, target.t - 0.5), true);
      }
    },
    [replay.highlights, playhead, jumpToTime]
  );

  // Keyboard shortcuts inside replay modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (playheadRef.current >= duration - 0.05) {
          jumpToTime(0, true);
        } else {
          setPlaying((p) => !p);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        jumpToAdjacentHighlight(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        jumpToAdjacentHighlight(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, duration, jumpToTime, jumpToAdjacentHighlight]);

  const totalNonNeutralUnits = Math.max(
    1,
    replay.activeFactions.reduce((sum, f) => sum + (currentFrameStats.factionUnits[f] ?? 0), 0)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1f2429]/65 modal-backdrop-safe"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.replayTitle}
        onClick={(e) => e.stopPropagation()}
        className="surface-panel w-full max-w-5xl max-h-full sm:max-h-[94dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-b border-[#1f2429]/20 bg-[#ecebe3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#f7f6f0] border-[1.5px] border-[#1f2429] flex items-center justify-center shrink-0">
              <ClubCrestBadge
                index={replay.clubLogoIndex}
                size={30}
                color={playerVis.color}
                dark={playerVis.dark}
                bright={playerVis.bright}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg sm:text-2xl font-bold text-[#1f2429] tracking-tight truncate">
                  {title}
                </h2>
                <span
                  className={`text-xs font-bold ${
                    replay.won ? 'text-[#047857]' : 'text-[#dc2626]'
                  }`}
                >
                  {replay.won ? t.victoryTitle : t.defeatTitle}
                </span>
                {replay.won && replay.stars > 0 && (
                  <span className="inline-flex items-center gap-0.5" aria-label={`${replay.stars} / 3`}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          replay.stars >= s
                            ? 'text-[#d97706] fill-[#f59e0b]'
                            : 'text-[#c2c6be]'
                        }`}
                      />
                    ))}
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-[#4f5963] font-mono-num truncate">
                {playerCallsign} · {t.difficulties[replay.difficulty]} · {formatTime(duration)} ·{' '}
                {replay.score.toLocaleString()} pts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="btn-ink-paper min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg text-[#1f2429] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Faction Tug-Of-War Bar */}
        <div className="px-4 sm:px-6 py-2 bg-[#f7f6f0] border-b border-[#1f2429]/15 space-y-1.5">
          <div className="h-2.5 w-full rounded-full overflow-hidden flex border border-[#1f2429]/45 bg-[#e2e3db]">
            {replay.activeFactions.map((f) => {
              const vis = resolveFactionVisual(f, replay.playerColorId);
              const u = currentFrameStats.factionUnits[f] ?? 0;
              const pct = (u / totalNonNeutralUnits) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={f}
                  style={{ width: `${pct}%`, backgroundColor: vis.color }}
                  className="h-full transition-[width] duration-150"
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#353d45]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {replay.activeFactions.map((f) => {
                const vis = resolveFactionVisual(f, replay.playerColorId);
                const units = currentFrameStats.factionUnits[f] ?? 0;
                const nodes = currentFrameStats.factionNodes[f] ?? 0;
                const label = f === 'player' ? playerCallsign : isVi ? vis.nameVi : vis.nameEn;
                return (
                  <span key={f} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-[#1f2429]"
                      style={{ backgroundColor: vis.color }}
                    />
                    <span className="font-bold text-[#1f2429]">{label}</span>
                    <span className="text-[#525c66]">
                      {nodes} {isVi ? 'nhà' : 'bases'} · {units}
                    </span>
                  </span>
                );
              })}
            </div>
            <span className="text-[#68737e]">
              {currentFrameStats.factionNodes.neutral} {isVi ? 'trung lập' : 'neutral'}
            </span>
          </div>
        </div>

        {/* Canvas + Highlight Banner */}
        <div className="relative bg-[#d9dbcf] flex-1 min-h-[210px] sm:min-h-[300px] flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            onClick={() => {
              if (playhead >= duration - 0.05) jumpToTime(0, true);
              else setPlaying((p) => !p);
            }}
            className="w-full h-full max-h-[46dvh] aspect-[16/9] block cursor-pointer"
          />

          {activeHighlight && (
            <div
              className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 max-w-[92%] px-3 py-1.5 rounded-lg bg-[#1f2429]/92 text-[#f6f5ef] border border-[#f6f5ef]/25 shadow-md flex items-center gap-2 text-xs font-bold whitespace-nowrap"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: getHighlightAccent(activeHighlight.kind) }}
              />
              <span className="font-mono-num text-[#fde047]">{formatTime(activeHighlight.t)}</span>
              <span className="truncate">
                {isVi ? activeHighlight.titleVi : activeHighlight.titleEn}
              </span>
            </div>
          )}
        </div>

        {/* Transport Controls & Interactive Timeline */}
        <div className="px-4 sm:px-6 py-3 bg-[#ecebe3] border-t border-[#1f2429]/20 space-y-2">
          {/* Clickable Battle Force Advantage Curve */}
          {forceTimelineChart && (
            <div className="bg-[#f7f6f0] border border-[#1f2429]/30 rounded-lg px-2 py-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#525c66] mb-0.5">
                <span>{t.forceCurveTitle}</span>
                <span className="font-mono-num">{formatTime(playhead)}</span>
              </div>
              <svg
                viewBox={`0 0 ${forceTimelineChart.w} ${forceTimelineChart.h}`}
                preserveAspectRatio="none"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const frac = Math.max(
                    0,
                    Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
                  );
                  setPlaying(false);
                  jumpToTime(frac * duration, false);
                }}
                className="w-full h-9 block cursor-pointer"
              >
                <line
                  x1="0"
                  y1={forceTimelineChart.h - 4}
                  x2={forceTimelineChart.w}
                  y2={forceTimelineChart.h - 4}
                  stroke="rgba(31,36,41,0.14)"
                  strokeWidth="1"
                />
                {forceTimelineChart.series.map((s) => (
                  <polyline
                    key={s.faction}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.faction === 'player' ? '2.4' : '1.7'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={s.pts}
                  />
                ))}
                <line
                  x1={(playhead / duration) * forceTimelineChart.w}
                  y1="0"
                  x2={(playhead / duration) * forceTimelineChart.w}
                  y2={forceTimelineChart.h}
                  stroke="#1f2429"
                  strokeWidth="1.5"
                  strokeDasharray="3 2"
                />
              </svg>
            </div>
          )}

          {/* Scrubber + Highlight Tick Markers */}
          <div className="relative pt-2 pb-1">
            <div className="relative h-5 flex items-center">
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={playhead}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPlaying(false);
                  playheadRef.current = v;
                  setPlayhead(v);
                }}
                aria-label={t.replayTitle}
                className="w-full accent-[#2563eb] h-2 rounded-lg cursor-pointer"
              />
              {/* Clickable highlight markers on the timeline track */}
              <div className="pointer-events-none absolute inset-x-2 top-0 h-2">
                {replay.highlights.map((h, i) => {
                  const pct = Math.max(0, Math.min(100, (h.t / duration) * 100));
                  return (
                    <span
                      key={`${h.t}-${i}`}
                      style={{
                        left: `${pct}%`,
                        backgroundColor: getHighlightAccent(h.kind),
                      }}
                      className="absolute -translate-x-1/2 w-2 h-2 rotate-45 border border-[#141920]"
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Transport Buttons Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  audio.playClick();
                  if (playhead >= duration - 0.05) {
                    jumpToTime(0, true);
                  } else {
                    setPlaying((p) => !p);
                  }
                }}
                className="btn-ink-primary min-h-[42px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{playing ? t.pauseReplay : t.playReplay}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audio.playClick();
                  jumpToTime(0, true);
                }}
                title={t.restartReplay}
                aria-label={t.restartReplay}
                className="btn-ink-paper min-h-[42px] min-w-[42px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {replay.highlights.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => jumpToAdjacentHighlight(-1)}
                    title={t.prevHighlight}
                    aria-label={t.prevHighlight}
                    className="btn-ink-paper min-h-[42px] min-w-[42px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToAdjacentHighlight(1)}
                    title={t.nextHighlight}
                    aria-label={t.nextHighlight}
                    className="btn-ink-paper min-h-[42px] min-w-[42px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <span className="font-mono-num text-xs font-bold text-[#1f2429] whitespace-nowrap">
                {formatTime(playhead)} / {formatTime(duration)}
              </span>

              <div className="flex items-center p-0.5 rounded-lg bg-[#f6f5ef] border-[1.5px] border-[#1f2429]">
                {([1, 2, 4] as ReplaySpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => {
                      audio.playClick();
                      setSpeed(spd);
                    }}
                    className={`min-h-[34px] px-2.5 rounded-md font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                      speed === spd
                        ? 'bg-[#1f2429] text-[#f6f5ef]'
                        : 'text-[#4f5963] hover:text-[#1f2429]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Highlight Moments Reel */}
          <div className="pt-1 border-t border-[#1f2429]/15">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-[#4f5963] mb-1.5">
              <span>
                {t.highlightsLabel} ({replay.highlights.length})
              </span>
            </div>

            {replay.highlights.length === 0 ? (
              <p className="text-xs text-[#68737e] py-1">{t.noHighlights}</p>
            ) : (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 war-scroll">
                {replay.highlights.map((h, idx) => {
                  const Icon = getHighlightIcon(h.kind);
                  const accent = getHighlightAccent(h.kind);
                  const isActive = idx === activeHighlightIndex;
                  return (
                    <button
                      key={`${h.t}-${h.kind}-${idx}`}
                      type="button"
                      onClick={() => {
                        audio.playClick();
                        jumpToTime(Math.max(0, h.t - 0.5), true);
                      }}
                      className={`min-h-[42px] px-2.5 py-1.5 rounded-lg border-[1.5px] flex items-center gap-2 text-left transition-all shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#eef4ff] border-[#2563eb] shadow-[2px_2px_0_#1f2429]'
                          : 'bg-[#f7f6f0] border-[#1f2429]/45 hover:border-[#1f2429]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: accent }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-mono-num text-[10px] font-bold text-[#525c66]">
                          {formatTime(h.t)}
                        </div>
                        <div className="text-xs font-bold text-[#1f2429] whitespace-nowrap max-w-[180px] truncate">
                          {isVi ? h.titleVi : h.titleEn}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
