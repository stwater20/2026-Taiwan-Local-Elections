#!/usr/bin/env python3
"""從 data/results.json 產生：js/data.js、首頁靜態內容（卡片 / FAQ / JSON-LD）、
22 個縣市獨立頁、英文頁 en/、sitemap.xml、robots.txt。

用法：python3 tools/build.py
更新開票數字時只要改 data/results.json，再執行一次即可。
"""
import json, os, re, html
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://election.sectools.tw/'
SECTOOLS = 'https://sectools.tw/'
D = json.load(open(os.path.join(ROOT, 'data/results.json'), encoding='utf-8'))
P, R, S = D['parties'], D['results'], D['summary']
SIX = ['A', 'F', 'H', 'B', 'D', 'E']
TODAY = date.today().isoformat()
esc = html.escape
fmt = lambda n: f'{n:,}'
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@700;900&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">')
SUN = ('<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/>'
       '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
       '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>')

for r in R:
    r['w'] = r['c'][0]
    r['gapV'] = r['c'][0][3] - r['c'][1][3]
    r['gapP'] = round(r['c'][0][4] - r['c'][1][4], 2)
    r['title'] = r['name'] + '長'
    r['total'] = round(r['w'][3] / (r['w'][4] / 100))

def party(p): return P[p]
def win_word(r): return '得票最高' if r.get('pending') else '當選'

def write(rel, text):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p) or ROOT, exist_ok=True)
    open(p, 'w', encoding='utf-8').write(text)

def replace_block(text, name, content):
    pat = re.compile(r'(<!-- BUILD:%s -->)(.*?)(<!-- /BUILD:%s -->)' % (name, name), re.S)
    if not pat.search(text): raise SystemExit('marker BUILD:%s not found' % name)
    return pat.sub(lambda m: m.group(1) + '\n' + content + '\n' + m.group(3), text)

import time
VERSION = time.strftime('%Y%m%d%H%M%S')
def bust(text):
    """為本站 css/js 加上版本參數，避免瀏覽器與 GitHub Pages 快取舊檔"""
    return re.sub(r'((?:css/style\.css|js/(?:theme|app|game|hero3d|data)\.js))(\?v=\w+)?"', lambda m: f'{m.group(1)}?v={VERSION}"', text)

def faq_html(items):
    return '\n'.join('<details class="faq-item"><summary><h3>%s</h3><span class="faq-plus" aria-hidden="true"></span></summary><p>%s</p></details>' % (esc(q), esc(a)) for q, a in items)

def faq_ld(items):
    return {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in items]}

def footer(prefix, lang='zh'):
    support = '<div class="st-support"><a class="st-coffee" href="https://buymeacoffee.com/stwater20" target="_blank" rel="noopener noreferrer" title="Buy Me a Coffee"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M6 5V3m4 2V2m4 3V3"/></svg><span>Buy me a coffee</span></a></div>' if lang == 'en' else ''
    note = '更多實用工具與資安小知識，都在 sectools.tw' if lang == 'zh' else 'More handy tools and security notes at sectools.tw'
    left = '© 2026 sectools.tw・非官方開票資訊整理' if lang == 'zh' else '© 2026 sectools.tw · Unofficial compilation of vote counts'
    back = '回首頁' if lang == 'zh' else '中文版'
    return f'''<footer class="footer" id="footer">
  <p class="eyebrow">MADE BY</p>
  <a class="big-link" href="{SECTOOLS}" target="_blank" rel="noopener" id="big-link"><span>sectools</span><b>.tw</b></a>
  <p class="muted">{note}</p>
  <div class="footer-row"><span>{left}</span><a href="{prefix}" class="share-btn">{back}</a></div>
{support}</footer>'''

