"""手动更新旅行地图矢量，构建博客时不执行。Python 3 + shapely 2.1.2。
python scripts/build-atlas.py /tmp/suhe-atlas
使用 geoBoundaries 的 OpenStreetMap 边界（ODbL）和 Natural Earth 公有领域自然地理数据。
"""
import json
import math
from pathlib import Path
import subprocess
import sys

import shapely as geo
from shapely.geometry import shape
from shapely.ops import polylabel

root = Path(__file__).resolve().parents[1]
cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True, parents=True)
places = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {places} from './docs/.vuepress/data/places.js'; console.log(JSON.stringify(places))"
], cwd=root))
snapshot = '6e6af25d69f5ea7fd0eed7cbd8034388bf8841466a4087a611a385496875b1f9'
osm = f'https://www.geoboundaries.org/data/products/gbOSM/snapshots/{snapshot}/CHN'
earth = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_'
west, south, east, north = 74, 0, 138, 50
extent = geo.box(west, south, east, north)


def features(name, url=None):
    path = cache / f'{name}.geojson'
    if not path.exists():
        subprocess.run(['curl', '-fLsS', '--retry', '2', url or earth + name + '.geojson',
                        '-o', str(path) + '.part'], check=True)
        Path(str(path) + '.part').replace(path)
    return json.loads(path.read_text())['features']


def mercator(lat):
    return math.degrees(math.asinh(math.tan(math.radians(lat))))


def project(lon, lat):
    return round((lon - west) * 1000), round((mercator(north) - mercator(lat)) * 1000)


def path(geometry):
    # 按千分之一度量化，使用相对坐标缩小 SVG 路径，保留多面和内环。
    if geometry.is_empty:
        return ''
    if geometry.geom_type == 'Polygon':
        return ''.join(path(r) for r in [geometry.exterior, *geometry.interiors])
    if geometry.geom_type in ('LinearRing', 'LineString'):
        points = [project(*p[:2]) for p in geometry.coords]
        x, y = points[0]
        commands = []
        closed = geometry.is_ring
        for a, b in points[1:-1 if closed else None]:
            if a != x or b != y:
                commands.append(f'{a-x} {b-y}')
                x, y = a, b
        if len(commands) < (2 if closed else 1):
            return ''
        return 'M%d %dl' % points[0] + ' '.join(commands) + ('Z' if closed else '')
    return ''.join(path(g) for g in getattr(geometry, 'geoms', []))


# 同名用全称匹配，避免成都与名称相近的其他关系混淆。直辖市取省级面。
wanted = {p['fullName']: p for p in places}
outlines, areas, sources = [], {}, {}
for level in (4, 5):
    for f in features(f'boundaries{level}', f'{osm}/OSM{level}/osm-chn-osm{level}-boundary.geojson'):
        if not f['geometry']:
            continue
        props = f['properties']
        title = props['shapeName'].split()[0]
        if level == 4:
            outline = shape(f['geometry']).boundary.intersection(extent)
            if not outline.is_empty:
                outlines.append(outline)
        if title not in wanted:
            continue
        p = wanted[title]
        polygon = shape(f['geometry'])
        if not polygon.covers(geo.Point(p['lon'], p['lat'])):
            raise ValueError(f'代表点在区域外 {title}')
        if not extent.covers(polygon):
            raise ValueError(f'请先更新地图范围和地形底图 {title}')
        areas[p['name']] = polygon
        sources[p['name']] = props['id']

missing = set(p['name'] for p in places) - areas.keys()
if missing or not geo.coverage_is_valid(list(areas.values())):
    raise ValueError(f'缺少或重叠的行政区 {missing}')

# 只取相邻省市之间的共同边界，海岸由自然地理图层给出。
lines = []
for i, a in enumerate(outlines):
    for b in outlines[:i]:
        if a.intersects(b):
            edge = a.intersection(b)
            if edge.length > 0:
                lines.append(geo.line_merge(edge).simplify(.018))

districts = {}
for name, area in zip(areas, geo.coverage_simplify(list(areas.values()), .008)):
    # 标注放在最大面的内侧，避免落在空洞或相邻城市。
    main = max(geo.get_parts(area), key=lambda p: p.area)
    pole = polylabel(main, tolerance=.008)
    x1, y1, x2, y2 = area.bounds
    districts[name] = dict(osm=sources[name], d=path(area), anchor=project(pole.x, pole.y),
                           bounds=[*project(x1, y2), *project(x2, y1)])

def physical(name, min_size, tolerance):
    paths = []
    for f in features(name):
        geom = shape(f['geometry'])
        if not geom.intersects(extent):
            continue
        piece = geom.intersection(extent)
        for g in geo.get_parts(piece):
            if (g.area if g.area else g.length) >= min_size:
                paths.append(path(g.simplify(tolerance)))
    return ''.join(paths)


# 周围的城市仅作方向参照。不把其他地名混入足迹列表。
context = []
for f in features('populated_places'):
    p = f['properties']
    lon, lat = f['geometry']['coordinates']
    name = p['NAME_ZH']
    if not name or name in areas or p['ADM0_A3'] != 'CHN' or p['SCALERANK'] > 6:
        continue
    if not extent.covers(geo.Point(lon, lat)) or any(g.covers(geo.Point(lon, lat)) for g in areas.values()):
        continue
    context.append([name, *project(lon, lat), p['SCALERANK']])

data = dict(
    attribution='© OpenStreetMap contributors. Extracted from Layercake by OpenStreetMap US, via geoBoundaries gbOSM. Simplified and projected.',
    license='https://opendatacommons.org/licenses/odbl/1-0/', source=osm,
    physical='Natural Earth 1:10m v5.1.2 (public domain)',
    projection=f'Web Mercator, top left {west}°E {north}°N, 1000 units per degree of longitude',
    size=project(east, south), districts=districts, borders=''.join(map(path, lines)),
    land=physical('land', .005, .009), lakes=physical('lakes', .012, .009),
    rivers=physical('rivers_lake_centerlines', .7, .016), labels=sorted(context, key=lambda p: p[3])
)
output = root / 'docs/.vuepress/public/maps/regions.json'
output.parent.mkdir(exist_ok=True, parents=True)
output.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False) + '\n')
print('已导出', len(districts), '个区域', output.stat().st_size, 'bytes')
