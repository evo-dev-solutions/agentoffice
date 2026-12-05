// Deterministic, tick-based simulation of a small software team. One tick = one simulated minute.
// Agents here are SIMULATED: rule-based behaviour with seeded randomness, not language models.
import type { Brief } from './briefs';

export type Role = 'po' | 'architect' | 'dev' | 'tester' | 'devops';
export type Column = 'backlog' | 'todo' | 'doing' | 'review' | 'testing' | 'done';
export type Activity =
  | 'idle'
  | 'meeting'
  | 'writing'
  | 'designing'
  | 'coding'
  | 'reviewing'
  | 'testing'
  | 'answering'
  | 'deploying'
  | 'coffee';
export type Phase = 'kickoff' | 'planning' | 'design' | 'build' | 'release' | 'retro' | 'done';
export type Place = 'desk' | 'meeting' | 'kanban' | 'coffee' | 'server';

export const COLUMNS: readonly Column[] = ['backlog', 'todo', 'doing', 'review', 'testing', 'done'];

export interface Agent {
  id: string;
  role: Role;
  name: string;
  activity: Activity;
  place: Place;
  taskId: string | null;
  start: number;
  until: number;
  /** Minutes spent working (not idle, not coffee) — for utilisation. */
  busy: number;
}

export interface Task {
  id: string;
  title: { en: string; fr: string };
  points: number;
  area: string;
  column: Column;
  assignee: string | null;
  /** Developer who must pick it up next (rework or manual assignment). */
  owner: string | null;
  bugs: number;
  changes: number;
  createdAt: number;
  startedAt: number | null;
  doneAt: number | null;
}

export interface Message {
  id: number;
  t: number;
  from: string;
  to: string | null;
  key: string;
  vars: Record<string, string | number>;
  taskId: string | null;
}

export interface Config {
  devs: number;
  wip: number;
  review: 'architect' | 'peer';
  bugRate: number;
  changeRate: number;
  seed: number;
}

export const DEFAULT_CONFIG: Config = { devs: 2, wip: 1, review: 'architect', bugRate: 0.25, changeRate: 0.15, seed: 7 };

export interface State {
  now: number;
  phase: Phase;
  agents: Agent[];
  tasks: Task[];
  messages: Message[];
  pipeline: { step: number; failures: number } | null;
  rng: number;
  nextMsg: number;
  briefId: string;
  briefTitle: { en: string; fr: string };
}

const NAMES: Record<Role, string[]> = {
  po: ['Maya'],
  architect: ['Omar'],
  dev: ['Lina', 'Theo', 'Sami'],
  tester: ['Ines'],
  devops: ['Karim'],
};

export const PIPELINE = ['build', 'unit', 'staging', 'smoke', 'prod'] as const;
const PIPELINE_MIN = [15, 20, 15, 10, 15];

