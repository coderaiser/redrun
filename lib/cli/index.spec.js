import {test, stub} from 'supertape';
import {cli} from './index.js';

const enoent = () => {
    const error = Error('not found');
    
    error.code = 'ENOENT';
    
    return error;
};

const packageJson = JSON.stringify({
    name: 'hello',
    version: '1.0.0',
    scripts: {
        test: 'tape test/*.js',
    },
});

test('redrun: cli: run: log command', async (t) => {
    const log = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub(),
        log,
        logError: stub(),
    });
    
    t.calledWith(log, ['> tape test/*.js']);
    t.end();
});

test('redrun: cli: run: quiet', async (t) => {
    const log = stub();
    
    await cli({
        argv: ['test', '--quiet'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub(),
        log,
        logError: stub(),
    });
    
    t.notCalled(log);
    t.end();
});

test('redrun: cli: run: exec', async (t) => {
    const exec = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec,
        log: stub(),
        logError: stub(),
    });
    
    const [cmd, options] = exec.args[0];
    const result = [cmd, options.cwd, options.env.npm_package_name];
    
    const expected = [
        'tape test/*.js',
        '/hello',
        'hello',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redrun: cli: run: PATH: node_modules', async (t) => {
    const exec = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello/lib',
        env: {
            PATH: '/bin',
        },
        readFile: async (path) => {
            if (path === '/hello/package.json')
                return packageJson;
            
            throw enoent();
        },
        stat: (path) => {
            if (path !== '/hello/node_modules')
                throw enoent();
        },
        exec,
        log: stub(),
        logError: stub(),
    });
    
    const [, {env}] = exec.args[0];
    
    t.match(env.PATH, /^\/hello\/node_modules\/\.bin/);
    t.end();
});

test('redrun: cli: run: exit code', async (t) => {
    const result = await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub(),
        log: stub(),
        logError: stub(),
    });
    
    t.equal(result, 0);
    t.end();
});

test('redrun: cli: run: error: message', async (t) => {
    const logError = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub().throws(Error('Command failed')),
        log: stub(),
        logError,
    });
    
    t.calledWith(logError, ['Command failed']);
    t.end();
});

test('redrun: cli: run: error: exit code', async (t) => {
    const result = await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub().throws(Error('Command failed')),
        log: stub(),
        logError: stub(),
    });
    
    t.equal(result, 1);
    t.end();
});

test('redrun: cli: run: calm: exit code', async (t) => {
    const result = await cli({
        argv: ['test', '--calm'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub().throws(Error('Command failed')),
        log: stub(),
        logError: stub(),
    });
    
    t.equal(result, 0);
    t.end();
});

test('redrun: cli: pyproject', async (t) => {
    const exec = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: async (path) => {
            if (path === '/hello/pyproject.toml')
                return `[project]
name = "splin"

[tool.poe.tasks]
test = "pytest"
`;
            
            throw enoent();
        },
        stat: stub().throws(enoent()),
        exec,
        log: stub(),
        logError: stub(),
    });
    
    t.equal(exec.args[0][0], 'pytest');
    t.end();
});

test('redrun: cli: no manifest: message', async (t) => {
    const logError = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().rejects(enoent()),
        stat: stub(),
        exec: stub(),
        log: stub(),
        logError,
    });
    
    t.calledWith(logError, [`Cannot find module '/hello/package.json'`]);
    t.end();
});

test('redrun: cli: no manifest: exit code', async (t) => {
    const result = await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().rejects(enoent()),
        stat: stub(),
        exec: stub(),
        log: stub(),
        logError: stub(),
    });
    
    t.equal(result, 1);
    t.end();
});

test('redrun: cli: no args: help', async (t) => {
    const log = stub();
    
    await cli({
        argv: [],
        cwd: '/hello',
        env: {},
        log,
    });
    
    t.match(log.args[0][0], 'Usage: redrun');
    t.end();
});

test('redrun: cli: no args: exit code', async (t) => {
    const result = await cli({
        argv: [],
        cwd: '/hello',
        env: {},
        log: stub(),
    });
    
    t.equal(result, 1);
    t.end();
});

test('redrun: cli: version: exit code', async (t) => {
    const result = await cli({
        argv: ['--version'],
        cwd: '/hello',
        env: {},
        log: stub(),
    });
    
    t.equal(result, 0);
    t.end();
});

test('redrun: cli: script not found: exit code', async (t) => {
    const result = await cli({
        argv: ['nope'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub(),
        log: stub(),
        logError: stub(),
    });
    
    t.equal(result, 1);
    t.end();
});

test('redrun: cli: version', async (t) => {
    const log = stub();
    
    await cli({
        argv: ['--version'],
        cwd: '/hello',
        env: {},
        log,
    });
    
    t.match(log.args[0][0], /^v\d+\.\d+\.\d+/);
    t.end();
});

test('redrun: cli: script not found', async (t) => {
    const log = stub();
    
    await cli({
        argv: ['nope'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: stub(),
        exec: stub(),
        log,
        logError: stub(),
    });
    
    t.match(log.args[0][0], 'nope');
    t.end();
});

test('redrun: cli: no scripts', async (t) => {
    const log = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(JSON.stringify({
            name: 'hello',
        })),
        stat: stub(),
        exec: stub(),
        log,
        logError: stub(),
    });
    
    t.match(log.args[0][0], 'One of scripts not found');
    t.end();
});

test('redrun: cli: pyproject: .venv/bin in PATH', async (t) => {
    const exec = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: async (path) => {
            if (path === '/hello/pyproject.toml')
                return '[project]\nname = "splin"\n\n[tool.poe.tasks]\ntest = "python -m pytest"\n';
            
            throw enoent();
        },
        stat: (path) => {
            if (path !== '/hello/.venv/bin')
                throw enoent();
        },
        exec,
        log: stub(),
        logError: stub(),
    });
    
    const [, {env}] = exec.args[0];
    
    t.equal(env.PATH, '/hello/.venv/bin:/bin');
    t.end();
});

test('redrun: cli: pyproject: no .venv', async (t) => {
    const exec = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: async (path) => {
            if (path === '/hello/pyproject.toml')
                return '[project]\nname = "splin"\n\n[tool.poe.tasks]\ntest = "python -m pytest"\n';
            
            throw enoent();
        },
        stat: stub().throws(enoent()),
        exec,
        log: stub(),
        logError: stub(),
    });
    
    const [, {env}] = exec.args[0];
    
    t.notMatch(env.PATH, '.venv');
    t.end();
});

test('redrun: cli: package.json: no .venv/bin in PATH', async (t) => {
    const exec = stub();
    
    await cli({
        argv: ['test'],
        cwd: '/hello',
        env: {
            PATH: '/bin',
        },
        readFile: stub().resolves(packageJson),
        stat: (path) => {
            if (path !== '/hello/.venv/bin')
                throw enoent();
        },
        exec,
        log: stub(),
        logError: stub(),
    });
    
    const [, {env}] = exec.args[0];
    
    t.notMatch(env.PATH, '.venv');
    t.end();
});
