#!/usr/bin/env bash
# Only the isolated Auth test site may be updated by this script.
set -euo pipefail
umask 077
SM_SOURCE_COMMIT=3dd7bc2618b02d85583986018e1af10073281d07
SM_TEST_SITE=4052d628-fe08-429b-a457-a69eeb3dc24d
SM_TEST_PROJECT=sistema-de-madeiras-teste
SM_TOOLS_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
SM_WORK_DIR="$(mktemp -d "$HOME/sm-previa-blocos-123.XXXXXX")"
export SM_WORK_DIR SM_SOURCE_COMMIT SM_TEST_SITE SM_TEST_PROJECT
command -v node >/dev/null
command -v npm >/dev/null
python3 - <<'PY'
import io,json,os,pathlib,subprocess,tarfile,urllib.request,urllib.error
root=pathlib.Path(os.environ['SM_WORK_DIR'])
sha=os.environ['SM_SOURCE_COMMIT']
url='https://codeload.github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/tar.gz/'+sha
with urllib.request.urlopen(url,timeout=90) as response:
    archive=response.read()
with tarfile.open(fileobj=io.BytesIO(archive),mode='r:gz') as package:
    prefix=package.getmembers()[0].name.split('/')[0]+'/'
    for member in package.getmembers():
        if not member.name.startswith(prefix) or not member.isfile():
            continue
        relative=pathlib.PurePosixPath(member.name[len(prefix):])
        if relative.is_absolute() or '..' in relative.parts:
            raise SystemExit('Caminho inesperado no pacote.')
        target=root.joinpath(*relative.parts)
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(package.extractfile(member).read())
print('Fonte revisada: '+sha)
print('Projeto Firebase confirmado: '+project)
print('Diretório novo: '+str(root))
PY
cp -- "$SM_TOOLS_DIR/prepare-test-preview.mjs" "$SM_WORK_DIR/scripts/prepare-test-preview.mjs"
cp -- "$SM_TOOLS_DIR/verify-test-preview.mjs" "$SM_WORK_DIR/scripts/verify-test-preview.mjs"
cp -- "$SM_TOOLS_DIR/access-startup-build.mjs" "$SM_WORK_DIR/scripts/access-startup-build.mjs"
cp -- "$SM_TOOLS_DIR/access-startup-deadline.mjs" "$SM_WORK_DIR/public/access-startup-deadline.mjs"
cp -- "$SM_TOOLS_DIR/access-startup-policy.mjs" "$SM_WORK_DIR/public/access-startup-policy.mjs"
cd -- "$SM_WORK_DIR"
# CLI state and generated files stay in this disposable checkout, outside version control.
printf '\n.netlify/\n.test-preview-firebase.json\n' >> .gitignore
npm install --ignore-scripts --no-audit --no-fund
# The Firebase web config is public. No Google token or service-account file is needed.
node --input-type=module <<'JS'
import fs from 'node:fs';
import {parseExpressionAt} from 'acorn';
import {validateTestConfig,TEST_SITE,TEST_PROJECT,REVIEWED_COMMIT} from './scripts/prepare-test-preview.mjs';
const origin='https://madeiras-ensaio-auth-20261227.netlify.app/';
const response=await fetch(origin,{signal:AbortSignal.timeout(45000),cache:'no-store'});
if(!response.ok)throw Error('Prévia de teste indisponível: '+response.status);
const html=await response.text(),mr=await fetch(new URL('sm-preview-version.json',origin),{signal:AbortSignal.timeout(30000),cache:'no-store'});
if(!mr.ok)throw Error('Manifesto de teste ausente.');
const manifest=await mr.json();
if(manifest.projectId!==TEST_PROJECT||manifest.siteId!==TEST_SITE||manifest.reviewedSourceCommit!==REVIEWED_COMMIT)throw Error('Manifesto fora do alvo fixo de teste.');
const start=html.indexOf('const TEMPLATE=')+15;
if(start<15)throw Error('Template da prévia ausente.');
const suffix=html.slice(parseExpressionAt(html,start,{ecmaVersion:'latest'}).end),match=/const config=\s*/.exec(suffix);
if(!match)throw Error('Configuração pública ausente.');
const at=match.index+match[0].length,config=validateTestConfig(JSON.parse(suffix.slice(at,parseExpressionAt(suffix,at,{ecmaVersion:'latest'}).end)));
fs.writeFileSync('.test-preview-firebase.json',JSON.stringify(config));
console.log('Configuração pública confirmada no projeto '+TEST_PROJECT+'.');
JS
node scripts/prepare-test-preview.mjs .test-preview-firebase.json
export CONTEXT=deploy-preview
export MERCADO_PAGO_LIVE_ENABLED=false
python3 - <<'PY'
import pathlib,subprocess,tomllib
command=tomllib.loads(pathlib.Path('netlify.toml').read_text())['build']['command']
for step in command.split(' && '):
    args=step.split()
    if len(args)!=2 or args[0]!='node' or not args[1].startswith('scripts/') or not args[1].endswith('.mjs'):
        raise SystemExit('Comando de build inesperado; publicação interrompida.')
    subprocess.run(args,check=True)
PY
node scripts/verify-test-preview.mjs
# --prod changes the primary URL of THIS TEST SITE ONLY. Production site ID is never used.
# --prod selects this test site's existing production-context backend credentials.
# Explicit --context is incompatible with --no-build in CLI 23.11.0.
if ! npx --yes netlify-cli@23.11.0 deploy --prod --site "$SM_TEST_SITE" --dir public --functions Netlify/Funtions --no-build --message "Previa teste blocos 1-3 login rev11 fonte $SM_SOURCE_COMMIT" --json > sm-test-deploy-result.json; then
  printf '\nDeploy não confirmado. Se o erro for de autenticação, execute: npx --yes netlify-cli@23.11.0 login\n'
  printf 'O resultado e o pacote ficaram em: %s\n' "$SM_WORK_DIR"
  exit 1
fi
node --input-type=module -e 'import fs from "node:fs";const d=JSON.parse(fs.readFileSync("sm-test-deploy-result.json","utf8"));console.log(JSON.stringify({deployId:d.deploy_id,url:d.deploy_url||d.ssl_url||d.url,siteId:process.env.SM_TEST_SITE,sourceCommit:process.env.SM_SOURCE_COMMIT},null,2));'
printf '\nEnvie somente o resumo acima ao Codex para conferir o deploy. Não envie arquivos de credenciais.\n'
