import { useEffect, useRef } from 'react';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'dot' | 'star' | 'confetti';
};

const TIER_PALETTES = [
  ['#3B82F6', '#93C5FD', '#FFFFFF'],
  ['#8B5CF6', '#C4B5FD', '#F5D0FE'],
  ['#D946EF', '#F0ABFC', '#FDE68A'],
  ['#EF4444', '#FB923C', '#FDE047'],
  ['#F59E0B', '#FDE047', '#FFFBEB', '#10B981'],
];

const TIER_COUNTS = [10, 18, 28, 40, 60];

export function RevealParticles({
  trigger,
  rarity,
  reducedMotion,
}: {
  trigger: number;
  rarity: number;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!trigger || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const tier = Math.max(0, Math.min(4, rarity));
    const count = TIER_COUNTS[tier];
    const palette = TIER_PALETTES[tier];
    const cx = w / 2;
    const cy = h * 0.42;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const fallMode = tier === 3 && i % 2 === 0;
      const angle = fallMode ? Math.PI / 2 + (Math.random() - 0.5) * 1.1 : Math.random() * Math.PI * 2;
      const speed = (tier >= 3 ? 220 : 140) + Math.random() * 260;
      return {
        x: fallMode ? w * (0.2 + Math.random() * 0.6) : cx + (Math.random() - 0.5) * 32,
        y: fallMode ? -12 : cy + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (fallMode ? 0 : 90),
        size: 4 + Math.random() * (tier >= 3 ? 6 : 4),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.75,
        color: palette[i % palette.length],
        shape: i % 5 === 0 ? 'star' : i % 2 === 0 ? 'confetti' : 'dot',
      };
    });

    let raf = 0;
    let last = performance.now();
    const started = last;

    const drawStar = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      const s = p.size;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * (s * 0.35), Math.sin(a + Math.PI / 4) * (s * 0.35));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      if (document.hidden) {
        last = now;
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);

      let alive = false;
      for (const p of particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        alive = true;
        p.vy += 380 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const alpha = Math.max(0, 1 - Math.pow(p.life / p.maxLife, 1.6));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        if (p.shape === 'star') {
          drawStar(p);
        } else if (p.shape === 'confetti') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-p.size * 0.65, -p.size * 0.32, p.size * 1.3, p.size * 0.64);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (alive && now - started < 2200) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    };
  }, [trigger, rarity, reducedMotion]);

  return <canvas ref={canvasRef} className="reveal-particles-canvas" aria-hidden="true" />;
}
