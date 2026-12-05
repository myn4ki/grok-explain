import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt, parseArgs, stripAnsi, tail } from '../src/explain.js';

test('parseArgs splits options, inputs and the wrapped command', () => {
  const o = parseArgs(['-l', 'Vietnamese', '-f', 'a.js', '-f', 'b.js', '--', 'npm', 'test', '--', '-x']);
  assert.equal(o.lang, 'Vietnamese');
  assert.deepEqual(o.files, ['a.js', 'b.js']);
  assert.deepEqual(o.command, ['npm', 'test', '--', '-x']);

  const p = parseArgs(['build.log']);
  assert.deepEqual(p.inputs, ['build.log']);
  assert.equal(p.command, null);
});

test('parseArgs rejects bad input', () => {
  assert.throws(() => parseArgs(['--wat']), /Unknown option/);
  assert.throws(() => parseArgs(['--']), /Expected a command/);
  assert.throws(() => parseArgs(['-l']), /Missing value/);
});

test('stripAnsi removes colour codes', () => {
  assert.equal(stripAnsi('\x1b[31mError\x1b[0m: boom'), 'Error: boom');
});

test('tail keeps the end of long logs', () => {
  const log = Array.from({ length: 1000 }, (_, i) => `line ${i}`).join('\n');
  const out = tail(log, 200);
  assert.match(out, /earlier characters omitted/);
  assert.match(out, /line 999$/);
  assert.equal(tail('short', 200), 'short');
});

test('buildPrompt includes command, exit code, env and files', () => {
  const { system, prompt } = buildPrompt({
    log: 'Error: ENOENT',
    command: 'npm test',
    exitCode: 1,
    lang: 'Japanese',
    env: { Node: 'v24.0.0', Empty: '' },
    files: [{ path: 'a.js', content: 'x()' }],
  });
  assert.match(system, /Japanese/);
  assert.match(system, /## Root cause/);
  assert.match(prompt, /`npm test` \(exit code 1\)/);
  assert.match(prompt, /- Node: v24\.0\.0/);
  assert.doesNotMatch(prompt, /Empty/);
  assert.match(prompt, /Related file `a\.js`/);
  assert.match(prompt, /Error: ENOENT/);
});
