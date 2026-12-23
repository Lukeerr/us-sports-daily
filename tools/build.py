"""打包：python3 tools/build.py
每张网页都生成不依赖其他文件的版本（Mac、Windows 通用），另外给每个版本打一个浏览器插件压缩包，放在 dist/。
红白版有四张网页（含手机版 m.html），互相有链接，要放在同一个文件夹里。"""
import base64, pathlib, re, shutil, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
DIST.mkdir(exist_ok=True)

for name in ('classic-red', 'us-dark'):
    src = ROOT / name
    css = re.sub(r'url\((\w+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((src / m[1]).read_bytes()).decode() + ')', (src / 'style.css').read_text('utf-8'))
    (DIST / name).mkdir(exist_ok=True)
    for page in sorted(src.glob('*.html')):
        html = page.read_text('utf-8').replace('<link rel="stylesheet" href="style.css">', f'<style>{css}</style>')
        mobile = page.name == 'm.html'  # 手机版用系统字体，样式单独一份
        if mobile:
            html = html.replace('<link rel="stylesheet" href="m.css">', '<style>' + (src / 'm.css').read_text('utf-8') + '</style>')
            html = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>', '', html)
        html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>' + (src / m[1]).read_text('utf-8') + '</script>', html)
        if ('data:font' not in html and not mobile) or '<script src=' in html or 'rel="stylesheet"' in html:
            raise SystemExit(f'{name}/{page.name}: 打包不完整')
        (DIST / name / page.name).write_text(html, 'utf-8')
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copytree(src, pathlib.Path(tmp) / name)
        shutil.make_archive(str(DIST / f'{name}-extension'), 'zip', tmp, name)
    print('已生成', name)
