"""Concorrência transacional e deduplicação no Compose resolvedesk-ci."""
import concurrent.futures, json, subprocess, time, urllib.request, urllib.error, uuid
BASE='http://127.0.0.1:3489'
COMPOSE=['docker','compose','-p','resolvedesk-ci','-f','docker-compose.yml','-f','tests/e2e/compose.yml']
def call(method,path,body=None):
    req=urllib.request.Request(BASE+path,data=json.dumps(body).encode() if body is not None else None,method=method,headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=10) as r:return r.status,json.load(r)
    except urllib.error.HTTPError as e:return e.code,json.load(e)
def notifications(event_id):
    page=1;matches=[]
    while True:
        _,data=call('GET',f'/api/v1/notificacoes?pagina={page}&limite=100')
        matches.extend(x for x in data['items'] if x['eventId']==event_id)
        if page*100>=data['total']:return matches
        page+=1
code,created=call('POST','/api/v1/chamados',{'titulo':'Concorrência '+uuid.uuid4().hex[:8],'descricao':'Teste sintético','solicitante':'Pessoa Teste','categoria':'TI','prioridade':'MEDIA'})
assert code==201
id=created['id']
lock=subprocess.Popen([*COMPOSE,'exec','-T','postgres','psql','-U','resolvedesk','-d','resolvedesk','-c',f"BEGIN; UPDATE chamados SET titulo=titulo WHERE id='{id}'; SELECT pg_sleep(2); COMMIT;"],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
try:
    time.sleep(.5)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(lambda _:call('PATCH',f'/api/v1/chamados/{id}',{'status':'EM_ANDAMENTO'}),range(2)))
    assert sorted(code for code,_ in results)==[200,409],results
finally:
    lock.wait(timeout=5)
_,history=call('GET',f'/api/v1/chamados/{id}/historico')
assert [x['valorNovo'] for x in history]==['ABERTO','EM_ANDAMENTO'],history
print('OK concorrência: um update, um conflito, histórico sem entrada órfã')
event_id=str(uuid.uuid4())
envelope={'eventId':event_id,'type':'chamado.resolvido','schemaVersion':1,'occurredAt':'2026-11-29T00:00:00.000Z','chamadoId':id,'correlationId':str(uuid.uuid4()),'titulo':'Teste duplicata'}
for _ in range(2):
    subprocess.run([*COMPOSE,'exec','-T','redis','redis-cli','PUBLISH','resolvedesk:chamados',json.dumps(envelope)],check=True,stdout=subprocess.DEVNULL)
for _ in range(30):
    matches=notifications(event_id)
    if matches:break
    time.sleep(.2)
assert len(matches)==1,matches
print('OK evento RESOLVIDO único e envelope duplicado deduplicado')
