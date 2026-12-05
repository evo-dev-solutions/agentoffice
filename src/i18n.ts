// English first, French on demand. HTML is never built from these strings without escaping.
export type Lang = 'en' | 'fr';

const en = {
  'meta.title': 'AgentOffice — a software company run by AI agents',
  'meta.description':
    'Watch a product owner, an architect, developers, a tester and DevOps ship a project in a live virtual office: kanban, timeline, replay, and optional real AI.',
  skip: 'Skip to the office',
  'lang.label': 'Passer en français',
  'lang.title': 'Français',
  theme: 'Toggle day or night shift',
  'nav.source': 'Source ↗',
  'nav.project': 'New project',
  'nav.ai': 'AI provider',
  'ctl.run': 'Run',
  'ctl.pause': 'Pause',
  'ctl.reset': 'Restart',
  'ctl.speed': 'Speed',
  'mode.sim': 'Simulated agents',
  'mode.simTitle': 'Agents follow deterministic rules with seeded randomness. No language model is involved.',
  'mode.ai': 'Real AI messages',
  'mode.aiTitle':
    'Claude writes the agents’ messages with your API key. The workflow itself (who does what, when) is still simulated.',
  'tab.board': 'Board',
  'tab.timeline': 'Timeline',
  'col.backlog': 'Backlog',
  'col.todo': 'To do',
  'col.doing': 'In progress',
  'col.review': 'Review',
  'col.testing': 'Testing',
  'col.done': 'Done',
  'role.po': 'Product owner',
  'role.architect': 'Architect',
  'role.dev': 'Developer',
  'role.tester': 'Tester',
  'role.devops': 'DevOps',
  'act.idle': 'Idle',
  'act.meeting': 'In a meeting',
  'act.writing': 'Writing stories',
  'act.designing': 'Designing',
  'act.coding': 'Coding',
  'act.reviewing': 'Reviewing',
  'act.testing': 'Testing',
  'act.answering': 'Answering a question',
  'act.deploying': 'Running the pipeline',
  'act.coffee': 'Coffee break',
  'phase.kickoff': 'Kickoff',
  'phase.planning': 'Planning',
  'phase.design': 'Design',
  'phase.build': 'Build',
  'phase.release': 'Release',
  'phase.retro': 'Retro',
  'phase.done': 'Shipped',
  'place.meeting': 'Meeting room',
  'place.kanban': 'Kanban wall',
  'place.coffee': 'Coffee',
  'place.server': 'Servers',
  clock: 'Day {day} · {time}',
  'card.assign': 'Assign to…',
  'card.drag': 'Drag onto a developer to assign',
  'card.bugs': '{n} bug(s) found',
  'card.changes': '{n} change request(s)',
  'card.pts': '{n} pts',
  'board.empty': 'No stories yet: the product owner writes them during planning.',
  'timeline.empty': 'The conversation starts at the kickoff.',
  'timeline.to': 'to {name}',
  'timeline.ai': 'AI',
  'agents.label': 'Team',
  'agent.drop': 'Drop a story here to assign it',
  'replay.title': 'Replay',
  'replay.live': 'Back to the end',
  'replay.hint': 'Drag to travel through the project.',
  'sum.title': 'Project shipped',
  'sum.days': '{days} working days',
  'sum.stories': '{done}/{total} stories',
  'sum.bugs': '{n} bugs caught in testing',
  'sum.changes': '{n} review change requests',
  'sum.cycle': 'average cycle time {h} h',
  'sum.util': 'Utilisation',
  'proj.title': 'Start a project',
  'proj.intro': 'Pick a brief or write your own, shape the team, then run it.',
  'proj.brief': 'Brief',
  'proj.custom': 'Or describe your own feature',
  'proj.customPh': 'e.g. Invoice exports',
  'proj.devs': 'Developers',
  'proj.wip': 'Stories per developer (WIP)',
  'proj.review': 'Code review by',
  'proj.reviewArchitect': 'the architect',
  'proj.reviewPeer': 'another developer',
  'proj.bugs': 'Bug rate in testing',
  'proj.changes': 'Review change rate',
  'proj.seed': 'Random seed',
  'proj.start': 'Start project',
  'proj.cancel': 'Cancel',
  'ai.title': 'AI provider',
  'ai.intro':
    'By default every agent is simulated. Optionally, Claude can write the agents’ messages using your own Anthropic API key. Decisions and timing stay simulated, so runs remain comparable.',
  'ai.sim': 'Simulated (no network)',
  'ai.anthropic': 'Anthropic Claude, with my API key',
  'ai.key': 'API key',
  'ai.model': 'Model',
  'ai.remember': 'Keep the key for this browser tab only',
  'ai.privacy':
    'Your key never leaves your browser except to call api.anthropic.com directly. It is not stored unless you tick the box, and then only for this tab (sessionStorage).',
  'ai.save': 'Save',
  'ai.limit': 'At most {n} AI calls per run.',
  'ai.failed': 'AI call failed ({msg}); falling back to simulated messages.',
  'ai.off': 'Real AI turned off after repeated errors.',
  'toast.assigned': '{task} assigned to {name}',
  'toast.cantAssign': 'Only stories in To do can be assigned, and only to developers',
  'onboard.title': 'Welcome to AgentOffice',
  'onboard.text':
    'A small software team is about to ship a project. Press Run, drag stories onto developers, and replay the whole project at the end. All agents are simulated unless you connect an AI provider.',
  'onboard.ok': 'Start the day',
  footer: 'AgentOffice is open source (MIT). Agents are simulated unless you enable an AI provider with your own key.',
  'msg.kickoff': 'Morning everyone! Today we start “{brief}”. Let’s align on the goal and get going.',
  'msg.story': 'New story {task}: written with acceptance criteria, estimated at {points} points.',
  'msg.backlogReady': 'Backlog is ready: {n} stories, ordered by value. Can you shape the technical plan?',
  'msg.design': 'Architecture note: {n} stories across {areas} areas. Interfaces agreed, stories are ready to pick up.',
  'msg.ready': 'Board is groomed: {n} stories in To do. Pull from the top.',
  'msg.picked': 'Picking up {task}.',
  'msg.fixing': 'Back on {task} to address the feedback.',
  'msg.question': 'Quick question on {task}: what should happen on the edge case?',
  'msg.answer': 'For {task}: keep it simple, show a clear message and log it. I updated the acceptance criteria.',
  'msg.prOpen': 'Pull request ready for {task}.',
  'msg.reworked': 'Fix pushed for {task}, ready for another look.',
  'msg.changes': 'Requested changes on {task}: naming and a missing test.',
  'msg.approved': 'Approved {task}. Clean diff.',
  'msg.bug': 'Found a bug in {task}: fails with an empty input. Sending it back.',
  'msg.passed': '{task} passes all checks. Done.',
  'msg.allGreen': 'Every story is tested and green. Ready to release!',
  'msg.flaky': 'Smoke tests flaked on staging. Retrying the job.',
  'msg.pipe.build': 'Pipeline: build succeeded.',
  'msg.pipe.unit': 'Pipeline: unit and integration tests green.',
  'msg.pipe.staging': 'Deployed to staging.',
  'msg.pipe.smoke': 'Smoke tests passed on staging.',
  'msg.pipe.prod': 'Deployed to production. Monitoring looks healthy.',
  'msg.retro': 'Retro time: what went well, what to improve?',
  'msg.done': 'Shipped in {days} working days, {bugs} bugs caught before release. Great work, team.',
  'msg.assigned': '{task} goes to {name}.',
};

