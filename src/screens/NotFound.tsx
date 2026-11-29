import { t } from '../data'
import { Screen } from '../ui/Screen'
import { IconHome } from '../ui/Icons'

export function NotFound() {
  return (
    <Screen narrow title={t('notFound.title')} back="">
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">
          <IconHome />
        </span>
        <a className="btn btn-primary" href="#/">
          {t('nav.home')}
        </a>
      </div>
    </Screen>
  )
}
