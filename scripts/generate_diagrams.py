"""Writes docs/diagrams/architecture.drawio (9 pages). Run: python scripts/generate_diagrams.py
Export: draw.io -x -f png -p <page, from 1> -o docs/diagrams/<n>.png docs/diagrams/architecture.drawio
"""

import pathlib
from xml.sax.saxutils import escape

OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "diagrams" / "architecture.drawio"

# One color meaning on every page
OURS = "#1971C2"  # built in this repo
EXT = "#E8590C"  # outside systems and people's tools
DATA = "#2B8A3E"  # data stores, queues, caches
INFRA = "#495057"  # hosting, CI, network
RED = "#C92A2A"  # failure path
GREY = "#868E96"
FILL = {OURS: "#E7F5FF", EXT: "#FFF4E6", DATA: "#EBFBEE", INFRA: "#F1F3F5", RED: "#FFF5F5"}

# AWS architecture icon colors (official categories)
AWS_COMPUTE = "#ED7100"
AWS_DB = "#C925D1"
AWS_STORAGE = "#7AA116"
AWS_NET = "#8C4FFF"
AWS_SEC = "#DD344C"
AWS_MGMT = "#E7157B"
AWS_APP = "#E7157B"


class Page:
    def __init__(self, key, name, w=1500, h=900):
        self.key, self.name, self.w, self.h = key, name, w, h
        self.cells, self.n = [], 1

    def id(self):
        self.n += 1
        return f"{self.key}{self.n}"

    def add(self, style, value="", x=0, y=0, w=120, h=60, parent="1", edge=False, src=None, tgt=None, points=None):
        cid = self.id()
        a = f'id="{cid}" value="{escape(value, {chr(34): "&quot;"})}" style="{style}" parent="{parent}"'
        if edge:
            a += ' edge="1"' + (f' source="{src}"' if src else "") + (f' target="{tgt}"' if tgt else "")
            pts = ""
            if points:
                pts = '<Array as="points">' + "".join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in points) + "</Array>"
            geo = f'<mxGeometry relative="1" as="geometry">{pts}</mxGeometry>'
        else:
            a += ' vertex="1"'
            geo = f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/>'
        self.cells.append(f"<mxCell {a}>{geo}</mxCell>")
        return cid

    def title(self, text, sub=""):
        self.add("text;html=1;fontSize=20;fontStyle=1;align=left;verticalAlign=middle;", text, 40, 16, 1000, 32)
        if sub:
            self.add("text;html=1;fontSize=12;fontColor=#495057;align=left;verticalAlign=middle;", sub, 40, 46, 1300, 22)

    def box(self, label, x, y, w, h, color, bold=False, size=12):
        return self.add(
            f"rounded=1;arcSize=8;html=1;whiteSpace=wrap;fillColor={FILL.get(color, '#FFFFFF')};strokeColor={color};"
            f"strokeWidth=1.5;fontSize={size};{'fontStyle=1;' if bold else ''}",
            label, x, y, w, h,
        )

    def db(self, label, x, y, w=120, h=74, color=DATA):
        return self.add(
            f"shape=cylinder3;boundedLbl=1;backgroundOutline=1;size=10;html=1;whiteSpace=wrap;fillColor={FILL[color]};"
            f"strokeColor={color};strokeWidth=1.5;fontSize=11;",
            label, x, y, w, h,
        )

    def queue(self, label, x, y, w=150, h=48):
        return self.add(
            f"shape=mxgraph.basic.layered_rect;dx=8;html=1;whiteSpace=wrap;fillColor={FILL[DATA]};strokeColor={DATA};"
            "strokeWidth=1.5;fontSize=11;",
            label, x, y, w, h,
        )

    def redis(self, label, x, y, size=54):
        # Official Redis logo shape from the draw.io "mscae" / "cisco" set is not stable; use the AWS ElastiCache icon.
        return self.aws("elasticache_for_redis", label, x, y, AWS_DB, size)

    def group(self, label, x, y, w, h, color, dashed=True):
        return self.add(
            f"rounded=1;arcSize=3;html=1;fillColor=none;{'dashed=1;' if dashed else ''}strokeColor={color};strokeWidth=2;"
            f"verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontStyle=1;fontColor={color};fontSize=12;",
            label, x, y, w, h,
        )

    def aws_group(self, kind, label, x, y, w, h, stroke, dashed=False):
        icons = {"cloud": "group_aws_cloud_alt", "region": "group_region", "vpc": "group_vpc2",
                 "public": "group_security_group", "private": "group_security_group", "az": None}
        icon = icons.get(kind)
        style = (
            f"points=[];outlineConnect=0;html=1;whiteSpace=wrap;fontSize=12;fontStyle=1;container=1;collapsible=0;"
            f"recursiveResize=0;shape=mxgraph.aws4.group;grIcon=mxgraph.aws4.{icon};strokeColor={stroke};fillColor=none;"
            f"verticalAlign=top;align=left;spacingLeft=30;fontColor={stroke};{'dashed=1;' if dashed else 'dashed=0;'}"
            if icon else
            f"rounded=0;html=1;fillColor=none;dashed=1;strokeColor={stroke};verticalAlign=top;align=center;fontColor={stroke};fontSize=12;fontStyle=1;"
        )
        return self.add(style, label, x, y, w, h)

    def aws(self, res, label, x, y, color, size=54):
        return self.add(
            f"sketch=0;outlineConnect=0;fontColor=#232F3E;gradientColor=none;fillColor={color};strokeColor=#ffffff;dashed=0;"
            f"verticalLabelPosition=bottom;verticalAlign=top;align=center;html=1;fontSize=11;fontStyle=0;aspect=fixed;"
            f"shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.{res};labelBackgroundColor=#FFFFFF;",
            label, x, y, size, size,
        )

    def person(self, label, x, y):
        return self.add(
            "shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fontSize=12;"
            "strokeColor=#343A40;fillColor=#FFFFFF;",
            label, x, y, 30, 56,
        )

    def arrow(self, s, t, label="", color=GREY, dashed=False, points=None, both=False):
        return self.add(
            f"edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor={color};strokeWidth=1.5;"
            f"fontSize=10;labelBackgroundColor=#FFFFFF;{'dashed=1;' if dashed else ''}{'startArrow=block;startFill=1;' if both else ''}",
            label, edge=True, src=s, tgt=t, points=points,
        )

    def line(self, s, t, label=""):
        return self.add(f"endArrow=none;html=1;strokeColor={GREY};fontSize=10;labelBackgroundColor=#FFFFFF;", label, edge=True, src=s, tgt=t)

    def text(self, label, x, y, w=300, h=24, size=11, bold=False, color="#212529", align="left"):
        return self.add(
            f"text;html=1;whiteSpace=wrap;align={align};verticalAlign=middle;fontSize={size};fontColor={color};"
            f"{'fontStyle=1;' if bold else ''}",
            label, x, y, w, h,
        )

    def legend(self, x, y):
        self.text("Legend", x, y, 120, 20, 12, True)
        for i, (c, t) in enumerate([(OURS, "Built in this repo"), (EXT, "Outside system / user tool"),
                                    (DATA, "Data store / queue / cache"), (INFRA, "Hosting / CI / network"),
                                    (RED, "Failure path")]):
            self.add(f"rounded=1;html=1;fillColor={FILL[c]};strokeColor={c};strokeWidth=1.5;", "", x, y + 26 + i * 22, 16, 14)
            self.text(t, x + 24, y + 21 + i * 22, 190, 22, 11)

    def table(self, title, fields, x, y, color=DATA, w=240):
        h = 26 + 16 * len(fields)
        cid = self.add(
            f"swimlane;fontStyle=1;startSize=26;fillColor={FILL.get(color, '#fff')};strokeColor={color};html=1;fontSize=12;",
            title, x, y, w, h,
        )
        self.add("text;html=1;align=left;verticalAlign=top;spacingLeft=6;fontSize=10;whiteSpace=wrap;",
                 "<br>".join(fields), 0, 26, w, h - 26, parent=cid)
        return cid

    def az(self, path, label, x, y, size=50):
        return self.add(
            f"image;aspect=fixed;html=1;points=[];align=center;fontSize=11;image=img/lib/azure2/{path}.svg;"
            "verticalLabelPosition=bottom;verticalAlign=top;labelBackgroundColor=#FFFFFF;",
            label, x, y, size, size,
        )

    def phone(self, label, x, y, color=OURS):
        return self.add(
            f"shape=mxgraph.android.phone2;strokeWidth=2;html=1;fillColor={FILL[color]};strokeColor={color};"
            "verticalLabelPosition=bottom;verticalAlign=top;fontSize=11;whiteSpace=wrap;",
            label, x, y, 50, 90,
        )

    def state(self, label, x, y, color=OURS, w=150, h=50):
        return self.add(
            f"rounded=1;arcSize=30;html=1;whiteSpace=wrap;fillColor={FILL[color]};strokeColor={color};fontSize=11;",
            label, x, y, w, h,
        )

    def dot(self, x, y):
        return self.add("ellipse;html=1;fillColor=#212529;strokeColor=none;", "", x, y, 20, 20)

    def xml(self):
        edges = [c for c in self.cells if 'edge="1"' in c]
        others = [c for c in self.cells if 'edge="1"' not in c]
        body = '<mxCell id="0"/><mxCell id="1" parent="0"/>' + "".join(edges + others)
        return (
            f'<diagram id="{self.key}" name="{escape(self.name)}"><mxGraphModel dx="{self.w}" dy="{self.h}" grid="1" gridSize="10" '
            f'guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="{self.w}" '
            f'pageHeight="{self.h}" math="0" shadow="0"><root>{body}</root></mxGraphModel></diagram>'
        )


