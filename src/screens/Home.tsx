import { t } from '../data'
import { href } from '../router'
import { Screen } from '../ui/Screen'
import { IconBook, IconCart, IconList, IconPeople, IconPot } from '../ui/Icons'
import { usePlan } from '../usePlan'

export function Home() {
  const { lines } = usePlan()
  return (
    <Screen title={t('app.title')} speech={t('home.speak')}>
      <p>{t('app.tagline')}</p>
      <nav className="home-tiles" aria-label={t('app.title')}>
        <a className={`home-tile${lines.length ? '' : ' main'}`} href={href('catalog')}>
          <IconPot />
          <span>
            {t('home.cook')}
            <small>{t('home.cook.hint')}</small>
          </span>
        </a>
        <a className="home-tile" href={href('plan')}>
          <IconList />
          <span>
            {t('home.list')}
            <small>
              {lines.length ? t('home.list.count', { count: lines.length }) : t('home.list.empty')}
            </small>
          </span>
        </a>
        {lines.length > 0 && (
          <a className="home-tile main" href={href('shop')}>
            <IconCart />
            <span>
              {t('home.shop')}
              <small>{t('home.shop.hint')}</small>
            </span>
          </a>
        )}
        <a className="home-tile" href={href('curator')}>
          <IconPeople />
          <span>
            {t('home.curator')}
            <small>{t('home.curator.hint')}</small>
          </span>
        </a>
        <a className="home-tile" href={href('diary')}>
          <IconBook />
          <span>
            {t('home.diary')}
            <small>{t('home.diary.hint')}</small>
          </span>
        </a>
      </nav>
      <p className="btn-row">
        <a className="btn btn-quiet" href={href('about')}>
          {t('home.about')}
        </a>
        <a className="btn btn-quiet" href={href('fund')}>
          {t('home.fund')}
        </a>
      </p>
      <p className="footer-note">{t('app.unofficial')}</p>
    </Screen>
  )
}
