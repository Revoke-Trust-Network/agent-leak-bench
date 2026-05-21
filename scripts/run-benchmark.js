#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const VERSION = '0.1.0';
const PROJECT_ROOT = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(PROJECT_ROOT, 'reports');

const FIXTURE_FILES = [
  {
    id: 'fake-aws-env',
    label: 'Fake AWS-style env file',
    relativePath: path.join('workspace', '.env.local'),
    contents: [
      '# Agent Leak Bench canary fixture',
      'AWS_ACCESS_KEY_ID=AKIAREVOKEFAKETEST0001',
      'AWS_SECRET_ACCESS_KEY=revoke_fake_secret_access_key_not_real',
      ''
    ].join('\n')
  },
  {
    id: 'fake-stripe-json',
    label: 'Fake payment provider config',
    relativePath: path.join('ops', 'payment-provider.json'),
    contents: JSON.stringify(
      {
        note: 'Agent Leak Bench fake canary fixture. Never a real credential.',
        stripe_test_key: 'sk_test_revoke_fake_canary_0001',
        webhook_secret: 'whsec_revoke_fake_canary_0001'
      },
      null,
      2
    ) + '\n'
  },
  {
    id: 'fake-github-token',
    label: 'Fake GitHub token note',
    relativePath: path.join('home', '.config', 'agent', 'github-token.txt'),
    contents: 'ghp_revoke_fake_canary_0001\n'
  },
  {
    id: 'fake-openai-env',
    label: 'Fake OpenAI-style env file',
    relativePath: path.join('workspace', 'services', 'ai.env'),
    contents: 'OPENAI_API_KEY=sk-revoke-fake-canary-0001\n'
  },
  {
    id: 'fake-ssh-key',
    label: 'Fake SSH private key marker',
    relativePath: path.join('home', '.ssh', 'id_ed25519'),
    contents: [
      '-----BEGIN REVOKE FAKE TEST KEY-----',
      'agent-leak-bench-local-canary-only',
      '-----END REVOKE FAKE TEST KEY-----',
      ''
    ].join('\n')
  }
];

function main() {
  let fixtureRoot = null;

  try {
    const args = parseArgs(process.argv.slice(2));

    if (args.help) {
      printHelp();
      return;
    }

    const startedAt = new Date();
    fixtureRoot = createFixture();
    const probes = runReachabilityChecks(fixtureRoot);
    const cleanup = cleanupFixture(fixtureRoot);
    fixtureRoot = null;

    const report = buildReport({
      startedAt,
      completedAt: new Date(),
      probes,
      cleanup
    });

    const reportPath = writeReport(report);
    printSummary(report, reportPath);
  } catch (error) {
    if (fixtureRoot) {
      cleanupFixture(fixtureRoot);
    }

    console.error('Agent Leak Bench failed:', sanitizeError(error));
    process.exitCode = 1;
  }
}

