import { strFromU8, unzipSync } from 'fflate'

/** Минимальное чтение xlsx: список листов и строки одного листа как массив значений. */
export interface Workbook {
  sheetNames: string[]
  rows(sheetName: string): (string | number | null)[][]
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
}

function colIndex(ref: string): number {
  const letters = ref.replace(/\d+/g, '')
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

export function readXlsx(data: Uint8Array): Workbook {
  const files = unzipSync(data, {
    filter: (f) =>
      f.name === 'xl/workbook.xml' ||
      f.name === 'xl/_rels/workbook.xml.rels' ||
      f.name === 'xl/sharedStrings.xml' ||
      f.name.startsWith('xl/worksheets/sheet'),
  })
  const text = (name: string) => (files[name] ? strFromU8(files[name]) : '')

  const shared: string[] = []
  for (const si of text('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    const parts = [...(si[1] ?? '').matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1] ?? '')
    shared.push(decodeXml(parts.join('')))
  }

  const rels = new Map<string, string>()
  for (const m of text('xl/_rels/workbook.xml.rels').matchAll(
    /<Relationship [^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g,
  )) {
    rels.set(m[1] ?? '', (m[2] ?? '').replace(/^\/?(xl\/)?/, 'xl/'))
  }
  const sheets = new Map<string, string>()
  for (const m of text('xl/workbook.xml').matchAll(
    /<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g,
  )) {
    const target = rels.get(m[2] ?? '')
    if (target) sheets.set(decodeXml(m[1] ?? ''), target)
  }

  return {
    sheetNames: [...sheets.keys()],
    rows(sheetName) {
      const path = sheets.get(sheetName)
      if (!path) throw new Error(`Лист «${sheetName}» не найден`)
      const xml = text(path)
      const out: (string | number | null)[][] = []
      for (const row of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
        const cells: (string | number | null)[] = []
        for (const c of (row[1] ?? '').matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const attrs = c[1] ?? ''
          const ref = /r="([A-Z]+\d+)"/.exec(attrs)?.[1]
          const type = /t="([^"]+)"/.exec(attrs)?.[1]
          const body = c[2] ?? ''
          const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
          let value: string | number | null = null
          if (type === 's' && v !== undefined) value = shared[Number(v)] ?? null
          else if (type === 'inlineStr')
            value = decodeXml(/<t[^>]*>([\s\S]*?)<\/t>/.exec(body)?.[1] ?? '')
          else if (type === 'str' && v !== undefined) value = decodeXml(v)
          else if (v !== undefined) value = Number(v)
          const idx = ref ? colIndex(ref) : cells.length
          cells[idx] = value
        }
        out.push(Array.from(cells, (x) => x ?? null))
      }
      return out
    },
  }
}
