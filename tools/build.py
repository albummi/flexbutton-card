from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
langs={p.stem:json.loads(p.read_text()) for p in sorted((root/'translations').glob('*.json'))}
assert set(langs)=={'en','de','it','es'} and all(set(x)==set(langs['en']) for x in langs.values())
core=(root/'src/core.js').read_text();card=(root/'src/card.js').read_text().replace('/*__I18N__*/ {}',json.dumps(langs,ensure_ascii=False,separators=(',',':')))
(root/'flexbutton-card.js').write_text('/* FlexButton 0.0.3-dev – development prototype, not a release. */\n(()=>{\n'+core+'\n'+card+'\n})();\n')
