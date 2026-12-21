import { Link } from 'react-router-dom'
import type { FigmaIconName } from '../components/ui/FigmaIcon'
import { EmptyState } from '../components/ui/EmptyState'

/** Écran d'attente pour les sections livrées dans un lot ultérieur. */
export default function ComingSoonPage({ title, icon }: { title: string; icon: FigmaIconName }) {
  return (
    <>
      <header className="page-header">
        <h1>{title}</h1>
      </header>
      <EmptyState
        className="card"
        icon={icon}
        title="Bientôt disponible"
        description="Cette section est en cours de construction. Vous pourrez bientôt échanger avec vos clients depuis cet espace."
        action={
          <Link to="/dashboard" className="btn btn--outline btn--sm">
            Retour au dashboard
          </Link>
        }
      />
    </>
  )
}
