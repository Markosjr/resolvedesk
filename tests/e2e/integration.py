"""Teste de integração contra proxy local e serviços reais Compose, com dados sintéticos."""
import json, os, subprocess, time, urllib.request, urllib.error, uuid
BASE=os.environ.get('BASE_URL','http://127.0.0.1:3489')
assert BASE == 'http://127.0.0.1:3489', 'Integração exige Compose exclusivo em 3489'
def call(method,path,body=None):
    data=json.dumps(body).encode() if body is not None else None
    req=urllib.request.Request(BASE+path,data=data,method=method,headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=5) as response:return response.status,json.load(response)
    except urllib.error.HTTPError as error:return error.code,json.load(error)
def redis(*args):
    return subprocess.check_output(['docker','compose','-p','resolvedesk-ci','-f','docker-compose.yml','-f','tests/e2e/compose.yml','exec','-T','redis','redis-cli',*args],text=True).strip()
def check(condition,message):
    assert condition,message
    print('OK',message)
subprocess.run(['bash','tests/e2e/api-smoke.sh'],check=True)
_,before=call('GET','/api/v1/dashboard/resumo')
check(int(redis('TTL','dashboard:summary:v1'))>0,'cache TTL após consulta')
_,cached=call('GET','/api/v1/dashboard/resumo')
check(cached==before,'cache HIT com mesmo valor')
unique=str(uuid.uuid4())[:8]
code,created=call('POST','/api/v1/chamados',{'titulo':'Teste sintético '+unique,'descricao':'Descrição fictícia para integração.','solicitante':'Pessoa Teste','categoria':'TI','prioridade':'ALTA'})
check(code==201 and created['status']=='ABERTO','criação via proxy')
id=created['id']
check(redis('GET','dashboard:summary:v1')=='','invalidação após criação')
_,summary=call('GET','/api/v1/dashboard/resumo')
check(summary['total']==before['total']+1,'resumo atualizado')
check(int(redis('TTL','dashboard:summary:v1'))>0,'cache reposto após MISS')
code,listed=call('GET','/api/v1/chamados?busca='+unique+'&status=ABERTO&prioridade=ALTA')
check(code==200 and listed['total']==1,'busca e filtros')
code,_=call('POST','/api/v1/chamados',{})
check(code==400,'validação 400')
code,_=call('GET','/api/v1/chamados/'+str(uuid.uuid4()))
check(code==404,'inexistente 404')
code,_=call('PATCH','/api/v1/chamados/'+id,{'status':'RESOLVIDO'})
check(code==409,'transição inválida 409')
code,_=call('PATCH','/api/v1/chamados/'+id,{'titulo':'proibido'})
check(code==400,'campo protegido 400')
code,updated=call('PATCH','/api/v1/chamados/'+id,{'status':'EM_ANDAMENTO','responsavel':'Técnico Teste'})
check(code==200 and updated['status']=='EM_ANDAMENTO','atualização transacional')
code,updated=call('PATCH','/api/v1/chamados/'+id,{'status':'RESOLVIDO','responsavel':None})
check(code==200 and updated['responsavel'] is None,'resolução e remoção de responsável')
_,history=call('GET','/api/v1/chamados/'+id+'/historico')
check(len(history)==5,'histórico de status e responsável')
code,_=call('PATCH','/api/v1/chamados/'+id,{'status':'RESOLVIDO'})
_,same_history=call('GET','/api/v1/chamados/'+id+'/historico')
check(code==200 and len(same_history)==5,'mesmo status não duplica histórico')
code,_=call('PATCH','/api/v1/chamados/'+id,{'status':'CANCELADO'})
check(code==409,'transição após resolução restrita')
code,reopened=call('PATCH','/api/v1/chamados/'+id,{'status':'ABERTO'})
check(code==200 and reopened['status']=='ABERTO','reabertura permitida')
code,cancelled=call('PATCH','/api/v1/chamados/'+id,{'status':'CANCELADO'})
check(code==200 and cancelled['status']=='CANCELADO','cancelamento permitido')
code,_=call('PATCH','/api/v1/chamados/'+id,{'status':'ABERTO'})
check(code==409,'cancelado é terminal')
def notifications_for(chamado_id):
    page=1
    found=[]
    while True:
        code,data=call('GET',f'/api/v1/notificacoes?pagina={page}&limite=100')
        check(code==200,'consulta de notificações paginada') if page==1 else None
        found.extend(n for n in data['items'] if n['chamadoId']==chamado_id)
        if page*100>=data['total']:return found
        page+=1
for _ in range(30):
    found=notifications_for(id)
    if len(found)>=5:break
    time.sleep(.2)
check(len(found)>=5,'notificações Pub/Sub persistidas')
print('ID sintético',id)
