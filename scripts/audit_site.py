#!/usr/bin/env python3
from pathlib import Path
from html.parser import HTMLParser
import json, re, sys
ROOT=Path(__file__).resolve().parents[1]
SITE=ROOT/'site'
errors=[]
class P(HTMLParser):
  def __init__(self,path): super().__init__(); self.path=path; self.ids=[]; self.h1=0
  def handle_starttag(self,tag,attrs):
    d=dict(attrs)
    if tag=='h1': self.h1+=1
    if 'id' in d: self.ids.append(d['id'])
    for attr in ('href','src'):
      v=d.get(attr)
      if not v or v.startswith(('http://','https://','mailto:','tel:','#','data:','javascript:')): continue
      v=v.split('?',1)[0].split('#',1)[0]
      if not v: continue
      target=(SITE/v.lstrip('/')) if v.startswith('/') else (self.path.parent/v)
      if not target.exists(): errors.append(f'{self.path.relative_to(SITE)}: broken {attr}={d.get(attr)}')
for path in SITE.rglob('*.html'):
  text=path.read_text(errors='ignore'); p=P(path); p.feed(text)
  if path.name not in ('404.html','thanks.html') and p.h1!=1: errors.append(f'{path.relative_to(SITE)}: expected one h1, found {p.h1}')
  dup={x for x in p.ids if p.ids.count(x)>1}
  if dup: errors.append(f'{path.relative_to(SITE)}: duplicate ids {sorted(dup)}')
  for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>',text,re.S):
    try: json.loads(raw)
    except Exception as e: errors.append(f'{path.relative_to(SITE)}: invalid JSON-LD: {e}')
if errors:
  print('\n'.join(errors)); sys.exit(1)
print('Site audit passed.')
