"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const index_1 = __importDefault(require("../src/index"));
(0, node_test_1.default)('basic passing and failing validation', () => {
    const passVal = new index_1.default({ name: 'John', email: 'johndoe@gmail.com', age: 28 }, { name: 'required', email: 'required|email', age: 'min:18' });
    strict_1.default.equal(passVal.passes(), true);
    strict_1.default.equal(passVal.fails(), false);
    strict_1.default.equal(passVal.errorCount, 0);
    const failVal = new index_1.default({ name: 'D', email: 'not an email address.com' }, { name: 'size:3', email: 'required|email' });
    strict_1.default.equal(failVal.fails(), true);
    strict_1.default.equal(failVal.passes(), false);
    strict_1.default.equal(failVal.errors.first('email'), 'The email format is invalid.');
    strict_1.default.deepEqual(failVal.errors.get('name'), [
        'The name must be 3 characters.',
    ]);
    strict_1.default.equal(failVal.errors.has('email'), true);
    strict_1.default.equal(failVal.errors.missed('age'), true);
    strict_1.default.equal(failVal.errorCount, 2);
});
(0, node_test_1.default)('nested objects (nested and flattened) and wildcards', () => {
    const data = {
        name: 'John',
        bio: {
            age: 28,
            education: { primary: 'Elementary School', secondary: 'Secondary School' },
        },
    };
    const nestedRules = {
        name: 'required',
        bio: {
            age: 'min:18',
            education: { primary: 'string', secondary: 'string' },
        },
    };
    strict_1.default.equal(new index_1.default(data, nestedRules).passes(), true);
    const flattenedRules = {
        name: 'required',
        'bio.age': 'min:18',
        'bio.education.primary': 'string',
        'bio.education.secondary': 'string',
    };
    strict_1.default.equal(new index_1.default(data, flattenedRules).passes(), true);
    const wildcardData = {
        users: [
            { name: 'Alice', email: 'alice@example.com', bio: { age: 25 } },
            { name: '', email: 'alice@example.com', bio: { age: 15 } },
        ],
    };
    const wildcardVal = new index_1.default(wildcardData, {
        'users.*.name': 'required',
        'users.*.email': 'required|email|distinct',
        'users.*.bio.age': 'min:18',
    });
    strict_1.default.equal(wildcardVal.fails(), true);
    strict_1.default.equal(wildcardVal.errors.has('users.1.name'), true);
    strict_1.default.equal(wildcardVal.errors.has('users.1.bio.age'), true);
    strict_1.default.equal(wildcardVal.errors.has('users.0.email'), true);
    strict_1.default.equal(wildcardVal.errors.has('users.1.email'), true);
});
(0, node_test_1.default)('all core built-in rules', () => {
    const v = new index_1.default({
        tos: 'yes',
        start: '2026-01-10',
        end: '2026-01-15',
        sameDate: '2026-01-15',
        word: 'Hello',
        slug: 'hello_world-1',
        alnum: 'abc123',
        items: [1, 2, 3],
        score: 75,
        flag: 'true',
        password: 'secret',
        password_confirmation: 'secret',
        pin: '1234',
        code: '12345',
        other: 'different',
        color: 'ff00aa',
        role: 'admin',
        count: '42',
        price: '19.99',
        emptyPresent: '',
        website: 'https://example.com',
        salary: '10,000.00',
    }, {
        tos: 'accepted',
        start: 'date|before:end|before_or_equal:2026-01-10',
        end: 'date|after:start|after_or_equal:sameDate',
        word: 'alpha|between:3,10',
        slug: 'alpha_dash',
        alnum: 'alpha_num',
        items: 'array|min:1|max:5|size:3',
        score: 'numeric|between:50,100',
        flag: 'boolean',
        password: 'required|confirmed|different:other|same:password_confirmation',
        pin: 'digits:4',
        code: 'digits_between:4,6',
        color: 'hex|size:6',
        role: 'in:admin,editor|not_in:guest,banned',
        count: 'integer',
        price: 'numeric',
        emptyPresent: 'present',
        website: 'url',
        salary: ['required', 'regex:/^(?!0\\.00)\\d{1,3}(,\\d{3})*(\\.\\d\\d)?$/'],
    });
    strict_1.default.equal(v.passes(), true, JSON.stringify(v.errors.all()));
});
(0, node_test_1.default)('object-style rules and conditional required rules', () => {
    const v1 = new index_1.default({ age: 30, name: '' }, { age: ['required', { in: [29, 30] }], name: [{ required_if: ['age', 30] }] });
    strict_1.default.equal(v1.fails(), true);
    strict_1.default.equal(v1.errors.first('name'), 'The name field is required when age is 30.');
    const v2 = new index_1.default({ country: 'PH', state: '' }, { state: 'required_unless:country,US' });
    strict_1.default.equal(v2.fails(), true);
    const v3 = new index_1.default({ first: 'A', second: '' }, { second: 'required_with:first' });
    strict_1.default.equal(v3.fails(), true);
    const v4 = new index_1.default({ first: '', second: '' }, { second: 'required_without:first' });
    strict_1.default.equal(v4.fails(), true);
});
(0, node_test_1.default)('modern extra rules: nullable, sometimes, uuid, json, ip/ipv4/ipv6, starts_with, ends_with, gt/gte/lt/lte', () => {
    const v = new index_1.default({
        bio: null,
        id: '550e8400-e29b-41d4-a716-446655440000',
        payload: '{"ok":true}',
        ip4: '192.168.1.1',
        ip6: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
        tag: 'prefix_core_suffix',
        minVal: 10,
        maxVal: 20,
        equalVal: 20,
    }, {
        bio: 'nullable|string|min:5',
        optionalMissing: 'sometimes|required|email',
        id: 'required|uuid',
        payload: 'required|json',
        ip4: 'ip|ipv4',
        ip6: 'ip|ipv6',
        tag: 'starts_with:prefix_,other_|ends_with:_suffix,_end',
        maxVal: 'numeric|gt:minVal|gte:equalVal',
        minVal: 'numeric|lt:maxVal|lte:equalVal',
    });
    strict_1.default.equal(v.passes(), true, JSON.stringify(v.errors.all()));
    // Strict ISO date check rejects impossible calendar rollover
    const badDate = new index_1.default({ dob: '2026-02-30' }, { dob: 'date' });
    strict_1.default.equal(badDate.fails(), true);
});
(0, node_test_1.default)('custom messages, attribute names, formatters, stopOnError, and localization', () => {
    const v = new index_1.default({ first_name: '', email: 'bad' }, { first_name: 'required', email: 'required|email|min:20' }, {
        required: 'You forgot :attribute',
        'email.email': 'Custom email error for :attribute',
    });
    v.stopOnError(['email']);
    v.setAttributeNames({ email: 'Email Address' });
    strict_1.default.equal(v.fails(), true);
    strict_1.default.equal(v.errors.first('first_name'), 'You forgot first name');
    strict_1.default.deepEqual(v.errors.get('email'), [
        'Custom email error for Email Address',
    ]);
    index_1.default.setMessages('es', { required: 'El campo :attribute es obligatorio.' });
    index_1.default.useLang('es');
    const esVal = new index_1.default({ nombre: '' }, { nombre: 'required' });
    strict_1.default.equal(esVal.fails(), true);
    strict_1.default.equal(esVal.errors.first('nombre'), 'El campo nombre es obligatorio.');
    index_1.default.useLang('en');
});
(0, node_test_1.default)('custom sync, implicit, and async (callback + Promise) rules', async () => {
    index_1.default.register('telephone', (value) => typeof value === 'string' && /^\d{3}-\d{3}-\d{4}$/.test(value), 'The :attribute phone number is not in the format XXX-XXX-XXXX.');
    const phoneVal = new index_1.default({ phone: '123-456-7890' }, { phone: 'telephone' });
    strict_1.default.equal(phoneVal.passes(), true);
    index_1.default.registerAsync('username_available', (username, _attribute, _req, passes) => {
        setTimeout(() => {
            if (username === 'taken') {
                passes(false, 'Username has already been taken.');
            }
            else {
                passes();
            }
        }, 10);
    });
    index_1.default.registerAsync('async_promise_check', async (value) => value === 'valid');
    const vFail = new index_1.default({ username: 'taken', token: 'valid' }, { username: 'required|username_available', token: 'async_promise_check' });
    const okFail = await vFail.validateAsync();
    strict_1.default.equal(okFail, false);
    strict_1.default.equal(vFail.errors.first('username'), 'Username has already been taken.');
    const vPass = new index_1.default({ username: 'fresh', token: 'valid' }, { username: 'required|username_available', token: 'async_promise_check' });
    strict_1.default.equal(await vPass.passesAsync(), true);
    index_1.default.unregister('telephone');
    index_1.default.unregister('username_available');
    index_1.default.unregister('async_promise_check');
});
(0, node_test_1.default)('validated() returns only rule-declared fields and blocks prototype pollution', () => {
    const data = { name: 'Ada', role: 'engineer', extra_unvalidated: 'ignore-me' };
    const v = new index_1.default(data, { name: 'required|string', role: 'string' });
    strict_1.default.equal(v.passes(), true);
    strict_1.default.deepEqual(v.validated(), { name: 'Ada', role: 'engineer' });
    const protoVal = new index_1.default({ a: 1 }, { '__proto__.polluted': 'required' });
    strict_1.default.equal(protoVal.fails(), true);
    strict_1.default.equal({}.polluted, undefined);
});
//# sourceMappingURL=validator.test.js.map