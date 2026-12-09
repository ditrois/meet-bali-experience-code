import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../workflows/ci.yml', import.meta.url), 'utf8');

test('all CI jobs use standard GitHub runners without privileged triggers or credentials', () => {
  const runners = [...workflow.matchAll(/^\s+runs-on: (.+)$/gm)].map(match => match[1]);
  assert.deepEqual(runners, Array(4).fill('ubuntu-latest'));
  assert.match(workflow, /permissions:\n  contents: read/);
  assert.doesNotMatch(workflow, /secrets\.|self-hosted|ditrois-ci-ovh|pull_request_target|contents: write/);
  for (const action of workflow.matchAll(/uses: (.+)/g)) {
    assert.match(action[1], /@[a-f0-9]{40}(?: #.*)?$/);
  }
  assert.equal((workflow.match(/persist-credentials: false/g) || []).length, 3);
});

test('typecheck, Workers tests, browser tests, build and full dependency audit remain gated', () => {
  for (const command of ['npm run cf-typegen', 'npm run typecheck', 'npm test', 'npm run build', 'npm audit', 'npm run test:e2e']) {
    assert.ok(workflow.includes(command), `Missing check: ${command}`);
  }
  assert.match(workflow, /needs: \[changes, test, e2e\]/);
  assert.doesNotMatch(workflow, /continue-on-error|audit --omit|audit-level/);
});
