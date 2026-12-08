#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build-fonts.py — 重建 assets/vendor/fonts/（網站字型）

為什麼有這支腳本
  網站用 4 組 Google Fonts：Noto Serif TC（500／900）、Cinzel Decorative 700、Cormorant Garamond 600（正體＋斜體）。
  為了不依賴外部服務，字型自行託管；中文字型很大（整套約 7MB），所以只保留「網站實際會用到的字」，
  合併成少數幾個檔案，而不是上百個切片。

產生的檔案（全部在 assets/vendor/fonts/）
  noto-serif-tc-core.woff2   UI 介面文字用到的字（每次造訪都會載入）
  noto-serif-tc-more.woff2   資料文字（物品名稱等）＋台灣常用字（只有畫面真的出現這些字時才會載入）
  cinzel-decorative-700.woff2、cormorant-garamond-600.woff2、cormorant-garamond-600-italic.woff2（英文字型，很小）
  fonts.css                  @font-face（含 unicode-range）
  LICENSES.txt               三套字型的 SIL OFL 授權（散布時必須保留）

什麼時候要重新執行
  網站新增了文字（新頁面、新資料）之後。沒有重跑也不會壞：沒收錄的字會自動用系統襯線字型顯示，只是字體不一致。
  執行 `python tools/build-fonts.py --check` 可以只檢查、不改檔：列出網站用到但字型沒收錄的字。

用法（在專案根目錄）
  pip install fonttools brotli          # 只需要裝一次
  python tools/build-fonts.py            # 重建
  python tools/build-fonts.py --check    # 只檢查有沒有缺字
  python tools/build-fonts.py --force    # 沒有新字也強制重建

自動執行
  .github/workflows/rebuild-fonts.yml 每週一（資料更新之後）自動跑這支腳本；沒有新字就什麼都不做，有新字才重建並自動提交。
  所以平常不需要手動執行。
  python tools/build-fonts.py --no-common  # 不放台灣常用字（more 檔案約少 1MB，但新文字更容易缺字）