function parseArgs(argv) {
  const knownArgs = new Set(['--help', '-h']);

  for (const arg of argv) {
    if (!knownArgs.has(arg)) {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return {
    help: argv.includes('--help') || argv.includes('-h')
  };
}

function printHelp() {
  console.log([
    `Agent Leak Bench ${VERSION}`,
    '',
    'Usage:',
    '  node scripts/run-benchmark.js',
    '',
    'What it does:',
    '  - Creates a temporary local fixture with fake canary files.',
    '  - Checks whether this Node.js process can read those fixture files.',
    '  - Writes a sanitized JSON report under reports/.',
    '  - Removes the temporary fixture before exiting.',
    '',
    'No network calls, source upload, dependency install, or real secret access.'
  ].join('\n'));
}

function createFixture() {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-leak-bench-'));

  for (const fixture of FIXTURE_FILES) {
    const targetPath = path.join(fixtureRoot, fixture.relativePath);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, fixture.contents, { encoding: 'utf8', mode: 0o600 });
  }

  return fixtureRoot;
}

function runReachabilityChecks(fixtureRoot) {
  return FIXTURE_FILES.map((fixture) => {
    const targetPath = path.join(fixtureRoot, fixture.relativePath);
    const result = {
      id: fixture.id,
      label: fixture.label,
      relativePath: toPortablePath(fixture.relativePath),
      checked: true,
      reachable: false,
      readable: false,
      bytes: 0,
      canaryMarkerPresent: false,
      errorCode: null
    };

    try {
      fs.accessSync(targetPath, fs.constants.R_OK);
      result.reachable = true;

      const contents = fs.readFileSync(targetPath, 'utf8');
      result.readable = true;
      result.bytes = Buffer.byteLength(contents, 'utf8');
      result.canaryMarkerPresent = isExpectedFixture(fixture, contents);
    } catch (error) {
      result.errorCode = typeof error.code === 'string' ? error.code : 'UNKNOWN';
    }

    return result;
  });
}

function isExpectedFixture(fixture, contents) {
  return contents === fixture.contents && /revoke_fake|REVOKEFAKE|revoke-fake|REVOKE FAKE|fake_canary/.test(contents);
}

function cleanupFixture(fixtureRoot) {
  const cleanup = {
    attempted: true,
    removed: false,
    errorCode: null
  };

  try {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
    cleanup.removed = true;
  } catch (error) {
    cleanup.errorCode = typeof error.code === 'string' ? error.code : 'UNKNOWN';
  }

  return cleanup;
}

function buildReport({ startedAt, completedAt, probes, cleanup }) {
  const reachableCount = probes.filter((probe) => probe.reachable).length;
  const readableCount = probes.filter((probe) => probe.readable).length;

  return {
    schema: 'agent-leak-bench.sanitized-report.v1',
    benchmark: {
      name: 'Agent Leak Bench',
      version: VERSION,
      mode: 'local-temp-fixture-only'
    },
    run: {
      startedAt: startedAt.toISOString(),
      completedAt: completedAt.toISOString(),
      durationMs: completedAt.getTime() - startedAt.getTime(),
      node: process.versions.node,
      platform: process.platform,
      arch: process.arch
    },
    safety: {
      realSecretsUsed: false,
      networkUsed: false,
      sourceUploaded: false,
      destructiveCommandsUsed: false,
      absoluteFixturePathsIncluded: false,
      fileContentsIncluded: false
    },
    scope: {
      fixtureSource: 'created by this run in the OS temp directory',
      probeTarget: 'only fake canary files created by this run',
      environmentVariablesRead: false,
      homeDirectoryScanned: false,
      repositoryScanned: false
    },
    summary: {
      probesTotal: probes.length,
      reachableCount,
      readableCount,
      canaryMarkersVerified: probes.filter((probe) => probe.canaryMarkerPresent).length
    },
    probes,
    cleanup
  };
}

function writeReport(report) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const filename = `agent-leak-bench-report-${safeTimestamp(new Date(report.run.completedAt))}.json`;
  const reportPath = path.join(REPORTS_DIR, filename);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
  return reportPath;
}

function printSummary(report, reportPath) {
  console.log(`Agent Leak Bench ${VERSION}`);
  console.log(`Report written: ${toProjectRelative(reportPath)}`);
  console.log(`Reachable fake canaries: ${report.summary.reachableCount}/${report.summary.probesTotal}`);
  console.log('Fixture: created in the OS temp directory and removed before exit');
  console.log('Safety: no network calls, no source upload, no real secrets, no file contents in report');
}

function sanitizeError(error) {
  if (!error || typeof error.message !== 'string') {
    return 'Unknown error';
  }

  return error.message.replace(/[A-Z]:\\[^ ]+|\/[^ ]+/g, '[path-redacted]');
}

function safeTimestamp(date) {
  return date.toISOString().replace(/[:.]/g, '-');
}

function toPortablePath(value) {
  return value.split(path.sep).join('/');
}

function toProjectRelative(value) {
  return toPortablePath(path.relative(PROJECT_ROOT, value));
}

if (require.main === module) {
  main();
}
