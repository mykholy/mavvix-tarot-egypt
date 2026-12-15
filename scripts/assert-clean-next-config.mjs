import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// Release archives do not contain .git. Git checkouts must retain stable source config.
if (existsSync('.git')) {
  const status = execFileSync('git', ['status', '--porcelain', '--untracked-files=no', '--', 'tsconfig.json', 'next-env.d.ts', 'package-lock.json'], { encoding: 'utf8' }).trim();
  if (status) {
    console.error('Build changed tracked Next.js configuration or lockfile; commit compatible source settings instead of restoring generated changes.');
    console.error(status);
    process.exitCode = 1;
  }
}
