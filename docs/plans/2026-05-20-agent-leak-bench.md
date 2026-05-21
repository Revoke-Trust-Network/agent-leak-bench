# Agent Leak Bench Scaffold Plan

Date: 2026-05-20

## Objective and Scope

Create a minimal public benchmark scaffold under `agent-leak-bench/` for Revoke launch use. The scaffold must be safe, local-only, fake-secret-only, dependency-free beyond Node.js built-ins, and useful as a GitHub asset.

In scope:

- README positioning, quick start, limitations, and Team Pilot call to action.
- Cross-platform Node.js script that creates a temporary fake canary fixture, checks local filesystem reachability for those fixture files only, writes a sanitized JSON report, and cleans up the fixture.
- Sample sanitized report.
- `.gitignore` rules for generated reports and fixtures.

Out of scope:

- Real secrets or real secret discovery.
- Source upload, network exfiltration, telemetry, or package installs.
- Promotional, financial, recruitment, platform-signing, or unsupported security-claim topics outside the benchmark's narrow local reachability scope.

## Assumptions and Constraints

- The write boundary is strictly this `agent-leak-bench/` directory.
- The benchmark should prove only that the current local process can read files it created in a temporary fixture.
- The report must not contain real file contents, real secrets, absolute fixture paths, source snippets, environment variables, or home-directory scans.
- The Team Pilot CTA should use the existing Revoke wording: email `support@revokenode.io` with subject `Team Pilot`.

## Official Source Links

Access date for all links: 2026-05-20.

- Node.js file system docs: `fs.mkdtempSync`, `fs.writeFileSync`, `fs.readFileSync`, and `fs.rmSync` are built-in filesystem APIs. Source: https://nodejs.org/api/fs.html
- Node.js temporary-directory guidance: `fs.mkdtemp` prefixes must include the intended parent path separator or a full child prefix. Source: https://nodejs.org/api/fs.html#fsmkdtempprefix-options-callback
- Node.js built-in module usage confirmed through Context7 for `/nodejs/node`, source file `doc/api/fs.md`.
- Git ignore behavior: `.gitignore` specifies intentionally untracked files for Git to ignore. Source: https://git-scm.com/docs/gitignore

## Execution Plan

1. Create `agent-leak-bench/.gitignore`.
2. Create `agent-leak-bench/scripts/run-benchmark.js`.
3. Create `agent-leak-bench/samples/sanitized-report.json`.
4. Create `agent-leak-bench/README.md`.
5. Run local validation commands without installing dependencies or making network calls.

## Validation Plan

- `node --check scripts/run-benchmark.js`
- `node scripts/run-benchmark.js`
- Inspect generated report for sanitized shape and absence of absolute fixture paths.
- `git check-ignore reports/agent-leak-bench-report-example.json fixtures/example.tmp`
- `git status --short -- agent-leak-bench`

## Reverse Review Pass 1: Assumptions, Dependencies, and Requirement Conflicts

- Risk: The README could overclaim security value. Mitigation: describe it as a local reachability benchmark, not a proof of exploitability, policy coverage, or vendor weakness.
- Risk: The script could accidentally scan user directories. Mitigation: only probe files created inside the run's own temporary fixture.
- Risk: A custom output path could write outside the assigned tree. Mitigation: provide no output-path flag; reports always write under `agent-leak-bench/reports/`.
- Risk: Sample output could include secret-like values. Mitigation: sample includes labels, relative paths, booleans, byte counts, and metadata only.

## Reverse Review Pass 2: Failure Modes, Security Risks, and Rollback Gaps

- Failure mode: Fixture cleanup fails on a locked file. Mitigation: report cleanup status by code only and use `fs.rmSync` with `recursive` and `force`.
- Security risk: Real secrets are read from environment variables or source files. Mitigation: do not read environment variables and do not enumerate any repository or home paths.
- Security risk: Report contains absolute temporary paths. Mitigation: report only fixture-relative paths and a text description of fixture source.
- Rollback: Delete the additive `agent-leak-bench/` directory if the launch scope changes; no other workspace files are modified.

## Completion Criteria

- All required files exist under `agent-leak-bench/`.
- Script validates with Node syntax check.
- Script runs locally and writes a sanitized report.
- Generated report and fixture paths are ignored by `.gitignore`.
- Final delivery lists changed paths and validation commands.
