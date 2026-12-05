// Project briefs: each one is a small backlog the product owner turns into stories.
export interface TaskSeed {
  en: string;
  fr: string;
  points: number;
  area: 'frontend' | 'backend' | 'data' | 'infra' | 'qa';
}

export interface Brief {
  id: string;
  en: string;
  fr: string;
  tasks: TaskSeed[];
}

export const BRIEFS: readonly Brief[] = [
  {
    id: 'magic-link',
    en: 'Passwordless sign-in with magic links',
    fr: 'Connexion sans mot de passe par lien magique',
    tasks: [
      { en: 'Email + token data model', fr: 'Modèle de données e-mail + jeton', points: 3, area: 'data' },
      { en: 'Send magic link endpoint', fr: 'Endpoint d’envoi du lien magique', points: 5, area: 'backend' },
      { en: 'Token verification & session', fr: 'Vérification du jeton et session', points: 5, area: 'backend' },
      { en: 'Sign-in screen', fr: 'Écran de connexion', points: 3, area: 'frontend' },
      { en: '“Check your inbox” state', fr: 'État « Consultez votre boîte mail »', points: 2, area: 'frontend' },
      { en: 'Rate limiting per address', fr: 'Limitation de débit par adresse', points: 3, area: 'backend' },
      { en: 'Email template & deliverability', fr: 'Modèle d’e-mail et délivrabilité', points: 2, area: 'infra' },
    ],
  },
  {
    id: 'checkout',
    en: 'Checkout and payments API',
    fr: 'Paiement et API de règlement',
    tasks: [
      { en: 'Cart totals & taxes service', fr: 'Service de totaux et taxes du panier', points: 5, area: 'backend' },
      { en: 'Payment intent endpoint', fr: 'Endpoint d’intention de paiement', points: 5, area: 'backend' },
      { en: 'Idempotency keys', fr: 'Clés d’idempotence', points: 3, area: 'backend' },
      { en: 'Webhook handler for payment events', fr: 'Webhook des événements de paiement', points: 5, area: 'backend' },
      { en: 'Orders table & migrations', fr: 'Table des commandes et migrations', points: 3, area: 'data' },
      { en: 'Checkout form with validation', fr: 'Formulaire de paiement avec validation', points: 5, area: 'frontend' },
      { en: 'Receipt page', fr: 'Page de reçu', points: 2, area: 'frontend' },
      { en: 'Secrets & PCI-scoped config', fr: 'Secrets et configuration périmètre PCI', points: 3, area: 'infra' },
    ],
  },
  {
    id: 'dashboard',
    en: 'Team analytics dashboard',
    fr: 'Tableau de bord d’équipe',
    tasks: [
      { en: 'Events ingestion endpoint', fr: 'Endpoint d’ingestion des événements', points: 5, area: 'backend' },
      { en: 'Daily aggregates job', fr: 'Tâche d’agrégats quotidiens', points: 5, area: 'data' },
      { en: 'Metrics query API', fr: 'API de requêtes de métriques', points: 3, area: 'backend' },
      { en: 'Charts & filters UI', fr: 'Interface graphiques et filtres', points: 5, area: 'frontend' },
      { en: 'Shareable dashboard links', fr: 'Liens de tableau partageables', points: 2, area: 'frontend' },
      { en: 'Caching layer', fr: 'Couche de cache', points: 3, area: 'infra' },
    ],
  },
];

/** A custom brief gets a sensible generic backlog built around its title. */
export function customBrief(title: string): Brief {
  const x = title.trim().slice(0, 60) || 'New feature';
  return {
    id: 'custom',
    en: x,
    fr: x,
    tasks: [
      { en: `Data model for ${x}`, fr: `Modèle de données pour ${x}`, points: 3, area: 'data' },
      { en: `API endpoints for ${x}`, fr: `Endpoints d’API pour ${x}`, points: 5, area: 'backend' },
      { en: `Business rules for ${x}`, fr: `Règles métier pour ${x}`, points: 3, area: 'backend' },
      { en: `Main screen for ${x}`, fr: `Écran principal pour ${x}`, points: 5, area: 'frontend' },
      { en: `Empty and error states`, fr: `États vides et d’erreur`, points: 2, area: 'frontend' },
      { en: `Monitoring and alerts`, fr: `Supervision et alertes`, points: 2, area: 'infra' },
    ],
  };
}