function nextRandom(s: State): number {
  // mulberry32 kept inside the state, so snapshots replay exactly.
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createState(brief: Brief, cfg: Config): State {
  const agents: Agent[] = [];
  const add = (role: Role, i = 0): void => {
    agents.push({
      id: `${role}${i ? i + 1 : ''}`,
      role,
      name: NAMES[role][i] ?? `${role} ${i + 1}`,
      activity: 'idle',
      place: 'desk',
      taskId: null,
      start: 0,
      until: 0,
      busy: 0,
    });
  };
  add('po');
  add('architect');
  for (let i = 0; i < Math.min(3, Math.max(1, cfg.devs)); i++) add('dev', i);
  add('tester');
  add('devops');
  return {
    now: 0,
    phase: 'kickoff',
    agents,
    tasks: [],
    messages: [],
    pipeline: null,
    rng: cfg.seed >>> 0,
    nextMsg: 1,
    briefId: brief.id,
    briefTitle: { en: brief.en, fr: brief.fr },
  };
}

export class Simulation {
  readonly snapshots: State[] = [];
  private queued = 0;

  constructor(
    public state: State,
    readonly brief: Brief,
    readonly cfg: Config,
  ) {
    this.snapshot();
  }

  static start(brief: Brief, cfg: Config = DEFAULT_CONFIG): Simulation {
    return new Simulation(createState(brief, cfg), brief, cfg);
  }

  get done(): boolean {
    return this.state.phase === 'done';
  }

  private say(
    from: string,
    key: string,
    vars: Record<string, string | number> = {},
    to: string | null = null,
    taskId: string | null = null,
  ): void {
    const s = this.state;
    s.messages.push({ id: s.nextMsg++, t: s.now, from, to, key, vars, taskId });
  }

  private agent(role: Role): Agent {
    return this.state.agents.find((a) => a.role === role)!;
  }

  private begin(a: Agent, activity: Activity, minutes: number, place: Place, taskId: string | null = null): void {
    a.activity = activity;
    a.place = place;
    a.taskId = taskId;
    a.start = this.state.now;
    a.until = this.state.now + Math.max(1, Math.round(minutes));
  }

  private rand(): number {
    return nextRandom(this.state);
  }

  private task(id: string | null): Task | undefined {
    return id ? this.state.tasks.find((t) => t.id === id) : undefined;
  }

  /** Manual assignment: the task goes to this developer next. */
  assign(taskId: string, agentId: string): boolean {
    const t = this.task(taskId);
    const a = this.state.agents.find((x) => x.id === agentId);
    if (!t || !a || a.role !== 'dev' || !['todo', 'backlog'].includes(t.column)) return false;
    t.owner = agentId;
    if (t.column === 'backlog') t.column = 'todo';
    this.say('po', 'msg.assigned', { task: taskId, name: a.name }, agentId, taskId);
    return true;
  }

  /** Advances one simulated minute. */
  step(): void {
    const s = this.state;
    if (s.phase === 'done') return;
    s.now++;
    for (const a of s.agents) {
      if (a.activity !== 'idle' && a.activity !== 'coffee') a.busy++;
      if (a.activity !== 'idle' && s.now >= a.until) this.finish(a);
    }
    this.advancePhase();
    for (const a of s.agents) if (a.activity === 'idle') this.decide(a);
    if (s.now % 5 === 0) this.snapshot();
  }

  run(minutes: number): void {
    for (let i = 0; i < minutes && !this.done; i++) this.step();
  }

  private snapshot(): void {
    this.snapshots.push(structuredClone(this.state));
  }

  /** The recorded state closest to (and not after) simulated minute t. */
  stateAt(t: number): State {
    let best = this.snapshots[0]!;
    for (const snap of this.snapshots) {
      if (snap.now <= t) best = snap;
      else break;
    }
    return best;
  }

  private advancePhase(): void {
    const s = this.state;
    const everyoneIdle = s.agents.every((a) => a.activity === 'idle' || a.activity === 'coffee');
    switch (s.phase) {
      case 'kickoff':
        if (s.now === 1) {
          for (const a of s.agents) this.begin(a, 'meeting', 30, 'meeting');
          this.say('po', 'msg.kickoff', { brief: '' });
        } else if (everyoneIdle) {
          s.phase = 'planning';
          this.queued = 0;
        }
        break;
      case 'planning':
        if (this.queued >= this.brief.tasks.length && this.agent('po').activity === 'idle') {
          s.phase = 'design';
          this.say('po', 'msg.backlogReady', { n: s.tasks.length }, 'architect');
        }
        break;
      case 'design':
        if (s.tasks.every((t) => t.column !== 'backlog') && this.agent('architect').activity === 'idle') {
          s.phase = 'build';
          this.say('architect', 'msg.ready', { n: s.tasks.length });
        }
        break;
      case 'build':
        if (s.tasks.length && s.tasks.every((t) => t.column === 'done')) {
          s.phase = 'release';
          s.pipeline = { step: 0, failures: 0 };
          this.say('tester', 'msg.allGreen', {}, 'devops');
        }
        break;
      case 'release':
        if (s.pipeline && s.pipeline.step >= PIPELINE.length && this.agent('devops').activity === 'idle') {
          s.phase = 'retro';
          for (const a of s.agents) this.begin(a, 'meeting', 20, 'meeting');
          this.say('po', 'msg.retro', {});
        }
        break;
      case 'retro':
        if (everyoneIdle) {
          s.phase = 'done';
          const m = metrics(s);
          this.say('po', 'msg.done', { days: m.days, bugs: m.bugs });
          this.snapshot();
        }
        break;
      case 'done':
        break;
    }
  }

  private finish(a: Agent): void {
    const s = this.state;
    const t = this.task(a.taskId);
    switch (a.activity) {
      case 'writing': {
        const seed = this.brief.tasks[this.queued]!;
        const id = `T-${String(s.tasks.length + 1).padStart(2, '0')}`;
        s.tasks.push({
          id,
          title: { en: seed.en, fr: seed.fr },
          points: seed.points,
          area: seed.area,
          column: 'backlog',
          assignee: null,
          owner: null,
          bugs: 0,
          changes: 0,
          createdAt: s.now,
          startedAt: null,
          doneAt: null,
        });
        this.queued++;
        this.say('po', 'msg.story', { task: id, points: seed.points }, null, id);
        break;
      }
      case 'designing':
        if (s.tasks.some((x) => x.column === 'backlog')) {
          for (const x of s.tasks) if (x.column === 'backlog') x.column = 'todo';
          const areas = [...new Set(s.tasks.map((x) => x.area))].length;
          this.say('architect', 'msg.design', { areas, n: s.tasks.length });
        }
        break;
      case 'coding':
        if (t) {
          t.column = 'review';
          t.assignee = null;
          this.say(a.id, t.bugs || t.changes ? 'msg.reworked' : 'msg.prOpen', { task: t.id }, null, t.id);
        }
        break;
      case 'reviewing':
        if (t) {
          if (this.rand() < this.cfg.changeRate && t.changes < 2) {
            t.changes++;
            t.column = 'todo';
            this.say(a.id, 'msg.changes', { task: t.id }, t.owner, t.id);
          } else {
            t.column = 'testing';
            this.say(a.id, 'msg.approved', { task: t.id }, null, t.id);
          }
          t.assignee = null;
        }
        break;
      case 'testing':
        if (t) {
          if (this.rand() < this.cfg.bugRate && t.bugs < 2) {
            t.bugs++;
            t.column = 'todo';
            this.say(a.id, 'msg.bug', { task: t.id }, t.owner, t.id);
          } else {
            t.column = 'done';
            t.doneAt = s.now;
            this.say(a.id, 'msg.passed', { task: t.id }, null, t.id);
          }
          t.assignee = null;
        }
        break;
      case 'deploying':
        if (s.pipeline) {
          const step = PIPELINE[s.pipeline.step]!;
          // Smoke tests are flaky once in a while; the pipeline retries.
          if (step === 'smoke' && s.pipeline.failures === 0 && this.rand() < 0.3) {
            s.pipeline.failures++;
            this.say(a.id, 'msg.flaky', {});
          } else {
            this.say(a.id, `msg.pipe.${step}`, {});
            s.pipeline.step++;
          }
        }
        break;
      default:
        break;
    }
    a.activity = 'idle';
    a.place = 'desk';
    a.taskId = null;
  }

  /** Peer review needs at least two developers; otherwise the architect reviews. */
  reviewMode(): 'architect' | 'peer' {
    return this.cfg.review === 'peer' && this.state.agents.filter((a) => a.role === 'dev').length > 1 ? 'peer' : 'architect';
  }

  private decide(a: Agent): void {
    const s = this.state;
    const pick = (col: Column, filter: (t: Task) => boolean = () => true): Task | undefined =>
      s.tasks.find((t) => t.column === col && t.assignee === null && filter(t));
    switch (a.role) {
      case 'po':
        if (s.phase === 'planning' && this.queued < this.brief.tasks.length) {
          const seed = this.brief.tasks[this.queued]!;
          this.begin(a, 'writing', 6 + seed.points * 2, 'kanban');
          return;
        }
        break;
      case 'architect':
        if (s.phase === 'design') {
          this.begin(a, 'designing', 40 + s.tasks.length * 4, 'kanban');
          return;
        }
        if (s.phase === 'build' && this.reviewMode() === 'architect') {
          const t = pick('review');
          if (t) {
            t.assignee = a.id;
            this.begin(a, 'reviewing', 15 + t.points * 3, 'desk', t.id);
            return;
          }
        }
        break;
      case 'dev': {
        if (s.phase !== 'build') break;
        if (this.reviewMode() === 'peer') {
          const r = pick('review', (t) => t.owner !== a.id);
          if (r) {
            r.assignee = a.id;
            this.begin(a, 'reviewing', 15 + r.points * 3, 'desk', r.id);
            return;
          }
        }
        const mine = s.tasks.filter((t) => t.owner === a.id && t.column !== 'done').length;
        const rework = pick('todo', (t) => t.owner === a.id);
        const fresh = pick('todo', (t) => t.owner === null);
        const t = rework ?? (mine < this.cfg.wip ? fresh : undefined);
        if (t) {
          t.assignee = a.id;
          t.owner = a.id;
          t.column = 'doing';
          t.startedAt ??= s.now;
          const rework2 = t.bugs + t.changes > 0;
          const minutes = (rework2 ? 0.4 : 1) * t.points * 40 * (0.7 + this.rand() * 0.6);
          this.begin(a, 'coding', minutes, 'desk', t.id);
          this.say(a.id, rework2 ? 'msg.fixing' : 'msg.picked', { task: t.id }, null, t.id);
          // Sometimes a question for the product owner comes up first.
          const po = this.agent('po');
          if (!rework2 && po.activity === 'idle' && this.rand() < 0.2) {
            this.say(a.id, 'msg.question', { task: t.id }, 'po', t.id);
            this.begin(po, 'answering', 8, 'desk', t.id);
            this.say('po', 'msg.answer', { task: t.id }, a.id, t.id);
          }
          return;
        }
        break;
      }
      case 'tester':
        if (s.phase === 'build') {
          const t = pick('testing');
          if (t) {
            t.assignee = a.id;
            this.begin(a, 'testing', 10 + t.points * 8, 'desk', t.id);
            return;
          }
        }
        break;
      case 'devops':
        if (s.phase === 'release' && s.pipeline && s.pipeline.step < PIPELINE.length) {
          this.begin(a, 'deploying', PIPELINE_MIN[s.pipeline.step]!, 'server');
          return;
        }
        break;
    }
    // Nothing to do: occasionally wander to the coffee machine (cosmetic, deterministic).
    if (s.phase !== 'kickoff' && s.phase !== 'retro' && this.rand() < 0.004) this.begin(a, 'coffee', 8, 'coffee');
  }
}

export interface Metrics {
  minutes: number;
  days: number;
  done: number;
  total: number;
  bugs: number;
  changes: number;
  avgCycle: number;
  avgLead: number;
  utilisation: Record<string, number>;
}

/** Working days of 8 hours, rounded to one decimal. */
export function metrics(s: State): Metrics {
  const done = s.tasks.filter((t) => t.doneAt !== null);
  const avg = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  return {
    minutes: s.now,
    days: Math.round((s.now / 480) * 10) / 10,
    done: done.length,
    total: s.tasks.length,
    bugs: s.tasks.reduce((a, t) => a + t.bugs, 0),
    changes: s.tasks.reduce((a, t) => a + t.changes, 0),
    avgCycle: avg(done.map((t) => t.doneAt! - (t.startedAt ?? t.createdAt))),
    avgLead: avg(done.map((t) => t.doneAt! - t.createdAt)),
    utilisation: Object.fromEntries(s.agents.map((a) => [a.id, s.now ? a.busy / s.now : 0])),
  };
}

/** "Day 2 · 10:45" style clock: 8-hour days starting at 09:00. */
export function clock(minutes: number): { day: number; time: string } {
  const day = Math.floor(minutes / 480) + 1;
  const m = minutes % 480;
  const h = 9 + Math.floor(m / 60);
  return { day, time: `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` };
}
