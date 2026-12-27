import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

test('catalog-only employee permissions are enforced by full Firestore rules', async t => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8180',
    'This suite must run only against the local emulator.');
  assert.ok(process.env.SM_FIRESTORE_TEST_DEPS, 'Emulator test dependencies are required.');
  const require = createRequire(process.env.SM_FIRESTORE_TEST_DEPS + '/package.json');
  const {initializeTestEnvironment, assertSucceeds, assertFails} = require('@firebase/rules-unit-testing');
  const {doc, collection, getDocs, getDocFromServer, setDoc, updateDoc, deleteDoc, writeBatch} = require('firebase/firestore');
  const env = await initializeTestEnvironment({
    projectId: 'demo-employee-auth-ci',
    firestore: {host: '127.0.0.1', port: 8180,
      rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')}
  });
  t.after(() => env.cleanup());
  await env.clearFirestore();
  const catalog = 'empresas/tenant/dados/sm2_madeiras/registros/';
  const stock = 'empresas/tenant/dados/sm2_estoque1/registros/';
  const foreign = 'empresas/other/dados/sm2_madeiras/registros/proof';
  const marker = 'segurancaSessoes/worker';
  const original = {nome: 'Fictitious catalog proof', ensaio: 'AUTH_CI'};
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore(), batch = writeBatch(db);
    for (const [path, data] of [
      ['empresas/tenant', {ownerUid: 'owner'}],
      ['empresas/other', {ownerUid: 'foreign'}],
      ['membros/owner', {ativo: true, empresaId: 'tenant', papel: 'admin'}],
      ['membros/worker', {ativo: true, empresaId: 'tenant', papel: 'employee',
        permissionsVersion: 2, permissionsRevision: 1,
        permissoes: {catalog: {read: true, write: false}}}],
      [catalog + 'proof', original], [stock + 'proof', {quantidade: 1}],
      [foreign, original]
    ]) batch.set(doc(db, path), data);
    await batch.commit();
  });
  const worker = time => env.authenticatedContext('worker', {auth_time: time}).firestore();
  const reader = worker(200);
  const owner = env.authenticatedContext('owner', {auth_time: 200}).firestore();
  await t.test('employee reads and lists the allowed catalog', async () => {
    const result = await assertSucceeds(getDocFromServer(doc(reader, catalog + 'proof')));
    assert.deepEqual(result.data(), original);
    assert.equal((await assertSucceeds(getDocs(collection(reader, catalog.slice(0, -1))))).size, 1);
  });
  await t.test('direct SDK create, update and delete are denied; data stays unchanged', async () => {
    await assertFails(setDoc(doc(reader, catalog + 'unauthorized'), {nome: 'Rejected'}));
    await assertFails(updateDoc(doc(reader, catalog + 'proof'), {nome: 'Rejected'}));
    await assertFails(deleteDoc(doc(reader, catalog + 'proof')));
    assert.deepEqual((await getDocFromServer(doc(owner, catalog + 'proof'))).data(), original);
    assert.equal((await getDocFromServer(doc(owner, catalog + 'unauthorized'))).exists(), false);
  });
  await t.test('ungranted areas, other companies and unauthenticated reads are denied', async () => {
    await assertFails(getDocFromServer(doc(reader, stock + 'proof')));
    await assertFails(getDocFromServer(doc(reader, foreign)));
    await assertFails(setDoc(doc(reader, foreign), {nome: 'Rejected'}));
    await assertFails(getDocFromServer(doc(env.unauthenticatedContext().firestore(), catalog + 'proof')));
  });
  await t.test('employee cannot grant itself permissions or change a session marker', async () => {
    await assertFails(updateDoc(doc(reader, 'membros/worker'),
      {permissoes: {catalog: {read: true, write: true}}}));
    await assertFails(setDoc(doc(reader, marker), {revokedAfterAuthTimeS: 0, disabled: false}));
  });
  await t.test('company owner retains catalog write access', async () => {
    await assertSucceeds(setDoc(doc(owner, catalog + 'owner-proof'), {nome: 'Owner proof'}));
    await assertSucceeds(updateDoc(doc(owner, catalog + 'owner-proof'), {nome: 'Updated'}));
    await assertSucceeds(deleteDoc(doc(owner, catalog + 'owner-proof')));
  });
  const state = value => env.withSecurityRulesDisabled(context =>
    setDoc(doc(context.firestore(), marker), value));
  await t.test('revocation blocks old sessions; newer login preserves read-only permissions', async () => {
    await state({revokedAfterAuthTimeS: 200, disabled: false});
    await assertFails(getDocFromServer(doc(reader, catalog + 'proof')));
    const fresh = worker(201);
    await assertSucceeds(getDocFromServer(doc(fresh, catalog + 'proof')));
    await assertFails(updateDoc(doc(fresh, catalog + 'proof'), {nome: 'Rejected'}));
  });
  await t.test('disabled mirror blocks a fresh session and reactivation does not restore an old session', async () => {
    await state({revokedAfterAuthTimeS: 200, disabled: true});
    await assertFails(getDocFromServer(doc(worker(201), catalog + 'proof')));
    await state({revokedAfterAuthTimeS: 200, disabled: false});
    await assertSucceeds(getDocFromServer(doc(worker(201), catalog + 'proof')));
    await assertFails(getDocFromServer(doc(worker(200), catalog + 'proof')));
  });
});
