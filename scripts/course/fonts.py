"""Prepare the local brand fonts for the offline motion designer."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
FOLDER=Path('.local/curso-build/r4')
FOLDER.mkdir(parents=True,exist_ok=True)
font_dirs=[Path('.next/dev/static/media'), Path('.next/static/media'), Path('.next-qa/static/media')]
paths=[Path('public/fonts/syne/latin.woff2')]
for folder in font_dirs:
    if folder.exists():
        paths.extend(sorted(folder.glob('*.woff2'),key=lambda f:-f.stat().st_size))
weights={'Geist':[480,600,720],'Geist Mono':[550],'Syne':[655,720]}
seen=set()
for path in paths:
    font=TTFont(path)
    name=font['name'].getDebugName(1)
    if name not in weights or name in seen or 'fvar' not in font or 241 not in font.getBestCmap():
        continue
    for weight in weights[name]:
        target=FOLDER/(name.replace(' ','')+'-'+str(weight)+'.ttf')
        variant=instantiateVariableFont(font,{'wght':weight},inplace=False)
        variant.flavor=None
        variant.save(target)
    seen.add(name)
if seen!=set(weights.keys()):
    raise ValueError('Prepara las fuentes latinas de Next en local antes de montar el vídeo.')
