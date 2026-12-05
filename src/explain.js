// Pure helpers for grok-explain.

export function parseArgs(argv) {
  const opts = { lang: 'English', model: '', maxChars: 12000, files: [], always: false, help: false, version: false, command: null, inputs: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`Missing value for ${a}`);
      return v;
    };
    if (a === '--') {
      opts.command = argv.slice(i + 1);
      if (opts.command.length === 0) throw new Error('Expected a command after "--"');
      break;
    }
    switch (a) {
      case '-l': case '--lang': opts.lang = next(); break;
      case '-m': case '--model': opts.model = next(); break;
      case '-f': case '--file': opts.files.push(next()); break;
      case '--max-chars': opts.maxChars = Number.parseInt(next(), 10) || opts.maxChars; break;
      case '--always': opts.always = true; break;
      case '-h': case '--help': opts.help = true; break;
      case '-v': case '--version': opts.version = true; break;
      default:
        if (a.startsWith('-') && a.length > 1) throw new Error(`Unknown option: ${a}`);
        opts.inputs.push(a);
    }
  }
  return opts;
}

// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07]*\x07/g;

export function stripAnsi(text) {
  return String(text).replace(ANSI, '');
}

/**
 * Keep the end of the log, where errors usually are, starting on a line boundary.
 */
export function tail(text, maxChars) {
  if (text.length <= maxChars) return text;
  let cut = text.slice(-maxChars);
  const nl = cut.indexOf('\n');
  if (nl !== -1 && nl < 500) cut = cut.slice(nl + 1);
  return `[... ${text.length - cut.length} earlier characters omitted ...]\n${cut}`;
}

export function buildPrompt({ log, command = '', exitCode = null, lang = 'English', env = {}, files = [] }) {
  const system = [
    'You are Grok, an expert debugger helping a developer understand a failure from their terminal.',
    'Answer in this exact Markdown structure:',
    '## What happened: one or two plain sentences.',
    '## Root cause: the most likely cause first; mention alternatives only if genuinely plausible.',
    '## Fix: numbered steps with exact commands or code changes.',
    '## Verify: how to confirm the fix worked.',
    'Quote the exact log line that reveals the problem. Be concise and do not guess wildly; say what extra info would help if unsure.',
    `Write in ${lang}.`,
  ].join('\n');

  const envLines = Object.entries(env)
    .filter(([, v]) => v)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n');

  const prompt = [
    command ? `Command: \`${command}\`${exitCode !== null ? ` (exit code ${exitCode})` : ''}` : '',
    envLines ? `Environment:\n${envLines}` : '',
    ...files.map((f) => `Related file \`${f.path}\`:\n\`\`\`\n${f.content}\n\`\`\``),
    `Output:\n\`\`\`\n${log}\n\`\`\``,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { system, prompt };
}
