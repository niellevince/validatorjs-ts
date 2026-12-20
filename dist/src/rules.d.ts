import { AsyncRuleCallback, RegisteredRule, SyncRuleCallback, ValidationData } from './types';
export interface RuleContext {
    input: ValidationData;
    attribute: string;
    wildcardPattern?: string;
    wildcardValues?: unknown[];
    isNumericAttribute: (attribute: string) => boolean;
    getPathValue: (path: string) => unknown;
    hasPath: (path: string) => boolean;
    getSize: (value: unknown, attribute: string) => number;
}
export type BuiltinRuleFn = (value: unknown, requirement: unknown, attribute: string, context: RuleContext) => boolean;
export declare function isFilled(value: unknown): boolean;
export declare function isNumericValue(value: unknown): boolean;
export declare function parseValidDate(value: unknown): Date | null;
export declare const IMPLICIT_BUILTIN_RULES: Set<string>;
export declare const builtinRules: Record<string, BuiltinRuleFn>;
export declare class RuleRegistry {
    private static customRules;
    static register(name: string, fn: SyncRuleCallback, implicit?: boolean): void;
    static registerAsync(name: string, fn: AsyncRuleCallback, implicit?: boolean): void;
    static unregister(name: string): void;
    static getCustom(name: string): RegisteredRule | undefined;
    static isAsync(name: string): boolean;
    static isImplicit(name: string): boolean;
}
//# sourceMappingURL=rules.d.ts.map