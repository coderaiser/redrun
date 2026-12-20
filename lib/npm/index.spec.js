import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import * as npm from './index.js';

const noop = () => {};

const enoent = () => {
    const error = Error('not found');
    
    error.code = 'ENOENT';
    
    return error;
};

test('redrun: npm: file', (t) => {
    t.equal(npm.file, 'package.json');
    t.end();
});

test('redrun: npm: parse', async (t) => {
    const result = await npm.parse('{"name": "hello"}', '/hello/package.json');
    const expected = {
        name: 'hello',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redrun: npm: parse: not valid: file name', async (t) => {
    const [error] = await tryToCatch(async () => npm.parse('{bad', '/hello/package.json'));
    
    t.match(error.message, /^\/hello\/package.json: /);
    t.end();
});

test('redrun: npm: createEnv: node_modules', (t) => {
    const stat = (path) => {
        if (path !== '/hello/node_modules')
            throw enoent();
    };
    
    const result = npm.createEnv({
        cwd: '/hello/lib',
        dir: '/hello/lib',
        env: {
            PATH: '/bin',
        },
        info: {},
        stat,
    });
    
    t.equal(result.PATH, '/hello/node_modules/.bin:/bin');
    t.end();
});

test('redrun: npm: createEnv: no node_modules: info directory', (t) => {
    const result = npm.createEnv({
        cwd: '/hello/lib',
        dir: '/hello',
        env: {
            PATH: '/bin',
        },
        info: {},
        stat: () => {
            throw enoent();
        },
    });
    
    t.equal(result.PATH, '/hello/node_modules/.bin:/bin');
    t.end();
});

test('redrun: npm: createEnv: package name and version', (t) => {
    const result = npm.createEnv({
        cwd: '/hello',
        dir: '/hello',
        env: {
            PATH: '/bin',
        },
        info: {
            name: 'hello',
            version: '1.0.0',
        },
        stat: noop,
    });
    
    const expected = [
        'hello',
        '1.0.0',
    ];
    
    t.deepEqual([result.npm_package_name, result.npm_package_version], expected);
    t.end();
});
