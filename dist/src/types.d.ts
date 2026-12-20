export type RuleObjectEntry = Record<string, unknown>;
export type RuleDefinition = string | Array<string | RuleObjectEntry> | RuleObjectEntry;
export interface Rules {
    [key: string]: RuleDefinition | Rules;
}
export type ValidationData = Record<string, unknown>;
export type ErrorMessageTemplate = string | Record<string, string>;
export type ErrorMessages = Record<string, ErrorMessageTemplate>;
export interface LangMessages {
    [key: string]: ErrorMessageTemplate | Record<string, string> | undefined;
    attributes?: Record<string, string>;
}
export type AttributeNames = Record<string, string>;
export type AttributeFormatter = (attribute: string) => string;
export type ValidationErrorsMap = Record<string, string[]>;
export interface ParsedRule {
    name: string;
    value?: unknown;
}
export type AsyncPassesCallback = (success?: boolean, message?: string) => void;
export type SyncRuleCallback = (value: unknown, requirement: unknown, attribute: string) => boolean;
export type AsyncRuleCallback = (value: unknown, attribute: string, requirement: unknown, passes: AsyncPassesCallback) => void | Promise<boolean | void>;
export type RuleCallback = SyncRuleCallback | AsyncRuleCallback;
export interface RegisteredRule {
    fn: RuleCallback;
    async: boolean;
    implicit: boolean;
}
//# sourceMappingURL=types.d.ts.map