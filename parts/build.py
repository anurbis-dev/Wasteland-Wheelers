"""index.html = head + scripts. The head is also embedded as JSON (#tpl) so the page can rebuild its own source when a look is saved into it."""
P=lambda n:open('parts/'+n).read()
import json,os
T=json.load(open('parts/thumbs.json')) if os.path.exists('parts/thumbs.json') else []
B=json.load(open('parts/bake.json')) if os.path.exists('parts/bake.json') else {}
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
K=json.load(open('parts/strokes.json')); plate="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 100' preserveAspectRatio='none'%3E%3Cpath d='"+K['plate']+"'/%3E%3C/svg%3E"
head=P('head.html').replace('%%PLATE%%',plate,1).replace('%%MOTION%%',P('motion.js').replace('/*STROKES*/{}',json.dumps({'wipe':K['wipe']})),1); tpl=J(head)
js='\n'.join(P(n+'.js') for n in 'core world sky chunks leafsh gi car cabin shade phys fx water heaps grass camcol cam lens beam pose input sound mixer menu swap winch pads warm end'.split()).replace('/*THUMBS*/[]',json.dumps(T)).replace('/*PADS*/{}',P('pads.json'))
open('index.html','w').write(head.replace('%%BAKE%%',J(B),1).replace('%%TPL%%',tpl,1)+js+'</script>\n</body>\n</html>\n')
