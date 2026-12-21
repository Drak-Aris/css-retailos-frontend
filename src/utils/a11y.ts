import type { KeyboardEvent } from 'react'

const NEXT = new Set(['ArrowRight', 'ArrowDown'])
const PREV = new Set(['ArrowLeft', 'ArrowUp'])

/**
 * Navigation clavier WAI-ARIA pour un conteneur role="radiogroup" :
 * flèches = option suivante/précédente (sélection + focus), Début/Fin = extrémités.
 */
export function radioGroupKeyDown(e: KeyboardEvent<HTMLElement>): void {
  if (!NEXT.has(e.key) && !PREV.has(e.key) && e.key !== 'Home' && e.key !== 'End') return
  const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not([disabled])')]
  if (!radios.length) return
  const current = radios.indexOf(document.activeElement as HTMLElement)
  let next: number
  if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = radios.length - 1
  else next = (current + (NEXT.has(e.key) ? 1 : -1) + radios.length) % radios.length
  e.preventDefault()
  radios[next].focus()
  radios[next].click()
}
