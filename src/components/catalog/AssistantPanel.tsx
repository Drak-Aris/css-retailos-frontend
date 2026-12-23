import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRevalidator } from 'react-router-dom'
import { FigmaIcon } from '../ui/FigmaIcon'
import { figmaAssetUrl } from '../ui/figmaAssets'
import { useToast } from '../../context/contexts'
import { catalogService } from '../../services/catalog.service'
import type { AssistantActionDto, AssistantMessageDto } from '../../types/catalog'
import { errorMessage } from '../../utils/format'
import './assistant.css'

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_FILE_BYTES = 10 * 1024 * 1024
const STATUS_LABEL: Record<AssistantActionDto['status'], string> = {
  pending: 'À confirmer',
  executed: '✓ Fait',
  rejected: 'Refusé',
  failed: '⚠ Échec',
}

interface ActionCardProps {
  action: AssistantActionDto
  busy: boolean
  onDecide: (decision: 'confirm' | 'reject') => void
}

/** Modification faite ou proposée par l'IA ; rien ne change tant qu'une proposition n'est pas confirmée. */
function ActionCard({ action, busy, onDecide }: ActionCardProps) {
  return (
    <div className={`ai-action ai-action--${action.status}`}>
      <strong>{STATUS_LABEL[action.status]}</strong>
      <span>{action.summary}</span>
      {action.error && <span className="ai-action__error">{action.error}</span>}
      {action.status === 'pending' && (
        <div className="ai-action__buttons">
          <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => onDecide('confirm')}>
            Confirmer
          </button>
          <button type="button" className="btn btn--outline btn--sm" disabled={busy} onClick={() => onDecide('reject')}>
            Refuser
          </button>
        </div>
      )}
    </div>
  )
}

/** Assistant IA : répond sur les données du compte et peut les modifier. */
export function AssistantPanel() {
  const { notify } = useToast()
  const revalidator = useRevalidator()
  const [messages, setMessages] = useState<AssistantMessageDto[]>([])
  const [input, setInput] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [pending, setPending] = useState(false)
  const [deciding, setDeciding] = useState<string | null>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    catalogService.assistantHistory().then(
      // Un message envoyé pendant le chargement est conservé à la suite.
      (history) => !cancelled && setMessages((m) => [...history, ...m]),
      () => undefined, // l'assistant reste utilisable sans l'historique
    )
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, pending])

  /** Met à jour l'état d'actions déjà affichées dans un message précédent. */
  const applyActions = (list: AssistantMessageDto[], updated: AssistantActionDto[]) =>
    list.map((m) =>
      m.actions ? { ...m, actions: m.actions.map((a) => updated.find((u) => u.id === a.id) ?? a) } : m,
    )

  const send = async (ev: FormEvent) => {
    ev.preventDefault()
    const content = input.trim()
    if (!content || pending) return
    const attached = file
    setMessages((m) => [
      ...m,
      {
        id: `local-${Date.now()}`,
        role: 'user',
        content,
        createdAt: new Date().toISOString(),
        ...(attached ? { file: { id: '', name: attached.name } } : {}),
      },
    ])
    setInput('')
    setFile(null)
    setPending(true)
    try {
      const uploaded = attached ? await catalogService.uploadFile(attached) : null
      const reply = await catalogService.askAssistant(content, uploaded?.id)
      setMessages((m) => [...applyActions(m, reply.actions ?? []), reply])
      if (reply.actions?.some((a) => a.status === 'executed')) void revalidator.revalidate()
    } catch (err) {
      setMessages((m) => [
        ...m,
        { id: `err-${Date.now()}`, role: 'assistant', content: `⚠ ${errorMessage(err)}`, createdAt: new Date().toISOString() },
      ])
    } finally {
      setPending(false)
    }
  }

  const decide = async (id: string, decision: 'confirm' | 'reject') => {
    setDeciding(id)
    try {
      const updated = await catalogService.resolveAction(id, decision)
      setMessages((m) => applyActions(m, [updated]))
      if (updated.status === 'executed') void revalidator.revalidate()
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setDeciding(null)
    }
  }

  const pickFile = (picked: File | undefined) => {
    if (!picked) return
    if (!IMAGE_TYPES.includes(picked.type)) {
      return notify('Pour le moment, l’assistant n’accepte que les images (PNG, JPEG ou WebP).', 'error')
    }
    if (picked.size > MAX_FILE_BYTES) return notify('Image trop volumineuse (10 Mo maximum).', 'error')
    setFile(picked)
  }

  return (
    <section className="card assistant" aria-labelledby="assistant-title">
      <header className="assistant__header">
        <span className="assistant__avatar" aria-hidden>
          <img src={figmaAssetUrl('Logo')} alt="" />
        </span>
        <h2 id="assistant-title">Assistant</h2>
      </header>

      {(messages.length > 0 || pending) && (
        <ol ref={listRef} className="assistant__messages" aria-live="polite">
          {messages.map((m) => (
            <li key={m.id} className={`bubble bubble--${m.role}`}>
              {m.content}
              {m.file && `\n📎 ${m.file.name}`}
              {m.actions?.map((a) => (
                <ActionCard key={a.id} action={a} busy={deciding !== null || pending} onDecide={(d) => void decide(a.id, d)} />
              ))}
            </li>
          ))}
          {pending && (
            <li className="bubble bubble--assistant bubble--typing" aria-label="L’assistant rédige une réponse">
              <span />
              <span />
              <span />
            </li>
          )}
        </ol>
      )}

      <form className="assistant__composer" onSubmit={(ev) => void send(ev)}>
        <button type="button" className="icon-btn" aria-label="Joindre un fichier" onClick={() => fileRef.current?.click()}>
          <FigmaIcon name="upload_file_icon" size={16} />
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          accept={IMAGE_TYPES.join(',')}
          onChange={(e) => {
            pickFile(e.target.files?.[0])
            e.target.value = '' // permet de choisir à nouveau la même image
          }}
        />
        <div className="assistant__input">
          {file && (
            <span className="assistant__file">
              {file.name}
              <button type="button" aria-label="Retirer la pièce jointe" onClick={() => setFile(null)}>
                ×
              </button>
            </span>
          )}
          <input
            type="text"
            placeholder="Saisissez vos instructions pour l’IA…"
            value={input}
            maxLength={4000}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Message pour l’assistant"
          />
        </div>
        <button type="submit" className="assistant__send" aria-label="Envoyer" disabled={!input.trim() || pending}>
          <FigmaIcon name="send_request_icon" size={18} />
        </button>
      </form>
    </section>
  )
}
