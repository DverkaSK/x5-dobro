import type { CSSProperties, ReactNode } from 'react'
import { catalog, imgUrl } from '../data'
import type { Product } from '../data/schema'

export function deptVar(p: Product | undefined): CSSProperties {
  return { ['--dept' as string]: p ? `var(--dept-${p.dept})` : undefined }
}

/** Строка товара: картинка, название, упаковка, цена, цветная метка отдела. */
export function ProductRow({
  productId,
  sub,
  note,
  price,
  muted,
  side,
  children,
}: {
  productId: string
  sub?: ReactNode
  /** Мелкая строка под упаковкой: для каких блюд, замена. */
  note?: ReactNode
  price?: ReactNode
  muted?: boolean
  /** Элемент справа вместо цены (например, отметка «Есть дома»). */
  side?: ReactNode
  children?: ReactNode
}) {
  const p = catalog.productById.get(productId)
  if (!p) return null
  return (
    <li className={`product-row${muted ? ' muted' : ''}`} style={deptVar(p)}>
      <span className="thumb">
        <img
          src={imgUrl.product(p)}
          alt=""
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
        />
      </span>
      <div className="info">
        <div className="name">{p.name}</div>
        <div className="pack">{sub ?? p.pack}</div>
        {note && <div className="row-note">{note}</div>}
      </div>
      {side ?? (price !== undefined ? <div className="price">{price}</div> : <span />)}
      {children && <div className="controls">{children}</div>}
    </li>
  )
}
