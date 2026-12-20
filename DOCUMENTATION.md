# validatorjs-ts Documentation

`validatorjs-ts` is a zero-dependency TypeScript recreation of [mikeerickson/validatorjs](https://github.com/mikeerickson/validatorjs). It validates plain objects with Laravel-style rules, nested paths, wildcards, custom messages, localization, and both callback and Promise-based async validation.

This document describes the public API as implemented in `src/`.

## Installation

The package is public on GitHub and can be installed from another project with:

```bash
npm install github:niellevince/validatorjs-ts
```

```json
{
  "dependencies": {
    "validatorjs-ts": "github:niellevince/validatorjs-ts"
  }
}
```

`npm install` clones the repository and runs the `prepare` script, which compiles TypeScript into `dist/`. After that, import the package by name:

```ts
import Validator from 'validatorjs-ts';
```

Named exports are also available:

```ts
import {
  Validator,
  Errors,
  Messages,
  Lang,
  en,
} from 'validatorjs-ts';
```

The default export is the `Validator` class.

## Quick start

```ts
import Validator from 'validatorjs-ts';

const data = { name: 'John', email: 'johndoe@gmail.com', age: 28 };
const rules = { name: 'required', email: 'required|email', age: 'min:18' };

const validation = new Validator(data, rules);

if (validation.passes()) {
  const safeData = validation.validated();
  console.log(safeData);
} else {
  console.log(validation.errors.all());
}
```

`passes()` runs validation and returns `true` when there are no errors. Failed fields are available on `validation.errors`.

## Constructor

```ts
new Validator<T>(input, rules, customMessages?)
```

| Argument | Type | Description |
| --- | --- | --- |
| `input` | `T` | Object to validate. Missing or `null` input is treated as `{}`. |
| `rules` | `Rules` | Field-to-rule map. Nested objects and dotted keys are both supported. |
| `customMessages` | `ErrorMessages` | Optional per-instance message overrides. |

The generic `T` defaults to `Record<string, unknown>`. Use it when you want `validated()` to keep your input shape:

```ts
type Signup = { name: string; email: string; age: number };

const validation = new Validator<Signup>(data, rules);
const clean = validation.validated(); // Partial<Signup>
```

### Instance properties

| Property | Description |
| --- | --- |
| `input` | The data being validated. |
| `rules` | Parsed rules keyed by flattened attribute path. |
| `messages` | Message renderer for this instance. |
| `errors` | `Errors` bag populated after validation. |
| `errorCount` | Number of error messages after the last check. |
| `hasAsync` | `true` when any registered async rule is present. |
| `lang` | Language used for default messages. |

## Defining rules

Rules can be written as pipe-separated strings, arrays, or objects.

```ts
const rules = {
  name: 'required|string|min:2',
  age: ['required', 'integer', 'min:18'],
  role: { in: ['admin', 'editor'] },
  tags: ['array', { min: 1 }],
};
```

String rules split on `|`. A colon separates the rule name from its parameter: `min:18`, `in:admin,editor`, `required_if:age,30`.

Object-style rules are useful when a parameter is an array or a regular expression:

```ts
{
  role: { in: ['admin', 'editor'] },
  salary: ['required', { regex: /^(?!0\.00)\d{1,3}(,\d{3})*(\.\d\d)?$/ }],
}
```

### Nested fields

Nested rule objects and dotted keys are equivalent:

```ts
const nestedRules = {
  name: 'required',
  bio: {
    age: 'min:18',
    education: { primary: 'string', secondary: 'string' },
  },
};

const flattenedRules = {
  name: 'required',
  'bio.age': 'min:18',
  'bio.education.primary': 'string',
  'bio.education.secondary': 'string',
};
```

### Wildcards

Use `*` to apply the same rules to every item in an array or object:

```ts
const validation = new Validator(
  {
    users: [
      { name: 'Alice', email: 'alice@example.com', bio: { age: 25 } },
      { name: '', email: 'alice@example.com', bio: { age: 15 } },
    ],
  },
  {
    'users.*.name': 'required',
    'users.*.email': 'required|email|distinct',
    'users.*.bio.age': 'min:18',
  }
);
```

Failed wildcard fields are reported with concrete indexes, for example `users.1.name`.

`distinct` compares values across the expanded wildcard group. Outside a wildcard it always passes.

### Empty values

Most rules are skipped when the value is empty (`undefined`, `null`, blank string, or empty array). Implicit rules still run on empty values:

- `required`
- `required_if`
- `required_unless`
- `required_with`
- `required_with_all`
- `required_without`
- `required_without_all`
- `accepted`
- `present`

`nullable` skips non-implicit rules when the value is `null`. `sometimes` skips every rule for a field when that field is absent from the input.

```ts
{
  bio: 'nullable|string|min:5',
  optionalEmail: 'sometimes|required|email',
}
```

## Synchronous validation

| Method | Returns | Description |
| --- | --- | --- |
| `check()` | `boolean` | Runs validation. Throws if any async rule is registered. |
| `passes(callback?)` | `boolean \| void` | Returns `true` when validation succeeds. Calls `callback` on success. |
| `fails(callback?)` | `boolean \| void` | Returns `true` when validation fails. Calls `callback` on failure. |

If the ruleset contains an async rule, `passes()` and `fails()` switch to `checkAsync()` and return `undefined`. Use the async API in that case.

```ts
if (validation.fails()) {
  console.log(validation.errors.first('email'));
}
```

## Asynchronous validation

Register async rules with `Validator.registerAsync()`. Those rules may call a `passes` callback or return a Promise.

```ts
Validator.registerAsync(
  'username_available',
  (username, _attribute, _requirement, passes) => {
    lookupUser(username).then((taken) => {
      if (taken) {
        passes(false, 'Username has already been taken.');
      } else {
        passes();
      }
    });
  }
);

Validator.registerAsync(
  'async_promise_check',
  async (value) => value === 'valid'
);
```

| Method | Returns | Description |
| --- | --- | --- |
| `checkAsync(passes?, fails?)` | `void` | Runs sync and async rules, then invokes the matching callback. |
| `validateAsync()` | `Promise<boolean>` | Resolves `true` on success and `false` on failure. |
| `passesAsync()` | `Promise<boolean>` | Alias of `validateAsync()`. |
| `failsAsync()` | `Promise<boolean>` | Resolves `true` when validation fails. |

```ts
const validation = new Validator(
  { username: 'taken', token: 'valid' },
  { username: 'required|username_available', token: 'async_promise_check' }
);

if (await validation.failsAsync()) {
  console.log(validation.errors.first('username'));
}
```

`check()` cannot be used when `hasAsync` is `true`.

## Reading errors

After validation, inspect `validation.errors`:

| Method | Returns | Description |
| --- | --- | --- |
| `errors.get(attribute)` | `string[]` | All messages for a field, or `[]`. |
| `errors.first(attribute)` | `string \| false` | First message, or `false` if the field has none. |
| `errors.all()` | `Record<string, string[]>` | Every message keyed by attribute. |
| `errors.has(attribute)` | `boolean` | Whether the field has any errors. |
| `errors.missed(attribute)` | `boolean` | Whether the field has no errors. |
| `errors.errorCount` | `number` | Total message count. |

```ts
validation.errors.first('email');
// 'The email format is invalid.'

validation.errors.get('name');
// ['The name must be 3 characters.']

validation.errors.all();
// { name: ['The name must be 3 characters.'], email: ['The email format is invalid.'] }
```

## `validated()`

`validated()` returns only the input fields that have rules. Extra keys are omitted. Nested paths are rebuilt into objects or arrays.

```ts
const validation = new Validator(
  { name: 'Ada', role: 'engineer', extra_unvalidated: 'ignore-me' },
  { name: 'required|string', role: 'string' }
);

validation.passes();
validation.validated();
// { name: 'Ada', role: 'engineer' }
```

If validation has not run yet and there are no async rules, `validated()` runs `check()` first. It does not throw when validation failed; inspect `errors` separately if you need only successful input.

## Custom messages

Pass a third constructor argument to override messages for one validator:

```ts
const validation = new Validator(
  { first_name: '', email: 'bad' },
  { first_name: 'required', email: 'required|email|min:20' },
  {
    required: 'You forgot :attribute',
    'email.email': 'Custom email error for :attribute',
  }
);
```

Message lookup order:

1. Exact key `rule.attribute`, for example `required.email`
2. Wildcard key, for example `required.users.*.email`
3. Rule-level key, for example `required`
4. Language default
5. Fallback: `The :attribute attribute has errors.`

`:attribute` is replaced with the display name of the field. Size rules also replace `:min`, `:max`, and `:size`.

A rule message may be a string or a `{ numeric, string }` object. Numeric templates are used when the field has `numeric` or `integer`, or when the value is a number.

## Attribute names and formatting

By default, underscores in field names become spaces: `first_name` is shown as `first name`.

```ts
validation.setAttributeNames({ email: 'Email Address' });

Validator.setAttributeFormatter((attribute) => attribute.toUpperCase());
validation.setAttributeFormatter((attribute) => attribute.replace(/\./g, ' '));
```

`Validator.setAttributeFormatter()` sets the default for new instances. The instance method overrides it for one validator.

## Stopping on the first error

```ts
validation.stopOnError();                 // stop after the first failure on any field
validation.stopOnError(['email']);        // stop only while validating email
Validator.stopOnError(true);              // default for new instances
```

When stop-on-error is active for a field, later rules on that field are skipped after the first failure.

## Custom rules

```ts
Validator.register(
  'telephone',
  (value) => typeof value === 'string' && /^\d{3}-\d{3}-\d{4}$/.test(value),
  'The :attribute phone number is not in the format XXX-XXX-XXXX.'
);

Validator.registerImplicit(
  'required_when_admin',
  (value, requirement, attribute) => {
    // implicit rules run even when the value is empty
    return true;
  }
);

Validator.unregister('telephone');
```

| Method | Description |
| --- | --- |
| `Validator.register(name, fn, message?)` | Sync rule. `fn(value, requirement, attribute)` must return a boolean. |
| `Validator.registerImplicit(name, fn, message?)` | Sync rule that also runs on empty values. |
| `Validator.registerAsync(name, fn, message?)` | Async rule. `fn(value, attribute, requirement, passes)` may call `passes(success?, message?)` or return `Promise<boolean \| void>`. |
| `Validator.registerAsyncImplicit(name, fn, message?)` | Async rule that also runs on empty values. |
| `Validator.unregister(name)` | Removes a custom rule. Useful for test isolation. |

If a rule name is neither built-in nor registered, validation throws `Validation rule "<name>" is not defined.`

## Localization

English (`en`) is the default language.

```ts
Validator.setMessages('es', {
  required: 'El campo :attribute es obligatorio.',
});
Validator.useLang('es');

const validation = new Validator({ nombre: '' }, { nombre: 'required' });
validation.fails();
validation.errors.first('nombre');
// 'El campo nombre es obligatorio.'

Validator.useLang('en');
```

| Method | Description |
| --- | --- |
| `Validator.useLang(lang)` | Sets the default language for new validators. |
| `Validator.getDefaultLang()` | Returns the current default language. |
| `Validator.setMessages(lang, messages)` | Stores a message catalog for a language. |
| `Validator.getMessages(lang)` | Returns that catalog, or the default language catalog if missing. |

A language catalog may include an `attributes` map for default display names.

## Built-in rules

### Presence and conditionals

| Rule | Parameters | Passes when |
| --- | --- | --- |
| `required` | | Value is present and not empty. |
| `required_if` | `other,value[,value...]` | Field is filled when `other` equals one of the given values. |
| `required_unless` | `other,value[,value...]` | Field is filled unless `other` equals one of the given values. |
| `required_with` | `field[,field...]` | Field is filled when any listed field is filled. |
| `required_with_all` | `field[,field...]` | Field is filled when every listed field is filled. |
| `required_without` | `field[,field...]` | Field is filled when any listed field is empty. |
| `required_without_all` | `field[,field...]` | Field is filled when every listed field is empty. |
| `present` | | Field exists on the input, even if empty. |
| `accepted` | | Value is `yes`, `on`, `1`, `'1'`, `true`, or `'true'`. |
| `sometimes` | | Marker. Other rules on the field run only if the field is present. |
| `nullable` | | Marker. Non-implicit rules are skipped when the value is `null`. |

### Types and formats

| Rule | Parameters | Passes when |
| --- | --- | --- |
| `string` | | Value is a string. |
| `array` | | Value is an array. |
| `boolean` | | Value is `true`, `false`, `0`, `1`, `'0'`, `'1'`, `'true'`, or `'false'`. |
| `numeric` | | Value is a finite number or numeric string. |
| `integer` | | Value is an integer or an integer string. |
| `email` | | Value is a string matching the library email pattern. |
| `url` | | Value is an `http`, `https`, or `ftp` URL, parsed with the native `URL` constructor. |
| `date` | | Value is a valid date. ISO `YYYY-MM-DD` values are checked as real calendar dates, so `2026-02-30` fails. |
| `regex` | pattern | String or number matches the pattern. Accepts a `RegExp` or a `/pattern/flags` string. |
| `alpha` | | String of ASCII letters only. |
| `alpha_num` | | String of ASCII letters and digits only. |
| `alpha_dash` | | String of ASCII letters, digits, dashes, and underscores. |
| `hex` | | String of hexadecimal characters. |
| `json` | | String that `JSON.parse` accepts. |
| `uuid` | | UUID string, versions 1–5. |
| `ip` | | IPv4 or IPv6 string. |
| `ipv4` | | IPv4 string. |
| `ipv6` | | IPv6 string. |
| `digits` | `n` | Numeric value whose digit string has length `n`. |
| `digits_between` | `min,max` | Numeric value whose digit length is between `min` and `max`. |
| `in` | `a,b,c` or array | Value, or every array item, is in the list. Comparison is string-based. |
| `not_in` | `a,b,c` or array | Value, or every array item, is not in the list. |
| `starts_with` | `a,b` | String starts with one of the prefixes. |
| `ends_with` | `a,b` | String ends with one of the suffixes. |

### Size and comparison

Size is the numeric value for `numeric` / `integer` fields, array length for arrays, and string length otherwise.

| Rule | Parameters | Passes when |
| --- | --- | --- |
| `min` | `n` | Size is at least `n`. |
| `max` | `n` | Size is at most `n`. |
| `size` | `n` | Size equals `n`. |
| `between` | `min,max` | Size is between `min` and `max`, inclusive. |
| `gt` | `other` | Size is greater than the other field’s size. |
| `gte` | `other` | Size is greater than or equal to the other field’s size. |
| `lt` | `other` | Size is less than the other field’s size. |
| `lte` | `other` | Size is less than or equal to the other field’s size. |
| `same` | `other` | Value equals the other field. |
| `different` | `other` | Value does not equal the other field. |
| `confirmed` | | Value equals `{attribute}_confirmation`. |
| `distinct` | | Wildcard values are unique. |
| `after` | date or field | Date is after the given date or field. |
| `after_or_equal` | date or field | Date is equal to or after the given date or field. |
| `before` | date or field | Date is before the given date or field. |
| `before_or_equal` | date or field | Date is equal to or before the given date or field. |

Date comparison parameters may be a literal date or another field name:

```ts
{
  start: 'date|before:end',
  end: 'date|after:start|after_or_equal:sameDate',
}
```

## TypeScript types

The package exports these types from the entry point:

| Type | Purpose |
| --- | --- |
| `Rules` | Nested rule map. |
| `RuleDefinition` | String, array, or object rule for one field. |
| `RuleObjectEntry` | Object-style rule such as `{ in: ['admin'] }`. |
| `ValidationData` | Input object. |
| `ErrorMessages` | Custom message map. |
| `ErrorMessageTemplate` | String or `{ numeric, string }` template. |
| `LangMessages` | Language catalog, optionally with `attributes`. |
| `AttributeNames` | Field-to-label map. |
| `AttributeFormatter` | `(attribute: string) => string`. |
| `ValidationErrorsMap` | `Record<string, string[]>`. |
| `ParsedRule` | `{ name, value? }`. |
| `SyncRuleCallback` | Custom sync rule function. |
| `AsyncRuleCallback` | Custom async rule function. |
| `AsyncPassesCallback` | `(success?: boolean, message?: string) => void`. |
| `RuleCallback` | Sync or async custom rule. |
| `RegisteredRule` | Stored custom rule metadata. |

## Security behavior

Attribute paths that contain `__proto__`, `constructor`, or `prototype` are ignored during reads, writes, and wildcard expansion. A rule such as `'__proto__.polluted': 'required'` fails instead of mutating `Object.prototype`.

## Build and test

```bash
npm install
npm run typecheck
npm test
```

`npm install` runs `prepare`, which builds `dist/index.js` and `dist/index.d.ts`. `npm test` compiles the tests separately, then runs `node --test` against `dist-test/tests/validator.test.js`.