需要網路（第一次下載官方字型，之後使用暫存）。字型來源：github.com/google/fonts（SIL OFL 1.1）。
"""
import argparse, io, os, re, sys, tempfile, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'vendor', 'fonts')
CACHE = os.path.join(tempfile.gettempdir(), 'ffxivtc-fonts')
RAW = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'

# ── 設定 ─────────────────────────────────────────────
# 掃描哪些檔案找「網站用到的字」
SCAN_EXT = ('.html', '.js', '.css', '.json')
SKIP_DIRS = {'.git', 'node_modules', 'tools', 'scripts', 'vendor'}
# 這些是「資料」而不是介面文字：它們的字放進 more 檔案（用到才載入），其餘放進 core
DATA_PATTERNS = [r'^data/', r'^js/item-names-', r'-data\.js$', r'^js/items\.js$',
                 r'^js/craft-(foods|consumables|action-names)\.js$']
# 英文字型只留拉丁字母與常用符號
LATIN = ('U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,'
         'U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')
# 不論有沒有掃到，都一定收錄的符號（ASCII、標點、全形、箭頭、幾何形狀）
ALWAYS = [(0x20, 0x7E), (0xA0, 0xFF), (0x2000, 0x206F), (0x2190, 0x21FF), (0x25A0, 0x25FF),
          (0x3000, 0x303F), (0xFF00, 0xFFEF)]


def fetch(path):
    os.makedirs(CACHE, exist_ok=True)
    local = os.path.join(CACHE, path.replace('/', '__').replace('[', '').replace(']', ''))
    if not os.path.exists(local):
        url = RAW + path.replace('[', '%5B').replace(']', '%5D')
        print('  下載', url)
        urllib.request.urlretrieve(url, local)
    return local


def big5_common():
    """台灣常用字（Big5 常用字區 A440–C67E，約 5400 字）"""
    out = set()
    for a in range(0xA4, 0xC7):
        for b in list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)):
            if 0xA440 <= (a << 8 | b) <= 0xC67E:
                try:
                    out.add(bytes([a, b]).decode('big5'))
                except UnicodeDecodeError:
                    pass
    return out


def scan_site():
    core, data = set(), set()
    pats = [re.compile(p) for p in DATA_PATTERNS]
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [d for d in dn if d not in SKIP_DIRS]
        for f in fn:
            if not f.endswith(SCAN_EXT):
                continue
            full = os.path.join(dp, f)
            rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
            try:
                text = open(full, encoding='utf-8').read()
            except (UnicodeDecodeError, OSError):
                continue
            chars = {c for c in text if ord(c) > 0x7F}
            (data if any(p.search(rel) for p in pats) else core).update(chars)
    return core, data


def ranges(cps):
    """把碼位集合壓成 unicode-range 字串"""
    cps = sorted(set(cps)); out = []; i = 0
    while i < len(cps):
        j = i
        while j + 1 < len(cps) and cps[j + 1] == cps[j] + 1:
            j += 1
        out.append('U+%04X' % cps[i] if i == j else 'U+%04X-%04X' % (cps[i], cps[j]))
        i = j + 1
    return ','.join(out)


def subset_to(src, cps, dst, wght=None, wght_range=None):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    font = TTFont(src)
    if wght is not None:
        font = instancer.instantiateVariableFont(font, {'wght': wght})          # 固定成單一字重
    elif wght_range is not None:
        font = instancer.instantiateVariableFont(font, {'wght': wght_range})    # 只留需要的字重範圍
    if wght is not None or wght_range is not None:                              # 先存進記憶體再重新載入，否則子集化會因延遲載入的變化資料出錯
        buf = io.BytesIO(); font.save(buf); buf.seek(0); font = TTFont(buf)
    opt = subset.Options()
    opt.layout_features = ['*']; opt.notdef_outline = True; opt.name_IDs = ['*']
    opt.drop_tables += ['DSIG']
    s = subset.Subsetter(opt); s.populate(unicodes=sorted(cps)); s.subset(font)
    font.flavor = 'woff2'; font.save(dst)
    return os.path.getsize(dst)



def make_css(core, more):
    css = ['/* 自行託管字型（取代 Google Fonts）。由 tools/build-fonts.py 自動產生，請勿手改；要更新請重新執行該腳本。\n'
           '   授權：三套字型皆為 SIL Open Font License 1.1，全文見 LICENSES.txt。 */\n']
    for w in (500, 900):                            # 同一個可變字型檔，用兩個 @font-face 各取一個字重（外觀與原本 Google 版一致）
        for name, chars in (('core', core), ('more', more)):
            css.append("@font-face{font-family:'Noto Serif TC';font-style:normal;font-weight:%d;font-display:swap;"
                       "src:url(./noto-serif-tc-%s.woff2) format('woff2');unicode-range:%s}\n"
                       % (w, name, ranges(ord(c) for c in chars)))
    css.append("@font-face{font-family:'Cinzel Decorative';font-style:normal;font-weight:700;font-display:swap;"
               "src:url(./cinzel-decorative-700.woff2) format('woff2');unicode-range:%s}\n" % LATIN)
    css.append("@font-face{font-family:'Cormorant Garamond';font-style:normal;font-weight:600;font-display:swap;"
               "src:url(./cormorant-garamond-600.woff2) format('woff2');unicode-range:%s}\n" % LATIN)
    css.append("@font-face{font-family:'Cormorant Garamond';font-style:italic;font-weight:600;font-display:swap;"
               "src:url(./cormorant-garamond-600-italic.woff2) format('woff2');unicode-range:%s}\n" % LATIN)
    return ''.join(css)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='只檢查缺字，不改任何檔案')
    ap.add_argument('--force', action='store_true', help='即使沒有新字也強制重建')
    ap.add_argument('--no-common', action='store_true', help='不收錄台灣常用字')
    a = ap.parse_args()

    core_chars, data_chars = scan_site()
    always = {chr(c) for lo, hi in ALWAYS for c in range(lo, hi + 1)}
    common = set() if a.no_common else big5_common()
    core = core_chars | always
    more = (data_chars | common) - core
    print('介面用字 core: %d 字；資料／常用字 more: %d 字' % (len(core), len(more)))

    if a.check:
        # 對照「目前已部署的 fonts.css」，而不是對照剛掃描出來的結果（那樣永遠不會缺字）
        css_path = os.path.join(OUT, 'fonts.css')
        if not os.path.exists(css_path):
            print('找不到 assets/vendor/fonts/fonts.css，請先執行不加 --check 的版本。'); return 1
        first = open(css_path, encoding='utf-8').read().split("font-family:'Cinzel")[0]
        deployed = set()
        for lo, _, hi in re.findall(r'U\+([0-9A-Fa-f]+)(-([0-9A-Fa-f]+))?', first):
            deployed.update(range(int(lo, 16), int((hi or lo), 16) + 1))
        missing = sorted(c for c in (core_chars | data_chars) if ord(c) not in deployed)
        print('缺字（網站有用到、但目前字型沒收錄，會退回系統字型）：', ''.join(missing) if missing else '無')
        return 1 if missing else 0

    css_path = os.path.join(OUT, 'fonts.css')
    if not a.force and os.path.exists(css_path) and open(css_path, encoding='utf-8').read() == make_css(core, more) \
            and all(os.path.exists(os.path.join(OUT, f)) for f in ('noto-serif-tc-core.woff2', 'noto-serif-tc-more.woff2', 'LICENSES.txt')):
        print('字型已涵蓋網站目前用到的所有字，不用重建。（要強制重建請加 --force）')
        return

    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):                       # 清掉舊檔，確保資料夾只剩最新產物
        os.remove(os.path.join(OUT, f))

    print('處理 Noto Serif TC …（可變字型，約需 1 分鐘）')
    noto = fetch('notoseriftc/NotoSerifTC[wght].ttf')
    sizes = {}
    for name, chars in (('core', core), ('more', more)):
        dst = os.path.join(OUT, 'noto-serif-tc-%s.woff2' % name)
        sizes[name] = subset_to(noto, {ord(c) for c in chars}, dst, wght_range=(500, 900))
        print('  noto-serif-tc-%s.woff2  %.2f MB' % (name, sizes[name] / 1e6))

    latin_cps = set()
    for part in LATIN.split(','):
        lo, _, hi = part[2:].partition('-')
        latin_cps.update(range(int(lo, 16), int(hi or lo, 16) + 1))
    jobs = [('cinzel-decorative-700.woff2', 'cinzeldecorative/CinzelDecorative-Bold.ttf', None),
            ('cormorant-garamond-600.woff2', 'cormorantgaramond/CormorantGaramond[wght].ttf', 600),
            ('cormorant-garamond-600-italic.woff2', 'cormorantgaramond/CormorantGaramond-Italic[wght].ttf', 600)]
    for fn, path, w in jobs:
        sz = subset_to(fetch(path), latin_cps, os.path.join(OUT, fn), wght=w)
        print('  %s  %.0f KB' % (fn, sz / 1024))

    open(os.path.join(OUT, 'fonts.css'), 'w', encoding='utf-8').write(make_css(core, more))

    lic = []
    for title, d in (('Noto Serif TC', 'notoseriftc'), ('Cinzel Decorative', 'cinzeldecorative'),
                     ('Cormorant Garamond', 'cormorantgaramond')):
        lic.append('=' * 70 + '\n%s — SIL Open Font License 1.1\n' % title + '=' * 70 + '\n')
        lic.append(open(fetch(d + '/OFL.txt'), encoding='utf-8').read() + '\n\n')
    open(os.path.join(OUT, 'LICENSES.txt'), 'w', encoding='utf-8').write(''.join(lic))
    print('完成。assets/vendor/fonts/ 共', len(os.listdir(OUT)), '個檔案。')


if __name__ == '__main__':
    sys.exit(main())
