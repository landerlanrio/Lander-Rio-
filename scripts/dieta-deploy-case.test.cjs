'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const diet = path.resolve(__dirname, '../site/dieta');

test('diet module graph links even when the deploy normalizes filename case', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lr-diet-case-'));
  try {
    for (const name of fs.readdirSync(diet).filter(n => n.endsWith('.js'))) {
      const dest = path.join(tmp, name.toLowerCase());
      const bytes = fs.readFileSync(path.join(diet, name));
      if (fs.existsSync(dest)) assert.deepEqual(fs.readFileSync(dest), bytes, `Divergent aliases: ${name}`);
      else fs.writeFileSync(dest, bytes);
    }
    const code = `const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = process.argv[1];
const cache = new Map();
function load(file) {
  assert.equal(path.dirname(file), root);
  if (!cache.has(file)) cache.set(file, new vm.SourceTextModule(fs.readFileSync(file, 'utf8'), {identifier:file}));
  return cache.get(file);
}
(async () => {
  const entry = load(path.join(root,'app-v21.js'));
  await entry.link((specifier, parent) => {
    assert.ok(specifier.startsWith('./'), 'Unexpected external dependency: ' + specifier);
    return load(path.resolve(path.dirname(parent.identifier), specifier));
  });
  assert.ok(cache.size >= 9, 'Incomplete module graph');
})().catch(error => { console.error(error); process.exitCode = 1; });`;
    const result = spawnSync(process.execPath, ['--experimental-vm-modules', '-e', code, tmp], {encoding:'utf8'});
    assert.equal(result.status, 0, result.stderr || String(result.error));
  } finally { fs.rmSync(tmp, {recursive:true,force:true}); }
});
