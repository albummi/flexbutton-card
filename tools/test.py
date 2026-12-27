from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
for cmd in ([sys.executable,'tools/build.py'],['node','--check','flexbutton-card.js'],['node','tests/core.test.cjs']): subprocess.run(cmd,cwd=root,check=True)
assert (root/'docs/index.html').is_file()
print('Prototype tests passed; not full feature acceptance.')
