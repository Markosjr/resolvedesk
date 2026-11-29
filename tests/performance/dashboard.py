"""Carga de leitura controlada, somente com dados sintéticos e cache aquecido.

Exemplo da janela acadêmica: --duration 600 --rate 5 --output resultado.json.
Um resultado local não comprova disponibilidade mensal em produção.
"""
import argparse
import datetime
import json
import math
import os
import platform
import statistics
import time
import urllib.error
import urllib.request
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--duration', type=float, help='Duração da janela em segundos')
parser.add_argument('--samples', type=int, default=100)
parser.add_argument('--rate', type=float, default=5, help='Requisições por segundo, sequenciais')
parser.add_argument('--output', type=Path)
args = parser.parse_args()
if args.rate <= 0 or args.samples <= 0 or (args.duration is not None and args.duration <= 0):
    parser.error('Duração, amostras e taxa devem ser positivas')
url = os.environ.get('BASE_URL', 'http://127.0.0.1:3488').rstrip('/') + '/api/v1/dashboard/resumo'

def read_summary():
    with urllib.request.urlopen(url, timeout=5) as response:
        body = json.load(response)
        assert isinstance(body.get('total'), int)
        assert set(body.get('porStatus', {})) == {'ABERTO', 'EM_ANDAMENTO', 'RESOLVIDO', 'CANCELADO'}
        return response.status

# Warmup fora da janela medida. Falha de preparação não é mascarada.
for _ in range(5):
    read_summary()
started_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
start = time.perf_counter()
latencies = []
status_counts = {}
failures = 0
while True:
    now = time.perf_counter()
    if args.duration is not None:
        if now - start >= args.duration:
            break
    elif len(latencies) >= args.samples:
        break
    sample_start = now
    try:
        status = str(read_summary())
    except urllib.error.HTTPError as error:
        status = str(error.code)
        failures += 1
    except Exception:
        status = 'network_or_invalid_response'
        failures += 1
    status_counts[status] = status_counts.get(status, 0) + 1
    latencies.append((time.perf_counter() - sample_start) * 1000)
    # Evita rajada de compensação se uma requisição exceder o intervalo.
    delay = max(0, 1 / args.rate - (time.perf_counter() - sample_start))
    if args.duration is not None:
        delay = min(delay, max(0, args.duration - (time.perf_counter() - start)))
    time.sleep(delay)
elapsed = time.perf_counter() - start
latencies.sort()
p95 = latencies[max(0, math.ceil(len(latencies) * .95) - 1)]
valid_ratio = (len(latencies) - failures) / len(latencies)
result = {
    'startedAt': started_at,
    'environment': {'os': platform.platform(), 'python': platform.python_version(), 'url': url},
    'requestedDurationSeconds': args.duration,
    'durationSeconds': round(elapsed, 3),
    'targetRequestsPerSecond': args.rate,
    'samples': len(latencies),
    'statusCounts': status_counts,
    'p95Ms': round(p95, 3),
    'medianMs': round(statistics.median(latencies), 3),
    'failures': failures,
    'validResponseRatio': valid_ratio,
    'dashboardLatencyTargetMet': p95 <= 300,
    'tenMinuteResponseTargetEvaluated': args.duration is not None and args.duration >= 600 and elapsed >= 600,
    'responseRatioTargetMet': valid_ratio >= .99,
    'limitations': 'Carga local sequencial, dados sintéticos; não comprova disponibilidade mensal nem capacidade concorrente de produção.',
}
text = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
if args.output:
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(text)
print(text, end='')
if failures or p95 > 300:
    raise SystemExit(1)
