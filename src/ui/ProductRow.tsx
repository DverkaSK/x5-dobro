import type { CSSProperties, ReactNode } from 'react'
import { catalog, imgUrl } from '../data'
import type { Product } from '../data/schema'

export function deptVar(p: Product | undefined): CSSProperties {
  return { ['--dept' as string]: p ? `var(--dept-${p.dept})` : undefined }
}

/** Строка товара: картинка, название, упаковка, цена, цветная полоса отдела. */
export function ProductRow({
  productId,
  sub,
  price,
  muted,
  children,
}: {
  productId: string
  sub?: ReactNode
  price?: ReactNode
  muted?: boolean
  children?: ReactNode
}) {
  const p = catalog.productById.get(productId)
  if (!p) return null
  return (
    <li className={`product-row${muted ? ' muted' : ''}`} style={deptVar(p)}>
      <img src={imgUrl.product(p)} alt="" width={56} height={56} />
      <div>
        <div className="name">{p.name}</div>
        <div className="pack">{sub ?? p.pack}</div>
      </div>
      {price !== undefined ? <div className="price">{price}</div> : <span />}
      {children && <div className="controls">{children}</div>}
    </li>
  )
}
