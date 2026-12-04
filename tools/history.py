"""Build the historical roster catalogue from archived HLTV event overview pages."""
import concurrent.futures
import json
import pathlib
import re
import subprocess
import sys
import urllib.parse
from bs4 import BeautifulSoup

APP = pathlib.Path(__file__).resolve().parents[1] / 'app'
PAGES = {
    7258: 'pgl-cs2-major-copenhagen-2024-opening-stage',
    7148: 'pgl-cs2-major-copenhagen-2024',
    7861: 'perfect-world-shanghai-major-2024-opening-stage',
    7524: 'perfect-world-shanghai-major-2024',
    8436: 'blasttv-austin-major-2025-stage-1',
    8504: 'starladder-budapest-major-2025-stage-1',
    9028: 'iem-cologne-major-2026-stage-1',
}
CATALOGUE = [
    ('cologne', 'IEM Cologne Major', 2026, '科隆', '6 月 2 日 – 6 月 21 日', 9028, [3], 5),
    ('budapest', 'StarLadder Budapest Major', 2025, '布达佩斯', '11 月 24 日 – 12 月 14 日', 8504, [], 5),
    ('austin', 'BLAST.tv Austin Major', 2025, '奥斯汀', '6 月 3 日 – 6 月 22 日', 8436, [], 3),
    ('shanghai', 'Perfect World Shanghai Major', 2024, '上海', '11 月 30 日 – 12 月 15 日', 7861, [], 3),
    ('copenhagen', 'PGL Major Copenhagen', 2024, '哥本哈根', '3 月 17 日 – 3 月 31 日', 7258, [], 3),
]
# The 2024 pages predate HLTV's numerical seed export.
# GamerLegion inherited the sixth Copenhagen Opening Stage seed from 9 Pandas.
# This order reproduces the published Swiss fixtures in both Copenhagen stages.
SEEDS_2024 = {
    7258: [['Cloud9', 'Eternal Fire', 'ENCE', 'Apeks', 'HEROIC', 'GamerLegion', 'SAW', 'FURIA',
            'ECSTATIC', 'The MongolZ', 'Imperial', 'paiN', 'Lynn Vision', 'AMKAL', 'KOI', 'Legacy'],
           ['FaZe', 'Spirit', 'Vitality', 'MOUZ', 'Complexity', 'Virtus.pro', 'Natus Vincere', 'G2']],
    7861: [['FURIA','Virtus.pro','Liquid','Complexity','BIG','fnatic','The MongolZ','paiN',
            'GamerLegion','MIBR','Cloud9','FlyQuest','Passion UA','Wildcard','Rare Atom','Imperial'],
           ['G2','Natus Vincere','Vitality','Spirit','MOUZ','FaZe','HEROIC','3DMAX']],
}
TAGS = {
    'Cloud9':'C9','Virtus.pro':'VP','GamerLegion':'GL','Complexity':'COL','Passion UA':'PUA',
    'Natus Vincere':'NAVI','Metizport':'MET','RED Canids':'RED','Rare Atom':'RA','The Huns':'HUN',
    'THUNDER dOWNUNDER':'TDU','Gaimin Gladiators':'GG','paiN':'PAIN','ECSTATIC':'ECS','FlyQuest':'FQ',
    'fnatic':'FNC','The MongolZ':'MGL',
}

def fetch(url, output=None):
    cmd = ['curl', '-fLsS', '--max-time', '12', url]
    if output:
        cmd += ['-o', str(output)]
    return subprocess.check_output(cmd)

def slug(name):
    return re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')

def stage_details(group):
    teams = {t['teamId']['teamId']['teamId']: t for t in group['teams']}
    order = sorted(group['initialSeedings']['orderedSeedings'], key=lambda t:t['seedingOrdinal'])
    seeded = [teams[t['teamId']['teamId']['teamId']]['teamName'] for t in order]
    published = {frozenset(teams[m[k]['teamId']['teamId']]['teamName'] for k in ('team1','team2'))
                 for m in group['matches']['ZeroZero']}
    assert published == {frozenset((seeded[i], seeded[i+8])) for i in range(8)}
    urls = {t['teamName']: t['teamLogo'].get('nightLogoURL') for t in teams.values()}
    return seeded, urls

def main(cache=None):
    raw = {n: (cache / f'event{n}').read_bytes()
           for n,p in PAGES.items()}
    pages = {n: BeautifulSoup(html, 'html.parser') for n,html in raw.items()}
    base = json.loads((APP/'event.js').read_text()[15:].strip()[:-1])
    main_teams = {t['name']:key for key,t in base['teams'].items()}
    logos = json.loads((APP/'logos.js').read_text()[15:].strip()[:-1])
    entries, additional_logos = [], {}
    for event_id, title, year, city, dates, page_num, all_bo3, final_bo in CATALOGUE:
        source = f'https://www.hltv.org/events/{page_num}/{PAGES[page_num]}'
        page = pages[page_num]
        urls = {}
        if page_num in SEEDS_2024:
            seeds = SEEDS_2024[page_num]
            for n in (page_num, {7258:7148, 7861:7524}[page_num]):
                for img in pages[n].select('.swiss-visual-column .swiss-visual-team-logo'):
                    if not img.get('title') or not img.get('src'):
                        continue
                    if img['title'] not in urls or 'night-only' in img.get('class', []):
                        urls[img['title']] = img['src']
        else:
            swiss = json.loads(page.select_one('[data-multi-stage-simulator-json]')['data-multi-stage-simulator-json'])['swissStages']
            seeds = []
            for i, stage in enumerate(swiss):
                ranked, stage_urls = stage_details(stage['group'])
                seeds.append(ranked[:8] if i else ranked)
                urls.update(stage_urls)
        team_map = {}
        for name in sum(seeds, []):
            asset = main_teams.get(name, slug(name))
            team_map[name] = asset
            if asset not in logos and urls.get(name):
                additional_logos[asset] = urls[name]
        entries.append(dict(id=event_id, title=title, year=year, city=city, dates=dates, source=source,
            allBo3=all_bo3, finalBo=final_bo, thirdPlace=False,
            seeds=[[team_map[name] for name in stage] for stage in seeds],
            teams={key: dict(name=name, tag=TAGS.get(name, key[:4].upper())) for name,key in team_map.items()}))

    def get_logo(item):
        asset, url = item
        suffix = pathlib.Path(urllib.parse.urlparse(url).path).suffix[1:]
        if suffix not in ('svg','png','webp'):
            return
        try:
            fetch(url, APP / 'logos' / f'{asset}.{suffix}')
            return asset, suffix
        except subprocess.CalledProcessError:
            print(f'Using initials for {asset}')
            return None
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        logos.update(filter(None,pool.map(get_logo,additional_logos.items())))
    (APP/'history.js').write_text('window.HISTORY = '+json.dumps(entries, ensure_ascii=False, indent=2)+';\n')
    (APP/'logos.js').write_text('window.LOGOS = '+json.dumps(logos, indent=2)+';\n')

if __name__ == '__main__':
    if len(sys.argv)!=2:
        raise SystemExit('Usage: tools/history.py DIRECTORY_OF_LOCAL_ARCHIVE_PAGES')
    main(pathlib.Path(sys.argv[1]))
