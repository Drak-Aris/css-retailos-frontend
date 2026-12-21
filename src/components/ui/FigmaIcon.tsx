import type { CSSProperties } from 'react'
import { figmaAssetUrl, type FigmaIconName } from './figmaAssets'

export type { FigmaIconName }

interface FigmaIconProps {
  name: FigmaIconName
  size?: number
  /** `mask` (défaut) : l'icône prend la couleur courante (currentColor). `image` : couleurs d'origine. */
  mode?: 'mask' | 'image'
  label?: string
  className?: string
  style?: CSSProperties
}

export function FigmaIcon({ name, size = 20, mode = 'mask', label, className, style }: FigmaIconProps) {
  const url = figmaAssetUrl(name)
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  if (mode === 'image') {
    return <img src={url} width={size} height={size} alt={label ?? ''} className={className} style={style} />
  }

  return (
    <span
      {...a11y}
      className={className}
      style={{
        display: 'inline-block',
        flexShrink: 0,
        width: size,
        height: size,
        backgroundColor: 'currentColor',
        // URL entre guillemets : Vite peut inliner les petits SVG en data-URI (espaces, quotes).
        maskImage: `url("${url}")`,
        maskSize: 'contain',
        maskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskImage: `url("${url}")`,
        WebkitMaskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        ...style,
      }}
    />
  )
}
