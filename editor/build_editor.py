"""Baut index.html (der eigenständige Editor) aus editor_src.html und den Vorlagen im Skill-Ordner. Aufruf: python3 editor/build_editor.py"""
import json, re, sys
import os
HERE=os.path.dirname(os.path.abspath(__file__))
A=os.path.join(HERE,'..','skill','moodle-html-pruefungen-erstellen','assets')+'/'
tpl=open(A+'template.html',encoding='utf8').read()
assert '<p>%%SITUATION%%</p>' in tpl
tpl=tpl.replace('<p>%%SITUATION%%</p>','%%SITUATION%%')
modul=open(A+'moodle-modul.html',encoding='utf8').read()
ex=json.load(open(A+'beispiel_networking_basics.json',encoding='utf8'))
def h2m(s):
    s=s or ''
    def tab(m):
        rows=re.findall(r'<tr>(.*?)</tr>',m.group(0),re.S)
        out=[]
        for r in rows:
            cells=re.findall(r'<t[hd]>(.*?)</t[hd]>',r,re.S)
            out.append('| '+' | '.join(cells)+' |')
        return '\n\n'+'\n'.join(out)+'\n\n'
    s=re.sub(r"<table[^>]*>.*?</table>",tab,s,flags=re.S)
    s=re.sub(r'</p>\s*<p>','\n\n',s); s=re.sub(r'<br\s*/?>','\n',s)
    s=re.sub(r'</?strong>','**',s); s=re.sub(r'</?em>','*',s); s=re.sub(r'</?p>','',s)
    s=re.sub(r'<[^>]+>','',s)
    for a,b in (('&amp;','&'),('&quot;','"'),('&lt;','<'),('&gt;','>')): s=s.replace(a,b)
    return re.sub(r'\n{3,}','\n\n',s).strip()
def conv(tasks):
    out={'A':[],'B':[],'C':[]}
    for t in tasks:
        parts=[]
        for p in t['parts']:
            q=dict(kind=p['kind'],label=h2m(p.get('label','')),text=h2m(p.get('text','')),sol=p.get('sol',''),p=p['p'],rows=p.get('rows',3))
            if p['kind'] in('select','radio'):
                q['options']=[o for o in p['options'] if o!='bitte wählen']
            if p['kind']=='select': q['label']=h2m(p['label']); q['text']=''
            parts.append(q)
        out[t['id'][0]].append(dict(title=t['title'],op=t.get('op',''),intro=h2m(t.get('intro','')),note=t.get('note',''),parts=parts))
    return out
M=ex['meta']
P=dict(version=1,meta=dict(titel=M['titel'],untertitel=M['untertitel'],dateiPrefix=M['dateiPrefix'],dauerMin=M['dauerMin'],punkte=M['punkte'],beruf=M['beruf'],thema=M['thema'],hilfsmittel=M['hilfsmittel'],raster='ihk',keyPrefix=M['keyPrefix'],zeitSchaetzung=M.get('zeitSchaetzung',''),teile=M['teile']),
   set=dict(modus='ersetzen',textformat='html',pdf=True,maxVerstoesse=0,pollS=20),
   varianten=[dict(name=k,situation=h2m(v['situation']),kurz=M['situationKurz'][k],aufgabeId=0,tasks=conv(v['tasks'])) for k,v in ex['varianten'].items()])
j=lambda o: json.dumps(o,ensure_ascii=False).replace('</','<\\/')
src=open(os.path.join(HERE,'editor_src.html'),encoding='utf8').read()
imp=open(os.path.join(HERE,'import.js'),encoding='utf8').read()
assert '</script' not in imp
out=src.replace('/*%%IMPORT_JS%%*/',imp).replace('%%TEMPLATE_JSON%%',j(tpl)).replace('%%MODUL_JSON%%',j(modul)).replace('%%BEISPIEL_JSON%%',j(P))
open(os.path.join(HERE,'..','index.html'),'w',encoding='utf8').write(out)
print(len(out))
