"""Carga local curta, não substitui janela de disponibilidade de 10 minutos."""
import os, time, urllib.request, statistics
url=os.environ.get('BASE_URL','http://127.0.0.1:3488')+'/api/v1/dashboard/resumo'
latencies=[];failures=0
for _ in range(100):
    start=time.perf_counter()
    try:
        with urllib.request.urlopen(url,timeout=5) as response:
            response.read()
            if response.status>=500:failures+=1
    except Exception:failures+=1
    latencies.append((time.perf_counter()-start)*1000)
latencies.sort()
print('amostras=100 p95_ms=%.2f mediana_ms=%.2f falhas_5xx_ou_rede=%d duracao_s=%.2f'%(latencies[94],statistics.median(latencies),failures,sum(latencies)/1000))
