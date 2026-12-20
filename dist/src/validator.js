"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Validator = void 0;
const async_1 = require("./async");
const attributes_1 = require("./attributes");
const errors_1 = require("./errors");
const lang_1 = require("./lang");
const messages_1 = require("./messages");
const rules_1 = require("./rules");
const FORBIDDEN_PATH_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
class Validator {
    constructor(input, rules, customMessages = {}) {
        this.errorCount = 0;
        this.hasAsync = false;
        this.wildcardGroups = new Map();
        this.attributeToWildcardPattern = new Map();
        this.checked = false;
        this.input = (input ?? {});
        this.lang = lang_1.Lang.getDefaultLang();
        this.errors = new errors_1.Errors();
        this.messages = new messages_1.Messages(this.lang, lang_1.Lang.getMessages(this.lang), customMessages);
        this.messages.setAttributeFormatter(Validator.defaultAttributeFormatter);
        this.stopOnErrorAttributes = Array.isArray(Validator.defaultStopOnError)
            ? [...Validator.defaultStopOnError]
            : Validator.defaultStopOnError;
        const flattened = this.flattenRules(rules ?? {});
        const expanded = this.expandWildcardRules(flattened);
        this.rules = this.parseAllRules(expanded);
    }
    // ---------------------------------------------------------------------------
    // Static Configuration & Custom Rule Registration API
    // ---------------------------------------------------------------------------
    static register(name, fn, message) {
        rules_1.RuleRegistry.register(name, fn, false);
        if (message !== undefined) {
            lang_1.Lang.setRuleMessage(name, message);
        }
    }
    static registerImplicit(name, fn, message) {
        rules_1.RuleRegistry.register(name, fn, true);
        if (message !== undefined) {
            lang_1.Lang.setRuleMessage(name, message);
        }
    }
    static registerAsync(name, fn, message) {
        rules_1.RuleRegistry.registerAsync(name, fn, false);
        if (message !== undefined) {
            lang_1.Lang.setRuleMessage(name, message);
        }
    }
    static registerAsyncImplicit(name, fn, message) {
        rules_1.RuleRegistry.registerAsync(name, fn, true);
        if (message !== undefined) {
            lang_1.Lang.setRuleMessage(name, message);
        }
    }
    static unregister(name) {
        rules_1.RuleRegistry.unregister(name);
    }
    static useLang(lang) {
        lang_1.Lang.setDefaultLang(lang);
    }
    static getDefaultLang() {
        return lang_1.Lang.getDefaultLang();
    }
    static setMessages(lang, messages) {
        lang_1.Lang.setMessages(lang, messages);
    }
    static getMessages(lang) {
        return lang_1.Lang.getMessages(lang);
    }
    static setAttributeFormatter(func) {
        this.defaultAttributeFormatter = func;
    }
    static stopOnError(attributes = true) {
        this.defaultStopOnError = attributes;
    }
    // ---------------------------------------------------------------------------
    // Instance Configuration API
    // ---------------------------------------------------------------------------
    setAttributeNames(attributes) {
        this.messages.setAttributeNames(attributes);
    }
    setAttributeFormatter(func) {
        this.messages.setAttributeFormatter(func);
    }
    stopOnError(attributes = true) {
        this.stopOnErrorAttributes = attributes;
    }
    // ---------------------------------------------------------------------------
    // Synchronous Validation API
    // ---------------------------------------------------------------------------
    check() {
        if (this.hasAsync) {
            throw new Error('Cannot run synchronous check() when asynchronous rules are present. Use checkAsync() or validateAsync().');
        }
        this.errors = new errors_1.Errors();
        this.errorCount = 0;
        for (const [attribute, parsedRules] of Object.entries(this.rules)) {
            if (this.shouldSkipForSometimes(attribute, parsedRules)) {
                continue;
            }
            const value = this.getPathValue(attribute);
            const isNullable = parsedRules.some((r) => r.name === 'nullable');
            for (const rule of parsedRules) {
                if (rule.name === 'sometimes' || rule.name === 'nullable') {
                    continue;
                }
                if (isNullable && value === null && !rules_1.RuleRegistry.isImplicit(rule.name)) {
                    continue;
                }
                if (!this.isValidatable(rule, value)) {
                    continue;
                }
                const passed = this.executeSyncRule(attribute, value, rule);
                if (!passed) {
                    this.addFailure(attribute, rule);
                    if (this.shouldStopOnError(attribute)) {
                        break;
                    }
                }
            }
        }
        this.checked = true;
        this.errorCount = this.errors.errorCount;
        return this.errorCount === 0;
    }
    passes(passesCallback) {
        if (this.hasAsync) {
            this.checkAsync(passesCallback, undefined);
            return;
        }
        const passed = this.check();
        if (passed && passesCallback) {
            passesCallback();
        }
        return passed;
    }
    fails(failsCallback) {
        if (this.hasAsync) {
            this.checkAsync(undefined, failsCallback);
            return;
        }
        const failed = !this.check();
        if (failed && failsCallback) {
            failsCallback();
        }
        return failed;
    }
    // ---------------------------------------------------------------------------
    // Asynchronous Validation API (Callback + Promise)
    // ---------------------------------------------------------------------------
    checkAsync(passes, fails) {
        this.errors = new errors_1.Errors();
        this.errorCount = 0;
        const asyncResolvers = new async_1.AsyncResolvers((attribute, message) => {
            if (message) {
                this.errors.add(attribute, message);
            }
            this.errorCount = this.errors.errorCount;
        }, () => {
            // single async rule passed
        });
        for (const [attribute, parsedRules] of Object.entries(this.rules)) {
            if (this.shouldSkipForSometimes(attribute, parsedRules)) {
                continue;
            }
            const value = this.getPathValue(attribute);
            const isNullable = parsedRules.some((r) => r.name === 'nullable');
            for (const rule of parsedRules) {
                if (rule.name === 'sometimes' || rule.name === 'nullable') {
                    continue;
                }
                if (isNullable && value === null && !rules_1.RuleRegistry.isImplicit(rule.name)) {
                    continue;
                }
                if (!this.isValidatable(rule, value)) {
                    continue;
                }
                if (rules_1.RuleRegistry.isAsync(rule.name)) {
                    const custom = rules_1.RuleRegistry.getCustom(rule.name);
                    const resolverIdx = asyncResolvers.add(attribute);
                    const fn = custom.fn;
                    const done = (success = true, customMessage) => {
                        if (success === false) {
                            const rendered = this.messages.render(attribute, rule, this.isNumericAttribute(attribute), customMessage);
                            asyncResolvers.reject(resolverIdx, rendered);
                        }
                        else {
                            asyncResolvers.resolve(resolverIdx);
                        }
                    };
                    // validatorjs README signature: (value, attribute, req, passes)
                    try {
                        const maybePromise = fn(value, attribute, rule.value, done);
                        if (maybePromise &&
                            typeof maybePromise.then ===
                                'function') {
                            maybePromise.then((res) => {
                                if (typeof res === 'boolean') {
                                    done(res);
                                }
                            }, (err) => {
                                done(false, err instanceof Error ? err.message : String(err));
                            });
                        }
                    }
                    catch (err) {
                        done(false, err instanceof Error ? err.message : String(err));
                    }
                }
                else {
                    const passed = this.executeSyncRule(attribute, value, rule);
                    if (!passed) {
                        this.addFailure(attribute, rule);
                        if (this.shouldStopOnError(attribute)) {
                            break;
                        }
                    }
                }
            }
        }
        this.checked = true;
        this.errorCount = this.errors.errorCount;
        asyncResolvers.enableFiring(() => {
            this.errorCount = this.errors.errorCount;
            passes?.();
        }, () => {
            this.errorCount = this.errors.errorCount;
            fails?.();
        }, this.errorCount > 0);
    }
    /**
     * Promise-based async validation helper (TypeScript enhancement).
     */
    validateAsync() {
        return new Promise((resolve) => {
            this.checkAsync(() => resolve(true), () => resolve(false));
        });
    }
    passesAsync() {
        return this.validateAsync();
    }
    async failsAsync() {
        return !(await this.validateAsync());
    }
    /**
     * Returns a shallow/nested object containing only the input fields that
     * have rules defined (Laravel-inspired enhancement).
     */
    validated() {
        if (!this.checked && !this.hasAsync) {
            this.check();
        }
        const result = {};
        for (const attribute of Object.keys(this.rules)) {
            if (this.hasPath(attribute)) {
                this.setPathValue(result, attribute, this.getPathValue(attribute));
            }
        }
        return result;
    }
    // ---------------------------------------------------------------------------
    // Internal Execution & Helpers
    // ---------------------------------------------------------------------------
    executeSyncRule(attribute, value, rule) {
        const custom = rules_1.RuleRegistry.getCustom(rule.name);
        if (custom) {
            const fn = custom.fn;
            return Boolean(fn(value, rule.value ?? null, attribute));
        }
        const builtin = rules_1.builtinRules[rule.name];
        if (!builtin) {
            throw new Error(`Validation rule "${rule.name}" is not defined.`);
        }
        const wildcardPattern = this.attributeToWildcardPattern.get(attribute);
        const wildcardValues = wildcardPattern
            ? (this.wildcardGroups.get(wildcardPattern) ?? []).map((attr) => this.getPathValue(attr))
            : undefined;
        const context = {
            input: this.input,
            attribute,
            wildcardPattern,
            wildcardValues,
            isNumericAttribute: (attr) => this.isNumericAttribute(attr),
            getPathValue: (path) => this.getPathValue(path),
            hasPath: (path) => this.hasPath(path),
            getSize: (val, attr) => this.getSize(val, attr),
        };
        return Boolean(builtin(value, rule.value, attribute, context));
    }
    addFailure(attribute, rule) {
        const message = this.messages.render(attribute, rule, this.isNumericAttribute(attribute));
        this.errors.add(attribute, message);
        this.errorCount = this.errors.errorCount;
    }
    shouldSkipForSometimes(attribute, rules) {
        return (rules.some((r) => r.name === 'sometimes') && !this.hasPath(attribute));
    }
    isValidatable(rule, value) {
        if (rules_1.RuleRegistry.isImplicit(rule.name)) {
            return true;
        }
        if (Array.isArray(value)) {
            return true;
        }
        return (0, rules_1.isFilled)(value);
    }
    shouldStopOnError(attribute) {
        if (this.stopOnErrorAttributes === true) {
            return true;
        }
        if (Array.isArray(this.stopOnErrorAttributes)) {
            return this.stopOnErrorAttributes.includes(attribute);
        }
        return false;
    }
    isNumericAttribute(attribute) {
        const rules = this.rules[attribute] ?? [];
        if (rules.some((r) => r.name === 'numeric' || r.name === 'integer')) {
            return true;
        }
        const value = this.getPathValue(attribute);
        return typeof value === 'number';
    }
    getSize(value, attribute) {
        if (this.isNumericAttribute(attribute)) {
            return Number(value);
        }
        if (Array.isArray(value)) {
            return value.length;
        }
        if (typeof value === 'string') {
            return value.length;
        }
        if (typeof value === 'number') {
            return value;
        }
        return String(value ?? '').length;
    }
    // ---------------------------------------------------------------------------
    // Rule Flattening, Wildcard Expansion & Parsing
    // ---------------------------------------------------------------------------
    flattenRules(rules, prefix = '') {
        const result = {};
        for (const [key, value] of Object.entries(rules)) {
            const fullKey = prefix ? `${prefix}.${key}` : key;
            if (this.isNestedRulesObject(value)) {
                Object.assign(result, this.flattenRules(value, fullKey));
            }
            else {
                result[fullKey] = value;
            }
        }
        return result;
    }
    isNestedRulesObject(value) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            return false;
        }
        // Check if it looks like a single-rule object entry (e.g. { in: [1, 2] })
        // vs a nested field map (e.g. { age: 'min:18', education: { primary: 'string' } })
        const keys = Object.keys(value);
        if (keys.length === 0) {
            return false;
        }
        return !keys.every((k) => Object.prototype.hasOwnProperty.call(rules_1.builtinRules, k) ||
            Boolean(rules_1.RuleRegistry.getCustom(k)));
    }
    expandWildcardRules(flattened) {
        const result = {};
        for (const [key, ruleDef] of Object.entries(flattened)) {
            if (!key.includes('*')) {
                result[key] = ruleDef;
                continue;
            }
            const concretePaths = this.resolveWildcardPaths(key.split('.'), this.input);
            this.wildcardGroups.set(key, concretePaths);
            for (const path of concretePaths) {
                result[path] = ruleDef;
                this.attributeToWildcardPattern.set(path, key);
            }
        }
        return result;
    }
    resolveWildcardPaths(segments, current, prefix = '') {
        if (segments.length === 0) {
            return prefix ? [prefix] : [];
        }
        const [head, ...rest] = segments;
        if (head === '*') {
            if (Array.isArray(current)) {
                const paths = [];
                for (let i = 0; i < current.length; i++) {
                    const nextPrefix = prefix ? `${prefix}.${i}` : String(i);
                    paths.push(...this.resolveWildcardPaths(rest, current[i], nextPrefix));
                }
                return paths;
            }
            if (current && typeof current === 'object') {
                const paths = [];
                for (const k of Object.keys(current)) {
                    if (FORBIDDEN_PATH_KEYS.has(k)) {
                        continue;
                    }
                    const nextPrefix = prefix ? `${prefix}.${k}` : k;
                    paths.push(...this.resolveWildcardPaths(rest, current[k], nextPrefix));
                }
                return paths;
            }
            return [];
        }
        if (FORBIDDEN_PATH_KEYS.has(head)) {
            return [];
        }
        const nextPrefix = prefix ? `${prefix}.${head}` : head;
        const nextValue = current && typeof current === 'object'
            ? current[head]
            : undefined;
        if (rest.length === 0) {
            return [nextPrefix];
        }
        return this.resolveWildcardPaths(rest, nextValue, nextPrefix);
    }
    parseAllRules(expanded) {
        const parsed = {};
        for (const [attribute, ruleDef] of Object.entries(expanded)) {
            const ruleList = this.parseRuleDefinition(ruleDef);
            for (const r of ruleList) {
                if (rules_1.RuleRegistry.isAsync(r.name)) {
                    this.hasAsync = true;
                }
            }
            parsed[attribute] = ruleList;
        }
        return parsed;
    }
    parseRuleDefinition(ruleDef) {
        if (typeof ruleDef === 'string') {
            return ruleDef
                .split('|')
                .filter((part) => part.length > 0)
                .map((part) => this.extractRuleAndValue(part));
        }
        if (Array.isArray(ruleDef)) {
            const parsed = [];
            for (const item of ruleDef) {
                if (typeof item === 'string') {
                    if (item.length > 0) {
                        parsed.push(this.extractRuleAndValue(item));
                    }
                }
                else if (item && typeof item === 'object') {
                    for (const [name, value] of Object.entries(item)) {
                        parsed.push({ name, value });
                    }
                }
            }
            return parsed;
        }
        if (ruleDef && typeof ruleDef === 'object') {
            return Object.entries(ruleDef).map(([name, value]) => ({
                name,
                value,
            }));
        }
        return [];
    }
    extractRuleAndValue(ruleStr) {
        const colonIdx = ruleStr.indexOf(':');
        if (colonIdx === -1) {
            return { name: ruleStr };
        }
        return {
            name: ruleStr.slice(0, colonIdx),
            value: ruleStr.slice(colonIdx + 1),
        };
    }
    // ---------------------------------------------------------------------------
    // Safe Dot-Notation Data Accessors
    // ---------------------------------------------------------------------------
    getPathValue(path) {
        const parts = path.split('.');
        let current = this.input;
        for (const part of parts) {
            if (FORBIDDEN_PATH_KEYS.has(part)) {
                return undefined;
            }
            if (current === null || current === undefined || typeof current !== 'object') {
                return undefined;
            }
            current = current[part];
        }
        return current;
    }
    hasPath(path) {
        const parts = path.split('.');
        let current = this.input;
        for (const part of parts) {
            if (FORBIDDEN_PATH_KEYS.has(part)) {
                return false;
            }
            if (current === null || current === undefined || typeof current !== 'object') {
                return false;
            }
            if (!Object.prototype.hasOwnProperty.call(current, part)) {
                return false;
            }
            current = current[part];
        }
        return true;
    }
    setPathValue(target, path, value) {
        const parts = path.split('.');
        let current = target;
        for (let i = 0; i < parts.length - 1; i++) {
            const part = parts[i];
            if (FORBIDDEN_PATH_KEYS.has(part)) {
                return;
            }
            const nextPart = parts[i + 1];
            const isNextIndex = /^\d+$/.test(nextPart);
            if (!current[part] ||
                typeof current[part] !== 'object') {
                current[part] = isNextIndex ? [] : {};
            }
            current = current[part];
        }
        const last = parts[parts.length - 1];
        if (!FORBIDDEN_PATH_KEYS.has(last)) {
            current[last] = value;
        }
    }
}
exports.Validator = Validator;
Validator.defaultAttributeFormatter = attributes_1.defaultAttributeFormatter;
Validator.defaultStopOnError = false;
//# sourceMappingURL=validator.js.map