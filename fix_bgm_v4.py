# -*- coding: utf-8 -*-
"""
批量修复所有 HTML 页面的 BGM（语法正确版）：
  - index/login/register/student-dashboard → WiseDigitalEmissary.mp3
  - student-match3/student-pet            → WiseDigitalEmissary2.mp3
  - BGM 音量 0.2（较小），音效不受影响
  - 保留所有原有音效代码不动
直接在服务器上运行。
"""
import re, os

BASE = '/root/classroom-system/public'

pages = {
    'index.html':             'WiseDigitalEmissary.mp3',
    'login.html':             'WiseDigitalEmissary.mp3',
    'register.html':          'WiseDigitalEmissary.mp3',
    'student-dashboard.html': 'WiseDigitalEmissary.mp3',
    'student-match3.html':   'WiseDigitalEmissary2.mp3',
    'student-pet.html':      'WiseDigitalEmissary2.mp3',
}

def clean_html(h):
    # 删所有旧的 BGM 相关代码（避免重复）
    h = re.sub(r'<!--\s*BGM.*?</script>\s*', '', h, flags=re.DOTALL)
    h = re.sub(r'<audio\s+id="bgm-audio"[^>]*></audio>\s*', '', h)
    h = re.sub(r'<button\s+id="bgm-btn"[^>]*>.*?</button>\s*', '', h, flags=re.DOTALL)
    h = re.sub(
        r'<script>\s*var\s+(GameBGM|BGM)\s*=\s*\(function\s*\(\)\s*\{.*?</script>\s*',
        '', h, flags=re.DOTALL)
    return h

for fname, mp3 in pages.items():
    path = os.path.join(BASE, fname)
    if not os.path.isfile(path):
        print('SKIP (not found): ' + path)
        continue

    with open(path, encoding='utf-8') as f:
        h = f.read()
    orig = len(h)

    h = clean_html(h)

    # 正确语法的 BGM 块
    block = (
        '\n\n'
        '<!-- BGM：' + mp3 + ' -->\n'
        '<audio id="bgm-audio" loop preload="auto" src="/audio/' + mp3 + '"></audio>\n'
        '<button id="bgm-btn" title="播放/暂停 BGM" '
        'style="position:fixed;bottom:20px;right:20px;z-index:99999;'
        'background:rgba(30,30,60,0.85);border:2px solid #667eea;'
        'border-radius:50%;width:46px;height:46px;font-size:1.3rem;'
        'cursor:pointer;color:#fff;display:flex;align-items:center;'
        'justify-content:center;box-shadow:0 2px 10px rgba(102,126,234,0.4);">'
        '&#x1F507;</button>\n'
        '<script>\n'
        '(function(){\n'
        '  var a=document.getElementById("bgm-audio");\n'
        '  var b=document.getElementById("bgm-btn");\n'
        '  if(!a||!b) return;\n'
        '  a.volume=0.2;\n'   # ← BGM 音量调小，不盖过音效
        '  document.addEventListener("click",function initBGM(e){\n'
        '    if(a.paused){\n'
        '      a.play().then(function(){b.innerHTML="&#x1F50A;";}).catch(function(){});\n'
        '    }\n'
        '    document.removeEventListener("click",initBGM);\n'
        '  },{once:true});\n'
        '  b.onclick=function(e){\n'
        '    e.stopPropagation();\n'
        '    if(a.paused){\n'
        '      a.play().then(function(){b.innerHTML="&#x1F50A;";}).catch(function(){});\n'
        '    } else {\n'
        '      a.pause();\n'
        '      b.innerHTML="&#x1F507;";\n'
        '    }\n'
        '  };\n'
        '})();\n'
        '</script>\n'
    )

    h = h.replace('</body>', '\n' + block + '\n</body>')

    with open(path, 'wb') as f:
        f.write(h.encode('utf-8'))

    print('OK  ' + fname + '  ' + str(orig) + ' -> ' + str(len(h)) + ' chars  (BGM=' + mp3 + ')')

print('ALL DONE')
