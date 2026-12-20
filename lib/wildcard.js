export default (str) => {
    const regexPattern = str
        .replace('.', '\\.')
        .replace('*', '.*')
        .replace('?', '.?');
    
    const wildcard = `^${regexPattern}$`;
    
    return RegExp(wildcard);
};
