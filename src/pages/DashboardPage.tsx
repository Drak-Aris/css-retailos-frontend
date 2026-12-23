import { useState } from 'react'
import { FigmaIcon, type FigmaIconName } from '../components/ui/FigmaIcon'
import { EmptyState } from '../components/ui/EmptyState'
import { InsightsPanel } from '../components/dashboard/InsightsPanel'
import { useLoaderData } from 'react-router-dom'
import type { dashboardLoader } from '../routes/loaders'
import type { ActivityKind, AiUsagePointDto, DashboardDto } from '../types/dashboard'
import { formatAmount, formatNumber, formatRelative, formatShortDate } from '../utils/format'
import './dashboard.css'

const RISK_LABEL = { low: 'Risque faible', medium: 'Risque modéré', high: 'Risque élevé' } as const
/** Pastille de la frise : agent IA (robot) ou action utilisateur (silhouette). */
const ACTIVITY_ACTOR: Record<ActivityKind, { icon: FigmaIconName; label: string; cls: string }> = {
  ai_alert: { icon: 'robot_icon', label: 'Agent IA', cls: '' },
  ai_chat: { icon: 'robot_icon', label: 'Agent IA', cls: '' },
  inventory: { icon: 'User', label: 'Utilisateur', cls: 'timeline__dot--user' },
  product: { icon: 'User', label: 'Utilisateur', cls: 'timeline__dot--user' },
}
const TOP_COLORS = ['#000033', '#2e3160', '#5b5e80', '#8a8ca3']
const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })

/** Mini histogramme décoratif des cartes KPI (les dernières barres sont accentuées). */
function MiniBars({ values, accentFrom, tone }: { values: number[]; accentFrom: number; tone: 'violet' | 'green' }) {
  if (values.length === 0) return null
  const max = Math.max(...values, 1)
  return (
    <div className={`mini-bars mini-bars--${tone}`} aria-hidden>
      {values.map((v, i) => (
        <span
          key={i}
          className={i >= accentFrom ? 'is-accent' : ''}
          style={{ height: `${Math.max(8, (v / max) * 100)}%`, animationDelay: `${i * 50}ms` }}
        />
      ))}
    </div>
  )
}

/** Arrondit le maximum de l'axe à une valeur « ronde » (ex. 1 340 → 1 500). */
function niceMax(value: number): number {
  if (value <= 0) return 100
  const pow = 10 ** Math.floor(Math.log10(value))
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * pow >= value) ?? 10
  return step * pow
}

