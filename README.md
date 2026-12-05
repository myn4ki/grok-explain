<div align="center">

# grok-explain

**Pipe in an error and get back its root cause and fix, explained by Grok.**

[![CI](https://github.com/myn4ki/grok-explain/actions/workflows/ci.yml/badge.svg)](https://github.com/myn4ki/grok-explain/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/dependencies-0-blue.svg)](package.json)
[![Powered by Grok](https://img.shields.io/badge/powered%20by-Grok-000000.svg)](https://x.ai/api)

[Features](#features) ·
[Install](#install) ·
[Usage](#usage) ·
[Privacy](#privacy) ·
[Contributing](#contributing)

</div>

---

**Stop copy-pasting stack traces into a browser.** Pipe any error, log or failing command
into `grok-explain`, and **Grok** (xAI) tells you what happened, why, and how to fix it.

```console
$ grok-explain -- npm test
▶ Running: npm test
...
Error: Cannot find module 'dotenv'
Require stack:
- /app/src/config.js

🔍 Asking Grok...

## What happened
Node could not load the `dotenv` package required by `src/config.js`.

## Root cause
> Error: Cannot find module 'dotenv'

`dotenv` is imported but not installed, most likely because it is missing from
`package.json` or `node_modules` is out of date.

## Fix
1. `npm install dotenv`
2. Commit the updated `package.json` and `package-lock.json`.

## Verify
Run `npm test` again; the module error should be gone.
```

## Features

- **Four ways in:** pipe, file, inline text, or wrap a command with `--`.
- **Smart trimming.** Keeps the end of long logs, where errors live, and strips ANSI colours.
- **Context aware.** Sends OS, Node version and shell. Attach source files with `-f`.
- **Structured answers.** What happened, root cause (quoting the exact log line), fix, verify.
- **Keeps exit codes.** `grok-explain -- cmd` exits with the command's own exit code, so it is safe in scripts.
- **Zero dependencies.** Node.js 20+.

## Install

```bash
npm install -g github:myn4ki/grok-explain
export XAI_API_KEY="xai-..."     # from https://console.x.ai
```

## Usage

```bash
# 1. Pipe output
cargo build 2>&1 | grok-explain

# 2. A log file
grok-explain ./logs/deploy.log

# 3. Inline text
grok-explain "TypeError: Cannot read properties of undefined (reading 'map')"

# 4. Wrap a command: it only asks Grok if the command fails
grok-explain -- pytest -x
grok-explain -f src/db.ts -- npm run migrate

# Answer in another language
grok-explain --lang Vietnamese -- go test ./...
```

| Option | Description |
|---|---|
| `-f, --file <path>` | Include a related source file (repeatable) |
| `-l, --lang <name>` | Answer language (default `English`) |
| `-m, --model <id>` | Grok model (default `$GROK_MODEL` or `grok-4.7`) |
| `--max-chars <n>` | Characters of output to send, taken from the end (default `12000`) |
| `--always` | With `--`, explain even if the command succeeds |

### Shell shortcut

```bash
# bash/zsh: explain the last failing command by re-running it
wtf() { grok-explain -- "$@"; }
wtf make build
```

## Privacy

Only the captured output, any files you attach with `-f`, and basic environment info
(OS, Node version, shell) are sent to the xAI API, with `store: false`. Watch out for secrets in logs.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our
[Code of Conduct](CODE_OF_CONDUCT.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

```bash
git clone https://github.com/myn4ki/grok-explain.git
cd grok-explain
npm test
```

## License

Released under the [MIT License](LICENSE).