def nav(prefix, lang='zh'):
    other = f'<a class="lang" href="{prefix}en/" hreflang="en" lang="en">EN</a>' if lang == 'zh' else f'<a class="lang" href="{prefix}" hreflang="zh-Hant-TW" lang="zh-Hant-TW">中文</a>'
    label = '九合一開票' if lang == 'zh' else 'Taiwan 2026 Results'
    home = f'{prefix}' if lang == 'zh' else './'
    cta = f'<a href="{prefix}#game" class="nav-cta">玩小遊戲</a>' if lang == 'zh' else ''
    return f'''<header class="nav solid" id="nav">
  <a class="brand" href="{home}" aria-label="{label}"><span class="brand-mark" aria-hidden="true"></span><span>{label}</span></a>
  <div class="nav-right">{other}<button class="theme-btn" type="button" aria-label="{'切換深色／淺色模式' if lang == 'zh' else 'Toggle dark mode'}">{SUN}</button>{cta}</div>
</header>'''

SUPPORT_STYLE = """<style>
@media (max-width: 360px) { .county-stats { grid-template-columns: 1fr; } .county-grid .panel { padding: 12px; } }
/* Buy Me a Coffee */
.st-support { display: flex; justify-content: center; align-items: center; box-sizing: border-box; width: 100%; padding: 16px 0 0; }
.st-support a.st-coffee {
  display: inline-flex; align-items: center; justify-content: center;
  box-sizing: border-box; max-width: 100%; width: fit-content; min-height: 44px;
  padding: 10px 18px; gap: 8px; border: 0; border-radius: 24px;
  background: #ffdd00; color: #202419; text-decoration: none; text-transform: none;
  font: 700 15px/1.4 system-ui, sans-serif; letter-spacing: normal; white-space: nowrap;
}
.st-support a.st-coffee svg { flex: none; width: 20px; height: 20px; fill: none; stroke: currentColor; }
.st-support a.st-coffee span { font: inherit; color: inherit; letter-spacing: inherit; }
.st-support a.st-coffee:hover { background: #ffcf00; color: #202419; text-decoration: underline; text-underline-offset: 3px; }
.st-support a.st-coffee:focus-visible { outline: 3px solid #356c76; outline-offset: 4px; }
@media print { .st-support, a.st-coffee { display: none; } }
</style>"""

def head(title, desc, url, prefix, lang='zh-Hant-TW', og_type='article', ld=None, alt=None):
    alt_links = ''.join(f'<link rel="alternate" hreflang="{h}" href="{u}">' for h, u in (alt or []))
    return f'''<!doctype html>
<html lang="{lang}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">{alt_links}
<meta name="theme-color" content="#f7f3ec">
<meta property="og:type" content="{og_type}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{prefix}favicon.svg" type="image/svg+xml">
{FONTS}
<link rel="stylesheet" href="{prefix}css/style.css">
<script src="{prefix}js/theme.js"></script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
{SUPPORT_STYLE if lang == 'en' else ''}</head>'''

publisher = {'@type': 'Organization', 'name': 'sectools.tw', 'url': 'https://sectools.tw/'}
by_t = sorted(R, key=lambda r: -r['turnout'])

# ---------- js/data.js ----------
public = [{k: v for k, v in r.items() if k not in ('w', 'gapV', 'gapP', 'title', 'total')} for r in R]
write('js/data.js', '/* 由 tools/build.py 自 data/results.json 產生，請勿手動編輯 */\n'
      f'window.PARTIES = {json.dumps(P, ensure_ascii=False)};\n'
      f'window.RESULTS = {json.dumps(public, ensure_ascii=False)};\n'
      f'window.SUMMARY = {json.dumps(S, ensure_ascii=False)};\n')

