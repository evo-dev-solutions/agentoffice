// Canvas renderer for the virtual office: rooms, desks, walking agents, activity rings and speech bubbles.
import type { Agent, Place, Role, State } from '../sim/engine';
import { t, type I18nKey } from '../i18n';

export const W = 1000;
export const H = 560;

export const ROLE_COLORS: Record<Role, string> = {
  po: '#f59e0b',
  architect: '#8b5cf6',
  dev: '#3b82f6',
  tester: '#10b981',
  devops: '#ef4444',
};

const DESKS = [
  [120, 330],
  [310, 330],
  [500, 330],
  [690, 330],
  [215, 460],
  [405, 460],
  [595, 460],
] as const;

interface Visual {
  x: number;
  y: number;
}

interface Bubble {
  text: string;
  until: number;
}

export class Office {
  private ctx: CanvasRenderingContext2D;
  private vis = new Map<string, Visual>();
  private bubbles = new Map<string, Bubble>();
  private state: State | null = null;
  private colors: Record<string, string> = {};
  private raf = 0;
  private lastFrame = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.readColors();
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  readColors(): void {
    const cs = getComputedStyle(document.documentElement);
    for (const k of ['floor', 'floor2', 'wall', 'wood', 'ink', 'muted', 'panel', 'glass', 'screen', 'accent'])
      this.colors[k] = cs.getPropertyValue(`--o-${k}`).trim() || '#999';
  }

  private resize(): void {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.draw();
  }

  setState(s: State): void {
    this.state = s;
    for (const a of s.agents) if (!this.vis.has(a.id)) this.vis.set(a.id, this.target(a, s));
    if (!this.raf) this.raf = requestAnimationFrame((ts) => this.frame(ts));
  }

  /** Jumps every agent to its target (used by replay scrubbing and restarts). */
  snap(): void {
    if (!this.state) return;
    for (const a of this.state.agents) this.vis.set(a.id, this.target(a, this.state));
    this.bubbles.clear();
    this.draw();
  }

  say(agentId: string, text: string): void {
    this.bubbles.set(agentId, { text: text.length > 54 ? `${text.slice(0, 52)}…` : text, until: performance.now() + 3600 });
  }

  target(a: Agent, s: State): Visual {
    const i = s.agents.indexOf(a);
    const seat = (place: Place): Visual => {
      switch (place) {
        case 'meeting': {
          const n = s.agents.length;
          const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
          return { x: 180 + Math.cos(ang) * 112, y: 132 + Math.sin(ang) * 64 };
        }
        case 'kanban':
          return { x: 470 + (i % 4) * 34, y: 118 };
        case 'coffee':
          return { x: 745 + (i % 3) * 26, y: 128 };
        case 'server':
          return { x: 866, y: 176 };
        default: {
          const d = DESKS[i % DESKS.length]!;
          return { x: d[0], y: d[1] + 36 };
        }
      }
    };
    return seat(a.place);
  }

  private frame(ts: number): void {
    this.raf = 0;
    const dt = Math.min(64, ts - (this.lastFrame || ts));
    this.lastFrame = ts;
    let moving = false;
    const s = this.state;
    if (s) {
      for (const a of s.agents) {
        const v = this.vis.get(a.id)!;
        const tg = this.target(a, s);
        const dx = tg.x - v.x;
        const dy = tg.y - v.y;
        const d = Math.hypot(dx, dy);
        const step = this.reduced ? d : (dt / 16) * 4.2;
        if (d > 0.5) {
          moving = true;
          v.x += (dx / d) * Math.min(d, step);
          v.y += (dy / d) * Math.min(d, step);
        }
      }
    }
    this.draw();
    const now = performance.now();
    const talking = [...this.bubbles.values()].some((b) => b.until > now);
    if (moving || talking) this.raf = requestAnimationFrame((t2) => this.frame(t2));
  }

  private draw(): void {
    const { ctx, canvas } = this;
    const c = this.colors;
    const k = Math.min(canvas.width / W, canvas.height / H);
    const ox = (canvas.width - W * k) / 2;
    const oy = (canvas.height - H * k) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, ox, oy);

