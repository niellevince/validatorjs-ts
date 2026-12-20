import { AttributeFormatter, AttributeNames, ErrorMessages, LangMessages, ParsedRule } from './types';
export declare class Messages {
    lang: string;
    messages: LangMessages;
    customMessages: ErrorMessages;
    attributeNames: AttributeNames;
    attributeFormatter: AttributeFormatter;
    constructor(lang: string, messages: LangMessages, customMessages?: ErrorMessages);
    setAttributeNames(attributes: AttributeNames): void;
    setAttributeFormatter(func: AttributeFormatter): void;
    getAttributeName(attribute: string): string;
    /**
     * Render the final error message for a failed attribute and rule.
     */
    render(attribute: string, rule: ParsedRule, isNumeric: boolean, explicitMessage?: string): string;
    private getMessageTemplate;
    private resolveTemplate;
    private findWildcardCustomMessage;
    private replacePlaceholders;
}
//# sourceMappingURL=messages.d.ts.map