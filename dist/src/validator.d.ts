import { Errors } from './errors';
import { Messages } from './messages';
import { AsyncRuleCallback, AttributeFormatter, AttributeNames, ErrorMessages, ErrorMessageTemplate, LangMessages, ParsedRule, Rules, SyncRuleCallback, ValidationData } from './types';
export declare class Validator<T extends ValidationData = ValidationData> {
    private static defaultAttributeFormatter;
    private static defaultStopOnError;
    input: T;
    rules: Record<string, ParsedRule[]>;
    messages: Messages;
    errors: Errors;
    errorCount: number;
    hasAsync: boolean;
    lang: string;
    private stopOnErrorAttributes;
    private wildcardGroups;
    private attributeToWildcardPattern;
    private checked;
    constructor(input: T, rules: Rules, customMessages?: ErrorMessages);
    static register(name: string, fn: SyncRuleCallback, message?: ErrorMessageTemplate): void;
    static registerImplicit(name: string, fn: SyncRuleCallback, message?: ErrorMessageTemplate): void;
    static registerAsync(name: string, fn: AsyncRuleCallback, message?: ErrorMessageTemplate): void;
    static registerAsyncImplicit(name: string, fn: AsyncRuleCallback, message?: ErrorMessageTemplate): void;
    static unregister(name: string): void;
    static useLang(lang: string): void;
    static getDefaultLang(): string;
    static setMessages(lang: string, messages: LangMessages): void;
    static getMessages(lang: string): LangMessages;
    static setAttributeFormatter(func: AttributeFormatter): void;
    static stopOnError(attributes?: boolean | string[]): void;
    setAttributeNames(attributes: AttributeNames): void;
    setAttributeFormatter(func: AttributeFormatter): void;
    stopOnError(attributes?: boolean | string[]): void;
    check(): boolean;
    passes(passesCallback?: () => void): boolean | void;
    fails(failsCallback?: () => void): boolean | void;
    checkAsync(passes?: () => void, fails?: () => void): void;
    /**
     * Promise-based async validation helper (TypeScript enhancement).
     */
    validateAsync(): Promise<boolean>;
    passesAsync(): Promise<boolean>;
    failsAsync(): Promise<boolean>;
    /**
     * Returns a shallow/nested object containing only the input fields that
     * have rules defined (Laravel-inspired enhancement).
     */
    validated(): Partial<T>;
    private executeSyncRule;
    private addFailure;
    private shouldSkipForSometimes;
    private isValidatable;
    private shouldStopOnError;
    private isNumericAttribute;
    private getSize;
    private flattenRules;
    private isNestedRulesObject;
    private expandWildcardRules;
    private resolveWildcardPaths;
    private parseAllRules;
    private parseRuleDefinition;
    private extractRuleAndValue;
    private getPathValue;
    private hasPath;
    private setPathValue;
}
//# sourceMappingURL=validator.d.ts.map