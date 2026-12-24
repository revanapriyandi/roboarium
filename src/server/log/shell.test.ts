import assert from 'node:assert/strict';
import { test } from 'node:test';

import { describeShell } from './shell.ts';

const verb = (command: string): string => describeShell(command).verb;

test('names what a command is really about', () => {
  assert.equal(verb('cd /c/app; npx playwright test a.spec --workers=1 2>&1 | tail -80'), 'test');
  assert.equal(verb('(node tools/heavy.mjs npx tsc --noEmit | tail -30); date'), 'types');
  assert.equal(verb('cd app && git status && git diff --stat'), 'git');
  assert.equal(verb('git add a.ts && git commit -m "feat: add the test runner"'), 'commit');
  assert.equal(verb('grep -rn "vitest" src | head'), 'search');
  assert.equal(verb('cat package.json'), 'read');
  assert.equal(verb('bash -lc "npm test"'), 'test');
  assert.equal(verb('npm install three'), 'install');
  assert.equal(verb('Get-ChildItem -Recurse'), 'search');
  assert.equal(verb('./deploy.sh'), 'run');
});

test('words inside quotes and scripts are not commands', () => {
  assert.equal(verb('echo "npm test"; ls'), 'search');
  assert.equal(verb("python - <<'E'\nprint('run jest')\nE"), 'run');
});

test('finds the files that a command writes', () => {
  const python = `cd app; python - <<'E'
p='src/a.ts'
s=open(p).read()
open(p,'w').write(s)
E`;
  assert.deepEqual(describeShell(python).paths, ['src/a.ts']);
  assert.equal(verb(python), 'edit');
  assert.deepEqual(describeShell("cat > docs/x.md <<'E'\nhi > y.ts\nE").paths, ['docs/x.md']);
  assert.deepEqual(describeShell("sed -i 's/a.ts/b/' src/c.tsx src/d.ts").paths, [
    'src/c.tsx',
    'src/d.ts',
  ]);
  assert.deepEqual(describeShell('npm test > out.log').paths, []);
  assert.deepEqual(describeShell('*** Begin Patch\n*** Update File: lib/a.rb\n').paths, [
    'lib/a.rb',
  ]);
});

test('an edit followed by its test counts as the test, and keeps the file', () => {
  const both = describeShell("sed -i 's/a/b/' src/a.ts; npx vitest run a.test.ts");
  assert.equal(both.verb, 'test');
  assert.equal(both.target, 'a.test.ts');
  assert.deepEqual(both.paths, ['src/a.ts']);
});
