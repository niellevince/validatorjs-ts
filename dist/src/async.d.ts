export declare class AsyncResolvers {
    private onFailedOne;
    private onPassedOne;
    private resolvers;
    private resolversCount;
    private passed;
    private failed;
    private firing;
    constructor(onFailedOne: (attribute: string, message?: string) => void, onPassedOne: () => void);
    add(attribute: string): number;
    resolve(index: number): void;
    reject(index: number, message?: string): void;
    enableFiring(onAllPassed: () => void, onAnyFailed: () => void, hasInitialErrors: boolean): void;
    private onAllPassedCallback?;
    private onAnyFailedCallback?;
    private hasInitialErrors;
    private fired;
    private checkComplete;
}
//# sourceMappingURL=async.d.ts.map