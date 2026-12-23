"""重新生成网页字体：python3 tools/fonts.py NotoSansSC.ttf BarlowCondensed-ExtraBold.ttf
只保留网页里用到的字，改了页面文字后重跑一次。原字体来自 github.com/google/fonts，需要 pip install fonttools brotli。"""
import io, pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parent.parent
noto, barlow = sys.argv[1:3]
ascii_ = ''.join(map(chr, range(32, 127)))


def save(font, text, out):
    opt = subset.Options(flavor='woff2', layout_features=['*'])
    s = subset.Subsetter(opt)
    s.populate(text=text)
    s.subset(font)
    subset.save_font(font, str(out), opt)
    print(out.relative_to(ROOT), out.stat().st_size)


# 字重从 400 起，去掉更细的部分；先存成完整文件再裁字，避免两步互相影响
buf = io.BytesIO()
instancer.instantiateVariableFont(TTFont(noto), {'wght': (400, 900)}).save(buf)
regular = buf.getvalue()

for name in ('classic-red', 'us-dark'):
    src = ROOT / name
    text = ascii_ + ''.join(p.read_text('utf-8') for ext in ('js', 'html') for p in src.glob('*.' + ext))
    # 球员姓名里的拉丁字母重音符号
    text += ''.join(map(chr, range(0xC0, 0x180))) + '·–—‘’“”…′″'
    save(TTFont(io.BytesIO(regular)), text, src / 'NotoSansSC.woff2')
    save(TTFont(barlow), ascii_, src / 'BarlowCondensed.woff2')
