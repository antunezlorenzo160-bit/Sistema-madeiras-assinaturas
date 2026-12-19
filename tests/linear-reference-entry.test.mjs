import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {linearReferencePreviewEntryV920} from '../scripts/linear-reference-entry-build.mjs';
test('direct preview entry is the same built application, retaining assets, auth and company storage',()=>{
 const source=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');assert.equal(linearReferencePreviewEntryV920(source,true),source);assert.equal(readFileSync(new URL('../public/previa-linear-v919.html',import.meta.url),'utf8'),source);
});
test('entry rejects older builds and is disabled in production',()=>{assert.throws(()=>linearReferencePreviewEntryV920('<html>old</html>',true));assert.equal(linearReferencePreviewEntryV920('<html>production</html>',false),null);});
