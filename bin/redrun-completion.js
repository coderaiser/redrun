#!/usr/bin/env node

import path from 'node:path';
import process from 'node:process';
import fs from 'node:fs';

const __dirname = import.meta.dirname;
const filename = path.join(__dirname, '..', 'shell/redrun-completion.sh');
const read = fs.createReadStream(filename);
const write = process.stdout;

read.pipe(write);