type Key = keyof typeof en;

const fr: Record<Key, string> = {
  'meta.title': 'AgentOffice — une entreprise logicielle tenue par des agents IA',
  'meta.description':
    'Regarde un product owner, un architecte, des développeurs, une testeuse et un DevOps livrer un projet dans un bureau virtuel : kanban, fil, replay et IA réelle en option.',
  skip: 'Aller au bureau',
  'lang.label': 'Switch to English',
  'lang.title': 'English',
  theme: 'Basculer jour ou nuit',
  'nav.source': 'Code ↗',
  'nav.project': 'Nouveau projet',
  'nav.ai': 'Fournisseur IA',
  'ctl.run': 'Lancer',
  'ctl.pause': 'Pause',
  'ctl.reset': 'Relancer',
  'ctl.speed': 'Vitesse',
  'mode.sim': 'Agents simulés',
  'mode.simTitle': 'Les agents suivent des règles déterministes avec un hasard contrôlé. Aucun modèle de langage n’intervient.',
  'mode.ai': 'Messages IA réels',
  'mode.aiTitle': 'Claude rédige les messages des agents avec ta clé API. Le déroulé (qui fait quoi, quand) reste simulé.',
  'tab.board': 'Tableau',
  'tab.timeline': 'Fil',
  'col.backlog': 'Backlog',
  'col.todo': 'À faire',
  'col.doing': 'En cours',
  'col.review': 'Revue',
  'col.testing': 'Tests',
  'col.done': 'Terminé',
  'role.po': 'Product owner',
  'role.architect': 'Architecte',
  'role.dev': 'Développeur',
  'role.tester': 'Testeuse',
  'role.devops': 'DevOps',
  'act.idle': 'Disponible',
  'act.meeting': 'En réunion',
  'act.writing': 'Rédige des stories',
  'act.designing': 'Conçoit',
  'act.coding': 'Code',
  'act.reviewing': 'Relit du code',
  'act.testing': 'Teste',
  'act.answering': 'Répond à une question',
  'act.deploying': 'Lance le pipeline',
  'act.coffee': 'Pause café',
  'phase.kickoff': 'Lancement',
  'phase.planning': 'Planification',
  'phase.design': 'Conception',
  'phase.build': 'Réalisation',
  'phase.release': 'Mise en prod',
  'phase.retro': 'Rétro',
  'phase.done': 'Livré',
  'place.meeting': 'Salle de réunion',
  'place.kanban': 'Mur kanban',
  'place.coffee': 'Café',
  'place.server': 'Serveurs',
  clock: 'Jour {day} · {time}',
  'card.assign': 'Assigner à…',
  'card.drag': 'Glisse sur un développeur pour assigner',
  'card.bugs': '{n} bug(s) trouvé(s)',
  'card.changes': '{n} demande(s) de changement',
  'card.pts': '{n} pts',
  'board.empty': 'Pas encore de stories : le product owner les rédige pendant la planification.',
  'timeline.empty': 'La conversation commence au lancement.',
  'timeline.to': 'à {name}',
  'timeline.ai': 'IA',
  'agents.label': 'Équipe',
  'agent.drop': 'Dépose une story ici pour l’assigner',
  'replay.title': 'Replay',
  'replay.live': 'Revenir à la fin',
  'replay.hint': 'Fais glisser pour voyager dans le projet.',
  'sum.title': 'Projet livré',
  'sum.days': '{days} jours ouvrés',
  'sum.stories': '{done}/{total} stories',
  'sum.bugs': '{n} bugs attrapés en test',
  'sum.changes': '{n} demandes de changement en revue',
  'sum.cycle': 'temps de cycle moyen {h} h',
  'sum.util': 'Occupation',
  'proj.title': 'Lancer un projet',
  'proj.intro': 'Choisis un brief ou écris le tien, compose l’équipe, puis lance.',
  'proj.brief': 'Brief',
  'proj.custom': 'Ou décris ta propre fonctionnalité',
  'proj.customPh': 'ex. Export des factures',
  'proj.devs': 'Développeurs',
  'proj.wip': 'Stories par développeur (WIP)',
  'proj.review': 'Revue de code par',
  'proj.reviewArchitect': 'l’architecte',
  'proj.reviewPeer': 'un autre développeur',
  'proj.bugs': 'Taux de bugs en test',
  'proj.changes': 'Taux de changements en revue',
  'proj.seed': 'Graine aléatoire',
  'proj.start': 'Lancer le projet',
  'proj.cancel': 'Annuler',
  'ai.title': 'Fournisseur IA',
  'ai.intro':
    'Par défaut, tous les agents sont simulés. En option, Claude peut rédiger les messages des agents avec ta propre clé API Anthropic. Décisions et durées restent simulées, pour que les exécutions restent comparables.',
  'ai.sim': 'Simulé (aucun réseau)',
  'ai.anthropic': 'Anthropic Claude, avec ma clé API',
  'ai.key': 'Clé API',
  'ai.model': 'Modèle',
  'ai.remember': 'Garder la clé pour cet onglet uniquement',
  'ai.privacy':
    'Ta clé ne quitte ton navigateur que pour appeler directement api.anthropic.com. Elle n’est pas enregistrée sauf si tu coches la case, et alors seulement pour cet onglet (sessionStorage).',
  'ai.save': 'Enregistrer',
  'ai.limit': 'Au plus {n} appels IA par exécution.',
  'ai.failed': 'Appel IA en échec ({msg}) ; retour aux messages simulés.',
  'ai.off': 'IA réelle désactivée après plusieurs erreurs.',
  'toast.assigned': '{task} assignée à {name}',
  'toast.cantAssign': 'Seules les stories « À faire » s’assignent, et seulement à des développeurs',
  'onboard.title': 'Bienvenue dans AgentOffice',
  'onboard.text':
    'Une petite équipe logicielle va livrer un projet. Appuie sur Lancer, glisse des stories sur les développeurs, puis rejoue tout le projet à la fin. Tous les agents sont simulés, sauf si tu connectes un fournisseur IA.',
  'onboard.ok': 'Commencer la journée',
  footer: 'AgentOffice est open source (MIT). Les agents sont simulés, sauf si tu actives un fournisseur IA avec ta propre clé.',
  'msg.kickoff': 'Bonjour à tous ! On démarre « {brief} » aujourd’hui. Alignons-nous sur l’objectif et c’est parti.',
  'msg.story': 'Nouvelle story {task} : critères d’acceptation rédigés, estimée à {points} points.',
  'msg.backlogReady': 'Le backlog est prêt : {n} stories, triées par valeur. Tu peux préparer le plan technique ?',
  'msg.design': 'Note d’architecture : {n} stories sur {areas} domaines. Interfaces validées, les stories sont prêtes.',
  'msg.ready': 'Tableau prêt : {n} stories à faire. Prenez par le haut.',
  'msg.picked': 'Je prends {task}.',
  'msg.fixing': 'Je reprends {task} pour traiter les retours.',
  'msg.question': 'Petite question sur {task} : que fait-on dans le cas limite ?',
  'msg.answer': 'Pour {task} : on reste simple, message clair et on journalise. J’ai mis à jour les critères.',
  'msg.prOpen': 'Pull request prête pour {task}.',
  'msg.reworked': 'Correctif poussé pour {task}, prêt pour une nouvelle relecture.',
  'msg.changes': 'Changements demandés sur {task} : nommage et un test manquant.',
  'msg.approved': '{task} approuvée. Diff propre.',
  'msg.bug': 'Bug trouvé dans {task} : échec avec une entrée vide. Je la renvoie.',
  'msg.passed': '{task} passe tous les contrôles. Terminé.',
  'msg.allGreen': 'Toutes les stories sont testées et au vert. Prêt pour la mise en prod !',
  'msg.flaky': 'Les smoke tests ont flanché en staging. Je relance le job.',
  'msg.pipe.build': 'Pipeline : build réussi.',
  'msg.pipe.unit': 'Pipeline : tests unitaires et d’intégration au vert.',
  'msg.pipe.staging': 'Déployé en staging.',
  'msg.pipe.smoke': 'Smoke tests validés en staging.',
  'msg.pipe.prod': 'Déployé en production. La supervision est saine.',
  'msg.retro': 'C’est l’heure de la rétro : ce qui a bien marché, ce qu’on améliore ?',
  'msg.done': 'Livré en {days} jours ouvrés, {bugs} bugs attrapés avant la mise en prod. Bravo l’équipe.',
  'msg.assigned': '{task} est pour {name}.',
};

