import { useState } from 'react'
import { FigmaIcon, type FigmaIconName } from '../../components/ui/FigmaIcon'
import { SelectField } from '../../components/ui/FormField'
import { useTheme, useToast } from '../../context/contexts'
import { useLoaderData } from 'react-router-dom'
import type { preferencesLoader } from '../../routes/loaders'
import { settingsService } from '../../services/settings.service'
import type { SystemPreferencesDto, ThemePreferenceDto } from '../../types/settings'
import { errorMessage } from '../../utils/format'
import { radioGroupKeyDown } from '../../utils/a11y'

const THEMES: { value: ThemePreferenceDto; label: string; icon: FigmaIconName }[] = [
  { value: 'light', label: 'Clair', icon: 'ligth_icon' },
  { value: 'dark', label: 'Sombre', icon: 'dark_icon' },
  { value: 'system', label: 'Système', icon: 'system_icon' },
]

const LANGUAGES = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
]

const TIMEZONES = [
  'Europe/Paris',
  'Europe/Brussels',
  'Europe/Zurich',
  'Africa/Douala',
  'Africa/Abidjan',
  'Africa/Dakar',
  'Africa/Casablanca',
  'Africa/Tunis',
  'America/Toronto',
  'UTC',
]

/** « Europe/Paris (GMT+1) » — décalage calculé à la date du jour. */
function tzLabel(tz: string): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName')
    return `${tz} (${part?.value ?? 'GMT'})`
  } catch {
    return tz
  }
}

const TZ_OPTIONS = TIMEZONES.map((tz) => ({ value: tz, label: tzLabel(tz) }))

export default function SystemPreferencesTab() {
  const { notify } = useToast()
  const { preference, setPreference } = useTheme()
  // Préférences chargées par le loader avant l'affichage.
  const [saved, setSaved] = useState<SystemPreferencesDto>(useLoaderData<typeof preferencesLoader>())
  const [draft, setDraft] = useState<Omit<SystemPreferencesDto, 'theme'> | null>(null)
  const [saving, setSaving] = useState(false)

  const current = draft ?? { language: saved.language, timezone: saved.timezone }

  const save = async () => {
        setSaving(true)
    try {
      const next = await settingsService.updatePreferences({ ...current, theme: preference })
      setSaved(next)
      setDraft(null)
      notify('Préférences enregistrées.')
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Préférences système</h1>
          <p>Personnalisez l’apparence de l’interface, la langue et le fuseau horaire.</p>
        </div>
      </header>

      <section className="card prefs-card" aria-labelledby="prefs-title">
        <h2 id="prefs-title" className="prefs-card__title">
          Affichage et région
        </h2>

        <fieldset className="prefs-group">
          <legend>Thème</legend>
          {/* Le thème s'applique immédiatement (aperçu) ; il est aussi enregistré côté serveur avec les autres préférences. */}
          <div className="theme-options" role="radiogroup" aria-label="Thème" onKeyDown={radioGroupKeyDown}>
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={preference === t.value}
                className="theme-option"
                onClick={() => setPreference(t.value)}
              >
                <FigmaIcon name={t.icon} size={24} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="form-grid prefs-selects">
            <SelectField
              label="Langue"
              options={LANGUAGES}
              value={current.language}
              onChange={(e) => setDraft({ ...current, language: e.target.value as SystemPreferencesDto['language'] })}
              wrapperClassName="field--compact field--caps"
            />
            <SelectField
              label="Fuseau horaire"
              options={TZ_OPTIONS}
              value={current.timezone}
              onChange={(e) => setDraft({ ...current, timezone: e.target.value })}
              wrapperClassName="field--compact field--caps"
            />
        </div>
        {current.language === 'en' && (
          <p className="prefs-note">La traduction anglaise de l’interface sera disponible prochainement.</p>
        )}
      </section>

      <div className="prefs-actions">
        <button type="button" className="btn btn--accent" onClick={() => void save()} disabled={saving}>
          {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
        </button>
      </div>
    </>
  )
}
