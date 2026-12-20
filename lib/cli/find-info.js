import {join} from 'node:path';
import {tryToCatch} from 'try-to-catch';
import parentDirectories from 'parent-directories';
import * as npm from '../npm/index.js';
import * as pypi from '../pypi/index.js';

const MANIFESTS = [npm, pypi];

const read = async (path, manifest, readFile) => {
    const [error, text] = await tryToCatch(readFile, path, 'utf8');
    
    if (error && error.code === 'ENOENT')
        return null;
    
    if (error) {
        error.message = `${path}: ${error.message}`;
        throw error;
    }
    
    return manifest.parse(text, path);
};

export const findInfo = async ({cwd, readFile}) => {
    for (const dir of parentDirectories(cwd)) {
        for (const manifest of MANIFESTS) {
            const info = await read(join(dir, manifest.file), manifest, readFile);
            
            if (info)
                return {
                    dir,
                    info,
                    createEnv: manifest.createEnv,
                };
        }
    }
    
    throw Error(`Cannot find module '${join(cwd, npm.file)}'`);
};