export const DICTS: Readonly<Record<Lang, Record<Key, string>>> = { en, fr };
export type I18nKey = Key;

let current: Lang = 'en';

export function getLang(): Lang {
  return current;
}

export function locale(): string {
  return current === 'fr' ? 'fr-FR' : 'en-US';
}

/** Reads ?lang=, then the saved choice; English otherwise. */
export function detectLang(search = typeof location === 'undefined' ? '' : location.search): Lang {
  const q = new URLSearchParams(search).get('lang');
  if (q === 'en' || q === 'fr') return q;
  try {
    const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem('evo:lang');
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    /* storage disabled */
  }
  return 'en';
}

export function setLang(lang: Lang, persist = true): void {
  current = lang;
  if (persist) {
    try {
      localStorage.setItem('evo:lang', lang);
    } catch {
      /* preference not persisted */
    }
  }
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const s = DICTS[current][key] ?? DICTS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

/**
 * Translates static markup: data-i18n="key" sets textContent, data-i18n-html="key" sets trusted innerHTML
 * (dictionary strings only), data-i18n-attr="placeholder:key;aria-label:key" sets attributes.
 */
export function applyStatic(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const pair of (el.dataset.i18nAttr ?? '').split(';')) {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim() as Key));
    }
  });
}

export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString(locale(), { maximumFractionDigits: digits, minimumFractionDigits: digits });
}
