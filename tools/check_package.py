"""Local package preflight. Not a substitute for official HACS repository validation."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
metadata=json.loads((root/"hacs.json").read_text())
assert metadata["name"]=="FlexButton"
assert metadata["filename"]=="flexbutton-card.js"
assert set(metadata) == {"name", "filename"}  # Current marketplace manifest; README is rendered by default.
assert (root/metadata["filename"]).is_file()
assert "MIT License" in (root/"LICENSE").read_text()
assert "custom:flexbutton-card" in (root/"README.md").read_text()
assert "customElements.define('flexbutton-card'" in (root/metadata["filename"]).read_text()
assert "paypal.com/donate/" in (root/".github/FUNDING.yml").read_text()
print("Local package metadata, license, entry point and support preflight passed.")
