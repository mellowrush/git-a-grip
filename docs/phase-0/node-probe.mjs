// Offline process experiment only; not application code or a supported-version claim.
import { execFileSync } from 'node:child_process';

const args = ['space value', 'Unicode-ș', '$(touch forbidden)', '; touch forbidden'];
const actual = execFileSync(
  process.execPath,
  ['-e', 'process.stdout.write(JSON.stringify(process.argv.slice(1)))', '--', ...args],
  { env: {}, encoding: 'utf8', shell: false, timeout: 5000 },
);
if (actual !== JSON.stringify(args)) {
  throw new Error('Native child process changed argument boundaries');
}
console.log(JSON.stringify({
  platform: process.platform,
  node: process.version,
  experiment: 'native execFileSync preserves literal arguments without shell',
  passed: true,
}, null, 2));
