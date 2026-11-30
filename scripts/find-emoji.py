"""Lista emojis en el código visible. Uso: python scripts/find-emoji.py (sale con 1 si encuentra)."""
import re, sys, pathlib
sys.stdout.reconfigure(encoding="utf8")
E = re.compile("[\U0001F000-\U0001FAFF☀-➿⬀-⯿⭐⏩-⏺️ℹ⤴⤵]")
n = 0
for root in ("app", "components", "lib", "public"):
    for p in sorted(pathlib.Path(root).rglob("*")):
        if p.suffix not in (".ts", ".tsx", ".js", ".html", ".json"):
            continue
        for i, l in enumerate(p.read_text(encoding="utf8").splitlines(), 1):
            if E.search(l):
                n += 1
                print(f"{p.as_posix()}:{i}: {l.strip()[:150]}")
print(n, "líneas")
sys.exit(1 if n else 0)
