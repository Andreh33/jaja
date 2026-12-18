import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { basename, dirname, join } from 'node:path';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

function privateAcl(action: 'create' | 'verify') {
  const script = fileURLToPath(new URL('./private-backup.ps1', import.meta.url));
  const result = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-File', script, action], {
    encoding: 'utf8',
    windowsHide: true,
  });
  assert.equal(result.trim(), 'owner-only');
}

/**
 * Production still requires POSIX file modes and directory fsync. In the
 * isolated Windows test process, keep real SQLite, all real fsync calls and
 * the production 0600 requests. Windows FlushFileBuffers needs a writable
 * handle for the SAME file/directory. Restrict that adapter to these fixtures.
 */
export function privateBackupFixture(t: TestContext, root: string) {
  const posix = process.platform !== 'win32';
  const directory = join(root, 'private');
  if (posix) {
    fs.mkdirSync(directory, { mode: 0o700 });
    assert.equal(fs.statSync(directory).mode & 0o777, 0o700);
    return {
      directory,
      assertPrivate: (filename: string) => assert.equal(fs.statSync(filename).mode & 0o777, 0o600),
    };
  }
  assert.equal(process.env.LATECH_TEST_SQLITE_ROOT, root);
  privateAcl('create');
  const requested = new Set<string>();
  // This spy calls the real function unchanged. Every descriptor used for
  // durability must have a successful flush before that handle is reused.
  const flushes = t.mock.method(fs, 'fsyncSync');
  const receipts: { filename: string; fd: number; index: number }[] = [];
  function expectFlush(filename: string, fd: number) {
    receipts.push({ filename, fd, index: flushes.mock.callCount() });
    return fd;
  }
  const open = fs.openSync;
  const chmod = fs.chmodSync;
  const isBackup = (dir: string) =>
    dirname(dir) === directory && ['backup', 'second'].includes(basename(dir));
  const handle: typeof open = (filename, flags, mode) => {
    if (typeof filename === 'string') {
      const backupFile = isBackup(dirname(filename));
      if (
        flags === 'r' &&
        (filename === directory || isBackup(filename) || (backupFile && basename(filename) === 'snapshot.db'))
      ) {
        return expectFlush(filename, open(filename, 'r+', mode));
      }
      if (backupFile && flags === 'wx') {
        assert.equal(mode, 0o600);
        requested.add(filename);
        if (filename.endsWith('.json')) return expectFlush(filename, open(filename, flags, mode));
      }
    }
    return open(filename, flags, mode);
  };
  t.mock.method(fs, 'openSync', handle);
  const permissions: typeof chmod = (filename, mode) => {
    if (typeof filename === 'string' && isBackup(dirname(filename))) assert.equal(mode, 0o600);
    chmod(filename, mode);
  };
  t.mock.method(fs, 'chmodSync', permissions);
  syncBuiltinESMExports();
  t.after(() => {
    const calls = flushes.mock.calls;
    t.mock.restoreAll();
    syncBuiltinESMExports();
    privateAcl('verify');
    assert.ok(
      receipts.some((item) => item.filename === directory),
      'Missing parent directory flush.',
    );
    for (const { filename, fd, index } of receipts) {
      const call = calls[index];
      assert.equal(call?.arguments[0], fd, 'Missing flush for ' + basename(filename));
      assert.equal(call?.error, undefined);
    }
    for (const filename of requested) {
      assert.ok(
        receipts.some((item) => item.filename === filename),
        'Missing file flush for ' + basename(filename),
      );
      assert.ok(
        receipts.some((item) => item.filename === dirname(filename)),
        'Missing backup directory flush',
      );
    }
  });
  return {
    directory,
    assertPrivate: (filename: string) => {
      assert.ok(requested.has(filename), 'Backup must be created exclusively with 0600');
      assert.ok(fs.statSync(filename).isFile());
    },
  };
}
