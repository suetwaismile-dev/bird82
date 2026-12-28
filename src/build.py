#!/usr/bin/env python3
"""把 src/ 里分开的文件拼成网站用的 index.html。
用法：python3 src/build.py            → 写到仓库根目录的 index.html
      python3 src/build.py --time "2026-12-23 04:59"   → 指定“这一版更新于”的时间（核对用）
所有 JS 拼在一个 { } 里运行，和以前一样，名字不会漏到全局。文件按文件名的数字顺序拼接，不要改顺序。"""
import os,sys,glob,datetime,shutil,subprocess
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(here)
t=None
if '--time' in sys.argv:t=sys.argv[sys.argv.index('--time')+1]
if not t:t=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y-%m-%d %H:%M')
rd=lambda p:open(p,encoding='utf-8').read()
css='\n'.join(rd(f) for f in sorted(glob.glob(os.path.join(here,'css','*.css'))))
parts=[rd(f) for f in sorted(glob.glob(os.path.join(here,'js','*.js')))]
js='{\n'+''.join(parts)+'}\n'  # 每个文件都以换行结尾，原样拼接
js=js.replace('__BUILD__',t)
node=shutil.which('node')
if node and '--no-check' not in sys.argv:
  chk=subprocess.run([node,'--check'],input=js,text=True,capture_output=True)
  if chk.returncode!=0:
    sys.stderr.write('JS 语法检查未通过，已停止写入：\n'+(chk.stderr or chk.stdout))
    sys.exit(1)
out=rd(os.path.join(here,'index.html')).replace('<!--CSS-->',css,1).replace('<!--JS-->',js,1)
dst=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else os.path.join(root,'index.html')
open(dst,'w',encoding='utf-8').write(out);print('写好了',dst,'更新时间',t)
