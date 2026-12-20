import {join} from 'node:path';
import {tryCatch} from 'try-catch';
import {tryToCatch} from 'try-to-catch';
import parentDirectories from 'parent-directories';
import {
    getName,
    getScripts,
    getVersion,
} from 'pyproject';

const parsePackage = (text) => JSON.parse(text);

const parsePyproject = (text) => ({
    name: getName(text),
    version: getVersion(text),
    scripts: getScripts(text),
});

const MANIFESTS = [
    ['package.json', parsePackage],
    ['pyproject.toml', parsePyproject],
];

const withPath = (path, error) => {
    error.message = `${path}: ${error.message}`;
    
    return error;
};

const read = async (path, parse, readFile) => {
    const [error, text] = await tryToCatch(readFile, path, 'utf8');
    
    if (error && error.code === 'ENOENT')
        return null;
    
    if (error)
        throw withPath(path, error);
    
    const [parseError, info] = tryCatch(parse, text);
    
    if (parseError && path.endsWith('pyproject.toml'))
        throw parseError;
    
    if (parseError)
        throw withPath(path, parseError);
    
    return info;
};

export const findInfo = async ({cwd, readFile}) => {
    for (const dir of parentDirectories(cwd)) {
        for (const [name, parse] of MANIFESTS) {
            const info = await read(join(dir, name), parse, readFile);
            
            if (info)
                return {
                    dir,
                    info,
                };
        }
    }
    
    throw Error(`Cannot find module '${join(cwd, 'package.json')}'`);
};
