#!/usr/bin/env bash
# Validação local do pacote. Sem instalar dependências, criar prévia ou acionar a plataforma.
set -euo pipefail
cd "$(dirname "$0")/.."
export TZ=America/Sao_Paulo PYTHONDONTWRITEBYTECODE=1 NO_PROXY=127.0.0.1,localhost
export CHROMIUM="${CHROMIUM:-$(node -p 'require("playwright").chromium.executablePath()')}"
test -x "$CHROMIUM" || { echo 'Indique o Chromium local na variável CHROMIUM.' >&2; exit 1; }
export LR_PH_BROWSER_QA=1 LR_CONSENT_ENGINE=chromium LR_CONSENT_EXECUTABLE="$CHROMIUM"
export LR_QA_CHROMIUM_EXECUTABLE="$CHROMIUM"
out="$(mktemp -d "${TMPDIR:-/tmp}/lr-testes.XXXXXXXX")"
echo "$out"
python3 -B scripts/publicar.py --local >"$out/integridade.log"
python3 -B scripts/verify_site.py >"$out/site.json"
python3 -B scripts/audit_indexability.py --out "$out/indexability.json" >"$out/indexability.log"
python3 -B scripts/smoke_http.py >"$out/http.json"
python3 -B tests/seo_grafo.py >"$out/seo-grafo.json"
python3 -B scripts/test_rc10.py >"$out/rc10.log" 2>&1
python3 -B scripts/reconciliar_atendimento.py --modelo --fim 2026-12-16 > "$out/modelo.csv"
python3 -B scripts/reconciliar_atendimento.py "$out/modelo.csv" --fim 2026-12-16 >"$out/modelo-indisponivel.json"
# Os prints de Netlify de test_publicar usam dublês e nunca representam operações externas.
(cd scripts && python3 -B -m unittest -v test_indexability test_brand_profiles test_integrity test_publicar test_monitor_mensuracao test_reconciliar_atendimento test_universe) >"$out/simulador-local.log" 2>"$out/python.log"
env -i PATH="$PATH" node --import 'data:text/javascript,globalThis.fetch=async()=>%7Bthrow%20Error("No%20network")%7D' --test --test-reporter=tap scripts/backend.test.mjs commercial-capture/{capture,contact-assignment,edge-bridge,production-edge,recovery-http,staging-edge}.test.mjs tests/receipts.mjs >"$out/servidor.log" 2>&1
node --test --test-concurrency=3 scripts/*.test.cjs scripts/test_seo_metadata.cjs scripts/test_workout_registration_retry.mjs >"$out/node.log" 2>&1
# Este fluxo já exige Chromium. Para a matriz completa use monitor_mensuracao.py --navegadores.
LR_QA_ENGINE=chromium node --test tests/measurement.test.cjs >"$out/mensuracao.log" 2>&1
node scripts/qa/audit-canais.cjs >"$out/atalhos.log" 2>&1
python3 -B tests/guia_descanso.py >"$out/guia-descanso.log" 2>&1
python3 -B tests/guias_organicos.py >"$out/guias-organicos.log" 2>&1
python3 -B tests/busca_rio.py >"$out/busca-rio.log" 2>&1
python3 -B tests/seo_rio.py >"$out/seo-rio.log" 2>&1
python3 -B tests/journeys.py >"$out/percurso.log" 2>&1
python3 -B tests/entradas.py "$out/entradas" >"$out/entradas.log" 2>&1
python3 -B tests/channels.py >"$out/canais.log" 2>&1
python3 -B -m http.server --directory site --bind 127.0.0.1 3100 > "$out/loopback.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 0.5
kill -0 "$pid"
node scripts/qa/audit-layout.cjs "$out/layout" chromium >"$out/layout.log" 2>&1
echo "Validação local aprovada. Registros em $out"
