// Offline cancellation experiment with synthetic Node helpers only; not application code.
// Each case starts a helper that starts a grandchild ignoring SIGTERM, then cancels it.
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const LINGER = "process.on('SIGTERM',()=>{});setTimeout(()=>{},30000);console.log(process.pid)";
const helper = (escapes) => `
const c=require('node:child_process').spawn(process.execPath,['-e',${JSON.stringify(LINGER)}],
  {detached:${escapes},stdio:['ignore','pipe','ignore']});
c.stdout.once('data',d=>console.log(String(d).trim()));
setTimeout(()=>{},30000);`;

const alive = (pid) => {
  try { process.kill(pid, 0); return true; } catch (error) {
    if (error.code === 'ESRCH') return false;
    throw error;
  }
};
const quietKill = (pid, signal) => {
  try { process.kill(pid, signal); } catch (error) { if (error.code !== 'ESRCH') throw error; }
};

async function run(experiment, { detached, escapes, cancel, expectSurvivor }) {
  const child = spawn(process.execPath, ['-e', helper(escapes)],
    { detached, env: {}, shell: false, stdio: ['ignore', 'pipe', 'ignore'] });
  const grandchild = Number(await new Promise((resolve, reject) => {
    child.stdout.once('data', resolve);
    child.once('error', reject);
    child.once('exit', () => reject(new Error('helper exited early')));
  }));
  await cancel(child.pid);
  await sleep(500);
  const observed = { helperAlive: alive(child.pid), grandchildAlive: alive(grandchild) };
  quietKill(child.pid, 'SIGKILL');
  quietKill(grandchild, 'SIGKILL');
  const passed = !observed.helperAlive && observed.grandchildAlive === expectSurvivor;
  return { experiment, passed, ...observed };
}

const killGroup = async (pid) => {
  quietKill(-pid, 'SIGTERM');
  await sleep(500);
  quietKill(-pid, 'SIGKILL');
};

const results = [
  await run('killing only the direct child leaves the grandchild running',
    { detached: false, escapes: false, cancel: async (pid) => quietKill(pid, 'SIGKILL'), expectSurvivor: true }),
  await run('group SIGTERM then SIGKILL stops helper and grandchild',
    { detached: true, escapes: false, cancel: killGroup, expectSurvivor: false }),
  await run('grandchild in its own session escapes group kill',
    { detached: true, escapes: true, cancel: killGroup, expectSurvivor: true }),
];
console.log(JSON.stringify({ platform: process.platform, node: process.version, results }, null, 2));
process.exitCode = results.every((result) => result.passed) ? 0 : 1;
