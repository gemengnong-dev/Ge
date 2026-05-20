import re

with open('/root/classroom-system/db.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

fixed = 0
for i, line in enumerate(lines):
    # 匹配 db.run(ALTER TABLE ...) 但缺少反引号的情况
    m = re.match(r'^(\s*db\.run\()ALTER TABLE users ADD COLUMN (.+)\);$', line.strip())
    if m:
        col_def = m.group(2).strip()
        new_line = '    db.run(`ALTER TABLE ' + col_def + '`);\n'
        lines[i] = new_line
        fixed += 1
        print(f'Fixed line {i+1}: {col_def[:50]}...')

with open('/root/classroom-system/db.js', 'w', encoding='utf-8') as f:
    f.writelines(lines)

print(f'Done! Fixed {fixed} lines.')
