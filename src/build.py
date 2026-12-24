import os
head=open('head.html').read(); sim=open('sim.js').read(); ui=open('ui.js').read()+open('lights.js').read()+open('health.js').read()+open('title_art.js').read()+open('audio.js').read()+open('intro.js').read()+open('menu.js').read()
art='' if os.environ.get('NOART') else '\n<script id="art">\n'+''.join(open(f).read()+'\n' for f in ['art.js'])+'\n</script>\n'
open('../index.html','w').write(head+'\n<script id="sim">\n'+sim+'\n</script>\n'+art+'\n<script id="ui">\n'+ui+'\n</script>\n')
print('built',len(head+sim+art+ui),'chars', '(no art)' if not art else '')
