import { AttributeFormatter, ParsedRule } from './types';
export declare const defaultAttributeFormatter: AttributeFormatter;
export type ReplacementHandler = (template: string, rule: ParsedRule, getAttributeName: (attr: string) => string) => string;
export declare const replacements: Record<string, ReplacementHandler>;
//# sourceMappingURL=attributes.d.ts.map