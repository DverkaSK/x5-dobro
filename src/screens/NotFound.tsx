import { t } from '../data'
import { Screen } from '../ui/Screen'

export function NotFound() {
  return (
    <Screen title={t('notFound.title')} back="">
      <a className="btn btn-primary" href="#/">
        {t('nav.home')}
      </a>
    </Screen>
  )
}
