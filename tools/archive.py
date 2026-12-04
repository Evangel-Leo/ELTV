"""Compile historic Major fixtures and source credits from saved event overviews."""
import argparse
import json
import re
from pathlib import Path

from bs4 import BeautifulSoup

APP = Path(__file__).resolve().parents[1] / 'app'
EVENTS = [
    ('cologne', 'IEM Cologne Major', 2026, '科隆', 'Cologne', [9028,9029,8301]),
    ('budapest', 'StarLadder Budapest Major', 2025, '布达佩斯', 'Budapest', [8504,8505,8042]),
    ('austin', 'BLAST.tv Austin Major', 2025, '奥斯汀', 'Austin', [8436,8437,7902]),
    ('shanghai', 'Perfect World Shanghai Major', 2024, '上海', 'Shanghai', [7861,7524]),
    ('copenhagen', 'PGL Major Copenhagen', 2024, '哥本哈根', 'Copenhagen', [7258,7148]),
    ('paris', 'BLAST.tv Paris Major', 2023, '巴黎', 'Paris', [6794,6793]),
    ('rio', 'IEM Rio Major', 2022, '里约热内卢', 'Rio de Janeiro', [6588,6586]),
    ('antwerp', 'PGL Major Antwerp', 2022, '安特卫普', 'Antwerp', [6384,6372]),
    ('stockholm', 'PGL Major Stockholm', 2021, '斯德哥尔摩', 'Stockholm', [6207,4866]),
    ('berlin', 'StarLadder Berlin Major', 2019, '柏林', 'Berlin', [4450,4443]),
    ('katowice19', 'IEM Katowice Major', 2019, '卡托维兹', 'Katowice', [3884,3883]),
    ('london', 'FACEIT London Major', 2018, '伦敦', 'London', [3885,3564]),
    ('boston', 'ELEAGUE Boston Major', 2018, '波士顿', 'Boston', [3248,3247]),
    ('krakow', 'PGL Major Kraków', 2017, '克拉科夫', 'Kraków', [2720]),
    ('atlanta', 'ELEAGUE Atlanta Major', 2017, '亚特兰大', 'Atlanta', [2471]),
    ('cologne16', 'ESL One Cologne', 2016, '科隆', 'Cologne', [2062]),
    ('columbus', 'MLG Columbus Major', 2016, '哥伦布', 'Columbus', [2027]),
    ('cluj', 'DreamHack Cluj-Napoca', 2015, '克卢日-纳波卡', 'Cluj-Napoca', [1617]),
    ('cologne15', 'ESL One Cologne', 2015, '科隆', 'Cologne', [1666]),
    ('katowice15', 'ESL One Katowice', 2015, '卡托维兹', 'Katowice', [1611]),
    ('winter14', 'DreamHack Winter', 2014, '延雪平', 'Jönköping', [1553]),
    ('cologne14', 'ESL One Cologne', 2014, '科隆', 'Cologne', [1444]),
    ('katowice14', 'EMS One Katowice', 2014, '卡托维兹', 'Katowice', [1333]),
    ('winter13', 'DreamHack Winter', 2013, '延雪平', 'Jönköping', [1270]),
]
ALIASES = {'Ninjas in Pyjamas':'NIP','Team Liquid':'LIQ','Team Spirit':'TS','The MongolZ':'MGL',
           'Virtus.pro':'virtus-pro','Natus Vincere':'NAVI','GamerLegion':'gamerlegion','Cloud9':'cloud9'}

def load_js(name):
    return json.loads((APP / name).read_text().split('=', 1)[1].strip().rstrip(';'))

