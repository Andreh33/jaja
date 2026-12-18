import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, realpathSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

const rootKey = 'LATECH_TEST_SQLITE_ROOT';
const marker = 'latech-test-sqlite-';

type Fixture = (t: TestContext, directory: string) => Promise<void>;

/**
 * libSQL's native bindings may hold the file past client.close() until V8 runs
 * finalizers. NTFS refuses to unlink it. Run the same named test in a process
 * whose exit deterministically releases those handles before parent cleanup.
 * The parent checks the TAP totals too, so no match, a skip or a TODO is a failure.
 */
export function databaseTest(moduleUrl: string) {
  const filename = fileURLToPath(moduleUrl);
  return (name: string, run: Fixture) =>
    test(name, async (t) => {
      const temp = realpathSync(tmpdir());
      const worker = process.env[rootKey];
      if (process.platform === 'win32' && worker) {
        assert.equal(worker, realpathSync(worker));
        assert.equal(dirname(worker), temp);
        assert.match(basename(worker), /^latech-test-sqlite-[A-Za-z0-9]{6}$/);
        assert.equal(readdirSync(worker).length, 0, 'Each test must start with an empty fixture directory.');
        return run(t, worker);
      }
      const root = mkdtempSync(join(temp, marker));
      const cleanup = () => {
        assert.equal(dirname(root), temp);
        assert.equal(realpathSync(root), root);
        assert.ok(root.startsWith(join(temp, marker)));
        rmSync(root, { recursive: true, maxRetries: 3, retryDelay: 100 });
      };
      if (process.platform !== 'win32') {
        try {
          await run(t, root);
        } finally {
          t.after(cleanup);
        }
        return;
      }
      try {
        const env: NodeJS.ProcessEnv = { ...process.env, [rootKey]: root };
        delete env.NODE_TEST_CONTEXT;
        const pattern = '^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
        const result = spawnSync(
          process.execPath,
          [
            '--import',
            'tsx',
            '--test',
            '--test-isolation=none',
            '--test-reporter=tap',
            '--test-name-pattern=' + pattern,
            filename,
          ],
          { env, encoding: 'utf8', timeout: 60000, windowsHide: true },
        );
        if (result.error) throw result.error;
        const diagnostic = result.stdout + '\n' + result.stderr;
        assert.equal(result.status, 0, diagnostic);
        const lines = result.stdout.split(/\r?\n/);
        const native = lines.find((line) => line.startsWith('# Native directory fsync'));
        if (native) t.diagnostic(native.slice(2));
        for (const total of ['tests 1', 'pass 1', 'fail 0', 'skipped 0', 'todo 0']) {
          assert.ok(lines.includes('# ' + total), diagnostic);
        }
      } finally {
        cleanup();
      }
    });
}