# ---------- 首頁：卡片 ----------
def card(r, i):
    segs = ''.join(f'<i style="width:{c[4]}%;background:{party(c[2])["color"]}"></i>' for c in r['c'])
    right = '<span class="pill pend">可能重新計票</span>' if r.get('pending') else f'<small>{esc(r["en"].upper())}</small>'
    return (f'<a class="rc" href="{r["slug"]}/" style="--pc:{party(r["w"][2])["color"]}" data-id="{r["id"]}" data-region="{r["region"]}" '
            f'data-six="{str(r["id"] in SIX).lower()}" data-pending="{str(bool(r.get("pending"))).lower()}">'
            f'<div class="rc-h"><div><span class="rc-idx">{r["type"]}・{r["region"]}{"" if r["region"] == "離島" else "部"}</span><h3>{r["name"]}</h3></div>{right}</div>'
            f'<div class="rc-w"><span class="dot"></span><span class="n">{r["w"][0]}</span><small class="muted">{party(r["w"][2])["short"]}</small><span class="p">{r["w"][4]:.2f}%</span></div>'
            f'<div class="rc-bar">{segs}</div>'
            f'<div class="rc-meta"><span>次高 {r["c"][1][0]} {r["c"][1][4]:.2f}%</span><span>投票率 {r["turnout"]}%</span></div></a>')
cards = '\n'.join(card(r, i) for i, r in enumerate(R))

# ---------- 首頁：FAQ ----------
closest = sorted(R, key=lambda r: r['gapV'])
seats = S['seats2026']
six_txt = '、'.join(f'{r["name"]}{r["w"][0]}（{party(r["w"][2])["short"]}）' for r in R if r['id'] in SIX)
FAQ = [
    ('2026 九合一選舉是哪一天？', '2026 年地方公職人員選舉（九合一）於 2026 年 11 月 28 日（星期六）投票，投票時間為上午 8 時至下午 4 時，投票結束後各投票所當場開票。'),
    ('正式當選名單什麼時候公告？', f'依中央選舉委員會作業時程，當選人名單預計於 {S["official"]} 審定公告。本站數字為開票當晚之統計整理，一切以中選會公告為準。'),
    ('22 縣市長各政黨拿下幾席？', f'依開票統計，中國國民黨 {seats["KMT"]} 席、民主進步黨 {seats["DPP"]} 席、無黨籍 {seats["IND"]} 席、台灣民眾黨 {seats["TPP"]} 席。2022 年則為國民黨 {S["seats2022"]["KMT"]} 席、民進黨 {S["seats2022"]["DPP"]} 席、無黨籍 {S["seats2022"]["IND"]} 席、民眾黨 {S["seats2022"]["TPP"]} 席。雲林縣、花蓮縣差距極小，結果仍可能變動。'),
    ('六都市長是誰？', f'依開票統計：{six_txt}。'),
    ('哪個縣市投票率最高？最低？', f'投票率最高為{by_t[0]["name"]} {by_t[0]["turnout"]}%，其次為{by_t[1]["name"]} {by_t[1]["turnout"]}%、{by_t[2]["name"]} {by_t[2]["turnout"]}%；最低為{by_t[-1]["name"]} {by_t[-1]["turnout"]}%。'),
    ('哪一場選舉差距最小？', f'{closest[0]["name"]}長選舉前兩名僅差 {fmt(closest[0]["gapV"])} 票（{closest[0]["c"][0][0]} {closest[0]["c"][0][4]}%、{closest[0]["c"][1][0]} {closest[0]["c"][1][4]}%）；其次為{closest[1]["name"]}，差 {fmt(closest[1]["gapV"])} 票。'),
    ('差距很小時可以重新計票嗎？', '依《公職人員選舉罷免法》第 69 條，當選人與落選人得票差距在有效票數千分之三以下時，落選人得於投票日後七日內，向管轄法院聲請查封投票所之選舉人名冊及選舉票，並由法院於期限內完成重新計票。'),
    ('新任縣市長什麼時候上任？', '依往例，新任直轄市長及縣市長於 12 月 25 日宣誓就職，實際日期以各地方政府公告為準。'),
]

