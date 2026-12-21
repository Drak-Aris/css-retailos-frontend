import { useTheme, type ThemePreference } from '../../context/contexts'
import { FigmaIcon, type FigmaIconName } from './FigmaIcon'
import { radioGroupKeyDown } from '../../utils/a11y'

const options: { value: ThemePreference; icon: FigmaIconName; label: string }[] = [
  { value: 'light', icon: 'ligth_icon', label: 'Thème clair' },
  { value: 'dark', icon: 'dark_icon', label: 'Thème sombre' },
  { value: 'system', icon: 'system_icon', label: 'Thème système' },
]

export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme()
  return (
    <div role="radiogroup" aria-label="Thème" className={`theme-toggle ${className ?? ''}`} onKeyDown={radioGroupKeyDown}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={preference === o.value}
          aria-label={o.label}
          title={o.label}
          className="theme-toggle__btn"
          onClick={() => setPreference(o.value)}
        >
          <FigmaIcon name={o.icon} size={16} />
        </button>
      ))}
    </div>
  )
}
