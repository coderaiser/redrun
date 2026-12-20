import {join} from 'node:path';
import {tryCatch} from 'try-catch';
import {
    getName,
    getScripts,
    getVersion,
} from 'pyproject';

export const file = 'pyproject.toml';

const run = (name, args) => {
    if (args)
        return `redrun ${name} -- ${args}`;
    
    return `redrun ${name}`;
};

export const parse = (text) => ({
    name: getName(text),
    version: getVersion(text),
    scripts: getScripts(text, {
        run,
    }),
});

export const createEnv = ({dir, env, stat}) => {
    const venv = join(dir, '.venv', 'bin');
    const [error] = tryCatch(stat, venv);
    
    if (error)
        return {
            PATH: env.PATH,
        };
    
    return {
        PATH: `${venv}:${env.PATH}`,
    };
};
