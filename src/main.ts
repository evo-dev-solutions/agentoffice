import { AI_KEYS, complete, DEFAULT_MODEL, loadAi, MAX_CALLS, saveAi, type AiSettings } from './ai';
import { BRIEFS, customBrief, type Brief } from './sim/briefs';
import {
  clock,
  COLUMNS,
  DEFAULT_CONFIG,
  metrics,
  Simulation,
  type Agent,
  type Config,
  type Message,
  type Phase,
  type State,
  type Task,
} from './sim/engine';
import { applyStatic, detectLang, fmtNum, getLang, setLang, t, type I18nKey } from './i18n';
import { Office, ROLE_COLORS } from './ui/office';

setLang(detectLang(), false);
applyStatic();

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};
const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const store = {
  get: (k: string): string | null => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string): void => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* not persisted */
    }
  },
};

const PHASES: Phase[] = ['kickoff', 'planning', 'design', 'build', 'release', 'retro', 'done'];

let brief: Brief = BRIEFS[0]!;
let cfg: Config = { ...DEFAULT_CONFIG };
let sim = Simulation.start(brief, cfg);
let running = false;
let speed = 4;
let shown = 0; // messages already rendered
let replayAt: number | null = null;
let ai: AiSettings = loadAi();
let aiCalls = 0;
let aiFailures = 0;
const aiText = new Map<number, string>();
let boardSig = '';

const office = new Office($<HTMLCanvasElement>('#office'));

// ---------- text helpers ----------
const lang = (): 'en' | 'fr' => getLang();
const taskLabel = (s: State, id: string): string => {
  const tk = s.tasks.find((x) => x.id === id);
  return tk ? `${id} “${tk.title[lang()]}”` : id;
};
const agentName = (s: State, id: string | null): string => s.agents.find((a) => a.id === id)?.name ?? '';

function messageText(s: State, m: Message): string {
  const ai2 = aiText.get(m.id);
  if (ai2) return ai2;
  const vars: Record<string, string | number> = { ...m.vars };
  if (typeof vars.task === 'string') vars.task = taskLabel(s, vars.task);
  if ('brief' in vars) vars.brief = s.briefTitle[lang()];
  if (typeof vars.days === 'number') vars.days = fmtNum(vars.days, 1);
  return t(m.key as I18nKey, vars);
}

// ---------- rendering ----------
function view(): State {
  return replayAt === null ? sim.state : sim.stateAt(replayAt);
}

function renderAll(): void {
  const s = view();
  office.setState(s);
  renderAgents(s);
  renderBoard(s);
  renderClock(s);
  renderPhases(s);
}

function renderAgents(s: State): void {
  $('#agents').innerHTML = s.agents
    .map((a) => {
      const progress = a.activity !== 'idle' && a.until > a.start ? Math.min(1, (s.now - a.start) / (a.until - a.start)) : 0;
      const task = a.taskId ? ` · ${a.taskId}` : '';
      return `<li class="agent ${a.role === 'dev' && replayAt === null ? 'droppable' : ''}" data-agent="${a.id}" ${a.role === 'dev' ? `aria-label="${esc(`${a.name}, ${t('agent.drop')}`)}"` : ''}>
        <span class="avatar" style="background:${ROLE_COLORS[a.role]}" aria-hidden="true">${esc(a.name.charAt(0))}</span>
        <b>${esc(a.name)}</b><small>${esc(t(`role.${a.role}` as I18nKey))}</small>
        <span class="act">${esc(t(`act.${a.activity}` as I18nKey))}${esc(task)}</span>
        <span class="bar"><i style="width:${Math.round(progress * 100)}%"></i></span></li>`;
    })
    .join('');
}

