import { useEffect, useState } from 'react'
import { FigmaIcon } from '../ui/FigmaIcon'
import { dashboardService } from '../../services/dashboard.service'
import type { InsightDto, InsightsDto } from '../../types/dashboard'
import { errorMessage, formatRelative } from '../../utils/format'

const SEVERITY: Record<InsightDto['severity'], { label: string; cls: string }> = {
  critical: { label: 'Urgent', cls: 'risk--high' },
  warning: { label: 'À surveiller', cls: 'risk--medium' },
  info: { label: 'Info', cls: 'risk--low' },
}

/** Analyses de l'IA. Chargées après la page : une rédaction par le modèle peut prendre plusieurs secondes. */
export function InsightsPanel() {
  const [data, setData] = useState<InsightsDto | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    let cancelled = false
    dashboardService
      .getInsights()
      .then(
        (d) => !cancelled && setData(d),
        (err: unknown) => !cancelled && setError(errorMessage(err)),
      )
      .finally(() => !cancelled && setBusy(false))
    return () => {
      cancelled = true
    }
  }, [])

  const refresh = async () => {
    setBusy(true)
    setError(null)
    try {
      setData(await dashboardService.refreshInsights())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card panel dash-span-3" aria-labelledby="insights-title" aria-busy={busy}>
      <header className="panel__header">
        <div>
          <h2 id="insights-title" className="card__title">
            <FigmaIcon name="robot_icon" size={18} /> Analyses de l’IA
          </h2>
          <p className="panel__subtitle">
            {data
              ? `${data.source === 'gemini' ? 'Rédigées par Gemini' : 'Calculées sans modèle IA'} · ${formatRelative(data.generatedAt)}`
              : busy
                ? 'Analyse de vos ventes et de vos stocks en cours…'
                : 'Analyses indisponibles'}
          </p>
        </div>
        <button type="button" className="btn btn--outline btn--sm" onClick={() => void refresh()} disabled={busy}>
          {busy ? 'Analyse…' : 'Actualiser'}
        </button>
      </header>
      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}
      {data && (
        <>
          <p className="insights__summary">{data.summary}</p>
          <ul className="insights">
            {data.items.map((item, i) => (
              <li key={`${item.sku ?? ''}-${i}`} className="insight">
                <span className={`risk ${SEVERITY[item.severity].cls}`}>{SEVERITY[item.severity].label}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
