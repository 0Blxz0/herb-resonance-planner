"""Puts src/solver.js into src/page.html and writes index.html. Needs Python 3 and nothing else."""
from pathlib import Path

root = Path(__file__).parent
page, solver = ((root / "src" / name).read_text(encoding="utf-8") for name in ("page.html", "solver.js"))
assert page.count("/*SOLVER*/") == 1
with open(root / "index.html", "w", encoding="utf-8", newline="\n") as out:
    out.write(page.replace("/*SOLVER*/", solver))
print("index.html written")
