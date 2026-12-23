import { useEffect, useState } from 'react'
import { useLoaderData, useNavigation, useRevalidator, useSearchParams } from 'react-router-dom'
import { FigmaIcon } from '../components/ui/FigmaIcon'
import { EmptyState } from '../components/ui/EmptyState'
import { AssistantPanel } from '../components/catalog/AssistantPanel'
import { ProductFormModal } from '../components/catalog/ProductFormModal'
import { useToast } from '../context/contexts'
import type { productsLoader } from '../routes/loaders'
import type { ProductDto } from '../types/catalog'
import { formatAmount } from '../utils/format'
import './products.css'

/** Teintes par catégorie : variables CSS déclinées en thème clair et sombre (tokens.css). */
const CATEGORY_TINT: Record<string, string> = {
  Électronique: 'var(--tint-electronique)',
  Accessoires: 'var(--tint-accessoires)',
  Parfum: 'var(--tint-parfum)',
  Maison: 'var(--tint-maison)',
}

function availability(p: ProductDto) {
  if (p.status === 'out') return { cls: 'rupture', label: 'Rupture' }
  if (p.status === 'critical' || p.status === 'low') return { cls: 'lowstock', label: 'Stock faible' }
  return { cls: 'instock', label: 'En stock' }
}

function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(id)
  }, [value, delay])
  return debounced
}

function exportCsv(products: ProductDto[]) {
  const header = ['SKU', 'Nom', 'Catégorie', 'Prix (FCFA)', 'Quantité', 'Seuil alerte', 'Statut']
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const rows = products.map((p) => [p.sku, p.name, p.category, p.price, p.quantity, p.alertThreshold, availability(p).label])
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(esc).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `produits-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function ProductCard({ product, onEdit, index }: { product: ProductDto; onEdit: () => void; index: number }) {
  const av = availability(product)
  const out = product.status === 'out'
  return (
    <article className={`product-card ${out ? 'is-out' : ''}`} style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}>
      <div className="product-card__visual" style={{ background: CATEGORY_TINT[product.category] ?? 'var(--color-surface-low)' }}>
        {product.imageUrl ? (
          <img src={product.imageUrl} alt="" loading="lazy" className="product-card__photo" />
        ) : (
          <FigmaIcon name="products" size={56} className="product-card__icon" />
        )}
        <span className={`status status--${av.cls} product-card__badge`}>{av.label}</span>
      </div>
      <div className="product-card__body">
        <p className="product-card__category">{product.category}</p>
        <h2 className="product-card__name">{product.name}</h2>
        <div className="product-card__footer">
          <p className="product-card__price">
            {formatAmount(product.price)} <small>FCFA</small>
          </p>
          <button type="button" className="icon-btn product-card__edit" onClick={onEdit} aria-label={`Modifier ${product.name}`}>
            <FigmaIcon name="edit_icon" size={16} />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function ProductsPage() {
  const { notify } = useToast()
  // Produits + catégories chargés par le loader ; recherche et filtre vivent dans l'URL (?q=&category=).
  const { products, categories, search: urlSearch, category } = useLoaderData<typeof productsLoader>()
  const [, setSearchParams] = useSearchParams()
  const navigation = useNavigation()
  const revalidator = useRevalidator()
  const [search, setSearch] = useState(urlSearch)
  const [editing, setEditing] = useState<ProductDto | null | undefined>(undefined)
  const debouncedSearch = useDebounced(search)

  const applyFilters = (q: string, cat: string) => {
    const next = new URLSearchParams()
    if (q.trim()) next.set('q', q.trim())
    if (cat) next.set('category', cat)
    setSearchParams(next, { replace: true, preventScrollReset: true })
  }

  // Recherche « à la frappe » (debounce) → nouveau chargement via le loader.
  useEffect(() => {
    if (debouncedSearch.trim() !== urlSearch) applyFilters(debouncedSearch, category)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  // Rechargement en cours sur cette page : on garde la liste affichée, légèrement atténuée.
  const refreshing =
    (navigation.state === 'loading' && navigation.location?.pathname === '/products') || revalidator.state === 'loading'

  const onSaved = () => {
    setEditing(undefined)
    void revalidator.revalidate()
  }

  const onExport = () => {
    if (!products.length) return notify('Aucun produit à exporter.', 'info')
    exportCsv(products)
    notify(`${products.length} produit(s) exporté(s).`)
  }

  const hasFilters = !!(urlSearch || category)

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Produits</h1>
          <p>Gérez votre catalogue, vos prix et la disponibilité en temps réel.</p>
        </div>
        <div className="page-header__actions">
          <button type="button" className="btn btn--outline" onClick={onExport}>
            <FigmaIcon name="upload_file_icon" size={16} style={{ transform: 'rotate(180deg)' }} /> Exporter
          </button>
          <button type="button" className="btn btn--primary" onClick={() => setEditing(null)}>
            + Ajouter un produit
          </button>
        </div>
      </header>

      <section className="card filters" aria-label="Filtres">
        <label className="search">
          <span className="sr-only">Rechercher un produit</span>
          <span className="search__icon" aria-hidden />
          <input
            type="search"
            placeholder="Rechercher par nom, SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="filters__chips" role="group" aria-label="Catégories">
          <span className="filters__label">Catégories :</span>
          <button type="button" className="chip" aria-pressed={!category} onClick={() => applyFilters(search, '')}>
            Toutes
          </button>
          {categories.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => applyFilters(search, c)}>
              {c}
            </button>
          ))}
        </div>
      </section>

      {products.length === 0 ? (
        hasFilters ? (
          <EmptyState
            className="card"
            icon="products"
            title={urlSearch ? `Aucun résultat pour « ${urlSearch} »` : 'Aucun produit dans cette catégorie'}
            description="Vérifiez l’orthographe, essayez le nom ou le SKU, ou élargissez les filtres."
            action={
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => {
                  setSearch('')
                  applyFilters('', '')
                }}
              >
                Réinitialiser les filtres
              </button>
            }
          />
        ) : (
          <EmptyState
            className="card"
            icon="products"
            title="Votre catalogue est vide"
            description="Ajoutez votre premier produit pour suivre ses prix, son stock et ses ventes."
            action={
              <button type="button" className="btn btn--primary btn--sm" onClick={() => setEditing(null)}>
                + Ajouter un produit
              </button>
            }
          />
        )
      ) : (
        <div className={`product-grid ${refreshing ? 'is-refreshing' : ''}`} aria-busy={refreshing}>
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} onEdit={() => setEditing(p)} />
          ))}
        </div>
      )}

      <AssistantPanel />

      {editing !== undefined && (
        <ProductFormModal product={editing} categories={categories} onClose={() => setEditing(undefined)} onSaved={onSaved} />
      )}
    </>
  )
}
