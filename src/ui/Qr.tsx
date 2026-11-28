import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** QR-код в SVG: генерируется в браузере, без сети, хорошо печатается. */
export function Qr({ value, label }: { value: string; label: string }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toString(value, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    })
      .then((s) => alive && setSvg(s))
      .catch(() => alive && setSvg(''))
    return () => {
      alive = false
    }
  }, [value])
  if (!svg) return null
  return (
    <figure style={{ margin: '1rem 0', maxWidth: '16rem' }}>
      <div
        role="img"
        aria-label={label}
        data-testid="qr"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <figcaption className="note">{label}</figcaption>
    </figure>
  )
}
