import assert from 'node:assert/strict';
import test from 'node:test';
import Validator from '../src/index';

test('basic passing and failing validation', () => {
  const passVal = new Validator(
    { name: 'John', email: 'johndoe@gmail.com', age: 28 },
    { name: 'required', email: 'required|email', age: 'min:18' }
  );
  assert.equal(passVal.passes(), true);
  assert.equal(passVal.fails(), false);
  assert.equal(passVal.errorCount, 0);

  const failVal = new Validator(
    { name: 'D', email: 'not an email address.com' },
    { name: 'size:3', email: 'required|email' }
  );
  assert.equal(failVal.fails(), true);
  assert.equal(failVal.passes(), false);
  assert.equal(failVal.errors.first('email'), 'The email format is invalid.');
  assert.deepEqual(failVal.errors.get('name'), [
    'The name must be 3 characters.',
  ]);
  assert.equal(failVal.errors.has('email'), true);
  assert.equal(failVal.errors.missed('age'), true);
  assert.equal(failVal.errorCount, 2);
});

test('nested objects (nested and flattened) and wildcards', () => {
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
  assert.equal(new Validator(data, nestedRules).passes(), true);

  const flattenedRules = {
    name: 'required',
    'bio.age': 'min:18',
    'bio.education.primary': 'string',
    'bio.education.secondary': 'string',
  };
  assert.equal(new Validator(data, flattenedRules).passes(), true);

  const wildcardData = {
    users: [
      { name: 'Alice', email: 'alice@example.com', bio: { age: 25 } },
      { name: '', email: 'alice@example.com', bio: { age: 15 } },
    ],
  };
  const wildcardVal = new Validator(wildcardData, {
    'users.*.name': 'required',
    'users.*.email': 'required|email|distinct',
    'users.*.bio.age': 'min:18',
  });
  assert.equal(wildcardVal.fails(), true);
  assert.equal(wildcardVal.errors.has('users.1.name'), true);
  assert.equal(wildcardVal.errors.has('users.1.bio.age'), true);
  assert.equal(wildcardVal.errors.has('users.0.email'), true);
  assert.equal(wildcardVal.errors.has('users.1.email'), true);
});

test('all core built-in rules', () => {
  const v = new Validator(
    {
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
    },
    {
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
    }
  );
  assert.equal(v.passes(), true, JSON.stringify(v.errors.all()));
});

test('object-style rules and conditional required rules', () => {
  const v1 = new Validator(
    { age: 30, name: '' },
    { age: ['required', { in: [29, 30] }], name: [{ required_if: ['age', 30] }] }
  );
  assert.equal(v1.fails(), true);
  assert.equal(
    v1.errors.first('name'),
    'The name field is required when age is 30.'
  );

  const v2 = new Validator(
    { country: 'PH', state: '' },
    { state: 'required_unless:country,US' }
  );
  assert.equal(v2.fails(), true);

  const v3 = new Validator(
    { first: 'A', second: '' },
    { second: 'required_with:first' }
  );
  assert.equal(v3.fails(), true);

  const v4 = new Validator(
    { first: '', second: '' },
    { second: 'required_without:first' }
  );
  assert.equal(v4.fails(), true);
});

test('modern extra rules: nullable, sometimes, uuid, json, ip/ipv4/ipv6, starts_with, ends_with, gt/gte/lt/lte', () => {
  const v = new Validator(
    {
      bio: null,
      id: '550e8400-e29b-41d4-a716-446655440000',
      payload: '{"ok":true}',
      ip4: '192.168.1.1',
      ip6: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
      tag: 'prefix_core_suffix',
      minVal: 10,
      maxVal: 20,
      equalVal: 20,
    },
    {
      bio: 'nullable|string|min:5',
      optionalMissing: 'sometimes|required|email',
      id: 'required|uuid',
      payload: 'required|json',
      ip4: 'ip|ipv4',
      ip6: 'ip|ipv6',
      tag: 'starts_with:prefix_,other_|ends_with:_suffix,_end',
      maxVal: 'numeric|gt:minVal|gte:equalVal',
      minVal: 'numeric|lt:maxVal|lte:equalVal',
    }
  );
  assert.equal(v.passes(), true, JSON.stringify(v.errors.all()));

  // Strict ISO date check rejects impossible calendar rollover
  const badDate = new Validator({ dob: '2026-02-30' }, { dob: 'date' });
  assert.equal(badDate.fails(), true);
});

test('custom messages, attribute names, formatters, stopOnError, and localization', () => {
  const v = new Validator(
    { first_name: '', email: 'bad' },
    { first_name: 'required', email: 'required|email|min:20' },
    {
      required: 'You forgot :attribute',
      'email.email': 'Custom email error for :attribute',
    }
  );
  v.stopOnError(['email']);
  v.setAttributeNames({ email: 'Email Address' });
  assert.equal(v.fails(), true);
  assert.equal(v.errors.first('first_name'), 'You forgot first name');
  assert.deepEqual(v.errors.get('email'), [
    'Custom email error for Email Address',
  ]);

  Validator.setMessages('es', { required: 'El campo :attribute es obligatorio.' });
  Validator.useLang('es');
  const esVal = new Validator({ nombre: '' }, { nombre: 'required' });
  assert.equal(esVal.fails(), true);
  assert.equal(
    esVal.errors.first('nombre'),
    'El campo nombre es obligatorio.'
  );
  Validator.useLang('en');
});

test('custom sync, implicit, and async (callback + Promise) rules', async () => {
  Validator.register(
    'telephone',
    (value) => typeof value === 'string' && /^\d{3}-\d{3}-\d{4}$/.test(value),
    'The :attribute phone number is not in the format XXX-XXX-XXXX.'
  );

  const phoneVal = new Validator({ phone: '123-456-7890' }, { phone: 'telephone' });
  assert.equal(phoneVal.passes(), true);

  Validator.registerAsync(
    'username_available',
    (username, _attribute, _req, passes) => {
      setTimeout(() => {
        if (username === 'taken') {
          passes(false, 'Username has already been taken.');
        } else {
          passes();
        }
      }, 10);
    }
  );

  Validator.registerAsync(
    'async_promise_check',
    async (value) => value === 'valid'
  );

  const vFail = new Validator(
    { username: 'taken', token: 'valid' },
    { username: 'required|username_available', token: 'async_promise_check' }
  );
  const okFail = await vFail.validateAsync();
  assert.equal(okFail, false);
  assert.equal(
    vFail.errors.first('username'),
    'Username has already been taken.'
  );

  const vPass = new Validator(
    { username: 'fresh', token: 'valid' },
    { username: 'required|username_available', token: 'async_promise_check' }
  );
  assert.equal(await vPass.passesAsync(), true);

  Validator.unregister('telephone');
  Validator.unregister('username_available');
  Validator.unregister('async_promise_check');
});

test('validated() returns only rule-declared fields and blocks prototype pollution', () => {
  const data = { name: 'Ada', role: 'engineer', extra_unvalidated: 'ignore-me' };
  const v = new Validator(data, { name: 'required|string', role: 'string' });
  assert.equal(v.passes(), true);
  assert.deepEqual(v.validated(), { name: 'Ada', role: 'engineer' });

  const protoVal = new Validator(
    { a: 1 },
    { '__proto__.polluted': 'required' }
  );
  assert.equal(protoVal.fails(), true);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});
