"""Refresh the static public-commit fallback and README graphic. No credentials required."""
import datetime as dt
import json
import math
import sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parent.parent
today = dt.datetime.now(dt.timezone.utc).date()
since = today - dt.timedelta(days=364)

def page(number):
    q = f"author:rehanjafar is:public author-date:{since}..{today}"
    params = urlencode(dict(q=q, sort="author-date", order="desc", per_page=100, page=number))
    req = Request("https://api.github.com/search/commits?" + params, headers={
        "Accept": "application/vnd.github+json", "User-Agent": "commit-reef"
    })
    with urlopen(req, timeout=15) as r:
        result = json.load(r)
    if result.get("incomplete_results"):
        raise RuntimeError("GitHub search returned an incomplete result")
    return result

snapshot_path = root / "docs/commits/snapshot.js"
if "--preview-only" in sys.argv:
    snapshot = json.loads(snapshot_path.read_text().strip().removeprefix("window.REEF_SNAPSHOT=").removesuffix(";"))
    today = dt.date.fromisoformat(snapshot["asOf"])
    days = snapshot["days"]
else:
    first = page(1)
    limit = first["total_count"]
    if limit > 1000:
        raise RuntimeError("Search cap reached; collect smaller date ranges")
    pages = [first] + [page(i) for i in range(2, (limit + 99)//100+1)]
    seen, days = set(), {}
    for answer in pages:
        for hit in answer["items"]:
            sha, repo = hit["sha"], hit["repository"]
            if sha in seen or repo.get("private") is not False:
                continue
            seen.add(sha)
            authored = dt.datetime.fromisoformat(hit["commit"]["author"]["date"]).astimezone(dt.timezone.utc).date()
            if since <= authored <= today:
                bucket = days.setdefault(authored.isoformat(), {})
                bucket[repo["full_name"]] = bucket.get(repo["full_name"], 0) + 1
    snapshot = {"asOf": today.isoformat(), "days": days}
    (root / "docs/commits/snapshot.js").write_text("window.REEF_SNAPSHOT="+json.dumps(snapshot,separators=(",",":"))+";\n")
    total = sum(sum(d.values()) for d in days.values())
    assert 0 < total <= limit
    print("Indexed:", limit, "Unique commits in UTC range:", total, "Active days:", len(days))


assets = root / "assets"
assets.mkdir(exist_ok=True)

def xyz(x,y,z):
    return (391+31*x+15*y, 105-3.1*x+9.3*y-12.8*z)

def polygon(svg,points,color,stroke=""):
    coords=" ".join(f"{x:.1f},{y:.1f}" for x,y in points)
    edge=f' stroke="{stroke}"' if stroke else ""
    svg.append(f'<polygon points="{coords}" fill="{color}"{edge}/>')

def shade(hex,k):
    return "#"+"".join(f"{round(int(hex[i:i+2],16)*k):02x}" for i in (1,3,5))

def preview(filename, bg, line, ink, quiet, accent, plate, colors):
    svg = [f'''<svg xmlns="http://www.w3.org/2000/svg" width="950" height="205" viewBox="0 0 950 205">
<rect width="949" height="204" x=".5" y=".5" rx="9" fill="{bg}" stroke="{line}"/>
<g font-family="monospace" letter-spacing="1.8" font-size="11" fill="{accent}"><text x="29" y="39">CONTRIBUTION HISTORY</text></g>
<text x="27" y="88" font-family="system-ui,sans-serif" font-size="42" font-weight="650" letter-spacing="-2" fill="{ink}">Commit Reef</text>
<text x="29" y="119" font-family="system-ui,sans-serif" font-size="15" fill="{quiet}">A 3D map of public commits</text>
<text x="29" y="164" font-family="monospace" letter-spacing="1.5" font-size="11" fill="{accent}">EXPLORE THE REEF ↗</text>''']
    polygon(svg,[xyz(x,y,-.10) for x,y in [(-.35,-.4),(13.3,-.4),(13.3,7),(-.35,7)]],plate,line)
    for i in sorted(range(90),key=lambda i: -(i//7)*.10+(i%7)):
        x,y=divmod(i,7)
        n=sum(days.get((today-dt.timedelta(days=89-i)).isoformat(),{}).values())
        z=min(5.1,.16+math.log2(n+1)*.94) if n else .075
        col=colors[4 if n>7 else 3 if n>4 else 2 if n>2 else 1 if n else 0]
        p=[xyz(*v) for v in [(x,y,0),(x+.78,y,0),(x+.78,y+.78,0),(x,y+.78,0),(x,y,z),(x+.78,y,z),(x+.78,y+.78,z),(x,y+.78,z)]]
        for indices,k in [((0,3,7,4),.62),((2,3,7,6),.75),((4,5,6,7),1)]:
            polygon(svg,[p[j] for j in indices],shade(col,k))
    svg.append('</svg>')
    (assets / filename).write_text(chr(10).join(svg)+chr(10))

preview("commit-reef.svg","#0d1117","#30363d","#f0f6fc","#b1bac4","#3fb950","#0d1117",["#161b22","#0e4429","#006d32","#26a641","#39d353"])
preview("commit-reef-light.svg","#ffffff","#d1d9e0","#1f2328","#57606a","#1a7f37","#f6f8fa",["#ebedf0","#9be9a8","#40c463","#30a14e","#216e39"])
