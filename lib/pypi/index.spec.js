import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import * as pypi from './index.js';

const enoent = () => {
    const error = Error('not found');
    
    error.code = 'ENOENT';
    
    return error;
};

const text = `[project]
name = "splin"
version = "0.5.4"

[tool.poe.tasks]
test = "pytest"
check = ["test", {ref = "release patch"}]
`;

test('redrun: pypi: file', (t) => {
    t.equal(pypi.file, 'pyproject.toml');
    t.end();
});

test('redrun: pypi: parse: name, version', (t) => {
    const {name, version} = pypi.parse(text);
    const result = [name, version];
    
    const expected = [
        'splin',
        '0.5.4',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redrun: pypi: parse: scripts', (t) => {
    const {scripts} = pypi.parse(text);
    const result = scripts;
    
    const expected = {
        test: 'pytest',
        check: 'redrun test && redrun release -- patch',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redrun: pypi: parse: not valid', async (t) => {
    const [error] = await tryToCatch(async () => pypi.parse('[project'));
    
    t.match(error.message, /^Not valid pyproject.toml/);
    t.end();
});

test('redrun: pypi: createEnv: .venv/bin', (t) => {
    const stat = (path) => {
        if (path !== '/hello/.venv/bin')
            throw enoent();
    };
    
    const result = pypi.createEnv({
        dir: '/hello',
        env: {
            PATH: '/bin',
        },
        stat,
    });
    
    t.equal(result.PATH, '/hello/.venv/bin:/bin');
    t.end();
});

test('redrun: pypi: createEnv: no .venv', (t) => {
    const result = pypi.createEnv({
        dir: '/hello',
        env: {
            PATH: '/bin',
        },
        stat: () => {
            throw enoent();
        },
    });
    
    t.equal(result.PATH, '/bin');
    t.end();
});
