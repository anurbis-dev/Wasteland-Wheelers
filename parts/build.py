"""index.html = head + scripts. The head is also embedded as JSON (#tpl) so the page can rebuild its own source when a look is saved into it."""
P=lambda n:open('parts/'+n).read()
import json,os
T=json.load(open('parts/thumbs.json')) if os.path.exists('parts/thumbs.json') else []
B=json.load(open('parts/bake.json')) if os.path.exists('parts/bake.json') else {}
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
head=P('head.html'); tpl=J(head)
js='\n'.join(P(n+'.js') for n in 'core world sky chunks gi car cabin shade phys fx water heaps grass camcol cam beam pose input sound menu end'.split()).replace('/*THUMBS*/[]',json.dumps(T))
open('index.html','w').write(head.replace('%%BAKE%%',J(B),1).replace('%%TPL%%',tpl,1)+js+'</script>\n</body>\n</html>\n')
