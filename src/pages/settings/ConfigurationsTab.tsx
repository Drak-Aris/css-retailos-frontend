import { useEffect, useState, type CSSProperties } from 'react'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { SelectField } from '../../components/ui/FormField'
import { useToast } from '../../context/contexts'
import { useLoaderData } from 'react-router-dom'
import type { aiConfigLoader } from '../../routes/loaders'
import { settingsService } from '../../services/settings.service'
import type { AiConfigDto, AiConfigUpdateDto, AiTone } from '../../types/settings'
import { errorMessage, formatRelative } from '../../utils/format'

const TONES: { value: AiTone; label: string }[] = [
  { value: 'professional', label: 'Professionnel' },
  { value: 'friendly', label: 'Amical' },
  { value: 'concise', label: 'Concis' },
  { value: 'enthusiastic', label: 'Enthousiaste' },
]

export default function ConfigurationsTab() {
  const { notify } = useToast()
  // Configuration chargée par le loader avant l'affichage ; mise à jour locale après enregistrement.
  const [saved, setSaved] = useState<AiConfigDto>(useLoaderData<typeof aiConfigLoader>())
  // Brouillon local : `null` = aucune modification en cours.
  const [draft, setDraft] = useState<AiConfigUpdateDto | null>(null)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const current: AiConfigUpdateDto = draft ?? { tone: saved.tone, automationThreshold: saved.automationThreshold }
  const dirty = !!draft && (draft.tone !== saved.tone || draft.automationThreshold !== saved.automationThreshold)

  // Prévient la perte de modifications à la fermeture de l'onglet.
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const update = (patch: Partial<AiConfigUpdateDto>) => setDraft({ ...current, ...patch })

  const save = async () => {
    if (!draft) return
    setSaving(true)
    try {
      const next = await settingsService.updateAiConfig(draft)
      setSaved(next)
      setDraft(null)
      notify('Configuration de l’IA enregistrée.')
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const sync = async () => {
    setSyncing(true)
    try {
      const next = await settingsService.syncKnowledgeBase()
      setSaved(next)
      notify('Base de connaissances synchronisée avec l’inventaire.')
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setSyncing(false)
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Configuration</h1>
          <p>Gérez les préférences du système et les comportements de l’IA.</p>
        </div>
      </header>

      <div className="config-layout">
        <section className="card config-card" aria-labelledby="ai-behaviour">
          <header className="config-card__header">
            <FigmaIcon name="robot_icon" size={20} className="config-card__icon" />
            <h2 id="ai-behaviour">Comportement de l’IA</h2>
          </header>

            <div className="config-card__body">
              <div className="config-block">
                <h3>Ton de voix par défaut</h3>
                <p>Sélectionnez le persona principal utilisé pour les réponses générées automatiquement et les descriptions de produits.</p>
                <SelectField
                  label="Ton de voix"
                  options={TONES}
                  value={current.tone}
                  onChange={(e) => update({ tone: e.target.value as AiTone })}
                  wrapperClassName="field--compact config-select field--label-hidden"
                />
              </div>

              <div className="config-block">
                <div className="config-block__title">
                  <h3 id="threshold-label">Seuil d’automatisation de l’IA</h3>
                  <span className="pill">{current.automationThreshold}%</span>
                </div>
                <p>Déterminez le niveau de confiance requis pour que l’IA agisse sans approbation humaine.</p>
                <input
                  type="range"
                  className="range"
                  min={0}
                  max={100}
                  step={5}
                  value={current.automationThreshold}
                  onChange={(e) => update({ automationThreshold: Number(e.target.value) })}
                  aria-labelledby="threshold-label"
                  aria-valuetext={`${current.automationThreshold} %`}
                  style={{ '--range-pct': `${current.automationThreshold}%` } as CSSProperties}
                />
                <div className="range__labels" aria-hidden>
                  <span>Contrôle manuel (0%)</span>
                  <span>Équilibré (50%)</span>
                  <span>100% auto (100%)</span>
                </div>
              </div>

              <div className="sync-box">
                <div>
                  <h3>Synchronisation de la base de connaissances</h3>
                  <p>
                    Dernière synchronisation : {formatRelative(saved.lastSyncAt)}. Met à jour le modèle avec les dernières données
                    d’inventaire.
                  </p>
                </div>
                <button type="button" className="btn btn--outline" onClick={() => void sync()} disabled={syncing}>
                  <span className={`sync-icon ${syncing ? 'is-spinning' : ''}`} aria-hidden>
                    ⟳
                  </span>
                  {syncing ? 'Synchronisation…' : 'Synchroniser les données'}
                </button>
              </div>
            </div>
        </section>

        <aside className={`card save-panel ${dirty ? 'is-dirty' : ''}`} aria-live="polite">
          <p className="save-panel__status">
            <span className="save-panel__dot" aria-hidden />
            {dirty ? 'Modifications non enregistrées' : 'Tout est à jour'}
          </p>
          <p className="save-panel__text">
            {dirty
              ? 'Vous avez modifié les paramètres de l’IA. Enregistrez pour appliquer.'
              : 'Les paramètres de l’IA correspondent à la configuration enregistrée.'}
          </p>
          <button type="button" className="btn btn--accent btn--block" onClick={() => void save()} disabled={!dirty || saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer toutes les modifications'}
          </button>
          <button type="button" className="btn btn--outline btn--block" onClick={() => setDraft(null)} disabled={!dirty || saving}>
            Annuler
          </button>
        </aside>
      </div>
    </>
  )
}
