/**
 * Suivi global des chargements (requêtes API + chargement des pages) pour la barre de progression.
 * Phases : idle → loading → finishing (remplissage final + fondu) → idle.
 */
export type LoadingPhase = 'idle' | 'loading' | 'finishing'

let pending = 0
let phase: LoadingPhase = 'idle'
let finishTimer: number | undefined
const listeners = new Set<() => void>()

function setPhase(next: LoadingPhase) {
  if (phase === next) return
  phase = next
  listeners.forEach((l) => l())
}

export const loadingTracker = {
  start(): void {
    pending++
    window.clearTimeout(finishTimer)
    setPhase('loading')
  },
  done(): void {
    pending = Math.max(0, pending - 1)
    if (pending > 0) return
    setPhase('finishing')
    finishTimer = window.setTimeout(() => setPhase('idle'), 450)
  },
  track<T>(promise: Promise<T>): Promise<T> {
    loadingTracker.start()
    return promise.finally(loadingTracker.done)
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getPhase: (): LoadingPhase => phase,
}
