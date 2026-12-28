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
command -v gcloud >/dev/null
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
# Reuse the existing Cloud Shell Google session; never print its bearer token.
token=subprocess.run(['gcloud','auth','print-access-token','--quiet'],check=True,capture_output=True,text=True).stdout.strip()
project=os.environ['SM_TEST_PROJECT']
base='https://firebase.googleapis.com/v1beta1/'
def get(path):
    request=urllib.request.Request(base+path,headers={'Authorization':'Bearer '+token,'x-goog-user-project':project})
    try:
        with urllib.request.urlopen(request,timeout=40) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        try:
            reason=json.load(error).get('error',{}).get('message','Sem descrição')
        except (ValueError,AttributeError):
            reason='Sem descrição'
        raise SystemExit('Consulta Firebase recusada: HTTP '+str(error.code)+': '+reason+'. Nenhum deploy executado.')
    except Exception as error:
        raise SystemExit('Consulta da configuração pública Firebase falhou: '+type(error).__name__+'. Nenhum deploy executado.')
apps=get('projects/'+project+'/webApps').get('apps',[])
apps=[app for app in apps if app.get('state','ACTIVE')=='ACTIVE']
if not apps:
    raise SystemExit('Nenhum aplicativo web ativo no projeto de teste. Nenhum deploy executado.')
config=get(apps[0]['name']+'/config')
if config.get('projectId')!=project:
    raise SystemExit('Configuração retornada é de outro projeto. Nenhum deploy executado.')
(root/'.test-preview-firebase.json').write_text(json.dumps(config))
print('Fonte revisada: '+sha)
print('Projeto Firebase confirmado: '+project)
print('Diretório novo: '+str(root))
PY
cp -- "$SM_TOOLS_DIR/prepare-test-preview.mjs" "$SM_WORK_DIR/scripts/prepare-test-preview.mjs"
cp -- "$SM_TOOLS_DIR/verify-test-preview.mjs" "$SM_WORK_DIR/scripts/verify-test-preview.mjs"
cd -- "$SM_WORK_DIR"
# CLI state and generated files stay in this disposable checkout, outside version control.
printf '\n.netlify/\n.test-preview-firebase.json\n' >> .gitignore
npm install --ignore-scripts --no-audit --no-fund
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
if ! npx --yes netlify-cli@23.11.0 deploy --prod --site "$SM_TEST_SITE" --dir public --functions Netlify/Funtions --no-build --message "Previa teste blocos 1-3 fonte $SM_SOURCE_COMMIT" --json > sm-test-deploy-result.json; then
  printf '\nDeploy não confirmado. Se o erro for de autenticação, execute: npx --yes netlify-cli@23.11.0 login\n'
  printf 'O resultado e o pacote ficaram em: %s\n' "$SM_WORK_DIR"
  exit 1
fi
node --input-type=module -e 'import fs from "node:fs";const d=JSON.parse(fs.readFileSync("sm-test-deploy-result.json","utf8"));console.log(JSON.stringify({deployId:d.deploy_id,url:d.deploy_url||d.ssl_url||d.url,siteId:process.env.SM_TEST_SITE,sourceCommit:process.env.SM_SOURCE_COMMIT},null,2));'
printf '\nEnvie somente o resumo acima ao Codex para conferir o deploy. Não envie arquivos de credenciais.\n'
