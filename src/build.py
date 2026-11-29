# Une three.js y el juego en app/src/main/assets/game.js
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
os.chdir(here)
out = open('three.bundle.js', encoding='utf-8').read() + '\n'
parts = sorted(f for f in glob.glob('[0-9][0-9]_*.js'))
out += '/* SuperThemePark */\n(function () {\n' + '\n'.join(open(f, encoding='utf-8').read() for f in parts) + '\n})();\n'
open('../app/src/main/assets/game.js', 'w', encoding='utf-8').write(out)
print(len(out), parts)
