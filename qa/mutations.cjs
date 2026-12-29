'use strict';

// Reference-only self-check. Run the real Node test runner on isolated copies.
// Print counts and assertion names only. Child TAP may contain local file paths.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const engine = source('reference/engine.js');
const stub = require('../starter/engine.js').hint.toString();
const original = require('../reference/engine.js').hint.toString();
const marker = 'TODO (optional): Return a shortest next move or -1';
assert.ok(stub.includes(marker) && source('starter/engine.js').includes(stub));

function replaceOnce(from, to) {
  assert.equal(engine.split(from).length, 2, 'Expected exactly one mutation site');
  assert.notEqual(from, to);
  return engine.replace(from, () => to);
}

function run(dir, label, hints, expectFailure) {
  const args = ['--test', '--test-reporter=tap'];
  if (hints) args.push('qa/hints.cjs');
  const proc = spawnSync(process.execPath, args, {
    cwd: dir, windowsHide: true, timeout: 30000, encoding: 'utf8'
  });
  assert.ok(!proc.error && !proc.signal, label + ' failed to run');
  assert.equal(proc.status, expectFailure ? 1 : 0, label + ' unexpected exit code');
  const tap = proc.stdout.replaceAll('\r\n', '\n');
  const count = key => Number(tap.match(new RegExp('^# ' + key + ' (\\d+)$', 'm'))?.[1]);
  const total = hints ? 7 : 21;
  assert.equal(count('tests'), total, label + ' incomplete run');
  assert.equal(count('pass') + count('fail'), total);
  for (const key of ['cancelled', 'skipped', 'todo']) assert.equal(count(key), 0);
  const failures = [...tap.matchAll(/^not ok \d+ - (.+?)\n([\s\S]*?)^  \.\.\.$/gm)];
  assert.equal(failures.length, count('fail'));
  if (expectFailure) {
    assert.ok(failures.length);
    for (const [, , details] of failures) {
      assert.ok(details.includes("failureType: 'testCodeFailure'"), 'Runner or setup failure');
      if (hints) assert.ok(details.includes(marker), 'Expected the starter TODO');
      else assert.ok(details.includes("code: 'ERR_ASSERTION'"), 'Expected an assertion failure');
    }
    if (hints) assert.equal(failures.length, total);
    else {
      const failed = failures.find(([, name]) => name === expectFailure.test);
      assert.ok(failed && failed[2].includes(expectFailure.check), 'Wrong assertion failed');
    }
  } else assert.equal(failures.length, 0);
  const reason = !expectFailure ? '' : hints ? ' | starter TODO in every case' :
    ' | ERR_ASSERTION in ' + expectFailure.test;
  console.log(label + ' | ' + (hints ? 'hints' : 'required') + ' | exit=' + proc.status +
    ' pass=' + count('pass') + ' fail=' + count('fail') + reason);
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-check-'));
try {
  console.log('Node ' + process.version + ' | independent temporary copies | TAP counts');
  for (const folder of ['reference', 'tests', 'qa']) fs.mkdirSync(path.join(temp, folder));
  for (const file of ['reference/levels.js', 'qa/hints.cjs', ...fs.readdirSync(path.join(root, 'tests')).map(f => 'tests/' + f)]) {
    fs.copyFileSync(path.join(root, file), path.join(temp, file));
  }
  const setEngine = text => fs.writeFileSync(path.join(temp, 'reference', 'engine.js'), text);
  setEngine(engine);
  run(temp, 'Original', false);
  run(temp, 'Original', true);

  setEngine(replaceOnce(original, stub));
  run(temp, 'Starter hint', false);
  run(temp, 'Starter hint', true, true);

  setEngine(replaceOnce("E: 'N', S: 'W'", "E: 'S', S: 'W'"));
  run(temp, 'Broken reflection', false, {
    test: 'All eight mirror interactions reflect toward the expected edge',
    check: 'E/'
  });
  setEngine(replaceOnce('lit.size === level.targets.length', 'lit.size > 0'));
  run(temp, 'Any receiver unlocks', false, {
    test: 'Two hits on one receiver leave the other receiver dark',
    check: 'true !== false'
  });
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
console.log('PASS optional hint isolated, both rule defects detected by the required suite');
