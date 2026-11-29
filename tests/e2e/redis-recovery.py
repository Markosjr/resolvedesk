"""Falha e recuperação somente do Redis do projeto Compose resolvedesk-ci."""
import json, subprocess, time, urllib.request
BASE='http://127.0.0.1:3489'
COMPOSE=['docker','compose','-p','resolvedesk-ci','-f','docker-compose.yml','-f','tests/e2e/compose.yml']
def get(path):
    with urllib.request.urlopen(BASE+path,timeout=5) as response:return response.status,json.load(response)
def run(*args):subprocess.run([*COMPOSE,*args],check=True)
def readiness():
    output=subprocess.check_output([*COMPOSE,'exec','-T','backend','node','-e',"fetch('http://127.0.0.1:3000/health/ready').then(r=>r.json()).then(x=>console.log(JSON.stringify(x)))"],text=True)
    return json.loads(output)
try:
    assert get('/api/v1/dashboard/resumo')[0]==200
    run('stop','redis')
    for _ in range(8):
        assert get('/api/v1/dashboard/resumo')[0]==200
    assert readiness()['redis']=='degraded'
    print('OK dashboard fallback e Redis degradado')
finally:
    run('start','redis')
for _ in range(30):
    try:
        if readiness()['redis']=='ok':break
    except Exception:pass
    time.sleep(.5)
else:raise AssertionError('Redis não recuperou readiness')
print('OK Redis recuperado')