index_ld = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebSite', 'name': '2026 九合一開票結果', 'url': BASE, 'inLanguage': 'zh-Hant-TW', 'publisher': publisher},
    {'@type': 'Dataset', 'name': '2026 台灣九合一地方選舉 縣市長開票結果（非官方整理）', 'url': BASE,
     'description': '2026 年 11 月 28 日台灣九合一地方選舉，22 個直轄市長及縣市長選舉的候選人得票數、得票率、當選人與各縣市投票率，數字整理自開票當晚中央廣播電臺、中央社等媒體統計（非官方）。正式結果以中央選舉委員會公告為準。',
     'temporalCoverage': '2026-11-28', 'spatialCoverage': 'Taiwan', 'isAccessibleForFree': True, 'license': 'https://creativecommons.org/licenses/by/4.0/', 'creator': publisher, 'dateModified': TODAY},
    {'@type': 'ItemList', 'name': '2026 縣市長選舉結果', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'url': BASE + r['slug'] + '/', 'name': f'2026 {r["title"]}選舉結果'} for i, r in enumerate(R)]},
    faq_ld(FAQ)]}

idx_path = os.path.join(ROOT, 'index.html')
idx = open(idx_path, encoding='utf-8').read()
idx = replace_block(idx, 'cards', cards)
idx = replace_block(idx, 'faq', faq_html(FAQ))
idx = replace_block(idx, 'jsonld', f'<script type="application/ld+json">{json.dumps(index_ld, ensure_ascii=False)}</script>')
idx = bust(idx)
open(idx_path, 'w', encoding='utf-8').write(idx)