    // Floor with a subtle plank pattern.
    ctx.fillStyle = c.floor!;
    roundRect(ctx, 0, 0, W, H, 18);
    ctx.fill();
    ctx.strokeStyle = c.floor2!;
    ctx.lineWidth = 1;
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(W - 10, y);
      ctx.stroke();
    }

    // Meeting room (glass walls).
    ctx.fillStyle = c.glass!;
    roundRect(ctx, 24, 24, 312, 216, 14);
    ctx.fill();
    ctx.strokeStyle = c.wall!;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = c.wood!;
    ellipse(ctx, 180, 132, 92, 46);
    ctx.fill();
    label(ctx, t('place.meeting'), 36, 46, c.muted!);

    // Kanban wall mirrors the real board.
    ctx.fillStyle = c.panel!;
    roundRect(ctx, 380, 28, 300, 64, 10);
    ctx.fill();
    ctx.strokeStyle = c.wall!;
    ctx.lineWidth = 2;
    ctx.stroke();
    const cols = ['backlog', 'todo', 'doing', 'review', 'testing', 'done'] as const;
    const stickyColors = ['#fde68a', '#fde68a', '#bfdbfe', '#ddd6fe', '#bbf7d0', '#a7f3d0'];
    cols.forEach((col, ci) => {
      const x = 390 + ci * 48;
      const n = this.state?.tasks.filter((tk) => tk.column === col).length ?? 0;
      for (let j = 0; j < Math.min(n, 6); j++) {
        ctx.fillStyle = stickyColors[ci]!;
        ctx.fillRect(x + (j % 2) * 20, 38 + Math.floor(j / 2) * 16, 16, 12);
      }
    });
    label(ctx, t('place.kanban'), 380, 108, c.muted!);

    // Coffee corner and server rack.
    ctx.fillStyle = c.panel!;
    roundRect(ctx, 724, 34, 110, 52, 10);
    ctx.fill();
    ctx.fillStyle = c.wood!;
    ctx.fillRect(746, 46, 26, 30);
    ctx.fillStyle = c.accent!;
    ctx.beginPath();
    ctx.arc(800, 62, 9, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, t('place.coffee'), 724, 102, c.muted!);
    ctx.fillStyle = c.wall!;
    roundRect(ctx, 900, 40, 70, 200, 8);
    ctx.fill();
    const deploying = this.state?.agents.some((a) => a.activity === 'deploying');
    for (let r = 0; r < 8; r++) {
      ctx.fillStyle = c.panel!;
      ctx.fillRect(910, 52 + r * 23, 50, 15);
      ctx.fillStyle = deploying && (r + Math.floor(performance.now() / 200)) % 3 === 0 ? '#22c55e' : '#16a34a55';
      ctx.fillRect(950, 57 + r * 23, 5, 5);
    }
    label(ctx, t('place.server'), 900, 258, c.muted!);

    // Desks with monitors that glow while someone codes, reviews or tests.
    const s = this.state;
    if (s) {
      s.agents.forEach((a, i) => {
        const d = DESKS[i % DESKS.length]!;
        ctx.fillStyle = c.wood!;
        roundRect(ctx, d[0] - 62, d[1] - 22, 124, 40, 8);
        ctx.fill();
        const working = a.place === 'desk' && ['coding', 'reviewing', 'testing', 'answering'].includes(a.activity);
        ctx.fillStyle = working ? c.screen! : c.wall!;
        roundRect(ctx, d[0] - 24, d[1] - 18, 48, 22, 4);
        ctx.fill();
        if (working) {
          ctx.fillStyle = ROLE_COLORS[a.role];
          for (let l = 0; l < 3; l++) ctx.fillRect(d[0] - 18, d[1] - 14 + l * 6, 10 + ((i * 7 + l * 13) % 24), 2);
        }
      });
      // Agents on top.
      const now = performance.now();
      for (const a of s.agents) {
        const v = this.vis.get(a.id) ?? this.target(a, s);
        drawAgent(ctx, a, v, s.now, c);
      }
      // Neighbouring desks alternate bubble heights so simultaneous messages don't overlap.
      s.agents.forEach((a, i) => {
        const b = this.bubbles.get(a.id);
        if (b && b.until > now) {
          const v = this.vis.get(a.id)!;
          bubble(ctx, b.text, v.x, v.y - (i % 2 ? 62 : 32), c);
        }
      });
    }
  }
}

function drawAgent(ctx: CanvasRenderingContext2D, a: Agent, v: Visual, now: number, c: Record<string, string>): void {
  const color = ROLE_COLORS[a.role];
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ellipse(ctx, v.x, v.y + 20, 16, 5);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(v.x, v.y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 15px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(a.name.charAt(0), v.x, v.y + 1);
  if (a.activity !== 'idle' && a.until > a.start) {
    const f = Math.min(1, Math.max(0, (now - a.start) / (a.until - a.start)));
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(v.x, v.y, 22, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = c.ink!;
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText(a.name, v.x, v.y + 32);
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
}

function bubble(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, c: Record<string, string>): void {
  ctx.font = '500 12px Inter, system-ui, sans-serif';
  const w = Math.min(180, ctx.measureText(text).width + 20);
  const bx = Math.min(W - w - 6, Math.max(6, x - w / 2));
  ctx.fillStyle = c.panel!;
  ctx.strokeStyle = c.wall!;
  ctx.lineWidth = 1.5;
  roundRect(ctx, bx, y - 26, w, 24, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c.ink!;
  ctx.fillText(fit(ctx, text, w - 16), bx + 10, y - 10);
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 4 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s}…`;
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ctx.font = '600 11px Inter, system-ui, sans-serif';
  ctx.fillText(text.toUpperCase(), x, y);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export const activityLabel = (a: Agent): string => t(`act.${a.activity}` as I18nKey);
