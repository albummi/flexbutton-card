from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
langs={p.stem:json.loads(p.read_text()) for p in sorted((root/'translations').glob('*.json'))}
assert set(langs)=={'en','de','it','es'} and all(set(x)==set(langs['en']) for x in langs.values())
manifest=json.loads((root/'src/manifest.json').read_text())
paths=manifest['core']+manifest['card']
assert len(paths)==len(set(paths))
assert set(paths)=={p.relative_to(root).as_posix() for p in (root/'src').rglob('*.js')}
core='\n'.join((root/p).read_text() for p in manifest['core'])
card='\n'.join((root/p).read_text() for p in manifest['card'])
assert card.count('/*__I18N__*/ {}')==1
card=card.replace('/*__I18N__*/ {}',json.dumps(langs,ensure_ascii=False,separators=(',',':')))
(root/'flexbutton-card.js').write_text('/* FlexButton 0.0.4-dev – development prototype, not a release. */\n(()=>{\n'+core+'\n'+card+'\n})();\n')
