#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import { askGrok, DEFAULT_MODEL } from '../src/grok.js';
import { buildPrompt, parseArgs, stripAnsi, tail } from '../src/explain.js';

const HELP = `grok-explain: paste an error, get the root cause and the fix, explained by Grok.

Usage:
  <command> 2>&1 | grok-explain        Explain piped output
  grok-explain build.log               Explain a log file
  grok-explain "TypeError: x is undefined"
  grok-explain -- npm test             Run a command and explain it if it fails

Options:
  -f, --file <path>    Include a related source file (repeatable)
  -l, --lang <name>    Answer language (default: English)
  -m, --model <id>     Grok model (default: $GROK_MODEL or ${DEFAULT_MODEL})
      --max-chars <n>  Characters of output to send, from the end (default: 12000)
      --always         With "--", explain even when the command succeeds
  -v, --version        Print version
  -h, --help           Show this help

Environment:
  XAI_API_KEY          Your xAI API key (required)
`;

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) return void process.stdout.write(HELP);
  if (opts.version) {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    return void console.log(pkg.version);
  }

  let log = '';
  let command = '';
  let exitCode = null;

  if (opts.command) {
    command = opts.command.join(' ');
    process.stderr.write(`▶ Running: ${command}\n`);
    const res = spawnSync(opts.command[0], opts.command.slice(1), {
      encoding: 'utf8',
      shell: process.platform === 'win32',
      maxBuffer: 64 * 1024 * 1024,
    });
    if (res.error) throw new Error(`Could not run command: ${res.error.message}`);
    exitCode = res.status;
    log = `${res.stdout || ''}${res.stderr || ''}`;
    process.stdout.write(log);
    if (exitCode === 0 && !opts.always) {
      process.stderr.write('\n✅ Command succeeded. Nothing to explain (use --always to explain anyway).\n');
      return;
    }
  } else if (opts.inputs.length) {
    log = opts.inputs
      .map((x) => (existsSync(x) ? readFileSync(x, 'utf8') : x))
      .join('\n');
  } else if (!process.stdin.isTTY) {
    log = await readStdin();
  } else {
    process.stdout.write(HELP);
    return;
  }

  log = tail(stripAnsi(log).trim(), opts.maxChars);
  if (!log) throw new Error('Nothing to explain: the input is empty.');

  const files = opts.files.map((path) => ({ path, content: tail(readFileSync(path, 'utf8'), 8000) }));
  const env = { OS: `${os.type()} ${os.release()} (${process.arch})`, Node: process.version, Shell: process.env.SHELL || process.env.ComSpec };

  const { system, prompt } = buildPrompt({ log, command, exitCode, lang: opts.lang, env, files });
  process.stderr.write('\n🔍 Asking Grok...\n\n');
  const answer = await askGrok({ prompt, system, ...(opts.model ? { model: opts.model } : {}) });
  process.stdout.write(`${answer}\n`);
  if (exitCode) process.exitCode = exitCode;
}

main().catch((err) => {
  process.stderr.write(`grok-explain: ${err.message}\n`);
  process.exitCode = 1;
});
