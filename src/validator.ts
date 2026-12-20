import { AsyncResolvers } from './async';
import { defaultAttributeFormatter } from './attributes';
import { Errors } from './errors';
import { Lang } from './lang';
import { Messages } from './messages';
import { builtinRules, isFilled, RuleContext, RuleRegistry } from './rules';
import {
  AsyncRuleCallback,
  AttributeFormatter,
  AttributeNames,
  ErrorMessages,
  ErrorMessageTemplate,
  LangMessages,
  ParsedRule,
  RuleDefinition,
  RuleObjectEntry,
  Rules,
  SyncRuleCallback,
  ValidationData,
} from './types';

const FORBIDDEN_PATH_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export class Validator<T extends ValidationData = ValidationData> {
  private static defaultAttributeFormatter: AttributeFormatter =
    defaultAttributeFormatter;
  private static defaultStopOnError: boolean | string[] = false;

  public input: T;
  public rules: Record<string, ParsedRule[]>;
  public messages: Messages;
  public errors: Errors;
  public errorCount = 0;
  public hasAsync = false;
  public lang: string;

  private stopOnErrorAttributes: boolean | string[];
  private wildcardGroups: Map<string, string[]> = new Map();
  private attributeToWildcardPattern: Map<string, string> = new Map();
  private checked = false;

  constructor(
    input: T,
    rules: Rules,
    customMessages: ErrorMessages = {}
  ) {
    this.input = (input ?? {}) as T;
    this.lang = Lang.getDefaultLang();
    this.errors = new Errors();
    this.messages = new Messages(
      this.lang,
      Lang.getMessages(this.lang),
      customMessages
    );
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

  public static register(
    name: string,
    fn: SyncRuleCallback,
    message?: ErrorMessageTemplate
  ): void {
    RuleRegistry.register(name, fn, false);
    if (message !== undefined) {
      Lang.setRuleMessage(name, message);
    }
  }

  public static registerImplicit(
    name: string,
    fn: SyncRuleCallback,
    message?: ErrorMessageTemplate
  ): void {
    RuleRegistry.register(name, fn, true);
    if (message !== undefined) {
      Lang.setRuleMessage(name, message);
    }
  }

  public static registerAsync(
    name: string,
    fn: AsyncRuleCallback,
    message?: ErrorMessageTemplate
  ): void {
    RuleRegistry.registerAsync(name, fn, false);
    if (message !== undefined) {
      Lang.setRuleMessage(name, message);
    }
  }

  public static registerAsyncImplicit(
    name: string,
    fn: AsyncRuleCallback,
    message?: ErrorMessageTemplate
  ): void {
    RuleRegistry.registerAsync(name, fn, true);
    if (message !== undefined) {
      Lang.setRuleMessage(name, message);
    }
  }

  public static unregister(name: string): void {
    RuleRegistry.unregister(name);
  }

  public static useLang(lang: string): void {
    Lang.setDefaultLang(lang);
  }

  public static getDefaultLang(): string {
    return Lang.getDefaultLang();
  }

  public static setMessages(lang: string, messages: LangMessages): void {
    Lang.setMessages(lang, messages);
  }

  public static getMessages(lang: string): LangMessages {
    return Lang.getMessages(lang);
  }

  public static setAttributeFormatter(func: AttributeFormatter): void {
    this.defaultAttributeFormatter = func;
  }

  public static stopOnError(attributes: boolean | string[] = true): void {
    this.defaultStopOnError = attributes;
  }

  // ---------------------------------------------------------------------------
  // Instance Configuration API
  // ---------------------------------------------------------------------------

  public setAttributeNames(attributes: AttributeNames): void {
    this.messages.setAttributeNames(attributes);
  }

  public setAttributeFormatter(func: AttributeFormatter): void {
    this.messages.setAttributeFormatter(func);
  }

  public stopOnError(attributes: boolean | string[] = true): void {
    this.stopOnErrorAttributes = attributes;
  }

  // ---------------------------------------------------------------------------
  // Synchronous Validation API
  // ---------------------------------------------------------------------------

  public check(): boolean {
    if (this.hasAsync) {
      throw new Error(
        'Cannot run synchronous check() when asynchronous rules are present. Use checkAsync() or validateAsync().'
      );
    }

    this.errors = new Errors();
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

        if (isNullable && value === null && !RuleRegistry.isImplicit(rule.name)) {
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

  public passes(passesCallback?: () => void): boolean | void {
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

  public fails(failsCallback?: () => void): boolean | void {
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

  public checkAsync(passes?: () => void, fails?: () => void): void {
    this.errors = new Errors();
    this.errorCount = 0;

    const asyncResolvers = new AsyncResolvers(
      (attribute, message) => {
        if (message) {
          this.errors.add(attribute, message);
        }
        this.errorCount = this.errors.errorCount;
      },
      () => {
        // single async rule passed
      }
    );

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

        if (isNullable && value === null && !RuleRegistry.isImplicit(rule.name)) {
          continue;
        }

        if (!this.isValidatable(rule, value)) {
          continue;
        }

        if (RuleRegistry.isAsync(rule.name)) {
          const custom = RuleRegistry.getCustom(rule.name)!;
          const resolverIdx = asyncResolvers.add(attribute);
          const fn = custom.fn as AsyncRuleCallback;

          const done = (success = true, customMessage?: string): void => {
            if (success === false) {
              const rendered = this.messages.render(
                attribute,
                rule,
                this.isNumericAttribute(attribute),
                customMessage
              );
              asyncResolvers.reject(resolverIdx, rendered);
            } else {
              asyncResolvers.resolve(resolverIdx);
            }
          };

          // validatorjs README signature: (value, attribute, req, passes)
          try {
            const maybePromise = fn(value, attribute, rule.value, done);
            if (
              maybePromise &&
              typeof (maybePromise as Promise<boolean | void>).then ===
                'function'
            ) {
              (maybePromise as Promise<boolean | void>).then(
                (res) => {
                  if (typeof res === 'boolean') {
                    done(res);
                  }
                },
                (err) => {
                  done(
                    false,
                    err instanceof Error ? err.message : String(err)
                  );
                }
              );
            }
          } catch (err) {
            done(false, err instanceof Error ? err.message : String(err));
          }
        } else {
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
    asyncResolvers.enableFiring(
      () => {
        this.errorCount = this.errors.errorCount;
        passes?.();
      },
      () => {
        this.errorCount = this.errors.errorCount;
        fails?.();
      },
      this.errorCount > 0
    );
  }

  /**
   * Promise-based async validation helper (TypeScript enhancement).
   */
  public validateAsync(): Promise<boolean> {
    return new Promise((resolve) => {
      this.checkAsync(
        () => resolve(true),
        () => resolve(false)
      );
    });
  }

  public passesAsync(): Promise<boolean> {
    return this.validateAsync();
  }

  public async failsAsync(): Promise<boolean> {
    return !(await this.validateAsync());
  }

  /**
   * Returns a shallow/nested object containing only the input fields that
   * have rules defined (Laravel-inspired enhancement).
   */
  public validated(): Partial<T> {
    if (!this.checked && !this.hasAsync) {
      this.check();
    }
    const result: Record<string, unknown> = {};
    for (const attribute of Object.keys(this.rules)) {
      if (this.hasPath(attribute)) {
        this.setPathValue(result, attribute, this.getPathValue(attribute));
      }
    }
    return result as Partial<T>;
  }

  // ---------------------------------------------------------------------------
  // Internal Execution & Helpers
  // ---------------------------------------------------------------------------

  private executeSyncRule(
    attribute: string,
    value: unknown,
    rule: ParsedRule
  ): boolean {
    const custom = RuleRegistry.getCustom(rule.name);
    if (custom) {
      const fn = custom.fn as SyncRuleCallback;
      return Boolean(fn(value, rule.value ?? null, attribute));
    }

    const builtin = builtinRules[rule.name];
    if (!builtin) {
      throw new Error(`Validation rule "${rule.name}" is not defined.`);
    }

    const wildcardPattern = this.attributeToWildcardPattern.get(attribute);
    const wildcardValues = wildcardPattern
      ? (this.wildcardGroups.get(wildcardPattern) ?? []).map((attr) =>
          this.getPathValue(attr)
        )
      : undefined;

    const context: RuleContext = {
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

  private addFailure(attribute: string, rule: ParsedRule): void {
    const message = this.messages.render(
      attribute,
      rule,
      this.isNumericAttribute(attribute)
    );
    this.errors.add(attribute, message);
    this.errorCount = this.errors.errorCount;
  }

  private shouldSkipForSometimes(
    attribute: string,
    rules: ParsedRule[]
  ): boolean {
    return (
      rules.some((r) => r.name === 'sometimes') && !this.hasPath(attribute)
    );
  }

  private isValidatable(rule: ParsedRule, value: unknown): boolean {
    if (RuleRegistry.isImplicit(rule.name)) {
      return true;
    }
    if (Array.isArray(value)) {
      return true;
    }
    return isFilled(value);
  }

  private shouldStopOnError(attribute: string): boolean {
    if (this.stopOnErrorAttributes === true) {
      return true;
    }
    if (Array.isArray(this.stopOnErrorAttributes)) {
      return this.stopOnErrorAttributes.includes(attribute);
    }
    return false;
  }

  private isNumericAttribute(attribute: string): boolean {
    const rules = this.rules[attribute] ?? [];
    if (rules.some((r) => r.name === 'numeric' || r.name === 'integer')) {
      return true;
    }
    const value = this.getPathValue(attribute);
    return typeof value === 'number';
  }

  private getSize(value: unknown, attribute: string): number {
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

  private flattenRules(
    rules: Rules,
    prefix = ''
  ): Record<string, RuleDefinition> {
    const result: Record<string, RuleDefinition> = {};

    for (const [key, value] of Object.entries(rules)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (this.isNestedRulesObject(value)) {
        Object.assign(result, this.flattenRules(value as Rules, fullKey));
      } else {
        result[fullKey] = value as RuleDefinition;
      }
    }

    return result;
  }

  private isNestedRulesObject(value: unknown): boolean {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    // Check if it looks like a single-rule object entry (e.g. { in: [1, 2] })
    // vs a nested field map (e.g. { age: 'min:18', education: { primary: 'string' } })
    const keys = Object.keys(value as Record<string, unknown>);
    if (keys.length === 0) {
      return false;
    }
    return !keys.every(
      (k) =>
        Object.prototype.hasOwnProperty.call(builtinRules, k) ||
        Boolean(RuleRegistry.getCustom(k))
    );
  }

  private expandWildcardRules(
    flattened: Record<string, RuleDefinition>
  ): Record<string, RuleDefinition> {
    const result: Record<string, RuleDefinition> = {};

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

  private resolveWildcardPaths(
    segments: string[],
    current: unknown,
    prefix = ''
  ): string[] {
    if (segments.length === 0) {
      return prefix ? [prefix] : [];
    }

    const [head, ...rest] = segments;

    if (head === '*') {
      if (Array.isArray(current)) {
        const paths: string[] = [];
        for (let i = 0; i < current.length; i++) {
          const nextPrefix = prefix ? `${prefix}.${i}` : String(i);
          paths.push(...this.resolveWildcardPaths(rest, current[i], nextPrefix));
        }
        return paths;
      }
      if (current && typeof current === 'object') {
        const paths: string[] = [];
        for (const k of Object.keys(current as Record<string, unknown>)) {
          if (FORBIDDEN_PATH_KEYS.has(k)) {
            continue;
          }
          const nextPrefix = prefix ? `${prefix}.${k}` : k;
          paths.push(
            ...this.resolveWildcardPaths(
              rest,
              (current as Record<string, unknown>)[k],
              nextPrefix
            )
          );
        }
        return paths;
      }
      return [];
    }

    if (FORBIDDEN_PATH_KEYS.has(head)) {
      return [];
    }

    const nextPrefix = prefix ? `${prefix}.${head}` : head;
    const nextValue =
      current && typeof current === 'object'
        ? (current as Record<string, unknown>)[head]
        : undefined;

    if (rest.length === 0) {
      return [nextPrefix];
    }

    return this.resolveWildcardPaths(rest, nextValue, nextPrefix);
  }

  private parseAllRules(
    expanded: Record<string, RuleDefinition>
  ): Record<string, ParsedRule[]> {
    const parsed: Record<string, ParsedRule[]> = {};

    for (const [attribute, ruleDef] of Object.entries(expanded)) {
      const ruleList = this.parseRuleDefinition(ruleDef);
      for (const r of ruleList) {
        if (RuleRegistry.isAsync(r.name)) {
          this.hasAsync = true;
        }
      }
      parsed[attribute] = ruleList;
    }

    return parsed;
  }

  private parseRuleDefinition(ruleDef: RuleDefinition): ParsedRule[] {
    if (typeof ruleDef === 'string') {
      return ruleDef
        .split('|')
        .filter((part) => part.length > 0)
        .map((part) => this.extractRuleAndValue(part));
    }

    if (Array.isArray(ruleDef)) {
      const parsed: ParsedRule[] = [];
      for (const item of ruleDef) {
        if (typeof item === 'string') {
          if (item.length > 0) {
            parsed.push(this.extractRuleAndValue(item));
          }
        } else if (item && typeof item === 'object') {
          for (const [name, value] of Object.entries(item as RuleObjectEntry)) {
            parsed.push({ name, value });
          }
        }
      }
      return parsed;
    }

    if (ruleDef && typeof ruleDef === 'object') {
      return Object.entries(ruleDef as RuleObjectEntry).map(([name, value]) => ({
        name,
        value,
      }));
    }

    return [];
  }

  private extractRuleAndValue(ruleStr: string): ParsedRule {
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

  private getPathValue(path: string): unknown {
    const parts = path.split('.');
    let current: unknown = this.input;

    for (const part of parts) {
      if (FORBIDDEN_PATH_KEYS.has(part)) {
        return undefined;
      }
      if (current === null || current === undefined || typeof current !== 'object') {
        return undefined;
      }
      current = (current as Record<string, unknown>)[part];
    }

    return current;
  }

  private hasPath(path: string): boolean {
    const parts = path.split('.');
    let current: unknown = this.input;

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
      current = (current as Record<string, unknown>)[part];
    }

    return true;
  }

  private setPathValue(
    target: Record<string, unknown>,
    path: string,
    value: unknown
  ): void {
    const parts = path.split('.');
    let current: Record<string, unknown> = target;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (FORBIDDEN_PATH_KEYS.has(part)) {
        return;
      }
      const nextPart = parts[i + 1];
      const isNextIndex = /^\d+$/.test(nextPart);
      if (
        !current[part] ||
        typeof current[part] !== 'object'
      ) {
        current[part] = isNextIndex ? [] : {};
      }
      current = current[part] as Record<string, unknown>;
    }

    const last = parts[parts.length - 1];
    if (!FORBIDDEN_PATH_KEYS.has(last)) {
      current[last] = value;
    }
  }
}
