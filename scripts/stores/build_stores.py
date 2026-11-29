"""
Собирает public/data/stores.json — все «Пятёрочки» и «Перекрёстки» из OpenStreetMap
с отметкой «сертификат временно не принимают» по списку X5 (data/x5-exceptions.json).

Вход: каталог с ответами Overpass (scripts/stores/fetch_osm.py) и список исключений.
У магазина без адреса берём адрес ближайшего здания в радиусе 35 м.

Запуск: python scripts/stores/build_stores.py путь/к/cells [путь/к/places]
Если в адресе магазина нет города, подставляем ближайший город (до 25 км) или посёлок (до 6 км).
Данные OSM — © участники OpenStreetMap, лицензия ODbL; файл stores.json — производная база ODbL.
"""
import glob, json, math, os, re, sys
from datetime import date

BRANDS = {'Пятёрочка': 0, 'Пятерочка': 0, 'Перекрёсток': 1, 'Перекресток': 1}
STREET_TYPES = {
    'ул', 'улица', 'пр', 'пр-т', 'пр-кт', 'просп', 'проспект', 'пер', 'переулок', 'ш', 'шоссе', 'б-р',
    'бул', 'бульвар', 'пл', 'площадь', 'наб', 'набережная', 'мкр', 'мкр-н', 'микрорайон', 'проезд',
    'пр-д', 'туп', 'тупик', 'тракт', 'кв-л', 'квартал', 'линия', 'аллея', 'им', 'имени', 'мкрн', 'тер',
}
SHORT = [('улица', 'ул.'), ('проспект', 'пр-т'), ('переулок', 'пер.'), ('шоссе', 'ш.'), ('бульвар', 'б-р'),
         ('площадь', 'пл.'), ('набережная', 'наб.'), ('микрорайон', 'мкр.')]


def low(s):
    return (s or '').lower().replace('ё', 'е')


def norm_street(s):
    s = re.sub(r'[.,()«»"]', ' ', low(s))
    out = []
    for w in s.split():
        if w in STREET_TYPES:
            continue
        m = re.match(r'^(\d+)-?(й|я|е|ого|ая|ой|ый|ий)?$', w)
        out.append(m.group(1) if m else w)
    return ' '.join(sorted(out))


def norm_house(h):
    h = low(h)
    h = re.sub(r'^(д|дом|зд|здание|вл|влд)\.?\s*', '', h)
    h = re.sub(r'(корпус|корп\.?|к\.)\s*', 'к', h)
    h = re.sub(r'(строение|стр\.?)\s*', 'с', h)
    h = re.sub(r'(литера?|лит\.?)\s*\S+', '', h)
    return re.sub(r'[\s,.]', '', h)


def norm_city(c):
    c = low(c)
    c = re.sub(r'^(г|город|пгт|п|пос|поселок|посёлок|с|село|д|деревня|рп|ст-ца|станица|гп|х|хутор|кп|дп)\.?\s+', '', c)
    return re.sub(r'[^\w -]', '', c).strip()


def short_street(s):
    for a, b in SHORT:
        s = re.sub(rf'\b{a}\b', b, s, flags=re.I)
    return s


def dist_m(a, b):
    dy = (a[0] - b[0]) * 111_320
    dx = (a[1] - b[1]) * 111_320 * math.cos(math.radians(a[0]))
    return math.hypot(dx, dy)


def center(e):
    if 'lat' in e:
        return e['lat'], e['lon']
    c = e.get('center')
    return (c['lat'], c['lon']) if c else None


def place_radius(kind, population):
    """Примерный радиус населённого пункта: 250 м × √(жителей / 1000)."""
    try:
        pop = int(str(population).replace(' ', '').split(';')[0])
    except (TypeError, ValueError):
        pop = 0
    if pop > 0:
        return max(800.0, min(30_000.0, 250.0 * math.sqrt(pop / 1000)))
    return {'city': 10_000.0, 'town': 4_000.0}.get(kind, 1_500.0)


def load_places(places_dir):
    grid = {}
    if not places_dir:
        return grid
    for f in glob.glob(os.path.join(places_dir, '*.json')):
        for e in json.load(open(f, encoding='utf-8')):
            tags = e.get('tags', {})
            name = tags.get('name')
            if not name or 'lat' not in e:
                continue
            r = place_radius(tags.get('place'), tags.get('population'))
            grid.setdefault((int(e['lat'] * 5), int(e['lon'] * 5)), []).append(((e['lat'], e['lon']), name, r))
    return grid


def nearest_place(grid, pos):
    """Населённый пункт, внутри радиуса которого магазин стоит глубже всего.
    Радиус зависит от числа жителей, поэтому Москва не проигрывает бывшим деревням внутри неё."""
    best, score = '', 1.0
    near, near_d = '', 8_000.0
    k = (int(pos[0] * 5), int(pos[1] * 5))
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            for p in grid.get((k[0] + dy, k[1] + dx), []):
                d = dist_m(pos, p[0])
                if d / p[2] <= score:
                    best, score = p[1], d / p[2]
                if d < near_d:
                    near, near_d = p[1], d
    # Не попал ни в один радиус — ближайший пункт не дальше 8 км.
    return best or near


