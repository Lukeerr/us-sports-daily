"""生成棒球分站：python3 tools/pages.py
mlb.html 与 nfl.html 只有联盟名称和选中项不同，改页面结构时只改 nfl.html，再运行一次。"""
import pathlib

SRC = pathlib.Path(__file__).resolve().parent.parent / 'classic-red'
RULES = [
    ('data-sport="NFL"', 'data-sport="MLB"'),
    ("'lg=NFL'", "'lg=MLB'"),
    ('<title>NFL橄榄球', '<title>MLB棒球'),
    ('<a href="nfl.html" aria-current="page">NFL</a><a href="mlb.html">MLB</a>', '<a href="nfl.html">NFL</a><a href="mlb.html" aria-current="page">MLB</a>'),
    ('NFL论坛', 'MLB论坛'),
    ('<a href="#/draft">选秀</a>', ''),
]

html = (SRC / 'nfl.html').read_text('utf-8')
for a, b in RULES:
    if a not in html:
        raise SystemExit(f'nfl.html 里找不到：{a}')
    html = html.replace(a, b)
(SRC / 'mlb.html').write_text(html, 'utf-8')
print('已生成 classic-red/mlb.html')
