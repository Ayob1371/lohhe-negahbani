#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_board_app.py — ساخت نسخه نهایی تک‌فایلی لوحه نگهبانی + بسته PWA."""
import base64, json, os, re, urllib.request

# برای اجرا در CI کافی است LOHHE_BASE=مسیر مخزن ست شود؛
# فایل‌های vendor اگر نباشند از CDN با نسخه‌ی قفل‌شده دانلود می‌شوند.
BASE = os.environ.get("LOHHE_BASE", "/home/z/my-project")
APP = f"{BASE}/scripts/app"
VENDOR = f"{BASE}/vendor"
OUT = os.environ.get("LOHHE_OUT", f"{BASE}/download")
PAGES = os.environ.get("LOHHE_PAGES", f"{BASE}/cf-pages")

CDN = {
    "html2canvas.min.js": "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
    "jspdf.umd.min.js": "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js",
    "xlsx.full.min.js": "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
    "Vazirmatn-Regular.woff2": "https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2",
    "Vazirmatn-Bold.woff2": "https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Bold.woff2",
}

def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()

def b64(p):
    with open(p, "rb") as f:
        return base64.b64encode(f.read()).decode()

def vendor(name):
    """خواندن فایل vendor؛ اگر نبود از CDN دانلود و کش می‌شود."""
    p = f"{VENDOR}/{name}"
    if not os.path.exists(p):
        os.makedirs(VENDOR, exist_ok=True)
        url = CDN[name]
        print(f"VENDOR download: {name} from {url}")
        urllib.request.urlretrieve(url, p)
    return read(p) if os.path.splitext(name)[1] != ".woff2" else b64(p)

# ---------- ۱) CSS با فونت داخل‌سازی‌شده ----------
css = read(f"{APP}/styles.css")
css = css.replace("__FONT_REG__", vendor("Vazirmatn-Regular.woff2"))
css = css.replace("__FONT_BOLD__", vendor("Vazirmatn-Bold.woff2"))

# ---------- ۲) آیکون‌ها ----------
IC = {
    "IC_GRID": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 3v18"/></svg>',
    "IC_PERSON": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
    "IC_CHART": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    "IC_GEAR": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>',
    "IC_RIGHT": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>',
    "IC_LEFT": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
    "IC_X": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    "IC_SEARCH": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    "IC_EDIT": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z"/></svg>',
    "IC_TRASH": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
    "IC_PLUS": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    "IC_COPY": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    "IC_PDF": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>',
    "IC_XLS": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10M15 10v10"/></svg>',
    "IC_IMG": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 19l5-5 3 3 4-4 4 4"/></svg>',
    "IC_PRINT": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 8V3h10v5M5 8h14a2 2 0 0 1 2 2v6h-4v5H7v-5H3v-6a2 2 0 0 1 2-2z"/></svg>',
    "IC_UPLOAD": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/></svg>',
    "IC_DOWN": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/></svg>',
    "IC_SLIDERS": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h13"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18.5" cy="18" r="2"/></svg>',
    "IC_CHECK": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    "IC_ERASER": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 20H8L3 15a2 2 0 0 1 0-3l8-8a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-6 6"/><path d="M8 20l7-7"/></svg>',
}

# ---------- ۳) مونتاژ HTML ----------
html = read(f"{APP}/template.html")
for k, v in IC.items():
    html = html.replace("__" + k + "__", v)

libs = "".join([
    "<script>\n" + vendor("html2canvas.min.js") + "\n</script>\n",
    "<script>\n" + vendor("jspdf.umd.min.js") + "\n</script>\n",
    "<script>\n" + vendor("xlsx.full.min.js") + "\n</script>\n",
])

app_js = read(f"{APP}/app.js")
html = html.replace("/*__FONT_CSS__*/", "").replace("/*__APP_CSS__*/", css)
html = html.replace("/*__APP_JS__*/", app_js)
html = html.replace("<!--__LIBS__-->", libs)

os.makedirs(OUT, exist_ok=True)
os.makedirs(PAGES, exist_ok=True)
offline_path = f"{OUT}/lohhe-negahbani.html"
with open(offline_path, "w", encoding="utf-8") as f:
    f.write(html)
with open(f"{PAGES}/index.html", "w", encoding="utf-8") as f:
    f.write(html)

# ---------- ۴) PWA: manifest + sw + آیکون ----------
manifest = {
    "name": "لوحه نگهبانی",
    "short_name": "لوحه",
    "description": "سامانه تنظیم لوحه نگهبانی ماهانه با خروجی PDF، Excel و عکس",
    "lang": "fa",
    "dir": "rtl",
    "start_url": "./index.html",
    "scope": "./",
    "display": "standalone",
    "background_color": "#eef2f7",
    "theme_color": "#10314d",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}
with open(f"{PAGES}/manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)

sw = """'use strict';
const V = 'lohhe-v10';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))).then(() => self.clients.claim())
  ));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(V).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
"""
with open(f"{PAGES}/sw.js", "w", encoding="utf-8") as f:
    f.write(sw)

# آیکون با PIL: پس‌زمینه سرمه‌ای + سپر طلایی با جدول
def make_icons():
    from PIL import Image, ImageDraw
    for size, maskable in ((192, False), (512, False), (512, True)):
        im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        r = int(size * 0.22) if not maskable else 0
        # پس‌زمینه سرمه‌ای
        d.rounded_rectangle([0, 0, size, size], radius=r, fill=(16, 49, 77, 255))
        s = size
        cx, cy = s / 2, s / 2
        w = s * (0.80 if maskable else 0.62)   # سپر
        top = cy - w * 0.5
        bot = cy + w * 0.52
        sh = w
        shield = [
            (cx - sh / 2, top + sh * 0.10),
            (cx + sh / 2, top + sh * 0.10),
            (cx + sh / 2, cy - sh * 0.05),
            (cx, bot),
            (cx - sh / 2, cy - sh * 0.05),
        ]
        d.polygon(shield, fill=(232, 177, 63, 255))
        lw = max(2, int(s * 0.02))
        # جدول داخل سپر
        gx0, gx1 = cx - sh * 0.30, cx + sh * 0.30
        gy0, gy1 = top + sh * 0.24, cy - sh * 0.16
        for i in range(4):
            y = gy0 + (gy1 - gy0) * i / 3
            d.line([gx0, y, gx1, y], fill=(16, 49, 77, 255), width=lw)
        for i in range(3):
            x = gx0 + (gx1 - gx0) * i / 2
            d.line([x, gy0, x, gy1], fill=(16, 49, 77, 255), width=lw)
        # ستون تاریخ (سمت راست)
        xcol = cx + sh * 0.30
        d.line([xcol, gy0, xcol, gy1], fill=(16, 49, 77, 255), width=lw)
        d.line([cx - sh * 0.30, gy0, cx + sh * 0.30, gy0], fill=(16, 49, 77, 255), width=lw)
        if maskable:
            d.rectangle([0, 0, s - 1, s - 1], outline=(232, 177, 63, 255), width=max(2, int(s * 0.015)))
        name = "icon-maskable-512.png" if maskable else f"icon-{size}.png"
        im.save(f"{PAGES}/{name}")

make_icons()

print("OFFLINE:", offline_path, os.path.getsize(offline_path), "bytes")
print("PAGES DIR:")
for f in sorted(os.listdir(PAGES)):
    print("  ", f, os.path.getsize(f"{PAGES}/{f}"))
print("BUILD_DONE")
