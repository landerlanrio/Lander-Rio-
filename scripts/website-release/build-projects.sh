#!/usr/bin/env bash
# Etapa interna do gerador. Os diretórios e o commit são fornecidos por build-review.sh.
set -euo pipefail
scratch=$1
output=$2
commit=$3
tools_dir=$4
for kind in candidate staging; do
  if [[ $kind == staging ]]; then
    tree="$scratch/qa"
    edge=commercial-capture-hml
    builder=build-edge-payload.mjs
    ref=riplqdzgwlggvhbznovm
    original_bundle="$scratch/qa-proof/archives"
  else
    tree="$scratch/source"
    edge=commercial-capture-entry
    builder=build-production-edge-payload.mjs
    ref=artcokrtuqppgtawuczq
    original_bundle="$scratch/source-bundle"
  fi
  checkout="$scratch/project-$kind"
  extract="$scratch/extract-$kind"
  mkdir -p "$checkout"/{commercial-capture,scripts,supabase/functions} "$extract"
  cp "$tree/netlify.toml" "$checkout/"
  cp -a "$tree/site" "$tree/netlify" "$checkout/"
  cp "$tree"/commercial-capture/{core,edge-bridge,production-edge,staging-edge,supabase-store}.mjs "$checkout/commercial-capture/"
  cp "$tree"/scripts/{verify_site,smoke_http}.py "$checkout/scripts/"
  node "$scratch/source/commercial-capture/$builder" "$scratch/$kind-edge.json"
  python3 - "$checkout" "$edge" "$ref" "$scratch/$kind-edge.json" "$output/$kind-project-${commit:0:12}.zip" "$extract" <<'PY'
from pathlib import Path
import json, sys, tomllib
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
root=Path(sys.argv[1])
edge, project_ref=sys.argv[2:4]
payload=json.loads(Path(sys.argv[4]).read_text())
assert payload['project_id']==project_ref and payload['name']==edge
assert payload['verify_jwt'] and payload['entrypoint_path']=='index.ts'
target=root/'supabase/functions'/edge
target.mkdir()
for file in payload['files']:
    name=file['name']
    assert Path(name).name==name
    (target/name).write_text(file['content'])
(root/'supabase/config.toml').write_text(f'project_id = "{project_ref}"\n\n[functions.{edge}]\nverify_jwt = true\nentrypoint = "./functions/{edge}/index.ts"\n')
config=root/'netlify.toml'
if 'functions' not in tomllib.loads(config.read_text()):
    with config.open('a') as stream: stream.write('\n[functions]\n  directory = "netlify/functions"\n  node_bundler = "esbuild"\n')
n=tomllib.loads(config.read_text())
assert n['build']['publish']=='site' and n['functions']['directory']=='netlify/functions' and n['functions']['node_bundler']=='esbuild'
with ZipFile(sys.argv[5], 'w') as zip:
    for path in sorted(root.rglob('*')):
        if path.is_file():
            member=ZipInfo(path.relative_to(root).as_posix(),(1980,1,1,0,0,0))
            member.external_attr=0o100644 << 16
            zip.writestr(member,path.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=6)
with ZipFile(sys.argv[5]) as zip:
    assert zip.testzip() is None
    zip.extractall(sys.argv[6])
PY
  # Carrega os imports da Edge extraída e verifica a recusa de configuração ausente.
  (cd "$extract" && node --experimental-strip-types --input-type=module - "$edge" <<'JS'
import assert from 'node:assert/strict';
let handler;
globalThis.Deno={env:{get:()=>undefined},serve:callback=>{handler=callback;}};
await import('./supabase/functions/'+process.argv[2]+'/index.ts');
const response=await handler(new Request('https://example.test/health'));
assert.equal(response.status,503);
JS
  )
  (cd "$extract" && python3 scripts/smoke_http.py > "$scratch/$kind-smoke.json")
  if [[ $kind == candidate ]]; then
    (cd "$extract" && python3 scripts/verify_site.py > "$scratch/extracted-integrity.json")
    cmp "$output/source-integrity.json" "$scratch/extracted-integrity.json"
  fi
  (cd "$extract" && node --input-type=module - "$tools_dir" "$scratch/$kind-project-bundle" <<'JS'
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [tools,out]=process.argv.slice(2);
const {zipFunctions}=await import(pathToFileURL(path.join(tools,'node_modules/@netlify/zip-it-and-ship-it/dist/main.js')));
await zipFunctions(path.resolve('netlify/functions'),out,{basePath:process.cwd(),archiveFormat:'zip',config:{'*':{nodeBundler:'esbuild'}}});
JS
  )
  for function_zip in "$original_bundle"/*.zip; do cmp "$function_zip" "$scratch/$kind-project-bundle/${function_zip##*/}"; done
  if [[ $kind == staging ]]; then
    # Os comprovantes usados pelo verificador de homologação ficam fora do site público.
    cp "$tree"/{QA_PREPARATION_REPORT,QA_TREE_MANIFEST}.json "$extract/"
    (cd "$extract" && node "$scratch/source/scripts/verify_hosted_qa_bundle.mjs" --tree "$extract" --tools "$tools_dir" --out "$scratch/extracted-qa-proof")
    cmp "$output/staging-proof.json" "$scratch/extracted-qa-proof/proof.json"
  fi
done
python3 - "$scratch" "$output" "$commit" <<'PY'
import json,sys
from pathlib import Path
scratch,out=map(Path,sys.argv[1:3])
facts={}
for kind in ('candidate','staging'):
    smoke=json.loads((scratch/f'{kind}-smoke.json').read_text())
    facts[kind]={'http_smoke':smoke['status'],'routes':smoke['route_count'],'missing_route':smoke['missing_route_status'],'rebuilt_function_archives_byte_identical':len(list((scratch/f'{kind}-project-bundle').glob('*.zip'))),'supabase_entry_imported':True,'unconfigured_edge_status':503}
facts['staging']['extracted_qa_proof_matches']=True
facts['candidate']['extracted_integrity_matches']=True
(out/'project-proof.json').write_text(json.dumps({'source_commit':sys.argv[3],'results':facts,'deployed':False},indent=2)+'\n')
PY
