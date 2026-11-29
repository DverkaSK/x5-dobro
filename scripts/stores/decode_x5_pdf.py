"""
Список «Пятёрочек», где временно не принимают сертификаты, X5 публикует в PDF:
https://5d.5ka.ru/discovery-core/documents/ts5/certificate_restrictions.pdf

Кириллица в нём набрана шрифтом без таблицы символов, поэтому обычное извлечение текста
даёт мусор. Скрипт восстанавливает буквы по таблице cmap встроенного шрифта и пишет
data/x5-exceptions.json. Нужны pypdf и fonttools (BSD/MIT).

Запуск: python scripts/stores/decode_x5_pdf.py путь/к/certificate_restrictions.pdf
"""
import io, json, re, sys
from datetime import date
from pypdf import PdfReader
from fontTools.ttLib import TTFont

def font_map(font):
    try:
        desc = font['/DescendantFonts'][0].get_object()['/FontDescriptor']
        tt = TTFont(io.BytesIO(desc['/FontFile2'].get_object().get_data()))
    except Exception:
        return {}
    rev = {}
    for cp, name in (tt.getBestCmap() or {}).items():
        rev.setdefault(tt.getGlyphID(name), chr(cp))
    return rev

def page_lines(page, cache):
    fonts = page['/Resources']['/Font']
    data = page.get_contents().get_data().decode('latin-1')
    cur, pos, items = None, (0.0, 0.0), []
    for tok in re.finditer(r'/(F\d+) [\d.]+ Tf|1 0 0 1 ([\d.]+) ([\d.]+) Tm|\[(.*?)\] ?TJ', data, re.S):
        if tok.group(1):
            cur = fonts['/' + tok.group(1)].get_object(); continue
        if tok.group(2):
            pos = (float(tok.group(2)), float(tok.group(3))); continue
        m = {}
        if cur is not None and cur.get('/Subtype') == '/Type0':
            key = id(cur)
            if key not in cache: cache[key] = font_map(cur)
            m = cache[key]
        s = ''
        for h in re.finditer(r'<([0-9A-Fa-f]+)>|[(]([^)]*)[)]', tok.group(4)):
            if h.group(1) is not None:
                hx = h.group(1)
                s += ''.join(m.get(int(hx[i:i + 4], 16), '') for i in range(0, len(hx), 4))
            else:
                s += h.group(2)
        items.append((pos[1], pos[0], s))
    rows = {}
    for y, x, s in items:
        rows.setdefault(round(y), []).append((x, s))
    return [''.join(s for _, s in sorted(rows[y])).strip() for y in sorted(rows, reverse=True)]

LOCALITY = re.compile(r'^(г|пгт|п|с|рп|д|ст-ца|ст|х|аул|кп|дп|мкр|тер|снт|нп|сп|гп|пос|рп\.)\.?\s', re.I)

HOUSE = re.compile(r'^(?:(?:зд|д|дом|вл|влд)\.?\s*)?(\d+[^,]*)$', re.I)
CORPUS = re.compile(r'^(к|корп|стр|лит|литер)\.?\s*\S', re.I)

def parse(raw):
    parts = [p.strip() for p in raw.split(',') if p.strip()]
    region, rest = parts[0], parts[1:]
    locality = ''
    # Населённый пункт ищем только в начале адреса: «п. 6/1» в конце — это помещение.
    for i, p in enumerate(rest[:2]):
        if LOCALITY.match(p) and not re.match(r'^п\.?\s*\d', p):
            locality = p
            rest = rest[i + 1:]
            break
    if not locality and re.match(r'^г\. (Москва|Санкт-Петербург|Севастополь)', region):
        locality = region
    # Дом — первая часть, которая начинается с номера; всё до неё — улица.
    hi = next((i for i, p in enumerate(rest) if HOUSE.match(p) and not re.search(r'[а-яё]{3,}', p, re.I)), None)
    if hi is None:
        street, house = ', '.join(rest[:-1]), (rest[-1] if rest else '')
    else:
        street = ', '.join(rest[:hi])
        house = HOUSE.match(rest[hi]).group(1)
        if hi + 1 < len(rest) and CORPUS.match(rest[hi + 1]):
            house += ' ' + rest[hi + 1]
    return {'region': region, 'locality': locality, 'street': street, 'house': house.strip(), 'raw': raw}

def main(pdf):
    reader = PdfReader(pdf)
    cache, entries = {}, []
    for page in reader.pages:
        for line in page_lines(page, cache):
            if not line or re.fullmatch(r'\d+', line) or 'применение сертификатов' in line or line.startswith('Магазины'):
                continue
            line = line.lstrip('•? ').strip()
            # Новый адрес — строка с регионом и городом (две и больше запятых); иначе перенос.
            if line.count(',') >= 2 or not entries:
                entries.append(line)
            elif entries:
                entries[-1] += ' ' + line  # перенос длинного адреса
    out = {'source': 'https://5d.5ka.ru/discovery-core/documents/ts5/certificate_restrictions.pdf',
           'checked': date.today().isoformat(), 'stores': [parse(e) for e in entries]}
    with open('data/x5-exceptions.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('адресов:', len(entries))

if __name__ == '__main__':
    main(sys.argv[1])
