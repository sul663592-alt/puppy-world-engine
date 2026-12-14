'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const E = require('../src/engine');
const book = require('../examples/harbor.json');
const [traveler, master] = book.cast;
const alt = book.branches[1].name;
const make = () => E.create('Coast',['A','B']);
const fact = {minute:2,kind:'confirmed',text:'Quiet',knows:['A'],public:false};

test('new story starts empty', () => assert.deepEqual(E.path(make(),'main'),[]));
test('a transaction never mutates the input or holds caller arrays', () => {
  const start = make();
  const input = structuredClone(fact);
  const next = E.append(start,'main',input);
  input.knows.length = 0;
  assert.deepEqual(next.scenes[0].knows,['A']);
  assert.deepEqual(start,make());
});
test('reader default hides red lantern and alternative ending', () => {
  assert.doesNotMatch(E.brief(book,'main'),/红色手灯|日记/);
  assert.equal(E.view(book,'main').length,3);
});
test('private witnesses and reader visibility are independent', () => {
  assert.match(E.brief(book,'main','actor',master),/红色手灯/);
  assert.doesNotMatch(E.brief(book,'main','actor',master),/渡船/);
  assert.doesNotMatch(E.brief(book,'main','actor',traveler),/红色手灯/);
});
test('view errors fail closed', () => {
  assert.throws(() => E.view(book,'main','actor','nobody'));
  assert.throws(() => E.view(book,'main','typo'));
  assert.throws(() => E.view(book,'wrong'));
});
test('filtered view redacts IDs and audience', () => {
  assert.deepEqual(Object.keys(E.view(book,'main')[0]).sort(),['kind','minute','text']);
});
test('writer views are detached', () => {
  const out = E.view(book,'main','writer');
  out[0].knows.pop();
  assert.equal(book.scenes[0].knows.length,3);
});
test('wrong branch, unknown ID and unseen claims have identical error codes', () => {
  const results = E.check(book,'main',traveler,[4,77,1,0,2,3]);
  assert.deepEqual(results.map(x=>x.code),['UNAVAILABLE','UNAVAILABLE','UNAVAILABLE','UNCONFIRMED']);
  assert.equal(results[3].index,5);
  assert.doesNotMatch(JSON.stringify(results),/手灯/);
});
test('an open question is not evidence', () => {
  assert.equal(E.check(book,alt,traveler,[4])[0].code,'UNCONFIRMED');
});
test('fork keeps the selected prefix and accepts an earlier timeline than the sibling', () => {
  const fork = E.fork(book,'main',0,'early');
  const next = E.append(fork,'early',{...fact,knows:[]});
  assert.deepEqual(E.path(next,'early'),[0,5]);
  assert.deepEqual(E.path(next,'main'),[0,1,2,3]);
  assert.deepEqual(E.path(next,alt),[0,4]);
  assert.equal(book.branches.length,2);
});
test('fork at origin and branch collisions', () => {
  assert.deepEqual(E.path(E.fork(book,'main',null,'zero'),'zero'),[]);
  assert.throws(()=>E.fork(book,'main',4,'sibling'));
  assert.throws(()=>E.fork(book,'main',null,alt));
});
test('reject reversed time without changing parent', () => {
  const start = E.append(make(),'main',fact);
  assert.throws(()=>E.append(start,'main',{...fact,minute:1}));
  assert.equal(start.scenes.length,1);
});
for (const [key, value] of Object.entries({
  parent:3,minute:-1,kind:'assumed',knows:['ghost'],public:'true',text:' ',unexpected:1
})) {
  test('reject bad '+key, () => {
    const bad = structuredClone(book);
    bad.scenes[1][key] = value;
    assert.throws(()=>E.validate(bad));
  });
}
test('reject orphaned scenes', () => {
  const bad = structuredClone(book);
  bad.branches.pop();
  assert.throws(()=>E.validate(bad));
});
test('round trip JSON', () => assert.equal(E.validate(JSON.parse(JSON.stringify(book))),true));
test('CLI check exit codes', () => {
  const check = id => spawnSync(process.execPath,['cli.js','check','examples/harbor.json','main',traveler,id]).status;
  assert.equal(check('0'),0);
  assert.equal(check('1'),1);
  assert.equal(check('-1'),2);
});