pages = []


def msg(p, xs, a, b, label, y, color="#212529"):
    p.add(f"endArrow=block;endFill=1;html=1;strokeColor={color};fontSize=10;labelBackgroundColor=#FFFFFF;fontColor={color};", label, edge=True)
    p.cells[-1] = p.cells[-1].replace('<mxGeometry relative="1" as="geometry"></mxGeometry>',
        f'<mxGeometry relative="1" as="geometry"><mxPoint x="{xs[a]}" y="{y}" as="sourcePoint"/><mxPoint x="{xs[b]}" y="{y}" as="targetPoint"/></mxGeometry>')


def lifelines(p, cols, top=90, gap=270, x0=60, height=780):
    xs = []
    for i, (n, c) in enumerate(cols):
        x = x0 + i * gap
        xs.append(x + 90)
        p.box(f"<b>{n}</b>", x, top, 180, 40, c)
        p.add(f"line;strokeWidth=1;direction=south;html=1;dashed=1;strokeColor={GREY};", "", x + 89, top + 40, 2, height)
    return xs


# ---------- 1. Context ----------
p = Page("ctx", "1 System context", 1450, 700)
p.title("System context (C4 level 1)", "One docker compose command: Android emulators, a podcast feed, a wiki and a browser grid")
qa = p.person("QA engineer", 60, 170)
dev = p.person("Developer (PR)", 60, 440)
lab = p.box("<b>Mobile and browser lab</b><br>Docker Compose: emulators per Android version,<br>Selenium Grid, feed server, MediaWiki", 400, 280, 360, 110, OURS)
gha = p.box("<b>GitHub Actions</b><br>KVM Linux runners (matrix per version)<br>macOS runner for iOS (manual)", 400, 100, 360, 70, INFRA)
ap = p.box("<b>AntennaPod</b> (GPL-3.0)<br>built from source at 3.13.0", 900, 140, 280, 60, EXT)
mw = p.box("<b>MediaWiki 1.47</b><br>self-hosted", 900, 300, 280, 60, EXT)
ios = p.box("<b>Wikipedia for iOS</b><br>built from source", 900, 460, 280, 60, EXT)
p.arrow(qa, lab, "docker compose up, run suites")
p.arrow(dev, gha, "push / PR", points=[(140, 135)])
p.arrow(gha, lab, "same compose file per job")
p.arrow(lab, ap, "Appium UiAutomator2", points=[(830, 310), (830, 170)])
p.arrow(lab, mw, "WebDriver via Grid")
p.arrow(gha, ios, "XCUITest (macOS)", dashed=True, points=[(1300, 135), (1300, 490)])
p.legend(1200, 140)
pages.append(p)

