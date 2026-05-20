# -*- coding: utf-8 -*-
"""
批量修复所有 HTML 页面的 BGM：
  - index/login/register/student-dashboard → WiseDigitalEmissary.mp3
  - student-match3/student-pet            → WiseDigitalEmissary2.mp3
直接在服务器上运行，避免 SCP 往返。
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

BGM_TPL = (
    '\n\n'
    '<!-- BGM：__MP3__ -->\n'
    '<audio id="bgm-audio" loop preload="auto" src="/audio/__MP3__"></audio>\n'
    '<button id="bgm-btn" title="播放/暂停 BGM" '
    'style="position:fixed;bottom:20px;right:20px;z-index:99999;'
    'background:rgba(30,30,60,0.85);border:2px solid #667eea;'
    'border-radius:50%;width:46px;height:46px;font-size:1.3rem;'
    'cursor:pointer;color:#fff;display:flex;align-items:center;'
    'justify-content:center;box-shadow:0 2px 10px rgba(102,126,234,0.4);">'
    '&#x1F507;</button>\n'
    '<script>\n'
    '(function()\n'
    '  var a=document.getElementById("bgm-audio");\n'
    '  var b=document.getElementById("bgm-btn");\n'
    '  if(!a||!b) return;\n'
    '  a.volume=0.35;\n'
    '  document.addEventListener("click",function initBGM(e)\n'
    '    if(a.paused) a.play().then(function()=> b.innerHTML="&#x1F50A;"()).catch(function()=>());\n'
    '    document.removeEventListener("click",initBGM);\n'
    '  },{once:true});\n'
    '  b.onclick=function(e)\n'
    '    e.stopPropagation();\n'
    '    if(a.paused) a.play().then(function()=> b.innerHTML="&#x1F50A;"()).catch(function()=>());\n'
    '    else a.pause();b.innerHTML="&#x1F507;";\n'
    '  };\n'
    ')();\n'
    '</script>\n'
)

def clean_html(h):
    h = re.sub(r'<!--\s*BGM.*?</script>\s*', '', h, flags=re.DOTALL)
    h = re.sub(r'<audio\s+id="bgm-audio"[^>]*></audio>\s*', '', h)
    h = re.sub(r'<button\s+id="bgm-btn"[^>]*>.*?</button>\s*', '', h, flags=re.DOTALL)
    h = re.sub(r'<script>\s*var\s+(GameBGM|BGM)\s*=\s*\(function\s*\(\s*\)\s*\{.*?</script>\s*', '', h, flags=re.DOTALL)
    return h

for fname, mp3 in pages.items():
    path = os.path.join(BASE, fname)
    if not os.path.isfile(path):
        print('SKIP (not found): ' + path)
        continue
    with open(path, encoding='utf-8') as f:
        h = f.read()
    orig_len = len(h)
    h = clean_html(h)
    block = BGM_TPL.replace('__MP3__', mp3)
    h = h.replace('</body>', '\n' + block + '\n</body>')
    with open(path, 'wb') as f:
        f.write(h.encode('utf-8'))
    new_len = len(h)
    print('OK  ' + fname + '  ' + str(orig_len) + ' -> ' + str(new_len) + ' chars  (BGM=' + mp3 + ')')

print('ALL DONE')
