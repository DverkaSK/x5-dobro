"""
Скачивает из OpenStreetMap все «Пятёрочки» и «Перекрёстки» России квадратами 4°×8°
и адреса зданий рядом с ними (у многих магазинов в OSM нет своего адреса).

Запуск: python scripts/stores/fetch_osm.py каталог [reverse|places|places-reverse|from:N]
Режим places скачивает города и посёлки — по ним магазину без города в адресе подставляется ближайший.
Второй процесс с аргументом reverse идёт с конца — так вдвое быстрее. Готовые квадраты
пропускаются, поэтому скрипт можно перезапускать.
Данные © участники OpenStreetMap, лицензия ODbL.
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request

ENDPOINTS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter']
UA = {'User-Agent': 'yasnaya-pokupka-build/1.0'}


def query(s, w, n, e):
    b = f'({s},{w},{n},{e})'
    return (
        f'[out:json][timeout:240];('
        f'nwr["shop"]["brand"="Пятёрочка"]{b};nwr["shop"]["brand"="Перекрёсток"]{b};'
        f'nwr["shop"]["name"="Пятёрочка"][!"brand"]{b};nwr["shop"]["name"="Перекрёсток"][!"brand"]{b};'
        ')->.s;.s out center tags;nwr(around.s:30)["addr:housenumber"]["addr:street"];out center tags;'
    )


def places_query(s, w, n, e):
    return f'[out:json][timeout:180];node["place"~"^(city|town|village)$"]({s},{w},{n},{e});out;'


def fetch_box(box, places, reverse, depth=0):
    """Скачивает квадрат; если сервер не успевает — делит его на четыре части."""
    s, w, n, e = box
    tries = 2 if depth < 3 else 6
    for k in range(tries):
        ep = ENDPOINTS[(k + int(reverse)) % 2]
        try:
            q = places_query(s, w, n, e) if places else query(s, w, n, e)
            data = urllib.parse.urlencode({'data': q}).encode()
            raw = urllib.request.urlopen(urllib.request.Request(ep, data=data, headers=UA), timeout=200).read()
            js = json.loads(raw)
            if 'runtime error' in js.get('remark', ''):
                raise RuntimeError(js['remark'][:80])
            return js['elements']
        except urllib.error.HTTPError as ex:
            if ex.code == 400:
                print('bad query', box, flush=True)
                return []
            print('retry', box, k, ex, flush=True)
            time.sleep(15 + 15 * k)
        except Exception as ex:  # noqa: BLE001 — сеть, таймауты сервера
            print('retry', box, k, str(ex)[:90], flush=True)
            time.sleep(15 + 15 * k)
    if depth >= 3:
        raise RuntimeError(f'не удалось скачать {box}')
    ms, mw = (s + n) / 2, (w + e) / 2
    print('split', box, flush=True)
    out = []
    for sub in [(s, w, ms, mw), (s, mw, ms, e), (ms, w, n, mw), (ms, mw, n, e)]:
        out += fetch_box(sub, places, reverse, depth + 1)
        time.sleep(2)
    return out


def main(out_dir, reverse=False, places=False, start=0):
    os.makedirs(out_dir, exist_ok=True)
    cells = [(lat, lon, lat + 4, min(lon + 8, 180)) for lat in range(41, 72, 4) for lon in range(19, 180, 8)]
    order = list(enumerate(cells))
    if reverse:
        order.reverse()
    order = order[start:] + order[:start]
    for i, box in order:
        fn = os.path.join(out_dir, f'{"places_" if places else ""}{box[0]}_{box[1]}.json')
        if os.path.exists(fn):
            continue
        try:
            elements = fetch_box(box, places, reverse)
        except RuntimeError as ex:
            print(ex, flush=True)
            continue
        if not os.path.exists(fn):
            with open(fn, 'w', encoding='utf-8') as f:
                json.dump(elements, f, ensure_ascii=False)
        print(i, len(cells), box[0], box[1], len(elements), flush=True)
        time.sleep(2)
    print('DONE')


if __name__ == '__main__':
    mode = sys.argv[2] if len(sys.argv) > 2 else ''
    start = int(mode[5:]) if mode.startswith('from:') else 0
    main(sys.argv[1], reverse=mode in ('reverse', 'places-reverse'), places=mode.startswith('places'), start=start)
