import { useMemo, useState } from 'react'
import {
  Button,
  Dialog,
  Heading,
  Input,
  Label,
  Modal,
  ModalOverlay,
  SearchField,
} from 'react-aria-components'
import { catalog, imgUrl, t } from '../data'
import { formatRub } from '../domain/budget'
import { packPrice } from '../domain/plan'
import { useDispatch, useStore } from '../state'
import { usePlan } from '../usePlan'
import { IconCheck, IconPlus, IconSearch, IconX } from './Icons'
import { defaultDeptOrder } from './DeptOrder'
import { deptVar } from './ProductRow'

/** Поиск без различия регистра и «ё/е». */
const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').trim()

/**
 * «Добавить продукт»: окно с поиском и плитками по отделам (с картинками).
 * Одно нажатие — продукт в списке. На телефоне окно выезжает снизу, на компьютере — по центру.
 */
export function AddProducts() {
  const { state } = useStore()
  const dispatch = useDispatch()
  const { lines } = usePlan()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  // Сколько упаковок добавили в этом окне; что было в списке до открытия — помечаем «Уже в списке».
  const [added, setAdded] = useState<Record<string, number>>({})
  const [before, setBefore] = useState<Set<string>>(new Set())
  const [announce, setAnnounce] = useState('')
  const simple = state.settings.simpleMoney
  const region = state.plan.region
  const order = state.settings.deptOrder ?? defaultDeptOrder()

  const groups = useMemo(() => {
    const q = norm(query)
    const found = catalog.products.filter((p) => !q || norm(p.name).includes(q))
    return order
      .map((dept) => ({ dept, items: found.filter((p) => p.dept === dept) }))
      .filter((g) => g.items.length > 0)
  }, [query, order])

  const add = (id: string, name: string) => {
    dispatch({ type: 'addExtra', product: id })
    setAdded((a) => ({ ...a, [id]: (a[id] ?? 0) + 1 }))
    setAnnounce(t('addProducts.added', { name }))
  }
  const close = () => {
    setOpen(false)
    setQuery('')
    setAdded({})
    setAnnounce('')
  }

  return (
    <section className="card add-card" aria-labelledby="add-products">
      <h2 id="add-products">{t('addProducts.title')}</h2>
      <p className="hint">{t('addProducts.hint')}</p>
      <Button
        className="btn btn-secondary btn-big add-open"
        onPress={() => {
          setBefore(new Set(lines.map((l) => l.product)))
          setOpen(true)
        }}
      >
        <IconPlus />
        {t('addProducts.open')}
      </Button>

      <ModalOverlay
        isOpen={open}
        isDismissable
        onOpenChange={(o) => !o && close()}
        className="sheet-overlay"
      >
        <Modal className="sheet">
          <Dialog className="sheet-dialog" aria-labelledby="add-sheet-title">
            <header className="sheet-head">
              <Heading slot="title" id="add-sheet-title" level={2}>
                {t('addProducts.title')}
              </Heading>
              <Button
                slot="close"
                className="btn btn-ghost btn-icon"
                aria-label={t('addProducts.close')}
              >
                <IconX />
              </Button>
            </header>
            <SearchField
              className="sheet-search"
              value={query}
              onChange={setQuery}
              aria-label={t('addProducts.search')}
            >
              <Label className="visually-hidden">{t('addProducts.search')}</Label>
              <span className="sheet-search-icon" aria-hidden="true">
                <IconSearch />
              </span>
              <Input
                placeholder={t('addProducts.searchExample')}
                name="product-search"
                autoComplete="off"
                spellCheck={false}
              />
              <Button
                className="btn btn-ghost btn-icon sheet-search-clear"
                aria-label={t('addProducts.clear')}
              >
                <IconX />
              </Button>
            </SearchField>

            <div className="sheet-body">
              {groups.length === 0 && <p className="callout">{t('addProducts.empty')}</p>}
              {groups.map((g) => (
                <section
                  key={g.dept}
                  className="add-group"
                  style={{ ['--dept' as string]: `var(--dept-${g.dept})` }}
                  aria-labelledby={`add-${g.dept}`}
                >
                  <h3 id={`add-${g.dept}`} className="add-group-head">
                    <span className="add-group-dot" aria-hidden="true" />
                    {catalog.deptById.get(g.dept)?.name}
                  </h3>
                  <ul className="add-grid">
                    {g.items.map((p) => {
                      const now = added[p.id] ?? 0
                      const was = before.has(p.id) && now === 0
                      const price = simple ? null : formatRub(packPrice(catalog, region, p.id))
                      const body = (
                        <>
                          <span className="add-img" aria-hidden="true">
                            <img
                              src={imgUrl.product(p)}
                              alt=""
                              width={64}
                              height={64}
                              loading="lazy"
                              decoding="async"
                            />
                          </span>
                          <span className="add-name">{p.name}</span>
                          <span className="add-pack">
                            {p.pack}
                            {price && `, ${price}`}
                          </span>
                          {(was || now > 0) && (
                            <span className="add-flag">
                              <IconCheck />
                              {now > 0 ? (
                                <>
                                  <span className="visually-hidden">
                                    {t('addProducts.addedFlag')}{' '}
                                  </span>
                                  +{now}
                                </>
                              ) : (
                                t('addProducts.inList')
                              )}
                            </span>
                          )}
                        </>
                      )
                      return (
                        <li key={p.id} style={deptVar(p)}>
                          {was ? (
                            <div className="add-tile is-in">{body}</div>
                          ) : (
                            <Button
                              className={`add-tile${now > 0 ? ' is-added' : ''}`}
                              onPress={() => add(p.id, p.name)}
                            >
                              {body}
                            </Button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>

            <footer className="sheet-foot">
              <p className="visually-hidden" role="status">
                {announce}
              </p>
              <Button slot="close" className="btn btn-primary btn-big">
                <IconCheck />
                {t('addProducts.done')}
                {Object.keys(added).length > 0 && (
                  <span className="count-pill">
                    <span className="visually-hidden">{t('addProducts.addedCount')} </span>+
                    {Object.keys(added).length}
                  </span>
                )}
              </Button>
            </footer>
          </Dialog>
        </Modal>
      </ModalOverlay>
    </section>
  )
}
