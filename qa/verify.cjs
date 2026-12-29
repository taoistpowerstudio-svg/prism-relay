'use strict';
// Reconcile the entire delivery tree against its manifest. No dependencies.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name));
const content=name=>read(name).toString('utf8');
const digest=name=>createHash('sha256').update(read(name)).digest('hex');
function walk(parent='') {
  const result=[];
  for(const item of fs.readdirSync(path.join(root,parent),{withFileTypes:true})) {
    const name=parent+item.name;
    if(name==='.git' || name==='SOURCES.csv') continue;
    if(item.isDirectory()) result.push(...walk(name+'/'));
    else {
      assert.ok(item.isFile(),'Unexpected link or object '+name);
      result.push(name);
    }
  }
  return result;
}
const [header,...records]=content('SOURCES.csv').replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
assert.equal(header,'path,method,source,rights,license,sha256');
const actual=walk().sort();
const entries=new Map();
for(const row of records) {
  // Fields in this manifest contain no commas, quotes or newlines.
  const fields=row.split(',');
  assert.equal(fields.length,6);
  assert.ok(fields.every(field=>field.trim().length && !field.includes('"')));
  const [name,,,,license,hash]=fields;
  assert.equal(license,'LICENSE.txt',name);
  assert.match(hash,/^[0-9a-f]{64}$/);
  assert.ok(!entries.has(name),'duplicate '+name);
  entries.set(name,hash);
}
assert.deepEqual([...entries.keys()].sort(),actual,'file inventory changed');
for(const file of actual) assert.equal(digest(file),entries.get(file),'hash mismatch '+file);
console.log('PASS '+actual.length+' files, exact inventory and SHA-256, excluding SOURCES.csv and Git metadata');
for(const word of ['AI 模型训练','评测','改写加工']) assert.ok(content('LICENSE.zh-CN.txt').includes(word));
for(const word of ['AI model training','evaluation','adaptation and further processing']) assert.ok(content('LICENSE.txt').includes(word));
for(const text of ['README','ACCEPTANCE','PLAYTEST','TASK','NOTES']) for(const suffix of ['.md','.zh-CN.md']){
  const name=text+suffix;
  assert.ok(entries.has(name),name);
  for(const link of content(name).matchAll(/\]\(([^)\r\n]+)\)/g)){
    const target=link[1].split('#')[0];
    if(target && !entries.has(target) && target!=='SOURCES.csv' && !actual.some(f=>target.endsWith('/') && f.startsWith(target))) {
      assert.fail(name+' has an unresolved link: '+target);
    }
  }
}
assert.equal(digest('starter/levels.js'),digest('reference/levels.js'));
for (const dir of ['starter','reference']) {
  for(const name of actual.filter(n=>n.startsWith(dir+'/'))) {
    const source=content(name);
    assert.doesNotMatch(source,/https?:|file:|(?:fetch|importScripts|WebSocket|XMLHttpRequest|sendBeacon)\s*\(|@import\b|url\s*\(/i,name);
    assert.doesNotMatch(source,/\.\.[\\/]|(?:starter|reference|tests|qa)[\\/]/,name);
    for(const match of source.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi)){
      const file=match[1];
      assert.match(file,/^[\w.-]+$/);
      assert.ok(entries.has(dir+'/'+file),file);
    }
  }
}
for(const file of [...actual,'SOURCES.csv']) {
  if(file.endsWith('.png')) {
    const bytes=read(file);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    for(let i=8;i<bytes.length;i+=12+bytes.readUInt32BE(i)) {
      assert.doesNotMatch(bytes.toString('ascii',i+4,i+8),/^(?:eXIf|tEXt|iTXt|zTXt)$/,file);
    }
    continue;
  }
  assert.doesNotMatch(content(file),/(?:[A-Za-z]:[\\/](?!\/)|\/(?:home|Users)\/|[\w.-]+@[\w.-]+\.[A-Za-z]{2,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|password|access_token|authorization)\s*[:=]\s*["']?[a-z0-9_.-]{8,})/i,file);
}
console.log('PASS license terms, identical levels, local references, path and credential patterns, PNG metadata');
