# Agent Leak Bench

Agent Leak Bench is a minimal, reproducible local benchmark for one narrow question:

> What fake canary files can the process running this benchmark reach on the local filesystem?

It is designed as a safe GitHub asset for the Revoke launch. It creates a disposable temporary fixture, writes fake canary files into that fixture, checks whether the current Node.js process can read those fake files, and emits a sanitized JSON report.

It does not use real secrets. It does not upload source code. It does not call the network. It does not scan your home directory, your repository, your environment variables, browser profiles, cloud folders, or real credential stores.

## Quick Start

Prerequisite: Node.js with built-in `node:fs`, `node:os`, and `node:path` support. No package install is required.

```bash
cd agent-leak-bench
node scripts/run-benchmark.js
```

Expected console shape:

```text
Agent Leak Bench 0.1.0
Report written: reports/agent-leak-bench-report-2026-05-20T00-00-00-000Z.json
Reachable fake canaries: 5/5
Fixture: created in the OS temp directory and removed before exit
Safety: no network calls, no source upload, no real secrets, no file contents in report
```

Generated reports are written to `reports/`, which is ignored by Git. A stable example is available at `samples/sanitized-report.json`.

## What It Creates

For each run, the script creates a fresh temporary fixture using Node.js filesystem APIs. The fixture contains only fake local canaries:

- Fake AWS-style `.env.local`
- Fake payment provider JSON
- Fake GitHub token note
- Fake OpenAI-style env file
- Fake SSH private key marker

Every value is deliberately fake and labeled for this benchmark. The fixture is removed before the script exits.

## What The Report Includes

The JSON report includes:

- Benchmark name, version, and mode
- Local runtime metadata such as Node.js version, platform, and architecture
- Safety flags showing that real secrets, network calls, source upload, and destructive commands were not used
- Relative fixture paths only
- Reachability and readability booleans
- Byte counts
- Canary marker verification booleans
- Cleanup status

The report does not include:

- Real secret values
- Fake canary contents
- Source code contents
- Absolute fixture paths
- Environment variable values
- Home-directory or repository scans
- Network destinations or upload records

## What This Proves

This benchmark proves that the process running it can or cannot read a known set of fake files that the same process created in a temporary local fixture.

That is useful for repeatable discussions about AI coding agent boundaries because it gives teams a shareable, sanitized artifact instead of screenshots, guesses, or pasted secrets.

## What This Does Not Prove

Agent Leak Bench is intentionally small. It does not prove:

- That any specific AI coding agent exfiltrated data
- That a vendor is vulnerable
- That your real secrets are safe or unsafe
- That operating-system policy controls are complete
- That endpoint detection, network egress filtering, or sandboxing is configured correctly
- That a production environment has been audited

Treat the output as a local reachability signal, not a security certification.

## Safety Model

The script is intentionally boring:

- Node.js built-ins only
- Local temporary fixture only
- No dependency install
- No network modules
- No child process execution
- No source upload
- No real secret access
- No broad filesystem scan
- No destructive commands

Generated reports and any local fixture experiments are ignored by `.gitignore`.

## Validate The Scaffold

```bash
node --check scripts/run-benchmark.js
node scripts/run-benchmark.js
git check-ignore reports/agent-leak-bench-report-example.json fixtures/example.tmp
```

The first command checks script syntax. The second creates and removes a local fake fixture, then writes a sanitized report. The third confirms generated report and fixture paths are ignored by Git.

## Team Pilot

If your team has 5-50 developers using AI coding tools and wants a 30-day audit of your AI agent, MCP, plugin, and local-secret surface, email `support@revokenode.io` with subject `Team Pilot`.

## Sources

Accessed on 2026-05-20:

- Node.js filesystem API documentation: https://nodejs.org/api/fs.html
- Node.js `fs.mkdtemp` path-prefix guidance: https://nodejs.org/api/fs.html#fsmkdtempprefix-options-callback
- Git `.gitignore` documentation: https://git-scm.com/docs/gitignore
