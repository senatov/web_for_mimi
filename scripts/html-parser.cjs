'use strict';

const {parse} = require('node-html-parser');

// A small Cheerio-compatible subset for the repository's build and test code.
// It deliberately implements only the operations used in this project.
function load(html) {
    const root = parse(String(html));

    function decorate(node) {
        if (node && !node.attribs) node.attribs = node.attributes || {};
        return node;
    }

    function wrap(nodes) {
        const collection = Array.from(nodes || []).map(decorate);
        Object.defineProperty(collection, '__htmlParserCollection', {value: true});
        collection.toArray = () => collection.slice();
        collection.text = value => {
            if (value === undefined) return collection.map(node => node.text || '').join('');
            for (const node of collection) node.set_content(String(value));
            return collection;
        };
        collection.html = value => {
            if (value === undefined) return collection[0]?.innerHTML || '';
            for (const node of collection) node.innerHTML = String(value);
            return collection;
        };
        collection.attr = (name, value) => {
            if (value === undefined) return collection[0]?.getAttribute(name);
            for (const node of collection) node.setAttribute(name, String(value));
            return collection;
        };
        collection.remove = () => {
            for (const node of collection) node.parentNode?.removeChild(node);
            return collection;
        };
        collection.before = content => {
            for (const node of collection) node.before(content);
            return collection;
        };
        collection.appendTo = target => {
            const parents = typeof target === 'string' ? root.querySelectorAll(target) : [target];
            for (const parent of parents) {
                for (const node of collection) parent.append(node);
            }
            return collection;
        };
        collection.parent = () => wrap(collection[0]?.parentNode ? [collection[0].parentNode] : []);
        return collection;
    }

    function $(input) {
        if (input?.__htmlParserCollection) return input;
        if (typeof input === 'string') {
            return input.trim().startsWith('<')
                ? wrap(parse(input).children)
                : wrap(root.querySelectorAll(input));
        }
        if (Array.isArray(input)) return wrap(input);
        if (input && (input.tagName || input.attributes || input.parentNode)) return wrap([input]);
        return wrap([]);
    }

    $.html = () => root.toString();
    return $;
}

module.exports = {load};