# ---------- 縣市頁 ----------
def county_page(r):
    w = r['w']; wp = party(w[2])
    title = f'2026 {r["title"]}選舉結果｜{w[0]} {w[4]:.2f}% {win_word(r)}・得票數與投票率'
    desc = (f'2026 {r["title"]}選舉開票結果：{w[0]}（{wp["name"]}）獲 {fmt(w[3])} 票、得票率 {w[4]:.2f}%，{win_word(r)}；'
            f'{r["c"][1][0]} {r["c"][1][4]:.2f}%。投票率 {r["turnout"]}%，前兩名差距 {fmt(r["gapV"])} 票。正式結果以中選會公告為準。')
    url = BASE + r['slug'] + '/'
    cands = '\n'.join(
        f'<li><div class="cand-row"><span class="nm">{c[0]}<small>{party(c[2])["name"]}</small></span><span class="pc">{c[4]:.2f}%</span></div>'
        f'<div class="bar"><i style="width:{c[4]}%;background:{party(c[2])["color"]}"></i></div><div class="votes">{fmt(c[3])} 票</div></li>'
        for c in r['c'])
    other = round(100 - sum(c[4] for c in r['c']), 2)
    same = [x for x in R if x['region'] == r['region'] and x['id'] != r['id']]
    same_html = ''.join(f'<a class="mini" href="../{x["slug"]}/" style="--pc:{party(x["w"][2])["color"]}"><b>{x["name"]}</b><span>{x["w"][0]} {x["w"][4]:.2f}%</span></a>' for x in same)
    on = ' class="on" aria-current="page"'
    all_html = ''.join(f'<a href="../{x["slug"]}/"{on if x["id"] == r["id"] else ""}>{x["name"]}</a>' for x in R)
    rank = [x['id'] for x in by_t].index(r['id']) + 1
    second = r['c'][1]
    faq = [
        (f'2026 {r["title"]}是誰？', f'依開票統計，{w[0]}（{wp["name"]}）以 {fmt(w[3])} 票、得票率 {w[4]:.2f}% {win_word(r)}。正式當選名單以中央選舉委員會 {S["official"]} 公告為準。'),
        (f'2026 {r["name"]}投票率是多少？', f'{r["name"]}長選舉投票率為 {r["turnout"]}%，在 22 縣市中排名第 {rank}。'),
        (f'{r["title"]}選舉前兩名差多少票？', f'{w[0]} 與 {second[0]} 相差 {fmt(r["gapV"])} 票，約 {r["gapP"]} 個百分點，占有效票約 {r["gapV"] / r["total"] * 100:.2f}%。'),
    ]
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', 'name': title, 'url': url, 'description': desc, 'inLanguage': 'zh-Hant-TW', 'dateModified': TODAY, 'publisher': publisher},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': '2026 九合一開票結果', 'item': BASE},
            {'@type': 'ListItem', 'position': 2, 'name': f'{r["title"]}選舉結果', 'item': url}]},
        faq_ld(faq)]}
    note = f'<p class="d-note">{esc(r["note"])} 依《公職人員選舉罷免法》第 69 條，差距在有效票數千分之三以下可聲請重新計票。</p>' if r.get('note') else ''
    pill = '<span class="pill pend">可能重新計票</span>' if r.get('pending') else '<span class="pill ok">開票完成・待中選會公告</span>'
    region = r['region'] + ('' if r['region'] == '離島' else '部')
    return head(title, desc, url, '../', ld=ld) + f'''
<body>
{nav('../')}
<main class="wrap county">
  <nav class="crumb" aria-label="麵包屑"><a href="../">首頁</a><span>/</span><a href="../#list">22 縣市</a><span>/</span><span>{r["name"]}</span></nav>
  <p class="kicker">2026 九合一・{r["type"]}・{region}</p>
  <h1>2026 {r["title"]}選舉結果</h1>
  <p class="lead">依開票統計，{w[0]}（{wp["name"]}）獲得 <b class="num">{fmt(w[3])}</b> 票、得票率 <b class="num">{w[4]:.2f}%</b>，{win_word(r)}；{second[0]}（{party(second[2])["name"]}）得票率 {second[4]:.2f}%。本次投票率為 {r["turnout"]}%，前兩名相差 {fmt(r["gapV"])} 票。正式當選名單以中央選舉委員會公告為準。</p>
  <section class="county-grid">
    <div class="panel">
      <div class="d-top"><h2 class="sec-h">候選人得票</h2>{pill}</div>
      <ol class="cands">{cands}</ol>
      {f'<p class="votes" style="margin-top:8px">其他候選人合計約 {other}%</p>' if other > 0.05 else ''}
      {note}
    </div>
    <div class="county-stats">
      <div class="d-stat"><small>投票率</small><b>{r["turnout"]:.2f}%</b><span class="muted">22 縣市第 {rank} 名</span></div>
      <div class="d-stat"><small>前兩名差距</small><b>{fmt(r["gapV"])} 票</b><span class="muted">{r["gapP"]} 個百分點</span></div>
      <div class="d-stat"><small>有效票（推算）</small><b>{fmt(r["total"])}</b><span class="muted">依得票數與得票率推算</span></div>
      <div class="d-stat"><small>{r["type"]}</small><b>{r["name"]}</b><span class="muted">{esc(r["en"])}</span></div>
      <a class="cta-card" href="../#map"><small>互動地圖</small><b>看全台 22 縣市 →</b></a>
    </div>
  </section>
  {f'<section class="block"><h2 class="sec-h">{region}其他縣市</h2><div class="minis">{same_html}</div></section>' if same else ''}
  <section class="block"><h2 class="sec-h">常見問題</h2><div class="faq">{faq_html(faq)}</div></section>
  <section class="block"><h2 class="sec-h">全部 22 縣市</h2><nav class="all-links" aria-label="其他縣市">{all_html}</nav></section>
  <div class="disclaimer block"><h3>資料說明與免責聲明</h3><p>本頁為非官方之開票資訊整理，數字取自中央廣播電臺、中央社、瘋先生於 {S["updated"]} 之開票統計，可能與最終結果有出入。一切選舉結果以<a href="https://www.cec.gov.tw/" target="_blank" rel="noopener">中央選舉委員會</a>公告及法院判決為準。本站不代表任何政黨或候選人，亦不作任何評價。</p></div>
</main>
{footer('../')}
</body>
</html>
'''

