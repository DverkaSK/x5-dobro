import { t } from '../data'
import { href } from '../router'
import { Screen } from '../ui/Screen'

export function About() {
  const paragraphs = ['about.what', 'about.who', 'about.recipes', 'about.prices', 'about.privacy']
  return (
    <Screen title={t('about.title')} back="" speech={paragraphs.map((k) => t(k)).join(' ')}>
      {paragraphs.map((k) => (
        <p key={k}>{t(k)}</p>
      ))}
      <p>
        <a className="btn" href={href('fund')}>
          {t('home.fund')}
        </a>
      </p>
      <p className="note">{t('about.unofficial')}</p>
      <p className="note">{t('about.licenses')}</p>
    </Screen>
  )
}
