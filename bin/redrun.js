#!/usr/bin/env node

import {statSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {execSync} from 'node:child_process';
import process from 'node:process';
import {cli} from '../lib/cli/index.js';

const exitCode = await cli({
    argv: process.argv.slice(2),
    cwd: process.cwd(),
    env: process.env,
    readFile,
    stat: statSync,
    exec: (cmd, options) => execSync(cmd, {
        ...options,
        stdio: [
            0,
            1,
            2,
            'pipe',
        ],
    }),
    log: console.log,
    logError: console.error,
});

process.exit(exitCode);
