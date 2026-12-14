import { useEffect, useRef } from 'react';
import { TeamColorDef } from '../game/types';

interface VictoryCelebrationCanvasProps {
  teamVis: TeamColorDef;
  activeKey: string;
  batterySaver?: boolean;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: { x: number; y: number }[];
  exploded: boolean;
}

interface FireworkSpark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  twinkleSeed: number;
  isCore: boolean;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rotation: number;
  rotSpeed: number;
  tiltAngle: number;
  tiltSpeed: number;
  flutterPhase: number;
  flutterSpeed: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'rect' | 'diamond' | 'streamer';
}

interface BurstRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

function buildTeamPalette(teamVis: TeamColorDef): {
  primaryPalette: string[];
  accentPalette: string[];
} {
  const isVeryDark = teamVis.id === 'obsidian';
  const primaryPalette = isVeryDark
    ? [teamVis.bright, '#e2e8f0', '#64748b', teamVis.color, teamVis.bright]
    : [teamVis.color, teamVis.bright, teamVis.color, teamVis.dark, teamVis.bright];

  const accentPalette = ['#fde047', '#f59e0b', '#ffffff'];
  return { primaryPalette, accentPalette };
}

export function VictoryCelebrationCanvas({
  teamVis,
  activeKey,
  batterySaver = false,
}: VictoryCelebrationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { primaryPalette, accentPalette } = buildTeamPalette(teamVis);
    const pickTeamColor = () => {
      if (Math.random() < 0.78) {
        return primaryPalette[Math.floor(Math.random() * primaryPalette.length)];
      }
      return accentPalette[Math.floor(Math.random() * accentPalette.length)];
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isMobileTouch =
      typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const resolveDpr = () => {
      const raw = window.devicePixelRatio || 1;
      if (batterySaver) return Math.min(raw, 1.15);
      if (width < 768 || isMobileTouch) return Math.min(raw, 1.5);
      return Math.min(raw, 2);
    };
    let dpr = resolveDpr();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = resolveDpr();
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    if (reducedMotion) {
      // Static perimeter confetti scatter for reduced-motion accessibility
      ctx.clearRect(0, 0, width, height);
      const count = 42;
      for (let i = 0; i < count; i++) {
        const edgeBand = i % 2 === 0 ? width * (0.04 + Math.random() * 0.22) : width * (0.74 + Math.random() * 0.22);
        const y = height * (0.08 + Math.random() * 0.75);
        const w = 7 + Math.random() * 6;
        const h = 4 + Math.random() * 4;
        ctx.save();
        ctx.translate(edgeBand, y);
        ctx.rotate(Math.random() * Math.PI);
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = pickTeamColor();
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }
      return;
    }

    const rockets: FireworkRocket[] = [];
    const sparks: FireworkSpark[] = [];
    const confetti: ConfettiPiece[] = [];
    const rings: BurstRing[] = [];

    const spawnBurst = (bx: number, by: number, scale = 1) => {
      const mainColor = primaryPalette[Math.floor(Math.random() * primaryPalette.length)];
      const secondaryColor =
        Math.random() < 0.55
          ? teamVis.bright
          : accentPalette[Math.floor(Math.random() * accentPalette.length)];

      rings.push({
        x: bx,
        y: by,
        radius: 6,
        maxRadius: (58 + Math.random() * 28) * scale,
        life: 0,
        maxLife: 0.48,
        color: mainColor,
      });

      const outerCount = Math.round((36 + Math.random() * 14) * scale);
      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.14;
        const speed = (145 + Math.random() * 155) * scale;
        const maxLife = 0.85 + Math.random() * 0.55;
        sparks.push({
          x: bx,
          y: by,
          prevX: bx,
          prevY: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife,
          size: 2.1 + Math.random() * 1.9,
          color: i % 4 === 0 ? secondaryColor : pickTeamColor(),
          twinkleSeed: Math.random() * Math.PI * 2,
          isCore: false,
        });
      }

      const innerCount = Math.round(16 * scale);
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount + Math.random() * 0.25;
        const speed = (55 + Math.random() * 68) * scale;
        sparks.push({
          x: bx,
          y: by,
          prevX: bx,
          prevY: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.6 + Math.random() * 0.35,
          size: 1.8 + Math.random() * 1.4,
          color: i % 2 === 0 ? '#fde047' : '#ffffff',
          twinkleSeed: Math.random() * Math.PI * 2,
          isCore: true,
        });
      }

      const burstConfettiCount = Math.round(12 * scale);
      for (let i = 0; i < burstConfettiCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 75 + Math.random() * 140;
        const shapes: ConfettiPiece['shape'][] = ['rect', 'diamond', 'streamer'];
        confetti.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          w: 7 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 8,
          tiltAngle: Math.random() * Math.PI * 2,
          tiltSpeed: 4 + Math.random() * 6,
          flutterPhase: Math.random() * Math.PI * 2,
          flutterSpeed: 3 + Math.random() * 3,
          life: 0,
          maxLife: 3.4 + Math.random() * 1.8,
          color: pickTeamColor(),
          shape: shapes[i % shapes.length],
        });
      }
    };

    const launchRocket = (laneHint?: 'left' | 'center' | 'right') => {
      const sideMargin = Math.max(48, width * 0.1);
      let startX = sideMargin + Math.random() * Math.max(80, width - sideMargin * 2);
      if (laneHint === 'left') {
        startX = width * (0.1 + Math.random() * 0.22);
      } else if (laneHint === 'right') {
        startX = width * (0.68 + Math.random() * 0.22);
      } else if (laneHint === 'center') {
        startX = width * (0.34 + Math.random() * 0.32);
      }

      const targetY =
        laneHint === 'center'
          ? height * (0.09 + Math.random() * 0.12)
          : height * (0.13 + Math.random() * 0.24);

      const riseDist = Math.max(160, height - targetY);
      const flightTime = 0.52 + Math.random() * 0.22;
      const gravity = 460;
      const vy = -(riseDist / flightTime + 0.5 * gravity * flightTime);
      const vx = (Math.random() - 0.5) * 90;

      rockets.push({
        x: startX,
        y: height + 12,
        vx,
        vy,
        targetY,
        color: primaryPalette[Math.floor(Math.random() * primaryPalette.length)],
        trail: [],
        exploded: false,
      });
    };

    const fireConfettiCannon = (side: 'left' | 'right', count: number) => {
      const originX = side === 'left' ? Math.max(16, width * 0.06) : Math.min(width - 16, width * 0.94);
      const originY = height * (0.68 + Math.random() * 0.14);
      const shapes: ConfettiPiece['shape'][] = ['rect', 'diamond', 'streamer'];

      for (let i = 0; i < count; i++) {
        const spreadAngle =
          side === 'left'
            ? -Math.PI * 0.42 + (Math.random() - 0.35) * 0.48
            : -Math.PI * 0.58 + (Math.random() - 0.65) * 0.48;
        const speed = 340 + Math.random() * 340;
        confetti.push({
          x: originX,
          y: originY,
          vx: Math.cos(spreadAngle) * speed,
          vy: Math.sin(spreadAngle) * speed,
          w: 7 + Math.random() * 6,
          h: 4 + Math.random() * 4.5,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 9,
          tiltAngle: Math.random() * Math.PI * 2,
          tiltSpeed: 4 + Math.random() * 7,
          flutterPhase: Math.random() * Math.PI * 2,
          flutterSpeed: 3 + Math.random() * 3.5,
          life: 0,
          maxLife: 4.0 + Math.random() * 2.2,
          color: pickTeamColor(),
          shape: shapes[i % shapes.length],
        });
      }
    };

    // Immediate opening celebratory bursts + corner team confetti
    const compact = width < 640;
    const burstScale = batterySaver ? (compact ? 0.56 : 0.68) : compact ? 0.78 : 1.05;
    const cannonMult = batterySaver ? 0.52 : compact ? 0.75 : 1;
    spawnBurst(width * 0.2, height * 0.2, burstScale);
    spawnBurst(width * 0.8, height * 0.22, burstScale);
    fireConfettiCannon('left', Math.round((compact ? 24 : 36) * cannonMult));
    fireConfettiCannon('right', Math.round((compact ? 24 : 36) * cannonMult));

    const schedule: { at: number; fired: boolean; action: () => void }[] = [
      { at: 0.22, fired: false, action: () => launchRocket('center') },
      { at: 0.55, fired: false, action: () => launchRocket('left') },
      { at: 0.9, fired: false, action: () => launchRocket('right') },
      {
        at: 1.45,
        fired: false,
        action: () => {
          fireConfettiCannon('left', Math.round((compact ? 18 : 26) * cannonMult));
          fireConfettiCannon('right', Math.round((compact ? 18 : 26) * cannonMult));
        },
      },
      { at: 1.9, fired: false, action: () => launchRocket('left') },
      { at: 2.55, fired: false, action: () => launchRocket('right') },
      { at: 3.3, fired: false, action: () => launchRocket('center') },
      { at: 4.2, fired: false, action: () => launchRocket('left') },
      { at: 5.1, fired: false, action: () => launchRocket('right') },
      { at: 6.0, fired: false, action: () => launchRocket('center') },
    ];

    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let lastDrawAt = 0;
    let elapsed = 0;
    let destroyed = false;

    const tick = (now: number) => {
      if (destroyed || (typeof document !== 'undefined' && document.hidden)) {
        rafId = 0;
        return;
      }
      const minFrameMs = batterySaver ? 32 : compact || isMobileTouch ? 15.6 : 0;
      if (minFrameMs > 0 && lastDrawAt > 0 && now - lastDrawAt < minFrameMs) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastDrawAt = now;
      const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      for (const item of schedule) {
        if (!item.fired && elapsed >= item.at) {
          item.fired = true;
          item.action();
        }
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Update & draw firework rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.vy += 460 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;

        // Draw ascending glowing tail
        if (r.trail.length >= 2) {
          for (let t = 1; t < r.trail.length; t++) {
            const p0 = r.trail[t - 1];
            const p1 = r.trail[t];
            const alpha = t / r.trail.length;
            ctx.save();
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 2.6 * alpha;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -25) {
          spawnBurst(r.x, r.y, burstScale);
          rockets.splice(i, 1);
        }
      }

      // 2. Update & draw shockwave rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.life += dt;
        if (ring.life >= ring.maxLife) {
          rings.splice(i, 1);
          continue;
        }
        const p = ring.life / ring.maxLife;
        const eased = 1 - Math.pow(1 - p, 2);
        ring.radius = ring.maxRadius * eased;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.55;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.4 * (1 - p);
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Update & draw firework sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }

        s.prevX = s.x;
        s.prevY = s.y;
        const drag = Math.pow(0.18, dt);
        s.vx *= drag;
        s.vy = s.vy * drag + 165 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const p = s.life / s.maxLife;
        const twinkle =
          p > 0.5
            ? 0.55 + 0.45 * Math.sin(elapsed * 26 + s.twinkleSeed)
            : 1;
        const alpha = Math.max(0, (1 - p * p) * twinkle);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * (1 - p * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        if (!s.isCore && p < 0.72) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = alpha * 0.65;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Update & draw 3D-tumbling team confetti
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life += dt;
        if (c.life >= c.maxLife || c.y > height + 36) {
          confetti.splice(i, 1);
          continue;
        }

        const dragX = Math.pow(0.32, dt);
        c.vx *= dragX;
        c.vy = Math.min(210, c.vy * Math.pow(0.55, dt) + 250 * dt);
        const flutterX = Math.sin(elapsed * c.flutterSpeed + c.flutterPhase) * 34 * dt;

        c.x += c.vx * dt + flutterX;
        c.y += c.vy * dt;
        c.rotation += c.rotSpeed * dt;
        c.tiltAngle += c.tiltSpeed * dt;

        const fadeStart = c.maxLife * 0.74;
        const alpha =
          c.life > fadeStart
            ? Math.max(0, 1 - (c.life - fadeStart) / (c.maxLife - fadeStart))
            : 0.94;
        const flipScaleY = Math.cos(c.tiltAngle);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.scale(1, Math.abs(flipScaleY) < 0.16 ? 0.16 : flipScaleY);

        ctx.fillStyle = c.color;
        ctx.strokeStyle = 'rgba(31, 36, 41, 0.35)';
        ctx.lineWidth = 0.85;

        if (c.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -c.w * 0.55);
          ctx.lineTo(c.h * 0.65, 0);
          ctx.lineTo(0, c.w * 0.55);
          ctx.lineTo(-c.h * 0.65, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (c.shape === 'streamer') {
          ctx.fillRect(-c.w * 0.85, -c.h * 0.34, c.w * 1.7, c.h * 0.68);
          ctx.strokeRect(-c.w * 0.85, -c.h * 0.34, c.w * 1.7, c.h * 0.68);
        } else {
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h);
        }
        ctx.restore();
      }

      const hasPendingSchedule = schedule.some((item) => !item.fired);
      const hasLiveParticles =
        rockets.length > 0 ||
        rings.length > 0 ||
        sparks.length > 0 ||
        confetti.length > 0;

      if (hasPendingSchedule || hasLiveParticles) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisChange = () => {
      if (!document.hidden && !destroyed && rafId === 0) {
        lastTime = performance.now();
        lastDrawAt = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisChange);
    }

    rafId = window.requestAnimationFrame(tick);

    return () => {
      destroyed = true;
      window.removeEventListener('resize', resize);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisChange);
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [teamVis, activeKey, batterySaver]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
