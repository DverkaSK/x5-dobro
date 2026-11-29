import { catalog, photoCredits, productCredits, t } from '../data'
import { href } from '../router'
import { Screen } from '../ui/Screen'

export function About() {
  const paragraphs = ['about.what', 'about.who', 'about.recipes', 'about.prices', 'about.privacy']
  return (
    <Screen narrow title={t('about.title')} back="">
      <div className="prose prose-block">
        {paragraphs.map((k) => (
          <p key={k}>{t(k)}</p>
        ))}
      </div>
      <p>
        <a className="btn btn-secondary btn-big" href={href('fund')}>
          {t('home.fund')}
        </a>
      </p>
      <p className="note">{t('about.unofficial')}</p>
      <p className="note">{t('about.licenses')}</p>
      <p className="note">{t('about.photosIcons')}</p>
      <p className="note">{t('about.maps')}</p>
      <h2>{t('about.photos')}</h2>
      <ul className="credits-list">
        {catalog.dishes
          .filter((d) => photoCredits[d.id])
          .map((d) => {
            const c = photoCredits[d.id]!
            return (
              <li key={d.id}>
                {d.name}:{' '}
                <a href={c.source} target="_blank" rel="noopener">
                  {c.author}
                </a>
                , {c.license}
              </li>
            )
          })}
      </ul>
      <h2>{t('about.productPhotos')}</h2>
      <ul className="credits-list">
        {catalog.products
          .filter((p) => productCredits[p.id])
          .map((p) => {
            const c = productCredits[p.id]!
            return (
              <li key={p.id}>
                {p.name}:{' '}
                <a href={c.source} target="_blank" rel="noopener">
                  {c.author || c.title}
                </a>
                , {c.license}
              </li>
            )
          })}
      </ul>
    </Screen>
  )
}