function AiUsageChart({ points }: { points: AiUsagePointDto[] }) {
  if (points.length === 0 || points.every((p) => p.value === 0)) {
    return (
      <EmptyState
        icon="robot_icon"
        title="Aucune utilisation de l’IA pour l’instant"
        description="La consommation de tokens de l’assistant et sa prévision apparaîtront ici dès les premières demandes."
      />
    )
  }
  // Échelle automatique : les valeurs sont des tokens, pas des pourcentages.
  const max = niceMax(Math.max(...points.map((p) => p.value)))
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((r) => Math.round(max * r))
  return (
    <div className="ai-chart">
      <div className="ai-chart__axis" aria-hidden>
        {ticks.map((t, i) => (
          <span key={i}>{compact.format(t)}</span>
        ))}
      </div>
      <ul className="ai-chart__plot">
        {points.map((p, i) => (
          <li key={`${p.label}-${i}`} className="ai-chart__col">
            <span
              className={`ai-chart__bar ${p.predicted ? 'is-predicted' : ''}`}
              style={{ height: `${(p.value / max) * 100}%`, animationDelay: `${i * 45}ms` }}
              title={`${p.label} : ${formatNumber(p.value)} tokens${p.predicted ? ' (prédiction)' : ''}`}
            />
            <span className="sr-only">
              {p.label} : {formatNumber(p.value)} tokens {p.predicted ? '(prédiction)' : '(actuel)'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Nombre d'activités affichées au départ, puis ajoutées à chaque clic sur « Afficher plus ». */
const ACTIVITY_STEP = 4

/** Frise des activités : repliée par défaut, elle s'agrandit petit à petit pour garder le Dashboard lisible. */
function ActivityTimeline({ activities }: { activities: DashboardDto['activities'] }) {
  const [visible, setVisible] = useState(ACTIVITY_STEP)
  const shown = activities.slice(0, visible)
  const remaining = activities.length - shown.length

  return (
    <>
      <ol className="timeline" id="activity-timeline">
        {shown.map((a, i) => (
          <li
            key={a.id}
            className={`timeline__item ${i % 2 === 0 ? 'is-right' : 'is-left'} ${i >= ACTIVITY_STEP ? 'timeline__item--more' : ''}`}
          >
            <span
              className={`timeline__dot ${ACTIVITY_ACTOR[a.kind].cls}`}
              title={ACTIVITY_ACTOR[a.kind].label}
              role="img"
              aria-label={ACTIVITY_ACTOR[a.kind].label}
            >
              <FigmaIcon name={ACTIVITY_ACTOR[a.kind].icon} size={15} />
            </span>
            <div className={`timeline__card timeline__card--${a.kind === 'ai_chat' ? 'ai_alert' : a.kind}`}>
              <div className="timeline__head">
                <h3>{a.title}</h3>
                <time dateTime={a.createdAt}>{formatRelative(a.createdAt)}</time>
              </div>
              <p>{a.description}</p>
            </div>
          </li>
        ))}
      </ol>
      {activities.length > ACTIVITY_STEP && (
        <div className="timeline__more">
          <span className="timeline__count" aria-live="polite">
            {shown.length} sur {activities.length} activités
          </span>
          {remaining > 0 && (
            <button
              type="button"
              className="btn btn--outline"
              aria-controls="activity-timeline"
              onClick={() => setVisible((v) => v + ACTIVITY_STEP)}
            >
              Afficher plus
            </button>
          )}
          {visible > ACTIVITY_STEP && (
            <button
              type="button"
              className="btn btn--ghost"
              aria-controls="activity-timeline"
              onClick={() => setVisible(ACTIVITY_STEP)}
            >
              Réduire
            </button>
          )}
        </div>
      )}
    </>
  )
}

function DashboardContent({ data }: { data: DashboardDto }) {
  const { kpis, aiUsage, topProducts, activities } = data
  const maxSold = Math.max(...topProducts.map((t) => t.unitsSold), 1)
  const change = kpis.responseTimeChangePct
  const improving = change !== null && change <= 0

  return (
    <div className="dash-grid">
      <article className="card kpi">
        <h2 className="kpi__label">Chiffre d’affaires du mois</h2>
        <p className="kpi__value">
          {formatAmount(kpis.estimatedRevenue)} <small>FCFA</small>
        </p>
        {kpis.estimatedRevenue === 0 && <p className="kpi__hint">Aucune vente enregistrée ce mois-ci</p>}
        <MiniBars values={kpis.revenueTrend} accentFrom={3} tone="violet" />
      </article>

      <article className="card kpi">
        <div className="kpi__head">
          <h2 className="kpi__label">Temps de réponse moyen</h2>
          {change !== null && (
            <span className={`trend ${improving ? 'trend--good' : 'trend--bad'}`}>
              {improving ? '↘' : '↗'} {change > 0 ? '+' : ''}
              {change}%
            </span>
          )}
        </div>
        {kpis.avgResponseHours === null ? (
          <>
            <p className="kpi__value">—</p>
            <p className="kpi__hint">Aucun ticket support traité pour l’instant</p>
          </>
        ) : (
          <>
            <p className="kpi__value">{kpis.avgResponseHours.toLocaleString('fr-FR')}h</p>
            <MiniBars values={kpis.responseTrend} accentFrom={3} tone="green" />
          </>
        )}
      </article>

      <article className="card kpi kpi--alert">
        <div className="kpi__head">
          <h2 className="kpi__label">
            <FigmaIcon name="robot_icon" size={16} /> Alerte Stocks
          </h2>
          <span className={`risk risk--${kpis.stockoutRisk}`}>⚠ {RISK_LABEL[kpis.stockoutRisk]}</span>
        </div>
        {kpis.nextStockoutDate ? (
          <>
            <p className="kpi__value kpi__value--accent">{formatShortDate(kpis.nextStockoutDate)}</p>
            <p className="kpi__hint">Prochaine rupture prévue par l’IA</p>
          </>
        ) : (
          <>
            <p className="kpi__value kpi__value--accent">—</p>
            <p className="kpi__hint">Aucune rupture prévue pour l’instant</p>
          </>
        )}
        <div className="forecast-line" aria-hidden>
          <span />
          <span />
          <span />
          <i />
        </div>
      </article>

      <section className="card panel dash-span-2" aria-labelledby="ai-title">
        <header className="panel__header">
          <div>
            <h2 id="ai-title" className="card__title">
              Utilisation de l’IA
            </h2>
            <p className="panel__subtitle">Tokens consommés par semaine — actuel vs. prédiction</p>
          </div>
          <div className="legend">
            <span className="legend__item">
              <i className="legend__dot" /> Actuel
            </span>
            <span className="legend__item legend__item--pred">
              <i className="legend__dash" /> Prédiction
            </span>
          </div>
        </header>
        <AiUsageChart points={aiUsage} />
      </section>

      <section className="card panel" aria-labelledby="top-title">
        <h2 id="top-title" className="card__title panel__title-lg">
          Top produits
        </h2>
        {topProducts.length === 0 ? (
          <EmptyState
            compact
            icon="products"
            title="Aucune vente enregistrée"
            description="Les produits les plus vendus sur 30 jours apparaîtront ici."
          />
        ) : (
          <ul className="top-list">
            {topProducts.map((t, i) => (
              <li key={t.productId}>
                <div className="top-list__row">
                  <span>{t.name}</span>
                  <strong>{t.unitsSold} vendus</strong>
                </div>
                <div className="progress" role="progressbar" aria-valuenow={t.unitsSold} aria-valuemax={maxSold} aria-label={t.name}>
                  <span style={{ width: `${(t.unitsSold / maxSold) * 80}%`, background: TOP_COLORS[i] ?? TOP_COLORS[3] }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <InsightsPanel />

      <section className="card panel dash-span-3" aria-labelledby="hist-title">
        <h2 id="hist-title" className="card__title panel__divider">
          Historique des activités
        </h2>
        {activities.length === 0 ? (
          <EmptyState
            icon="robot_icon"
            title="Aucune activité pour le moment"
            description="Les mises à jour d’inventaire, ajouts de produits et alertes de l’IA apparaîtront ici."
          />
        ) : (
          <ActivityTimeline activities={activities} />
        )}
      </section>
    </div>
  )
}

export default function DashboardPage() {
  // Données chargées par le loader du routeur avant l'affichage de la page.
  const data = useLoaderData<typeof dashboardLoader>()
  return (
    <>
      <header className="page-header">
        <h1>Dashboard</h1>
      </header>
      <DashboardContent data={data} />
    </>
  )
}
