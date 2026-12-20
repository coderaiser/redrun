import {join} from 'node:path';
import envir from 'envir';
import parentDirectories from 'parent-directories';
import {tryCatch} from 'try-catch';
import {tryToCatch} from 'try-to-catch';
import cliParse from '../cli-parse.js';
import {findInfo} from './find-info.js';

const isInfo = (a) => /^(-v|--version|-h|--help)$/.test(a);

const findNodeModules = ({cwd, stat, fallback}) => {
    for (const dir of parentDirectories(cwd)) {
        const [error] = tryCatch(stat, join(dir, 'node_modules'));
        
        if (!error)
            return dir;
    }
    
    return fallback;
};

export const cli = async ({argv, cwd, env, readFile, stat, exec, log, logError}) => {
    const [first] = argv;
    
    if (!first || isInfo(first)) {
        const {output} = await cliParse(argv, {});
        
        log(output);
        
        if (isInfo(first))
            return 0;
        
        return 1;
    }
    
    const [error, found] = await tryToCatch(findInfo, {
        cwd,
        readFile,
    });
    
    if (error) {
        logError(error.message);
        return 1;
    }
    
    const {dir, info} = found;
    const arg = await cliParse(argv, info.scripts || {});
    
    if (arg.name !== 'run') {
        log(arg.output);
        return 1;
    }
    
    if (!arg.quiet)
        log(`> ${arg.cmd}`);
    
    const code = arg.calm ? 0 : 1;
    
    const nodeModules = findNodeModules({
        cwd,
        stat,
        fallback: dir,
    });
    
    const [execError] = tryCatch(exec, arg.cmd, {
        cwd: dir,
        env: {
            ...env,
            ...envir(env.PATH, nodeModules, info),
        },
    });
    
    if (!execError)
        return 0;
    
    logError(execError.message);
    
    return code;
};
