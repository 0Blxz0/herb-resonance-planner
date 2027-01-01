"""Writes index.html (src/page.html with src/solver.js in it) and guide.html (src/guide.html with the language switch of src/page.html). Needs Python 3 and nothing else."""
import re
from pathlib import Path

root = Path(__file__).parent
page, solver, guide = ((root / "src" / name).read_text(encoding="utf-8") for name in ("page.html", "solver.js", "guide.html"))
MORE = "來来 裡里 對对 幫帮 戲戏 準准 滿满 著着 補补 識识 遊游 邊边 錢钱 給给 備备 辦办 約约 後后 過过 兩两 認认"  # 繁體 and 简体 of characters that are in the guide but not in the planner


def write(name, text):
    with open(root / name, "w", encoding="utf-8", newline="\n") as out:
        out.write(text)
    print(name, "written")


assert page.count("/*SOLVER*/") == 1 and guide.count("<!--ZH-->") == 1
write("index.html", page.replace("/*SOLVER*/", solver))

# The guide's own list of characters for the switch and the fonts
switch = re.search(r"<script>\n//[^\n]*\nconst ZH = .*?</script>", page, re.S).group()
old, new = re.search(r"const T = '([^']*)', S = '([^']*)'", switch).groups()
body = re.sub(r"<style>.*?</style>", "", guide, flags=re.S)
pairs = dict(zip(old, new)) | {p[0]: p[1] for p in MORE.split() if p[0] != p[1]}
pairs = {a: b for a, b in pairs.items() if a in body}
font = "".join(chr(c) for c in range(32, 127)) + "".join(sorted({c for c in body if ord(c) > 160}))
switch = switch.replace(f"T = '{old}', S = '{new}'", f"T = '{''.join(pairs)}', S = '{''.join(pairs.values())}'")
switch = re.sub(r"const FONT = '(?:\\.|[^'\\])*';", lambda m: "const FONT = '" + font.replace("\\", "\\\\").replace("'", "\\'").replace("</", "<\\/") + "';", switch)
write("guide.html", guide.replace("<!--ZH-->", switch))
