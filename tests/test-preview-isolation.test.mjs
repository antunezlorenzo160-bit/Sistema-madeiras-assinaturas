import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseExpressionAt} from 'acorn';
import {prepareTestHtml,prepareTestModule,prepareTestServer,validateTestConfig,validateExistingTestManifest,REVIEWED_COMMIT,TEST_PROJECT,TEST_SITE} from '../scripts/prepare-test-preview.mjs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const config={apiKey:'AIza'+'x'.repeat(35),authDomain:TEST_PROJECT+'.firebaseapp.com',projectId:TEST_PROJECT,storageBucket:TEST_PROJECT+'.firebasestorage.app',messagingSenderId:'123456789',appId:'1:123456789:web:0123456789abcdef'};
function split(text){const at=text.indexOf('const TEMPLATE=')+'const TEMPLATE='.length,end=parseExpressionAt(text,at,{ecmaVersion:'latest'}).end;return {app:JSON.parse(text.slice(at,end)),outer:text.slice(0,at)+text.slice(end)};}
test('both outer login and inner app are switched to the isolated project before build',()=>{
 const result=prepareTestHtml(html,config),parts=split(result);
 assert.ok(parts.outer.includes('"projectId":"'+TEST_PROJECT+'"'));
 assert.ok(parts.app.includes('"projectId":"'+TEST_PROJECT+'"'));
 assert.ok(result.includes('Prévia TESTE'));
 assert.ok(!result.includes('estoque-madeiras-cc4d7'));
 assert.equal(html,readFileSync(new URL('../public/index.html',import.meta.url),'utf8'));
});
test('production project, domain and storage cannot be accepted as test configuration',()=>{
 for(const invalid of [{...config,projectId:'estoque-madeiras-cc4d7'},{...config,authDomain:'estoque-madeiras-cc4d7.firebaseapp.com'},{...config,storageBucket:'estoque-madeiras-cc4d7.firebasestorage.app'},{}])assert.throws(()=>validateTestConfig(invalid));
});
test('missing or changed configuration anchors stop preparation instead of leaving a fallback',()=>{
 assert.throws(()=>prepareTestHtml(html.replace('const config={','const changedConfig={'),config));
 assert.throws(()=>prepareTestHtml(html.replace('const TEMPLATE=','const changedTemplate='),config));
});
test('unexpected production reference outside the two configurations blocks output',()=>{
 assert.throws(()=>prepareTestHtml(html+'\n<!-- estoque-madeiras-cc4d7 -->',config),/produção permaneceu/);
});

test('standalone team, employee and registration pages also use the isolated project',()=>{
 for(const path of ['cadastro','equipe','funcionario','plataforma','producao','pagamento','contratacao']){
  const original=readFileSync(new URL('../public/'+path+'/app.mjs',import.meta.url),'utf8');
  const next=prepareTestModule(original,config);
  assert.ok(!next.includes('estoque-madeiras-cc4d7'),path);
  assert.ok(next.includes('"projectId":"'+TEST_PROJECT+'"'),path);
  assert.ok(next.includes("'sm-madeiras-login'"),'Firebase app name and login persistence stay unchanged');
 }
 assert.throws(()=>prepareTestModule("const unexpected='estoque-madeiras-cc4d7';",config));
});

test('test packaging changes only the backend project guard and keeps the default production source intact',()=>{
 const path=new URL('../Netlify/Funtions/lib/platform-auth.mjs',import.meta.url),source=readFileSync(path,'utf8');
 const prepared=prepareTestServer(source);
 assert.equal(prepared,source.replace("account.project_id !== 'estoque-madeiras-cc4d7'","account.project_id !== '"+TEST_PROJECT+"'"));
 assert.equal(prepareTestServer(prepared),prepared);
 assert.equal(readFileSync(path,'utf8'),source);
 assert.match(source,/account\.project_id !== 'estoque-madeiras-cc4d7'/);
 assert.throws(()=>prepareTestServer(source.replace('account.project_id !==','account.project_id ===')),/Guarda/);
});

