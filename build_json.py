import re, json, pathlib
items=[]
for f in ['node','stats','genai','coding']:
    txt=pathlib.Path(f'content/{f}.md').read_text()
    for blk in re.split(r'^## @Q ', txt, flags=re.M)[1:]:
        head,rest=blk.split('\n',1)
        id_,subject,typ,mins,title=[x.strip() for x in head.split('|',4)]
        q=re.search(r'### Question\n(.*?)\n### Answer\n',rest,re.S).group(1).strip()
        a=rest.split('### Answer\n',1)[1].strip()
        items.append(dict(id=id_,subject=subject,type=typ,marks=15,suggestedMinutes=int(mins),
            title=title,question=q,answerMarkdown=a,needsSyllabusCheck='⚠️' in a,
            language='cpp' if typ=='coding' else None))
subjects=[]
for s in dict.fromkeys(i['subject'] for i in items):
    subjects.append(dict(name=s,count=sum(i['subject']==s for i in items)))
out=dict(meta=dict(title='Yenepoya Sem 3 End-Sem Descriptive + Coding Bank',total=len(items),marksPerQuestion=15),subjects=subjects,questions=items)
pathlib.Path('data').mkdir(exist_ok=True)
json.dump(out,open('data/questions.json','w'),ensure_ascii=False,indent=1)
print(len(items),subjects,sum(i['needsSyllabusCheck'] for i in items))
