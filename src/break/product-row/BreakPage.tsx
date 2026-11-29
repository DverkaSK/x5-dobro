/**
 * Временная страница break для ProductRow: каждый сценарий в трёх контейнерах.
 * Адрес (только в разработке): #/break/product-row. Удаляется одной папкой.
 */
import type { ReactNode } from 'react'
import { ProductRow } from '../../ui/ProductRow'
import { Stepper } from '../../ui/Controls'
import { IconCheck, IconPlus, IconTrash } from '../../ui/Icons'

const noop = () => {}

/** Заметка из реальных данных: соль входит в 22 блюда. */
const SALT_NOTE =
  'Для блюд: Гречка с маслом, Гречка с тушёнкой, Яичница с помидорами, Картофельное пюре, Салат из помидоров и огурцов, Оладьи, Куриный бульон с яйцом, Куриный суп с лапшой, Макароны со сливками и беконом, Котлеты, Рыбные палочки, Запечённые куриные ножки, Макароны с тушёнкой, Гуляш из говядины, Рыба, запечённая с помидорами и сыром, Рыбная запеканка с сыром, Салат с курицей, Салат из запечённых овощей, Пицца с ветчиной и грибами, Тыквенный крем-суп, Плов в мультиварке, Пирог с курицей и брокколи'

const controls = (name: string) => (
  <>
    <Stepper
      value={1}
      min={1}
      label={`Упаковок: ${name}`}
      labelLess={`Меньше: ${name}`}
      labelMore={`Больше: ${name}`}
      onChange={noop}
    />
    <button type="button" className="btn btn-quiet btn-remove" aria-label={`Убрать: ${name}`}>
      <IconTrash />
      <span aria-hidden="true">Убрать</span>
    </button>
  </>
)

/** Сквозная поломка: проявляется в каждом сценарии в колонке «сжат соседним блоком». */
const SQUEEZED_NOTE =
  'ИСПРАВЛЕНО: была сжата почти до нуля (по букве в строке). Теперь список держит ширину min(18.5rem, 100%).'

const SCENARIOS: { label: string; rows: ReactNode; note?: string }[] = [
  {
    label: 'Обычный товар в списке (цена, заметка, «− 1 +» и корзина)',
    rows: (
      <ProductRow
        productId="grechka"
        sub="1 × пачка 900 г"
        note="Для блюд: Гречка с тушёнкой"
        price="66 ₽"
      >
        {controls('Гречка')}
      </ProductRow>
    ),
  },
  {
    label: 'Самое короткое название',
    rows: <ProductRow productId="ris" sub="1 × пачка 900 г" price="89 ₽" />,
  },
  {
    label: 'Самое длинное название из данных',
    note: 'ИСПРАВЛЕНО (320 px): слово рвалось посередине. Теперь в узком контейнере картинка и отступы меньше.',
    rows: (
      <ProductRow productId="balzamik" sub="1 × бутылка 250 мл" price="249 ₽">
        {controls('Бальзамический уксус')}
      </ProductRow>
    ),
  },
  {
    label: 'Самая длинная упаковка из данных',
    rows: <ProductRow productId="tykva" sub="1 × половинка, около 1,5 кг" price="119 ₽" />,
  },
  {
    label: 'Самая длинная заметка из данных: соль в 22 блюдах',
    rows: (
      <ProductRow productId="sol" sub="1 × пачка 1 кг" note={SALT_NOTE} price="19 ₽">
        {controls('Соль')}
      </ProductRow>
    ),
  },
  {
    label: 'Большая цена',
    rows: <ProductRow productId="govyadina" sub="25 × лоток 500 г" price="12 345 ₽" />,
  },
  {
    label: 'Цены в колонке: 9 ₽, 89 ₽, 1 234 ₽',
    rows: (
      <>
        <ProductRow productId="sol" sub="1 × пачка 1 кг" price="9 ₽" />
        <ProductRow productId="ris" sub="1 × пачка 900 г" price="89 ₽" />
        <ProductRow productId="govyadina" sub="3 × лоток 500 г" price="1 234 ₽" />
      </>
    ),
  },
  {
    label: 'Приглушённая: уже есть дома (справа — отметка «Есть дома»)',
    rows: (
      <ProductRow
        productId="balzamik"
        muted
        sub="1 × бутылка 250 мл"
        side={
          <label className="have-toggle on">
            <input type="checkbox" defaultChecked />
            <span>Есть дома</span>
          </label>
        }
      />
    ),
  },
  {
    label: 'В магазине: текущий товар («Сейчас») и взятый (галочка)',
    rows: (
      <>
        <ProductRow
          productId="luk"
          sub="1 × сетка 1 кг"
          side={<span className="pill">Сейчас</span>}
        />
        <ProductRow
          productId="pomidory"
          muted
          sub="1 × лоток 500 г"
          side={
            <span className="mark mark-taken" role="img" aria-label="Взял">
              <IconCheck />
            </span>
          }
        />
      </>
    ),
  },
  {
    label: 'Подсказка «Что можно добавить» (справа — кнопка)',
    note: 'ИСПРАВЛЕНО (320 px): кнопка сжимала название. Теперь в узком контейнере она под названием.',
    rows: (
      <ProductRow
        productId="balzamik"
        sub="бутылка 250 мл, 249 ₽"
        side={
          <button
            type="button"
            className="btn btn-secondary btn-add"
            aria-label="Добавить: Бальзамический уксус"
          >
            <IconPlus />
            <span aria-hidden="true">Добавить</span>
          </button>
        }
      />
    ),
  },
]

function Frame({ width, children }: { width: number; children: ReactNode }) {
  return (
    <ul className="product-list" style={{ width, margin: 0 }}>
      {children}
    </ul>
  )
}

export function BreakPage() {
  return (
    <div style={{ padding: 16, display: 'grid', gap: 32 }}>
      {SCENARIOS.map((s) => (
        <section key={s.label} style={{ display: 'grid', gap: 8 }}>
          <p style={{ margin: 0, font: '600 13px/1.3 system-ui, sans-serif' }}>{s.label}</p>
          {s.note && (
            <p style={{ margin: 0, font: '600 12px system-ui, sans-serif', color: '#1b6b2f' }}>
              {s.note}
            </p>
          )}
          <p style={{ margin: 0, font: '12px system-ui, sans-serif' }}>Контейнер 320 px</p>
          <Frame width={320}>{s.rows}</Frame>
          <p style={{ margin: 0, font: '12px system-ui, sans-serif' }}>
            Сжат соседним блоком: строка 480 px, рядом блок 300 px
          </p>
          <p style={{ margin: 0, font: '600 12px system-ui, sans-serif', color: '#1b6b2f' }}>
            {SQUEEZED_NOTE}
          </p>
          <div style={{ display: 'flex', width: 480, gap: 8 }}>
            <ul className="product-list" style={{ margin: 0 }}>
              {s.rows}
            </ul>
            <div style={{ flex: '0 0 300px', background: 'rgb(0 0 0 / 0.06)' }} />
          </div>
          <p style={{ margin: 0, font: '12px system-ui, sans-serif' }}>Широкий контейнер 1100 px</p>
          <Frame width={1100}>{s.rows}</Frame>
        </section>
      ))}
    </div>
  )
}