test('prepared server accepts only test credentials while unchanged default server accepts only production credentials',()=>{
 const original=readFileSync(new URL('../Netlify/Funtions/lib/platform-auth.mjs',import.meta.url),'utf8');
 const invoke=(source,project)=>{
  const code=source.slice(source.indexOf('export function serverDb(){')).replace('export ','');
  const marker={},c=vm.createContext({process:{env:{FIREBASE_SERVICE_ACCOUNT_JSON:JSON.stringify({project_id:project})}},PlatformError:class extends Error{constructor(status,message){super(message);this.status=status;}},getApps:()=>[],cert:account=>({project:account.project_id}),initializeApp(){},getFirestore:()=>marker});
  vm.runInContext(code,c);return c.serverDb();
 };
 assert.throws(()=>invoke(original,TEST_PROJECT),e=>e.status===503);
 assert.doesNotThrow(()=>invoke(original,'estoque-madeiras-cc4d7'));
 const isolated=prepareTestServer(original);
 assert.doesNotThrow(()=>invoke(isolated,TEST_PROJECT));
 for(const project of ['estoque-madeiras-cc4d7','other-project',null])assert.throws(()=>invoke(isolated,project),e=>e.status===503);
});

test('legacy six-block command stays pinned and never requests a Google access token (not used by this new package)',()=>{
 const script=readFileSync(new URL('../scripts/update-auth-test-preview.sh',import.meta.url),'utf8');
 assert.match(script,/SM_SOURCE_COMMIT=3a0173a20da9f4024f6286532eebc26b1c1f5c9f/);
 assert.match(script,/SM_TEST_SITE=4052d628-fe08-429b-a457-a69eeb3dc24d/);
 for(const file of ['access-startup-build.mjs','access-startup-deadline.mjs','access-startup-policy.mjs'])assert(script.includes('cp -- "$SM_TOOLS_DIR/'+file+'"'));
 assert.doesNotMatch(script,/gcloud|print-access-token|c1ed8396-56a7-4354-a693-eee228eecdea/);
 assert.match(script,/validateTestConfig\(JSON\.parse/);
});

test('upgrade accepts only df9df67 or approved 991ebc0 application',()=>{
 const target={projectId:TEST_PROJECT,siteId:TEST_SITE,reviewedSourceCommit:REVIEWED_COMMIT};
 assert.equal(validateExistingTestManifest(target),target);
 assert.doesNotThrow(()=>validateExistingTestManifest({...target,reviewedSourceCommit:'df9df6747c39411e6c168625e28583fc2470b207'}));
 for(const rejected of ['f7552723341748f9b74619c48d40c6bd1b93aeda','ef16f053796a3782fcbe031bfd03b6eebf405683','d4dd353828ec9bdbe625df3eae7854497ecf83c8','738430b5992eceb453e5e255d7874f774c0d9b2c','10954d970be3de0d2827180da5d6c6bd9c4c2dd6','320b176c9e048c99d9e0f14bf33cf5a109b23f53','597ff1482f63c4755bdbc40c70e6fe1f15691504','3dd7bc2618b02d85583986018e1af10073281d07'])assert.throws(()=>validateExistingTestManifest({...target,reviewedSourceCommit:rejected}));
 for(const changed of [{projectId:'estoque-madeiras-cc4d7'},{siteId:'other-site'},{reviewedSourceCommit:'main'},{}]){
  if(Object.keys(changed).length)assert.throws(()=>validateExistingTestManifest({...target,...changed}));
  else assert.throws(()=>validateExistingTestManifest(changed));
 }
 const prepared=split(prepareTestHtml(html,config));
 for(const text of [prepared.app,prepared.outer])assert(text.includes('<title>Prévia TESTE — blocos 1–9 — '+REVIEWED_COMMIT.slice(0,7)+'</title>'));
});
