import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FigmaIcon } from '../ui/FigmaIcon'
import { figmaAssetUrl } from '../ui/figmaAssets'
import { catalogService } from '../../services/catalog.service'
import type { AssistantMessageDto } from '../../types/catalog'
import { errorMessage } from '../../utils/format'

/** Assistant IA de la page Stocks (réponses mockées à partir des données d'inventaire). */
export function AssistantPanel() {
  const [messages, setMessages] = useState<AssistantMessageDto[]>([])
  const [input, setInput] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [pending, setPending] = useState(false)
  const listRef = useRef<HTMLOListElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, pending])

  const send = async (ev: FormEvent) => {
    ev.preventDefault()
    const content = input.trim()
    if (!content || pending) return
    const userMsg: AssistantMessageDto = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: file ? `${content}\n📎 ${file.name}` : content,
      createdAt: new Date().toISOString(),
    }
    setMessages((m) => [...m, userMsg])
    setInput('')
    setFile(null)
    setPending(true)
    try {
      const reply = await catalogService.askAssistant(content)
      setMessages((m) => [...m, reply])
    } catch (err) {
      setMessages((m) => [
        ...m,
        { id: `err-${Date.now()}`, role: 'assistant', content: `⚠ ${errorMessage(err)}`, createdAt: new Date().toISOString() },
      ])
    } finally {
      setPending(false)
    }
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

      <form className="assistant__composer" onSubmit={send}>
        <button type="button" className="icon-btn" aria-label="Joindre un fichier" onClick={() => fileRef.current?.click()}>
          <FigmaIcon name="upload_file_icon" size={16} />
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          accept=".csv,.xlsx,.pdf,image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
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
