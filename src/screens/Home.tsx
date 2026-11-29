import { useState } from 'react'
import { catalog, imgUrl, t } from '../data'
import { load, save } from '../storage'
import { href } from '../router'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { moneyHeadline } from '../ui/Money'
import { RouteLine, type Station, type StationState } from '../ui/Route'
import { IconBook, IconInfo, IconPeople, IconPin, IconPlay } from '../ui/Icons'
import { usePlan } from '../usePlan'

const HERO_DISHES = [
  'grechka-s-tushenkoy',
  'oladi',
  'kurinyy-sup-s-lapshoy',
  'sharlotka-s-yablokami',
]

export function Home() {
  const { state } = useStore()
  const { plan, walk, settings } = state
  const { lines, ready, total, trips } = usePlan()
  const heroDishes = HERO_DISHES.map((id) => catalog.dishById.get(id)).filter(
    (d) => d !== undefined,
  )
  const popular = catalog.dishes.filter((d) => d.difficulty === 'easy').slice(0, 8)

  const tripIndex = Math.min(walk.trip, Math.max(0, trips.length - 1))
  const items = trips[tripIndex] ?? []
  const marked = items.filter((l) => walk.marks[l.product]).length
  const walkDone = items.length > 0 && marked === items.length

  const steps = [plan.dishes.length > 0, ready && lines.length > 0, walkDone, false]
  const nowIndex = steps.findIndex((done) => !done)
  const stateOf = (i: number): StationState =>
    i < nowIndex ? 'done' : i === nowIndex ? 'now' : 'later'

  const stations: Station[] = [
    {
      id: 'dishes',
      title: t('route.dishes'),
      status:
        plan.dishes.length > 0
          ? t('route.dishes.count', { n: plan.dishes.length })
          : t('route.dishes.empty'),
      href: href('catalog'),
      state: stateOf(0),
      more: (
        <>
          <span className="station-photos" aria-hidden="true">
            {heroDishes.map((d) => (
              <span key={d.id}>
                <img
                  src={imgUrl.dish(d)}
                  alt=""
                  width={120}
                  height={120}
                  loading="lazy"
                  decoding="async"
                />
              </span>
            ))}
          </span>
          <a className="btn btn-primary btn-big" href={href('catalog')}>
            {t('route.dishes.go')}
          </a>
        </>
      ),
    },
    {
      id: 'list',
      title: t('route.list'),
      status:
        lines.length === 0
          ? t('route.list.empty')
          : ready
            ? moneyHeadline(total, plan.budget ?? 0, settings.simpleMoney)
            : t('route.list.setup', { n: lines.length }),
      href: href('plan'),
      state: stateOf(1),
      more: (
        <a className="btn btn-primary btn-big" href={href('plan')}>
          {t('route.list.go')}
        </a>
      ),
    },
    {
      id: 'shop',
      title: t('route.shop'),
      status:
        marked > 0
          ? t('route.shop.progress', { n: marked, total: items.length })
          : state.store
            ? `${catalog.chains.chains.find((c) => c.id === state.store?.chain)?.name}, ${state.store.address}`
            : t('route.shop.pick'),
      href: href('shop'),
      state: stateOf(2),
      more: (
        <a className="btn btn-primary btn-big" href={href('shop')}>
          {t('route.shop.go')}
        </a>
      ),
    },
    {
      id: 'checkout',
      title: t('route.checkout'),
      status: t('route.checkout.hint'),
      href: href('checkout'),
      state: stateOf(3),
      more: (
        <a className="btn btn-primary btn-big" href={href('checkout')}>
          {t('route.checkout.go')}
        </a>
      ),
    },
  ]

  // Первый визит: в двух фразах, что это и для кого. Закрыли — больше не показываем.
  const [welcome, setWelcome] = useState(
    () => !load('welcomeSeen', false) && plan.dishes.length === 0,
  )
  const closeWelcome = () => {
    save('welcomeSeen', true)
    setWelcome(false)
  }

  return (
    <Screen title={t('app.title')} hideTitle>
      {welcome && (
        <section className="welcome" aria-labelledby="welcome">
          <h2 id="welcome">{t('welcome.title')}</h2>
          <p>{t('welcome.text')}</p>
          <div className="welcome-actions">
            <button type="button" className="btn btn-primary" onClick={closeWelcome}>
              {t('welcome.start')}
            </button>
            <a className="btn btn-secondary" href={href('curator')} onClick={closeWelcome}>
              <IconPeople />
              {t('home.curator')}
            </a>
          </div>
          <a className="welcome-tour" href={href('demo', 'tour')} onClick={closeWelcome}>
            <IconPlay />
            {t('welcome.tour')}
          </a>
        </section>
      )}
      <div className="home-grid">
        <div className="home-main">
          <p className="greeting">
            <span>{t('home.hello')}</span>
            <strong>{t('home.question')}</strong>
          </p>
          <RouteLine stations={stations} label={t('route.label')} />
        </div>

        <div className="home-side">
          <section aria-labelledby="popular">
            <div className="section-head">
              <h2 id="popular">{t('home.popular')}</h2>
              <a className="more-link" href={href('catalog')}>
                {t('home.all')}
              </a>
            </div>
            <ul className="shelf-row">
              {popular.map((d) => (
                <li key={d.id}>
                  <a className="shelf-card" href={href('dish', d.id)}>
                    <span className="dish-plate">
                      <img src={imgUrl.dish(d)} alt="" width={200} height={200} loading="lazy" />
                    </span>
                    <span>{d.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <ul className="quick-tiles">
            <li>
              <a className="quick-tile tile-stores" href={href('stores')}>
                <span className="qt-icon" aria-hidden="true">
                  <IconPin />
                </span>
                <strong>{t('stores.where')}</strong>
                <small>{t('home.stores.hint')}</small>
              </a>
            </li>
            <li>
              <a className="quick-tile tile-curator" href={href('curator')}>
                <span className="qt-icon" aria-hidden="true">
                  <IconPeople />
                </span>
                <strong>{t('home.curator')}</strong>
                <small>{t('home.curator.hint')}</small>
              </a>
            </li>
            <li>
              <a className="quick-tile tile-diary" href={href('diary')}>
                <span className="qt-icon" aria-hidden="true">
                  <IconBook />
                </span>
                <strong>{t('home.diary')}</strong>
                <small>{t('home.diary.hint')}</small>
              </a>
            </li>
            <li>
              <a className="quick-tile tile-about" href={href('about')}>
                <span className="qt-icon" aria-hidden="true">
                  <IconInfo />
                </span>
                <strong>{t('home.about')}</strong>
                <small>{t('home.about.hint')}</small>
              </a>
            </li>
          </ul>

          <p className="home-links">
            <a href={href('fund')}>{t('home.fund')}</a>
          </p>
          <p className="footer-note">{t('app.unofficial')}</p>
        </div>
      </div>
    </Screen>
  )
}