function cardHtml(s: State, tk: Task, devs: Agent[]): string {
  const assignable = replayAt === null && (tk.column === 'todo' || tk.column === 'backlog') && tk.assignee === null;
  const who = tk.assignee ?? tk.owner;
  const a = s.agents.find((x) => x.id === who);
  const flags = [tk.bugs ? t('card.bugs', { n: tk.bugs }) : '', tk.changes ? t('card.changes', { n: tk.changes }) : '']
    .filter(Boolean)
    .join(' · ');
  return `<li class="card" data-task="${tk.id}" ${assignable ? `draggable="true" title="${esc(t('card.drag'))}"` : ''}>
    <span>${esc(tk.title[lang()])}</span>
    <span class="meta"><span class="id">${tk.id}</span><span>${esc(t('card.pts', { n: tk.points }))}</span>
    ${a ? `<span class="chip" style="background:${ROLE_COLORS[a.role]}">${esc(a.name)}</span>` : ''}</span>
    ${flags ? `<span class="meta flag">${esc(flags)}</span>` : ''}
    ${assignable ? `<select data-assign="${tk.id}" aria-label="${esc(`${t('card.assign')} ${tk.id}`)}"><option value="">${esc(t('card.assign'))}</option>${devs.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>` : ''}
  </li>`;
}

function renderBoard(s: State, force = false): void {
  const sig = `${replayAt}|${lang()}|${s.phase}|${s.tasks.map((x) => `${x.id}${x.column}${x.assignee}${x.owner}${x.bugs}${x.changes}`).join()}`;
  if (sig === boardSig && !force) return;
  boardSig = sig;
  const devs = s.agents.filter((a) => a.role === 'dev');
  let html = '';
  if (s.phase === 'done') html += summaryHtml(s);
  if (!s.tasks.length) html += `<p class="empty-note">${esc(t('board.empty'))}</p>`;
  else
    html += COLUMNS.map((col) => {
      const tasks = s.tasks.filter((x) => x.column === col);
      return `<section class="col"><h3><span>${esc(t(`col.${col}` as I18nKey))}</span><span>${tasks.length}</span></h3><ul class="cards">${tasks.map((x) => cardHtml(s, x, devs)).join('')}</ul></section>`;
    }).join('');
  $('#panel-board').innerHTML = html;
}

function summaryHtml(s: State): string {
  const m = metrics(s);
  const util = s.agents.map((a) => `${esc(a.name)} ${Math.round((m.utilisation[a.id] ?? 0) * 100)}%`).join(' · ');
  return `<div class="summary"><h3>${esc(t('sum.title'))}</h3><ul>
    <li>${esc(t('sum.days', { days: fmtNum(m.days, 1) }))}</li>
    <li>${esc(t('sum.stories', { done: m.done, total: m.total }))}</li>
    <li>${esc(t('sum.bugs', { n: m.bugs }))}</li>
    <li>${esc(t('sum.changes', { n: m.changes }))}</li>
    <li>${esc(t('sum.cycle', { h: fmtNum(m.avgCycle / 60, 1) }))}</li>
    <li>${esc(t('sum.util'))}: ${util}</li></ul></div>`;
}

function renderClock(s: State): void {
  const c = clock(s.now);
  $('#clock').textContent = t('clock', { day: c.day, time: c.time });
}

function renderPhases(s: State): void {
  const idx = PHASES.indexOf(s.phase);
  $('#phases').innerHTML = PHASES.map(
    (p, i) =>
      `<li class="${i < idx ? 'past' : i === idx ? 'now' : ''}" ${i === idx ? 'aria-current="step"' : ''}>${esc(t(`phase.${p}` as I18nKey))}</li>`,
  ).join('');
}

function timelineItem(s: State, m: Message): string {
  const a = s.agents.find((x) => x.id === m.from)!;
  const c = clock(m.t);
  const to = m.to ? ` ${esc(t('timeline.to', { name: agentName(s, m.to) }))}` : '';
  return `<li data-msg="${m.id}"><span class="avatar" style="background:${ROLE_COLORS[a.role]}" aria-hidden="true">${esc(a.name.charAt(0))}</span>
    <span class="head"><b>${esc(a.name)}</b>${esc(t(`role.${a.role}` as I18nKey))}${to} · ${c.time}${aiText.has(m.id) ? `<span class="tag-ai">${esc(t('timeline.ai'))}</span>` : ''}</span>
    <span class="text">${esc(messageText(s, m))}</span></li>`;
}

function renderTimeline(full = false): void {
  const s = view();
  const list = $('#timeline');
  const msgs = replayAt === null ? s.messages : sim.state.messages.filter((m) => m.t <= s.now);
  if (full || replayAt !== null) {
    list.innerHTML = msgs.length
      ? msgs
          .slice()
          .reverse()
          .map((m) => timelineItem(sim.state, m))
          .join('')
      : `<li class="empty-note">${esc(t('timeline.empty'))}</li>`;
    shown = sim.state.messages.length;
    return;
  }
  const fresh = s.messages.slice(shown);
  if (!fresh.length) return;
  if (shown === 0) list.innerHTML = '';
  list.insertAdjacentHTML(
    'afterbegin',
    fresh
      .slice()
      .reverse()
      .map((m) => timelineItem(s, m))
      .join(''),
  );
  for (const m of fresh) {
    office.say(m.from, messageText(s, m));
    maybeAi(m);
  }
  shown = s.messages.length;
}

// ---------- real AI (optional) ----------
function updateMode(): void {
  const on = ai.provider === 'anthropic' && !!ai.key;
  const b = $('#mode-badge');
  b.className = `mode ${on ? 'ai' : 'sim'}`;
  b.textContent = t(on ? 'mode.ai' : 'mode.sim');
  b.title = t(on ? 'mode.aiTitle' : 'mode.simTitle');
  b.setAttribute('aria-label', b.title);
}

function maybeAi(m: Message): void {
  if (ai.provider !== 'anthropic' || !ai.key || aiCalls >= MAX_CALLS || !AI_KEYS.has(m.key)) return;
  aiCalls++;
  const s = sim.state;
  const a = s.agents.find((x) => x.id === m.from)!;
  const draft = messageText(s, m);
  complete(ai, {
    role: t(`role.${a.role}` as I18nKey),
    name: a.name,
    project: s.briefTitle[lang()],
    event: m.key.replace('msg.', ''),
    draft,
    lang: lang(),
  })
    .then((text) => {
      aiText.set(m.id, text);
      const li = document.querySelector(`#timeline [data-msg="${m.id}"]`);
      if (li) li.outerHTML = timelineItem(sim.state, m);
    })
    .catch((err: unknown) => {
      aiFailures++;
      toast(t('ai.failed', { msg: err instanceof Error ? err.message : String(err) }));
      if (aiFailures >= 2) {
        ai = { ...ai, provider: 'sim' };
        updateMode();
        toast(t('ai.off'));
      }
    });
}

// ---------- loop ----------
setInterval(() => {
  if (!running || replayAt !== null) return;
  sim.run(speed);
  renderAll();
  renderTimeline();
  if (sim.done) {
    setRunning(false);
    $('#replay').hidden = false;
    const r = $<HTMLInputElement>('#replay-range');
    r.max = String(sim.state.now);
    r.value = String(sim.state.now);
    renderBoard(sim.state, true);
  }
}, 100);

function setRunning(on: boolean): void {
  running = on && !sim.done;
  document.body.classList.toggle('running', running);
  $('#btn-run').setAttribute('aria-pressed', String(running));
  $('#run-label').textContent = t(running ? 'ctl.pause' : 'ctl.run');
}

function restart(): void {
  sim = Simulation.start(brief, cfg);
  shown = 0;
  replayAt = null;
  aiCalls = 0;
  aiFailures = 0;
  aiText.clear();
  $('#replay').hidden = true;
  $('#project-title').textContent = sim.state.briefTitle[lang()];
  office.setState(sim.state);
  office.snap();
  renderAll();
  renderTimeline(true);
}

// ---------- assignment (drag & drop or select) ----------
function assign(taskId: string, agentId: string): void {
  if (sim.assign(taskId, agentId)) {
    toast(t('toast.assigned', { task: taskId, name: agentName(sim.state, agentId) }));
    renderBoard(sim.state, true);
    renderTimeline();
  } else toast(t('toast.cantAssign'));
}
$('#panel-board').addEventListener('dragstart', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('[data-task]');
  if (card && e.dataTransfer) e.dataTransfer.setData('text/x-task', card.dataset.task!);
});
$('#panel-board').addEventListener('change', (e) => {
  const sel = (e.target as HTMLElement).closest<HTMLSelectElement>('[data-assign]');
  if (sel?.value) assign(sel.dataset.assign!, sel.value);
});
const agentsEl = $('#agents');
agentsEl.addEventListener('dragover', (e) => {
  const li = (e.target as HTMLElement).closest<HTMLElement>('.agent.droppable');
  if (!li) return;
  e.preventDefault();
  li.classList.add('drop-hover');
});
agentsEl.addEventListener('dragleave', (e) => (e.target as HTMLElement).closest('.agent')?.classList.remove('drop-hover'));
agentsEl.addEventListener('drop', (e) => {
  const li = (e.target as HTMLElement).closest<HTMLElement>('.agent');
  const task = e.dataTransfer?.getData('text/x-task');
  li?.classList.remove('drop-hover');
  if (li && task) {
    e.preventDefault();
    assign(task, li.dataset.agent!);
  }
});

