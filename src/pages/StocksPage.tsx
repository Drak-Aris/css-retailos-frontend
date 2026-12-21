import { useState } from 'react'
import { useLoaderData, useNavigation, useRevalidator, useSearchParams } from 'react-router-dom'
import { FigmaIcon } from '../components/ui/FigmaIcon'
import { EmptyState } from '../components/ui/EmptyState'
import { StockStatusBadge } from '../components/catalog/StockStatusBadge'
import { StockAdjustModal } from '../components/catalog/StockAdjustModal'
import { AssistantPanel } from '../components/catalog/AssistantPanel'
import { STOCKS_PAGE_SIZE, type stocksLoader } from '../routes/loaders'
import type { ProductDto } from '../types/catalog'
import { formatNumber, formatSigned } from '../utils/format'
import './stocks.css'


function RowAction({ product, onAdjust }: { product: ProductDto; onAdjust: () => void }) {
  if (product.status === 'normal') {
    return (
      <div className="row-action">
        <span className="row-action__none">Aucune action requise</span>
        <button type="button" className="link-btn" onClick={onAdjust}>
          Ajuster
        </button>
      </div>
    )
  }
  return (
    <button type="button" className={`btn btn--sm ${product.status === 'low' ? 'btn--outline' : 'btn--primary'}`} onClick={onAdjust}>
      {product.status === 'low' ? 'Prévoir réappro.' : 'Réapprovisionner'}
    </button>
  )
}


export default function StocksPage() {
  // Indicateurs + page d'inventaire chargés ensemble par le loader ; la page courante vit dans l'URL (?page=).
  const { summary, inventory } = useLoaderData<typeof stocksLoader>()
  const [, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const revalidator = useRevalidator()
  const [adjusting, setAdjusting] = useState<ProductDto | null>(null)

  const { page, total } = inventory
  const pageCount = Math.max(1, Math.ceil(total / STOCKS_PAGE_SIZE))
  const from = total === 0 ? 0 : (page - 1) * STOCKS_PAGE_SIZE + 1
  const to = Math.min(page * STOCKS_PAGE_SIZE, total)
  const refreshing =
    (navigation.state === 'loading' && navigation.location?.pathname === '/stocks') || revalidator.state === 'loading'

  const goTo = (p: number) => setSearchParams(p > 1 ? { page: String(p) } : {}, { preventScrollReset: true })

  const onSaved = () => {
    setAdjusting(null)
    void revalidator.revalidate()
  }

  const kpis = [
    { key: 'refs', label: 'Total références', value: formatNumber(summary.totalReferences), icon: 'envoyer_image_icon' as const, tone: 'accent' },
    { key: 'alerts', label: 'Alertes critiques', value: formatNumber(summary.criticalAlerts), icon: null, tone: 'danger' },
    { key: 'moves', label: 'Mouvement (1 mois)', value: formatSigned(summary.monthlyMovement), icon: null, tone: 'trend' },
  ]

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Gestion des stocks</h1>
          <p>Supervisez et gérez l’inventaire.</p>
        </div>
      </header>

      <div className="stock-kpis">
        {kpis.map((k) => (
          <article key={k.key} className={`card stock-kpi stock-kpi--${k.tone}`}>
            <h2 className="stock-kpi__label">
              {k.icon ? <FigmaIcon name={k.icon} size={18} /> : <span aria-hidden>{k.tone === 'danger' ? '⚠' : '↗'}</span>}
              {k.label}
            </h2>
            <p className="stock-kpi__value">{k.value}</p>
          </article>
        ))}
      </div>

      <section className="card inventory" aria-labelledby="inv-title">
        <h2 id="inv-title" className="inventory__title">
          Inventaire actif
        </h2>

        <div className="table-wrap">
          <table className={`table ${refreshing ? 'is-refreshing' : ''}`} aria-busy={refreshing}>
            <thead>
              <tr>
                <th scope="col">Produit</th>
                <th scope="col">SKU</th>
                <th scope="col" className="num">
                  Qté actuelle
                </th>
                <th scope="col" className="num">
                  Seuil alerte
                </th>
                <th scope="col" className="center">
                  Statut
                </th>
                <th scope="col" className="end">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {inventory.items.map((p) => (
                <tr key={p.id} className={p.status === 'critical' || p.status === 'out' ? 'is-critical' : ''}>
                  <td>
                    <div className="product-cell">
                      <span className="product-cell__thumb">
                        <FigmaIcon name="products" size={18} />
                      </span>
                      <span className="product-cell__name">{p.name}</span>
                    </div>
                  </td>
                  <td className="mono">{p.sku}</td>
                  <td className={`num ${p.status === 'critical' || p.status === 'out' ? 'qty-danger' : ''}`}>{p.quantity}</td>
                  <td className="num">{p.alertThreshold}</td>
                  <td className="center">
                    <StockStatusBadge status={p.status} />
                  </td>
                  <td className="end">
                    <RowAction product={p} onAdjust={() => setAdjusting(p)} />
                  </td>
                </tr>
              ))}
              {total === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon="stocks"
                      title="Aucun produit en inventaire"
                      description="Ajoutez des produits depuis l’onglet Produits pour suivre leurs stocks ici."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="inventory__footer">
          <span>
            Affichage de {from}–{to} sur {formatNumber(total)}
          </span>
          <nav className="pager" aria-label="Pagination">
            <button type="button" className="icon-btn" aria-label="Page précédente" disabled={page <= 1 || refreshing} onClick={() => goTo(page - 1)}>
              ‹
            </button>
            <span className="pager__info">
              {page} / {pageCount}
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Page suivante"
              disabled={page >= pageCount || refreshing}
              onClick={() => goTo(page + 1)}
            >
              ›
            </button>
          </nav>
        </footer>
      </section>

      <AssistantPanel />

      {adjusting && <StockAdjustModal product={adjusting} onClose={() => setAdjusting(null)} onSaved={onSaved} />}
    </>
  )
}
