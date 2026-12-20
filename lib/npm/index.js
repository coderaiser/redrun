import {join} from 'node:path';
import envir from 'envir';
import parentDirectories from 'parent-directories';
import {tryCatch} from 'try-catch';

export const file = 'package.json';

export const parse = (text, path) => {
    const [error, info] = tryCatch(JSON.parse, text);
    
    if (!error)
        return info;
    
    error.message = `${path}: ${error.message}`;
    
    throw error;
};

const findNodeModules = ({cwd, stat, fallback}) => {
    for (const dir of parentDirectories(cwd)) {
        const [error] = tryCatch(stat, join(dir, 'node_modules'));
        
        if (!error)
            return dir;
    }
    
    return fallback;
};

export const createEnv = ({cwd, dir, env, info, stat}) => {
    const nodeModules = findNodeModules({
        cwd,
        stat,
        fallback: dir,
    });
    
    return envir(env.PATH, nodeModules, info);
};
