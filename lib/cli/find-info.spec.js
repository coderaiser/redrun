import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {findInfo} from './find-info.js';

const enoent = () => {
    const error = Error('not found');
    
    error.code = 'ENOENT';
    
    return error;
};

test('redrun: cli: findInfo: package.json', async (t) => {
    const readFile = async (path) => {
        if (path === '/hello/package.json')
            return JSON.stringify({
                name: 'hello',
                scripts: {
                    test: 'tape',
                },
            });
        
        throw enoent();
    };
    
    const {dir, info} = await findInfo({
        cwd: '/hello',
        readFile,
    });
    
    const expected = {
        dir: '/hello',
        info: {
            name: 'hello',
            scripts: {
                test: 'tape',
            },
        },
    };
    
    const result = {
        dir,
        info,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redrun: cli: findInfo: parent directory', async (t) => {
    const readFile = async (path) => {
        if (path === '/hello/package.json')
            return JSON.stringify({
                name: 'hello',
            });
        
        throw enoent();
    };
    
    const {dir} = await findInfo({
        cwd: '/hello/world/lib',
        readFile,
    });
    
    t.equal(dir, '/hello');
    t.end();
});

test('redrun: cli: findInfo: pyproject.toml', async (t) => {
    const readFile = async (path) => {
        if (path === '/hello/pyproject.toml')
            return `[project]
name = "splin"
version = "0.5.4"

[tool.poe.tasks]
test = "pytest"
`;
        
        throw enoent();
    };
    
    const {dir, info} = await findInfo({
        cwd: '/hello',
        readFile,
    });
    
    const expected = {
        dir: '/hello',
        info: {
            name: 'splin',
            version: '0.5.4',
            scripts: {
                test: 'pytest',
            },
        },
    };
    
    const result = {
        dir,
        info,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redrun: cli: findInfo: package.json wins', async (t) => {
    const readFile = async (path) => {
        if (path === '/hello/package.json')
            return JSON.stringify({
                name: 'hello',
            });
        
        if (path === '/hello/pyproject.toml')
            return '[project]\nname = "splin"\n';
        
        throw enoent();
    };
    
    const {info} = await findInfo({
        cwd: '/hello',
        readFile,
    });
    
    t.equal(info.name, 'hello');
    t.end();
});

test('redrun: cli: findInfo: not found', async (t) => {
    const readFile = stub().rejects(enoent());
    
    const [error] = await tryToCatch(findInfo, {
        cwd: '/hello',
        readFile,
    });
    
    t.equal(error.message, `Cannot find module '/hello/package.json'`);
    t.end();
});

test('redrun: cli: findInfo: not valid package.json: file name', async (t) => {
    const readFile = stub().resolves('{bad');
    
    const [error] = await tryToCatch(findInfo, {
        cwd: '/hello',
        readFile,
    });
    
    t.match(error.message, /^\/hello\/package.json: /);
    t.end();
});

test('redrun: cli: findInfo: read error: file name', async (t) => {
    const readFile = stub().rejects(Error('EACCES'));
    
    const [error] = await tryToCatch(findInfo, {
        cwd: '/hello',
        readFile,
    });
    
    t.equal(error.message, '/hello/package.json: EACCES');
    t.end();
});

test('redrun: cli: findInfo: not valid pyproject.toml', async (t) => {
    const readFile = async (path) => {
        if (path === '/hello/pyproject.toml')
            return '[project';
        
        throw enoent();
    };
    
    const [error] = await tryToCatch(findInfo, {
        cwd: '/hello',
        readFile,
    });
    
    t.match(error.message, /^Not valid pyproject.toml/);
    t.end();
});