def main(cells_dir, places_dir=None):
    places = load_places(places_dir)
    stores, buildings = [], []
    for f in glob.glob(os.path.join(cells_dir, '*.json')):
        for e in json.load(open(f, encoding='utf-8')):
            tags = e.get('tags', {})
            pos = center(e)
            if not pos:
                continue
            brand = tags.get('brand') or (tags.get('name') if tags.get('shop') else None)
            if 'shop' in tags and brand in BRANDS:
                stores.append((pos, BRANDS[brand], tags))
            elif tags.get('addr:housenumber') and tags.get('addr:street'):
                buildings.append((pos, tags))

    # Сетка для поиска ближайшего здания.
    grid = {}
    for b in buildings:
        grid.setdefault((round(b[0][0], 3), round(b[0][1], 3)), []).append(b)

    def nearest_building(pos):
        best, bd = None, 35.0
        k = (round(pos[0], 3), round(pos[1], 3))
        for dy in (-0.001, 0, 0.001):
            for dx in (-0.001, 0, 0.001):
                for b in grid.get((round(k[0] + dy, 3), round(k[1] + dx, 3)), []):
                    d = dist_m(pos, b[0])
                    if d < bd:
                        best, bd = b, d
        return best

    exc = json.load(open('data/x5-exceptions.json', encoding='utf-8'))
    index = {}
    for x in exc['stores']:
        street = x['street'] or x['locality']
        key = (norm_street(street), norm_house(x['house']))
        index.setdefault(key, []).append(norm_city(x['locality']))

    out, seen, matched = [], set(), set()
    for pos, chain, tags in stores:
        street, house, city = tags.get('addr:street', ''), tags.get('addr:housenumber', ''), tags.get('addr:city', '')
        if not (street and house):
            b = nearest_building(pos)
            if b:
                street, house = b[1]['addr:street'], b[1]['addr:housenumber']
                city = city or b[1].get('addr:city', '')
        if not street and tags.get('addr:place') and house:
            street = tags['addr:place']
        osm_city = city
        if not city:
            city = nearest_place(places, pos)
        dedupe = (chain, round(pos[0], 3), round(pos[1], 3), norm_house(house))
        if dedupe in seen:
            continue
        seen.add(dedupe)
        blocked = 0
        if street and house:
            cities = index.get((norm_street(street), norm_house(house)))
            if cities is not None:
                nc = norm_city(osm_city)
                # Город совпал или в OSM он не указан — считаем, что это тот самый магазин.
                if not nc or nc in cities or any(c and (c in nc or nc in c) for c in cities):
                    blocked = 1
                    matched.add((norm_street(street), norm_house(house)))
        out.append([round(pos[0], 5), round(pos[1], 5), chain, short_street(street), house, city, blocked])

    # Второй проход: у магазина в OSM часто адрес соседнего дома. Ищем здание с адресом
    # из списка X5 и отмечаем магазин «Пятёрочка» не дальше 60 м от него.
    bkey = {}
    for pos, tags in buildings:
        bkey.setdefault((norm_street(tags['addr:street']), norm_house(tags['addr:housenumber'])), []).append((pos, tags))
    sgrid = {}
    for i, r in enumerate(out):
        sgrid.setdefault((round(r[0], 3), round(r[1], 3)), []).append(i)
    for key, cities in index.items():
        if key in matched:
            continue
        for pos, tags in bkey.get(key, []):
            bc = norm_city(tags.get('addr:city', ''))
            if bc and not any(c and (c in bc or bc in c) for c in cities):
                continue
            best, bd = None, 60.0
            k = (round(pos[0], 3), round(pos[1], 3))
            for dy in (-0.001, 0, 0.001):
                for dx in (-0.001, 0, 0.001):
                    for i in sgrid.get((round(k[0] + dy, 3), round(k[1] + dx, 3)), []):
                        d = dist_m(pos, (out[i][0], out[i][1]))
                        if out[i][2] == 0 and d < bd:
                            best, bd = i, d
            if best is not None:
                out[best][6] = 1
                matched.add(key)
                break

    out.sort(key=lambda r: (r[0], r[1]))
    os.makedirs('public/data', exist_ok=True)
    # Адреса из списка X5, которых нет на карте: приложение предупредит при поиске по ним.
    unmatched = sorted({x['raw'] for x in exc['stores']
                        if (norm_street(x['street'] or x['locality']), norm_house(x['house'])) not in matched})
    data = {'checked': exc.get('checked', date.today().isoformat()), 'stores': out, 'blockedElsewhere': unmatched}
    with open('public/data/stores.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    with_addr = sum(1 for r in out if r[3] and r[4])
    print(f'магазинов: {len(out)}, с адресом: {with_addr}, отмечено «не принимают»: {sum(r[6] for r in out)}')
    print(f'адресов X5 найдено на карте: {len(matched)} из {len(index)}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
