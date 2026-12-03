"""Refresh the static public-commit fallback and README graphic. No credentials required."""
import datetime as dt
import json
import math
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
C = ['#325053','#6b8983','#9a9a80','#bd8e70','#ffd0a2']
svg = ['''<svg xmlns="http://www.w3.org/2000/svg" width="950" height="205" viewBox="0 0 950 205"><defs><radialGradient id="d" cx="70%" cy="48%" r="70%"><stop stop-color="#173139"/><stop offset="1" stop-color="#0b171d"/></radialGradient></defs>
<rect width="949" height="204" x=".5" y=".5" rx="14" fill="url(#d)" stroke="#2d484d"/>
<g font-family="monospace" letter-spacing="2" font-size="11" fill="#ffa984"><text x="29" y="38">AFTER THE RAIN / 02</text></g>
<text x="26" y="92" font-family="Georgia,serif" font-size="55" letter-spacing="-2.4" fill="#f3e6d0">Commit Reef</text>
<text x="30" y="126" font-family="system-ui,sans-serif" font-size="15" fill="#b8c7c4">A 3D map of public commits</text>
<text x="30" y="166" font-family="monospace" letter-spacing="1.7" font-size="11" fill="#ffa984">EXPLORE THE REEF ↗</text>''']
def xyz(x,y,z):
    return (391+31*x+15*y, 105-3.1*x+9.3*y-12.8*z)

def polygon(points,color,stroke=""):
    coords=" ".join(f"{x:.1f},{y:.1f}" for x,y in points)
    edge=f' stroke="{stroke}"' if stroke else ""
    svg.append(f'<polygon points="{coords}" fill="{color}"{edge}/>')
def shade(hex,k):
    return "#"+"".join(f"{round(int(hex[i:i+2],16)*k):02x}" for i in (1,3,5))
polygon([xyz(x,y,-.10) for x,y in [(-.35,-.4),(13.3,-.4),(13.3,7),(-.35,7)]],"#0f252d","#345058")
for i in sorted(range(90),key=lambda i: -(i//7)*.10+(i%7)):
    x,y=divmod(i,7)
    n=sum(days.get((today-dt.timedelta(days=89-i)).isoformat(),{}).values())
    z=min(5.1,.16+math.log2(n+1)*.94) if n else .075
    col=C[4 if n>7 else 3 if n>4 else 2 if n>2 else 1 if n else 0]
    p=[xyz(*v) for v in [(x,y,0),(x+.78,y,0),(x+.78,y+.78,0),(x,y+.78,0),(x,y,z),(x+.78,y,z),(x+.78,y+.78,z),(x,y+.78,z)]]
    for indices,k in [((0,3,7,4),.62),((2,3,7,6),.75),((4,5,6,7),1)]:
        polygon([p[j] for j in indices],shade(col,k))
svg.append('</svg>')
(assets / "commit-reef.svg").write_text("\n".join(svg)+"\n")
