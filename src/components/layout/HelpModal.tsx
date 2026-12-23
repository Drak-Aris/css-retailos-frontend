import { useNavigate } from 'react-router-dom'
import { Modal } from '../ui/Modal'
import { FigmaIcon } from '../ui/FigmaIcon'
import type { FigmaIconName } from '../ui/figmaAssets'

const FEATURES: { icon: FigmaIconName; title: string; text: string }[] = [
  { icon: 'dashboard', title: 'Dashboard', text: 'La vue d’ensemble : chiffre d’affaires du mois, produits les plus vendus, risques de rupture et activité récente.' },
  { icon: 'products', title: 'Produits', text: 'Votre catalogue : ajoutez, modifiez ou supprimez vos articles, recherchez-les et filtrez-les par catégorie.' },
  { icon: 'stocks', title: 'Stocks', text: 'Les quantités en temps réel. Enregistrez chaque entrée ou sortie ; les produits urgents apparaissent en premier.' },
  { icon: 'robot_icon', title: 'Assistant IA', text: 'Posez vos questions (« quelles ruptures ? ») pour obtenir des conseils de réapprovisionnement. Chaque réponse consomme des tokens.' },
  { icon: 'settings', title: 'Paramètres', text: 'Votre profil et adresse, votre solde de tokens, le réglage de l’IA, le thème et la langue.' },
]

const STEPS = [
  'Ajoutez vos produits avec leur prix, leur quantité et un seuil d’alerte.',
  'Enregistrez vos ventes et réceptions depuis la page Stocks.',
  'Suivez vos chiffres sur le Dashboard et réagissez aux alertes de la cloche.',
]

const FAQ = [
  {
    q: 'Que signifient les statuts de stock ?',
    a: '« En stock » : au-dessus du seuil d’alerte. « Stock faible » : au seuil ou en dessous. « Critique » : la moitié du seuil ou moins. « Rupture » : plus aucune unité.',
  },
  {
    q: 'Qu’est-ce qu’un token ?',
    a: 'L’unité de consommation de l’assistant IA. Votre solde est visible dans Paramètres › Profil utilisateur, où vous pouvez aussi en acheter.',
  },
  {
    q: 'Mes données sont-elles privées ?',
    a: 'Oui. Chaque compte ne voit que sa propre boutique : produits, stocks, ventes et réglages.',
  },
]

/** Fenêtre d'aide ouverte par le bouton FAQ de la barre du haut : présentation simple de la plateforme. */
export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()

  const contactSupport = () => {
    onClose()
    navigate('/settings/profile')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bienvenue sur C.S.S RetailOS"
      description="La plateforme qui vous aide à gérer votre boutique : produits, stocks et ventes, avec un assistant intelligent."
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={contactSupport}>
            Contacter le support
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            J’ai compris
          </button>
        </>
      }
    >
      <section className="help">
        <h3 className="help__title">Ce que vous pouvez faire</h3>
        <ul className="help__features">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <span className="help__icon">
                <FigmaIcon name={f.icon} size={18} />
              </span>
              <div>
                <strong>{f.title}</strong>
                <p>{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="help">
        <h3 className="help__title">Bien démarrer en 3 étapes</h3>
        <ol className="help__steps">
          {STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section className="help">
        <h3 className="help__title">Questions fréquentes</h3>
        {FAQ.map((item) => (
          <details key={item.q} className="help__faq">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>
    </Modal>
  )
}