for r in R:
    write(f'{r["slug"]}/index.html', bust(county_page(r)))

# ---------- 英文頁 ----------
PEN = {'KMT': 'Kuomintang (KMT)', 'DPP': 'Democratic Progressive Party (DPP)', 'TPP': "Taiwan People's Party (TPP)", 'IND': 'Independent'}
PSH = {'KMT': 'KMT', 'DPP': 'DPP', 'TPP': 'TPP', 'IND': 'Independent'}
def en_page():
    url = BASE + 'en/'
    title = 'Taiwan 2026 Local Election Results: All 22 Mayors and County Magistrates'
    desc = (f'Results of Taiwan\'s 28 November 2026 local elections: KMT {seats["KMT"]}, DPP {seats["DPP"]}, independent {seats["IND"]} of 22 mayor and magistrate seats. '
            'Votes, vote shares and turnout for every city and county. Official results are announced by the Central Election Commission.')
    rows = '\n'.join(
        f'<tr><td><b>{esc(r["en"])}</b><br><span class="muted">{r["name"]}</span></td>'
        f'<td>{esc(r["w"][1])}<br><span class="muted">{PSH[r["w"][2]]}</span></td><td class="n">{r["w"][4]:.2f}%</td><td class="n">{fmt(r["w"][3])}</td>'
        f'<td>{esc(r["c"][1][1])}<br><span class="muted">{PSH[r["c"][1][2]]} · {r["c"][1][4]:.2f}%</span></td><td class="n">{fmt(r["gapV"])}</td><td class="n">{r["turnout"]:.2f}%</td></tr>'
        for r in R)
    six_en = '; '.join(f'{r["en"]}: {r["w"][1]} ({PSH[r["w"][2]]}, {r["w"][4]:.2f}%)' for r in R if r['id'] in SIX)
    faq = [
        ('When was the election held?', 'Taiwan held its nine-in-one local elections on Saturday, 28 November 2026. Polls were open from 8 a.m. to 4 p.m. and ballots were counted at each polling station that evening.'),
        ('How many seats did each party win?', f'Based on media vote counts, the KMT led in {seats["KMT"]} of 22 mayor and magistrate races, the DPP in {seats["DPP"]}, and an independent in {seats["IND"]}. In 2022 the split was KMT {S["seats2022"]["KMT"]}, DPP {S["seats2022"]["DPP"]}, independents {S["seats2022"]["IND"]}, TPP {S["seats2022"]["TPP"]}.'),
        ('Who won the six special municipalities?', six_en + '.'),
        ('Which races were closest?', f'Yunlin County was decided by {fmt(R[[x["id"] for x in R].index("P")]["gapV"])} votes and Hualien County by {fmt(R[[x["id"] for x in R].index("U")]["gapV"])} votes. Under Article 69 of the Civil Servants Election and Recall Act, a losing candidate may petition a court for a recount when the margin is 0.3% of valid votes or less.'),
        ('When are results official?', f'The Central Election Commission (CEC) is scheduled to certify winners on {S["official"]}. Figures on this page are unofficial counts compiled from media reports.'),
    ]
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', 'name': title, 'url': url, 'description': desc, 'inLanguage': 'en', 'dateModified': TODAY, 'publisher': publisher},
        faq_ld(faq)]}
    pv = {p: (v, pc) for p, v, pc in S['popular']}
    return head(title, desc, url, '../', lang='en', og_type='website', ld=ld,
                alt=[('zh-Hant-TW', BASE), ('en', url)]) + f'''
<body>
{nav('../', 'en')}
<main class="wrap county">
  <p class="kicker">Taiwan · 28 November 2026</p>
  <h1>Taiwan 2026 local election results</h1>
  <p class="lead">Voters across Taiwan's 22 cities and counties chose their mayors, magistrates and local councillors. Based on vote counts reported on election night, the <b>KMT</b> led in <b class="num">{seats["KMT"]}</b> of 22 mayor and magistrate races, the <b>DPP</b> in <b class="num">{seats["DPP"]}</b>, and an <b>independent</b> in <b class="num">{seats["IND"]}</b>. Two races — Yunlin and Hualien — were decided by fewer than 400 votes and may go to a recount. Official results will be certified by the Central Election Commission on {S["official"]}.</p>

  <section class="county-grid">
    <div class="panel">
      <h2 class="sec-h">Seats at a glance</h2>
      <table class="cmp"><thead><tr><th>Party</th><th class="n">2022</th><th class="n">2026</th></tr></thead><tbody>
      {''.join(f'<tr><td><span class="dotc" style="background:{party(p)["color"]}"></span>{PEN[p]}</td><td class="n">{S["seats2022"][p]}</td><td class="n"><b>{seats[p]}</b></td></tr>' for p in ['KMT', 'DPP', 'IND', 'TPP'])}
      </tbody></table>
    </div>
    <div class="county-stats">
      <div class="d-stat"><small>Total votes (mayor / magistrate)</small><b>{fmt(S["popularTotal"])}</b></div>
      <div class="d-stat"><small>Highest turnout</small><b>{by_t[0]["turnout"]}%</b><span class="muted">{by_t[0]["en"]}</span></div>
      <div class="d-stat"><small>DPP vote share</small><b>{pv["DPP"][1]}%</b><span class="muted">{fmt(pv["DPP"][0])} votes</span></div>
      <div class="d-stat"><small>KMT vote share</small><b>{pv["KMT"][1]}%</b><span class="muted">{fmt(pv["KMT"][0])} votes</span></div>
    </div>
  </section>

  <section class="block">
    <h2 class="sec-h">Results by city and county</h2>
    <div class="table-scroll"><table class="en-table">
      <thead><tr><th>City / County</th><th>Leading candidate</th><th class="n">Share</th><th class="n">Votes</th><th>Runner-up</th><th class="n">Margin</th><th class="n">Turnout</th></tr></thead>
      <tbody>{rows}</tbody>
    </table></div>
  </section>

  <section class="block"><h2 class="sec-h">FAQ</h2><div class="faq">{faq_html(faq)}</div></section>
  <section class="block"><h2 class="sec-h">Sources</h2>
    <ul class="links">
      <li><a href="https://www.cec.gov.tw/" target="_blank" rel="noopener">Central Election Commission</a><small>Official certification of results</small></li>
      <li><a href="https://election2026.rti.org.tw/en/results.html" target="_blank" rel="noopener">Radio Taiwan International</a><small>Primary source for vote counts</small></li>
      <li><a href="https://focustaiwan.tw/politics/202611285002" target="_blank" rel="noopener">Focus Taiwan (CNA)</a><small>English-language coverage</small></li>
    </ul>
  </section>
  <div class="disclaimer block"><h3>Disclaimer</h3><p>This is an unofficial, non-partisan compilation of vote counts reported by Radio Taiwan International, the Central News Agency and Mr.Mad on {S["updated"]}. Figures may differ from final results. Only the Central Election Commission's announcement and any court rulings are authoritative. Party colours follow common convention and imply no endorsement.</p></div>
</main>
{footer('../', 'en')}
</body>
</html>
'''
write('en/index.html', bust(en_page()))

# ---------- sitemap / robots ----------
urls = [BASE, BASE + 'en/'] + [BASE + r['slug'] + '/' for r in R]
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      ''.join(f'  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod><changefreq>daily</changefreq><priority>{"1.0" if u == BASE else "0.8"}</priority></url>\n' for u in urls) +
      '</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n')
print(f'built: data.js, index blocks, {len(R)} county pages, en/, sitemap ({len(urls)} urls)')
