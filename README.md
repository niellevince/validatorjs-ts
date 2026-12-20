# validatorjs-ts

A zero-dependency TypeScript recreation of [mikeerickson/validatorjs](https://github.com/mikeerickson/validatorjs) (v3.22.1) with strict typing, Promise-based async validation, modern extra rules, and bug/security fixes.

Full API reference: [DOCUMENTATION.md](./DOCUMENTATION.md).

## Key Improvements Over Original `validatorjs`

- **Strict TypeScript (`strict: true`)**: Full generics (`new Validator<T>(data, rules)`), exported interfaces, and type-safe rule callbacks.
- **Promise & `async`/`await` Support**: Keeps `checkAsync(passes, fails)` while adding `validateAsync()`, `passesAsync()`, `failsAsync()`, and Promise-returning `registerAsync` callbacks.
- **Typed `validated()` Helper**: Returns only the fields declared in the ruleset (like Laravel's `$validator->validated()`).
- **Modern Extra Rules**: Adds `nullable`, `sometimes`, `uuid`, `json`, `ip`, `ipv4`, `ipv6`, `starts_with`, `ends_with`, `gt`, `gte`, `lt`, `lte`, and wildcard `distinct` on top of all 37 original rules.
- **Bug & Security Fixes**:
  - Fixes the Vite/esbuild `Validator.register` crash (`this.messages[lang]` undefined).
  - Blocks prototype-pollution path segments (`__proto__`, `constructor`, `prototype`).
  - Validates ISO calendar dates strictly (rejects impossible dates like `2026-02-30` instead of letting JS `Date` roll over).
  - Uses the native `URL` parser for `url` validation to avoid ReDoS.
  - Adds `Validator.unregister(name)` for clean test isolation.

## Install

This package is public on GitHub. Add it to another project with:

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

## Quick Start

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

## Build & Test

```bash
npm install
npm run typecheck
npm test
```
