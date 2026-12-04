"""Build the offline snapshot from a local historical capture."""
import datetime
import json
import pathlib
import sys
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parents[1] / 'app'
SOURCE = 'https://www.hltv.org/major/matches'
SEEDS = [
    ['Ninjas in Pyjamas', 'PARIVISION', 'HEROIC', 'FaZe', 'Liquid', 'Eternal Fire', '100 Thieves', '9z',
     'M80', 'DENDELE', 'Imperial', 'Wildcard', 'BC.Game', 'FlyQuest', 'Chinggis Warriors', 'Lynn Vision'],
    ['FUT', 'Nemiga', 'G2', '1win', 'Natus Vincere', 'Astralis', 'The MongolZ', 'MIBR'],
    ['MOUZ', 'Vitality', 'FURIA', 'Aurora', 'Spirit', 'BETBOOM', 'Falcons', 'Legacy'],
]
TAGS = ['NIP PVI HER FAZE LIQ EF 100T 9Z M80 DEN IMP WC BC FQ CW LVG', 'FUT NMG G2 1WIN NAVI AST MGL MIBR',
        'MOUZ VIT FUR AUR TS BB FLC LEG']

def main():
    if len(sys.argv) != 2:
        raise SystemExit('Usage: tools/snapshot.py PATH_TO_LOCAL_ARCHIVE')
    html = pathlib.Path(sys.argv[1]).read_bytes()
    soup = BeautifulSoup(html, 'html.parser')
    tag_map = dict(zip(sum(SEEDS, []), ' '.join(TAGS).split()))
    days = []
    for day in soup.select('.majorPageMatchesDay'):
        matches = []
        for match in day.select('a.majorPageMatch'):
            names = [node.get_text(strip=True) for node in match.select('.matchBoxTeamName')]
            if len(names) != 2:
                continue
            a, b = map(tag_map.__getitem__, names)
            score = [node.get_text(strip=True) for node in match.select('.matchBoxScore .team1Score, .matchBoxScore .team2Score')]
            if {'team1Winner', 'team2Winner'}.intersection(match['class']) and len(score) == 2:
                matches.append([a, b, *map(int, score)])
            else:
                matches.append([a, b])
        days.append(matches)
    assert len(days) == 17
    stamp = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes')
    snapshot = dict(date=stamp, days=days)
    teams = {tag: {'name': name, 'tag': tag} for name, tag in tag_map.items()}
    with (ROOT / 'event.js').open('w') as f:
        f.write('window.EVENT = ' + json.dumps(dict(teams=teams, seeds=[[tag_map[n] for n in stage] for stage in SEEDS],
            snapshot=snapshot), ensure_ascii=False, indent=2) + ';\n')
if __name__ == '__main__':
    main()