# ---------- 2. Containers ----------
p = Page("cnt", "2 Containers", 1650, 900)
p.title("Containers (compose.yaml)", "Network 10.77.0.0/24; the emulators reach the feed by IP (they cannot use Docker DNS)")
p.group("Android profile: one container per version, Appium 3 inside, /dev/kvm", 40, 100, 760, 560, INFRA)
emus = []
for i, (n, api) in enumerate([("10", 29), ("11", 30), ("12", 32), ("13", 33), ("14", 34), ("15", 35)]):
    emus.append(None)
    emus[-1] = p.box(f"<b>android-{n}</b><br>API {api}, Galaxy S10<br>:47{10 + int(n) - 10:02d}", 70 + (i % 3) * 240, 150 + (i // 3) * 130, 210, 90, OURS)
p.box("<b>android-11-tablet</b><br>Pixel C", 70, 430, 210, 70, OURS)
p.box("<b>android-14-tablet</b><br>Pixel C", 310, 430, 210, 70, OURS)
feed = p.box("<b>feed</b> (nginx) 10.77.0.10<br>feed.xml, 3 episodes, APK", 520, 560, 260, 60, DATA)
runner = p.box("<b>WebdriverIO runner</b><br>one capability per device, parallel<br>video per test, results JSONL", 880, 150, 320, 80, OURS)
p.group("Web profile", 860, 300, 740, 520, INFRA)
hub = p.box("<b>Selenium Hub 4.55</b> :4444", 900, 350, 260, 50, OURS)
nodes = []
for i, b in enumerate(["chrome", "firefox", "edge"]):
    nodes.append(p.box(f"node-{b}", 900 + i * 230, 450, 200, 50, OURS))
    p.box(f"video ({b})<br>one mp4 per session", 900 + i * 230, 540, 200, 60, DATA)
mw = p.box("<b>MediaWiki 1.47</b> + MariaDB 11.8<br>installed and seeded by a one-shot job", 900, 660, 400, 60, EXT)
rep = p.box("<b>report/build.mjs</b><br>pass/fail grid HTML + job summary", 1260, 150, 300, 80, OURS)
p.arrow(runner, hub, "WebDriver")
p.arrow(runner, emus[2], "Appium (one session per device)")
p.arrow(nodes[0], mw, "", points=[(860, 475), (860, 690)])
p.text("each node opens the wiki", 1300, 630, 260, 20, 10)
p.arrow(runner, rep, "results/*.jsonl")
p.text("Appium in each emulator fetches the APK from feed, and AntennaPod subscribes to feed.xml.", 40, 680, 760, 22, 11)
pages.append(p)

# ---------- 3. Deployment ----------
p = Page("dep", "3 Deployment (CI)", 1500, 760)
p.title("Where it runs", "Local: Docker Desktop with KVM (WSL2). CI: GitHub-hosted runners, one per device")
p.group("GitHub Actions: lab.yml", 40, 100, 900, 600, INFRA)
apk = p.box("<b>apk</b> job<br>JDK 21 + SDK 36 container, gradle cache", 80, 150, 300, 70, OURS)
for i, n in enumerate(["10", "11", "12", "13", "14", "15", "11 tablet", "14 tablet"]):
    p.box(f"android {n}<br><small>ubuntu-24.04, KVM</small>", 80 + (i % 4) * 210, 290 + (i // 4) * 100, 190, 70, OURS)
web = p.box("<b>web</b> job<br>compose web profile", 80, 520, 300, 60, OURS)
rep = p.box("<b>report</b> job<br>grid + summary", 520, 520, 300, 60, OURS)
p.arrow(apk, rep, "", dashed=True, points=[(700, 185), (700, 520)])
p.group("ios.yml (manual)", 1000, 100, 440, 300, INFRA)
p.box("<b>macos-15</b> runner<br>xcodebuild Wikipedia (no signing)<br>Appium XCUITest, iPhone simulator", 1030, 160, 380, 90, EXT)
p.text("macOS minutes bill on private repos: dispatch only, owner's yes first.", 1030, 280, 380, 40, 11, color="#C92A2A")
pages.append(p)

# ---------- 4. Data flow ----------
p = Page("flow", "4 Data flow", 1650, 620)
p.title("One run: from source to a pass/fail grid", "Every artifact is kept: APK, per-test video, screenshots on failure, results, report")
steps = [("AntennaPod 3.13.0<br>source", EXT), ("Gradle in a container<br>assembleFreeDebug", OURS), ("antennapod.apk<br>served by feed", DATA),
         ("Appium installs it<br>on each emulator", OURS), ("Journey: subscribe,<br>download, play, rotate", OURS), ("mp4 per test +<br>results JSONL", DATA), ("report/build.mjs<br>grid + summary", OURS)]
prev = None
for i, (label, color) in enumerate(steps):
    x = 30 + i * 230
    b = p.db(label, x, 150, 200, 100) if color == DATA else p.box(label, x, 160, 200, 80, color)
    if prev:
        p.arrow(prev, b, "")
    prev = b
p.text("Web: WebdriverIO -> Selenium Hub -> Chrome / Firefox / Edge nodes -> MediaWiki; recorders write one mp4 per session.", 30, 330, 1500, 22, 11)
pages.append(p)

# ---------- 5. Sequence ----------
p = Page("seq", "5 Sequence", 1650, 900)
p.title("Sequence: one device job, with the failure paths", "A failed test still leaves a video, a screenshot and a result row")
cols = [("CI job", INFRA), ("compose", INFRA), ("emulator + Appium", OURS), ("WebdriverIO", OURS), ("feed", DATA)]
xs = lifelines(p, cols, top=90, gap=300, x0=60, height=760)
y = 170
for a, b, label, c in [(0, 1, "up --wait feed android-N", "#212529"), (1, 2, "start; healthcheck: boot_completed + Appium port", "#212529"),
                       (2, 1, "healthy (60-120 s)", GREY), (0, 3, "wdio run (DEVICES=android-N)", "#212529"), (3, 2, "new session (app = feed URL)", "#212529"),
                       (2, 4, "GET /apk/antennapod.apk", "#212529"), (3, 2, "startRecordingScreen", "#212529"), (2, 4, "GET /feed.xml, episode-1.mp3", "#212529"),
                       (3, 2, "assert: Pause shown, progress moves", "#212529"), (2, 3, "element not found (timeout)", "#C92A2A"), (3, 2, "stopRecordingScreen, screenshot", "#212529")]:
    msg(p, xs, a, b, label, y, c)
    y += 52
p.text("The result row records the error; the grid marks the cell red and links the video. Emulator never healthy: compose --wait fails, logs printed.", 60, y + 10, 1300, 22, 11, color="#C92A2A")
pages.append(p)

# ---------- 6. Use cases ----------
p = Page("uc", "6 Use cases", 1400, 700)
p.title("Use cases", "")
qa = p.person("QA engineer", 60, 220)
ci = p.person("CI", 1220, 220)
p.group("Lab", 300, 90, 820, 560, OURS)
for i, c in enumerate(["Start the whole lab with one command", "Run the journey on one Android version", "Run every version and form factor in parallel",
                       "Run the web suite on Chrome, Firefox, Edge", "Watch a device live (noVNC :60xx)", "Open the pass/fail grid and a failing video",
                       "Run iOS on a macOS runner (approved)", "Build the app under test from source"]):
    e = p.add(f"ellipse;whiteSpace=wrap;html=1;fillColor=#E7F5FF;strokeColor={OURS};fontSize=11;", c, 420, 120 + i * 63, 580, 46)
    p.line(qa if i in (0, 1, 3, 4, 5) else ci, e)
pages.append(p)

# ---------- 7. Modules ----------
p = Page("mod", "7 Modules", 1500, 700)
p.title("Repository layout", "")
p.table("apk-builder/", ["Dockerfile: Temurin 21, SDK 36", "build.sh: clone tag, assembleFreeDebug"], 60, 130, OURS, 340)
p.table("android/", ["wdio.conf.ts: capability per device", "tests/antennapod.spec.ts: the journey", "scripts/inspect.mjs: element tree per step"], 460, 130, OURS, 380)
p.table("web/", ["wdio.conf.ts: Selenium Grid", "tests/mediawiki.spec.ts", "mediawiki/install.sh, pages.xml"], 900, 130, OURS, 360)
p.table("ios/", ["wdio.conf.ts: XCUITest", "tests/wikipedia.spec.ts"], 60, 380, OURS, 340)
p.table("feed/", ["feed.xml, 3 generated tone episodes", "nginx.conf (feed + APK)"], 460, 380, DATA, 380)
p.table("report/ + .github/", ["build.mjs: grid + summary", "lab.yml (matrix), ios.yml (manual)"], 900, 380, INFRA, 360)
pages.append(p)

# ---------- 8. Results model ----------
p = Page("erd", "8 Results model", 1400, 640)
p.title("Results model (no database: JSON Lines per device)", "artifacts/results/<device>.jsonl; the last row per test wins (retries)")
dev = p.table("device", ["name (android-14, web-firefox, ios-18.5)", "api (29-35) or browser + version", "formFactor (phone, tablet, desktop)"], 60, 140, DATA, 360)
res = p.table("result row", ["device FK", "suite, test", "passed", "durationMs", "error (first line)", "video (mp4 path)", "session (web)"], 520, 140, DATA, 320)
vid = p.table("artifacts", ["videos/<device>/<test>.mp4", "web-videos/<session>.mp4", "web-shots/*.png (failures)", "report/index.html, summary.md"], 940, 140, DATA, 380)
p.arrow(res, dev, "")
p.arrow(res, vid, "")
pages.append(p)

# ---------- 9. State machine ----------
p = Page("st", "9 State machines", 1600, 560)
p.title("Emulator container and test cell states", "")
s1 = p.state("created", 60, 200, INFRA)
s2 = p.state("booting", 260, 200)
s3 = p.state("healthy", 460, 200, DATA)
s4 = p.state("session open", 660, 200)
s5 = p.state("recording", 860, 200)
s6 = p.state("pass", 1080, 130, DATA)
s7 = p.state("fail<br>(video + screenshot)", 1080, 290, EXT)
s8 = p.state("unhealthy", 260, 380, EXT)
p.arrow(s1, s2, "start")
p.arrow(s2, s3, "boot_completed + :4723")
p.arrow(s2, s8, "60 retries")
p.arrow(s3, s4, "new session")
p.arrow(s4, s5, "beforeTest")
p.arrow(s5, s6, "assertions hold")
p.arrow(s5, s7, "timeout / mismatch")
p.arrow(s6, s5, "next test", points=[(1155, 100), (935, 100)])
p.legend(1350, 100)
pages.append(p)

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text('<mxfile host="generate_diagrams.py">' + "".join(pg.xml() for pg in pages) + "</mxfile>\n", encoding="utf-8")
print(f"wrote {OUT} ({len(pages)} pages)")