def local_key(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')

def match_id(url):
    return url.split('/')[2]

def group_matches(group, register):
    rows = {}
    for link in group.select('a.bottom-row'):
        teams = link.select('.group-team')
        if len(teams) != 2:
            continue
        tags = [register(t.select_one('span').text.strip(), t.select_one('img')) for t in teams]
        values = [t.text.strip() for t in link.select('.score-left,.score-right')]
        if len(values) != 2 or not all(v.isdigit() for v in values):
            continue
        bo = re.fullmatch(r'bo(\d+)',link.select_one('.group-right').text.strip(),re.I)
        date = link.select_one('[data-unix]')
        rows.setdefault(match_id(link['href']), ([*tags,*map(int,values),int(bo[1]) if bo else 1],
            int(date['data-unix']) if date else 0))
    return rows

def swiss(group, register):
    scores = group_matches(group, register)
    rounds = []
    for column in group.select('.swiss-visual-column')[:5]:
        fixtures = []
        for match in column.select('.swiss-visual-matchup'):
            data = json.loads(match.get('data-match-details-popup-json') or '{}').get('ref',{})
            game_id = str((data.get('matchId') or {}).get('matchId'))
            if game_id in scores:
                fixtures.append(scores[game_id][0])
                continue
            tags = [register(t.img['title'],t.img) for t in match.select('.swiss-visual-team') if t.img and t.img.get('title')]
            if len(tags) == 2:
                winner = match.select_one('.swiss-visual-match-winner img')
                if winner: raise ValueError((game_id,tags))
                fixtures.append([*tags])
        rounds.append(fixtures)
    assert [len(r) for r in rounds] == [8,8,8,6,3]
    return rounds

def playoff(page, register):
    bracket = json.loads(page.select_one('[data-slotted-bracket-json]')['data-slotted-bracket-json'])
    rounds = []
    for rnd in bracket['rounds']:
        done = []
        for key, slot in sorted(rnd.items()):
            if not re.fullmatch(r'slot\d+',key):
                continue
            m = slot['matchup']
            a,b = [register(m[t]['name'],m[t].get('logo',{}).get('nightLogoURL')) for t in ('team1','team2')]
            score = m['score']
            bo = (m.get('match') or {}).get('numberOfMaps') or (2*max(score['team1Score'],score['team2Score'])-1)
            done.append([a,b,score['team1Score'],score['team2Score'],bo])
        if done:
            rounds.append(done)
    assert [len(r) for r in rounds[:3]]==[4,2,1]
    return rounds

def main(folder):
    history = {e['id']:e for e in load_js('history.js')}
    base = load_js('event.js')
    global_logos = {v['name']:k for k,v in base['teams'].items()}
    for e in history.values():
        global_logos.update({v['name']:k for k,v in e['teams'].items()})
    urls = dict(line.split('\t') for line in (folder/'urls.tsv').read_text().splitlines())
    catalogue = []
    images = {}
    team_images = {}
    for event_id,title,year,city,city_en,ids in EVENTS:
        pages = [BeautifulSoup((folder/f'{i}.html').read_bytes(), 'html.parser') for i in ids]
        main_page = pages[-1]
        source = 'https://www.hltv.org'+urls[str(ids[-1])]
        teams = {}
        def register(name, image=None):
            k = global_logos.get(name, ALIASES.get(name, local_key(name)))
            teams.setdefault(k, {'name':name,'tag':k.replace('-','')[:4].upper()})
            link = image.get('src') if hasattr(image,'get') else image
            if isinstance(link,str) and link.startswith('https://img-cdn.hltv.org/teamlogo/'):
                team_images.setdefault(k,link)
            return k

        ranks = {}
        for placement in main_page.select('.placements .placement'):
            team = placement.select_one('.team')
            rank = placement.find_all('div',recursive=False)[1].text.strip()
            if team and rank in ['1st','2nd','3rd','3-4th']:
                ranks.setdefault(rank,[]).append(register(team.get_text(' ',strip=True),placement.select_one('.team-logo img')))
        brackets = playoff(main_page,register)
        assert ranks['1st'][0] in brackets[2][0][:2]

        if year < 2017:
            groups = []
            for g in main_page.select('.groups-container > .group'):
                ordered = sorted(group_matches(g,register).items(), key=lambda m:(m[1][1],int(m[0])))
                groups.append([match[0] for _, match in ordered])
            assert sum(map(len,groups))==20
            stages = [{'kind':'redraw' if event_id=='cologne15' else 'gsl','groups':groups}]
        else:
            stages = []
            for n,page in enumerate(pages):
                g = page.select_one('.groups-container > .group')
                rounds = swiss(g,register)
                seeds = history.get(event_id,{}).get('seeds')
                ranked = [register(row.get_text(' ',strip=True)) for row in g.select('.top-row .team a')]
                stage = {'kind':'swiss','rounds':rounds,'seeds':seeds[n] if seeds else [],'order':ranked}
                if event_id=='boston' and n==0:
                    bracket = json.loads(page.select_one('[data-slotted-bracket-json]')['data-slotted-bracket-json'])
                    stage['extra'] = []
                    for rnd in bracket['rounds']:
                        for slot in rnd.values():
                            if not isinstance(slot,dict) or not slot.get('matchup',{}).get('score'):
                                continue
                            m=slot['matchup']
                            stage['extra'].append([register(m['team1']['name']),register(m['team2']['name']),
                                m['score']['team1Score'],m['score']['team2Score'],1])
                stages.append(stage)
        gallery = main_page.select_one('.galleries .gallery-picture a')
        banner = main_page.select_one('meta[property="og:image"]')
        gallery_url = 'https://www.hltv.org'+gallery['href'] if gallery else ''
        img_src = gallery.select_one('img')['src'] if gallery else (banner['content'] if banner else '')
        if gallery and gallery.select_one('img').get('srcset'):
            img_src = gallery.select_one('img')['srcset'].split(',')[-1].strip().split()[0]
        images[event_id] = {'photo':img_src,'source':gallery_url or source,
            'logo':banner['content'] if banner else '', 'page':source}
        catalogue.append({'id':event_id,'title':title,'year':year,'city':city,'cityEn':city_en,'source':source,
            'teams':teams,'stages':stages,'playoffs':brackets,'ranks':[ranks.get(k,[]) for k in ('1st','2nd','3rd' if '3rd' in ranks else '3-4th')],
            'finalBo':brackets[2][0][4],'thirdPlace':'3rd' in ranks})
        print(event_id,len(teams),[len(s.get('rounds',s.get('groups',[]))) for s in stages],ranks)
    (APP/'archive.js').write_text('window.ARCHIVE = '+json.dumps(catalogue,ensure_ascii=False,separators=(',',':'))+';\n')
    (folder/'images.json').write_text(json.dumps(images))
    (folder/'team-images.json').write_text(json.dumps(team_images))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    main(parser.parse_args().folder)
