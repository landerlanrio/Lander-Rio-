#!/usr/bin/env bash
# Execute na raiz do checkout com a revisão, o destino novo e o diretório de ferramentas.
set -euo pipefail
unset PYTHONOPTIMIZE
ref=${1:?Informe a revisão Git}
destination=${2:?Informe um diretório novo para receber os artefatos}
tools_dir=${3:-${LR_QA_TOOLS_DIR:?Informe o diretório de ferramentas no terceiro argumento ou em LR_QA_TOOLS_DIR}}
tools_dir=$(realpath "$tools_dir")
commit=$(git rev-parse --verify --end-of-options "$ref^{commit}")
if [[ -e "$destination" || -L "$destination" ]]; then
  echo 'O destino já existe. Escolha um novo diretório.' >&2
  exit 1
fi
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
output="$scratch/artefatos"
mkdir "$output"
mkdir "$scratch/source"
git archive --format=tar "$commit" | tar -xf - -C "$scratch/source"
cmp "$scratch/source/scripts/commercial-homologation-tools/package-lock.json" "$tools_dir/package-lock.json"
python3 "$scratch/source/scripts/verify_site.py" > "$output/source-integrity.json"
# O preparador extraído consulta o repositório apenas para exportar o SHA selecionado.
GIT_DIR=$(git rev-parse --absolute-git-dir) python3 "$scratch/source/scripts/prepare_hosted_qa.py" \
  --out "$scratch/qa" --source-commit "$commit"
(cd "$scratch/qa" && node "$scratch/source/scripts/verify_hosted_qa_bundle.mjs" --tree "$scratch/qa" --tools "$tools_dir" --out "$scratch/qa-proof")
cp "$scratch/qa-proof/proof.json" "$output/staging-proof.json"
node --input-type=module - "$scratch/source" "$scratch/source-bundle" "$tools_dir" <<'JS'
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [source, out, tools] = process.argv.slice(2);
process.chdir(source);
const {zipFunctions} = await import(pathToFileURL(path.join(tools, 'node_modules/@netlify/zip-it-and-ship-it/dist/main.js')));
await zipFunctions(path.join(source, 'netlify/functions'), out, {basePath:source, archiveFormat:'zip', config:{'*':{nodeBundler:'esbuild'}}});
JS
python3 - "$scratch" "$output" "$commit" <<'PY'
import hashlib, io, json, sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
scratch, out = map(Path, sys.argv[1:3])
commit=sys.argv[3]
def sha(data):
    return hashlib.sha256(data).hexdigest()
def add(archive, name, data):
    info=ZipInfo(name,(1980,1,1,0,0,0))
    info.external_attr=0o100644 << 16
    archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=6)
for kind, tree, bundles in [('candidate',scratch/'source',scratch/'source-bundle'),('staging',scratch/'qa',scratch/'qa-proof/archives')]:
    manifest=json.loads((bundles/'manifest.json').read_text())
    functions={f['name']:f for f in manifest['functions']}
    expected={'commercial-health','commercial-lead'}
    if kind=='staging': expected.update(['qa-disabled-services','qa-disabled-forms'])
    assert set(functions)==expected
    files={}
    for p in sorted((tree/'site').rglob('*')):
        if p.is_file(): files['publish/'+p.relative_to(tree/'site').as_posix()]=p.read_bytes()
    routes={}
    for name, f in sorted(functions.items()):
        data=(bundles/(name+'.zip')).read_bytes()
        with ZipFile(io.BytesIO(data)) as archive:
            assert archive.testzip() is None and name+'.mjs' in archive.namelist()
        files[f'functions/{name}.zip']=data
        routes[name]={k:v for k,v in f.items() if k not in ['path','mainFile','timestamp']}
    assert any(r.get('pattern')=='/api/commercial/lead' for r in routes['commercial-lead']['routes'])
    assert any(r.get('pattern')=='/api/commercial/health' for r in routes['commercial-health']['routes'])
    check={'source_commit':commit,'target':kind,'functions':routes,'files':{k:sha(v) for k,v in sorted(files.items())}}
    files['review/inventory.json']=(json.dumps(check,indent=2,sort_keys=True)+'\n').encode()
    files['review/root-netlify.toml']=(tree/'netlify.toml').read_bytes()
    dest=out/f'{kind}-review-{commit[:12]}.zip'
    with ZipFile(dest,'w') as archive:
        for key,value in sorted(files.items()): add(archive,key,value)
    with ZipFile(dest) as archive:
        assert archive.testzip() is None and set(archive.namelist())==set(files)
        for key,digest in check['files'].items(): assert sha(archive.read(key))==digest
    print(kind, len(check['files'])-len(functions),'static files,',len(functions),'functions',sha(dest.read_bytes()))
PY
bash "$scratch/source/scripts/website-release/build-projects.sh" "$scratch" "$output" "$commit" "$tools_dir"
cp "$scratch/source/docs/audit/PUBLICACAO.md" "$output/PUBLICACAO.md"
python3 - "$output" <<'PY'
import hashlib, sys
from pathlib import Path
out=Path(sys.argv[1])
def sha(data): return hashlib.sha256(data).hexdigest()
with (out/'SHA256SUMS').open('w') as checksum:
    for p in sorted(out.iterdir()):
        if p.name!='SHA256SUMS': print(f'{sha(p.read_bytes())}  {p.name}',file=checksum)
PY
(cd "$output" && sha256sum -c SHA256SUMS)

mkdir -p -- "$(dirname "$destination")"
mkdir -- "$destination"
mv -- "$output"/* "$destination/"
printf 'Artefatos do commit %s em %s\n' "$commit" "$destination"
