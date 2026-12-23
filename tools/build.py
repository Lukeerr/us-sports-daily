"""打包：python3 tools/build.py
每个版本生成一个单文件网页（Mac、Windows 通用）和一个浏览器插件压缩包，放在 dist/。"""
import base64, pathlib, re, shutil, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
DIST.mkdir(exist_ok=True)

for name in ('classic-red', 'us-dark'):
    src = ROOT / name
    css = re.sub(r'url\((\w+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((src / m[1]).read_bytes()).decode() + ')', (src / 'style.css').read_text('utf-8'))
    html = (src / 'index.html').read_text('utf-8').replace('<link rel="stylesheet" href="style.css">', f'<style>{css}</style>')
    html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>' + (src / m[1]).read_text('utf-8') + '</script>', html)
    if 'data:font' not in html or '<script src=' in html:
        raise SystemExit(f'{name}: 打包不完整')
    (DIST / f'{name}.html').write_text(html, 'utf-8')
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copytree(src, pathlib.Path(tmp) / name)
        shutil.make_archive(str(DIST / f'{name}-extension'), 'zip', tmp, name)
    print('已生成', name)