// ---------- controls ----------
$('#btn-run').addEventListener('click', () => {
  if (sim.done) restart();
  setRunning(!running);
});
$('#btn-reset').addEventListener('click', () => {
  restart();
});
document.querySelectorAll<HTMLButtonElement>('.speed [data-speed]').forEach((b) =>
  b.addEventListener('click', () => {
    speed = Number(b.dataset.speed);
    document.querySelectorAll('.speed [data-speed]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  }),
);
for (const [tab, panel] of [
  ['#tab-board', '#panel-board'],
  ['#tab-timeline', '#panel-timeline'],
] as const) {
  $(tab).addEventListener('click', () => {
    document.querySelectorAll('.tabs [role=tab]').forEach((x) => x.setAttribute('aria-selected', String(x.id === tab.slice(1))));
    $('#panel-board').hidden = panel !== '#panel-board';
    $('#panel-timeline').hidden = panel !== '#panel-timeline';
  });
}
$<HTMLInputElement>('#replay-range').addEventListener('input', (e) => {
  replayAt = Number((e.target as HTMLInputElement).value);
  if (replayAt >= sim.state.now) replayAt = null;
  office.setState(view());
  office.snap();
  renderAll();
  renderTimeline(true);
});
$('#replay-live').addEventListener('click', () => {
  replayAt = null;
  $<HTMLInputElement>('#replay-range').value = String(sim.state.now);
  office.snap();
  renderAll();
  renderTimeline(true);
});

// ---------- project dialog ----------
function renderBriefs(): void {
  $('#brief-list').innerHTML = BRIEFS.map(
    (b) =>
      `<label><input type="radio" name="brief" value="${b.id}" ${b.id === brief.id ? 'checked' : ''}> <span>${esc(b[lang()])}</span><small>${b.tasks.length} stories</small></label>`,
  ).join('');
}
const pct = (id: string, out: string): void => {
  const input = $<HTMLInputElement>(id);
  const show = (): void => {
    $(out).textContent = `${input.value}%`;
  };
  input.addEventListener('input', show);
  show();
};
pct('#cfg-bugs', '#out-bugs');
pct('#cfg-changes', '#out-changes');
$('#btn-project').addEventListener('click', () => {
  renderBriefs();
  $<HTMLDialogElement>('#dlg-project').showModal();
});
$('#project-form').addEventListener('submit', (e) => {
  if ((e as SubmitEvent).submitter?.getAttribute('value') !== 'start') return;
  const custom = $<HTMLInputElement>('#custom-brief').value.trim();
  const picked = (document.querySelector<HTMLInputElement>('input[name=brief]:checked')?.value ?? brief.id) as string;
  brief = custom ? customBrief(custom) : (BRIEFS.find((b) => b.id === picked) ?? BRIEFS[0]!);
  const seed = Number($<HTMLInputElement>('#cfg-seed').value);
  cfg = {
    devs: Number($<HTMLSelectElement>('#cfg-devs').value),
    wip: Number($<HTMLSelectElement>('#cfg-wip').value),
    review: $<HTMLSelectElement>('#cfg-review').value === 'peer' ? 'peer' : 'architect',
    bugRate: Number($<HTMLInputElement>('#cfg-bugs').value) / 100,
    changeRate: Number($<HTMLInputElement>('#cfg-changes').value) / 100,
    seed: Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 7,
  };
  restart();
  setRunning(true);
});

// ---------- AI dialog ----------
$('#btn-ai').addEventListener('click', () => {
  const form = $<HTMLFormElement>('#ai-form');
  (form.querySelector(`input[name=provider][value=${ai.provider}]`) as HTMLInputElement).checked = true;
  $<HTMLInputElement>('#ai-key').value = ai.key;
  $<HTMLInputElement>('#ai-model').value = ai.model;
  $<HTMLInputElement>('#ai-remember').checked = ai.remember;
  $('#ai-limit').textContent = t('ai.limit', { n: MAX_CALLS });
  $<HTMLDialogElement>('#dlg-ai').showModal();
});
$('#ai-form').addEventListener('submit', (e) => {
  if ((e as SubmitEvent).submitter?.getAttribute('value') !== 'save') return;
  const provider = (document.querySelector<HTMLInputElement>('input[name=provider]:checked')?.value ??
    'sim') as AiSettings['provider'];
  const key = $<HTMLInputElement>('#ai-key').value.trim();
  ai = {
    provider: provider === 'anthropic' && key ? 'anthropic' : 'sim',
    key,
    model: $<HTMLInputElement>('#ai-model').value.trim() || DEFAULT_MODEL,
    remember: $<HTMLInputElement>('#ai-remember').checked,
  };
  aiFailures = 0;
  saveAi(ai);
  updateMode();
});

// ---------- theme & language ----------
function applyTheme(theme: string): void {
  document.documentElement.dataset.theme = theme;
  store.set('agentoffice:theme', theme);
  office.readColors();
  office.snap();
}
$('#btn-theme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'night' ? 'day' : 'night'));
function updateLangButton(): void {
  $('#btn-lang').textContent = lang() === 'fr' ? 'EN' : 'FR';
}
$('#btn-lang').addEventListener('click', () => {
  setLang(lang() === 'fr' ? 'en' : 'fr');
  applyStatic();
  updateLangButton();
  updateMode();
  $('#project-title').textContent = sim.state.briefTitle[lang()];
  $('#run-label').textContent = t(running ? 'ctl.pause' : 'ctl.run');
  renderAll();
  renderBoard(view(), true);
  renderTimeline(true);
  office.snap();
  const u = new URL(location.href);
  if (lang() === 'fr') u.searchParams.set('lang', 'fr');
  else u.searchParams.delete('lang');
  history.replaceState(null, '', u.toString());
});

document.addEventListener('keydown', (e) => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName) || document.querySelector('dialog[open]'))
    return;
  if (e.key === ' ' && !(e.target as Element).closest('button,[draggable]')) {
    e.preventDefault();
    $('#btn-run').click();
  }
});

let toastTimer = 0;
function toast(msg: string): void {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2800);
}

// ---------- start ----------
const q = new URLSearchParams(location.search);
const startBrief = BRIEFS.find((b) => b.id === q.get('brief'));
if (startBrief) brief = startBrief;
applyTheme(store.get('agentoffice:theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'));
updateLangButton();
updateMode();
restart();
if (!store.get('agentoffice:onboarded')) {
  $('#onboard').hidden = false;
  $('#onboard-ok').addEventListener('click', () => {
    $('#onboard').hidden = true;
    $('#onboard-ok').blur();
    store.set('agentoffice:onboarded', '1');
    setRunning(true);
  });
}

(window as unknown as { __agentoffice: unknown }).__agentoffice = {
  get sim() {
    return sim;
  },
  setSpeed: (n: number) => {
    speed = n;
  },
  setRunning,
};
