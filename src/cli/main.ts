#!/usr/bin/env node
import { runCli } from '#cli/run.js';
import { readHostFacts } from '#infrastructure/platform.js';

process.exitCode = runCli(process.argv.slice(2), readHostFacts(), {
  out: (text) => process.stdout.write(text),
  err: (text) => process.stderr.write(text),
});
