from pathlib import Path
from html.parser import HTMLParser
root=Path(__file__).resolve().parents[1]
class Manual(HTMLParser):
    def __init__(self):super().__init__();self.ids=set();self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.add(a['id'])
        if tag=='a' and 'href' in a:self.links.append(a['href'])
m=Manual();m.feed((root/'docs/index.html').read_text())
assert {'installation','layout','elements','actions','alarms','limitations','support'}<=m.ids
assert 'https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4' in m.links
assert all(l[1:] in m.ids for l in m.links if l.startswith('#'))
print('Feature manual checks passed')

import sys
if '--require-screenshots' in sys.argv:
    for theme in ('light','dark'):
        for scene in ('card','editor','dialog','marketing'):
            path=root/'docs'/'screenshots'/f'{scene}-{theme}.png'
            assert path.is_file() and path.read_bytes().startswith(b'\x89PNG\r\n\x1a\n'),path
    print('All eight mock screenshot files verified')

    names=[f'layout-{layout}-{theme}.png' for layout in ["rectangular","honeycomb","honeycomb_big_center","diamond","bento","staggered","hub","orbit","arc","capsule","radial","free"] for theme in ('light','dark')]
    names += [f'design-{style}.png' for style in ["glass","shadow","gradient","accent","ios","minimal","neon","dark","warm"]]
    names += [f'editor-mobile-{lang}.png' for lang in ('de','en','es','it')]
    for name in names:
        path=root/'docs'/'screenshots'/name
        assert path.is_file() and path.read_bytes().startswith(b'\x89PNG\r\n\x1a\n'),path
