"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AsyncResolvers = void 0;
class AsyncResolvers {
    constructor(onFailedOne, onPassedOne) {
        this.resolvers = {};
        this.resolversCount = 0;
        this.passed = [];
        this.failed = [];
        this.firing = false;
        this.hasInitialErrors = false;
        this.fired = false;
        this.onFailedOne = onFailedOne;
        this.onPassedOne = onPassedOne;
    }
    add(attribute) {
        const index = this.resolversCount;
        this.resolvers[index] = { attribute, resolved: false };
        this.resolversCount++;
        return index;
    }
    resolve(index) {
        const resolver = this.resolvers[index];
        if (!resolver || resolver.resolved) {
            return;
        }
        resolver.resolved = true;
        this.passed.push(index);
        this.onPassedOne();
        this.checkComplete();
    }
    reject(index, message) {
        const resolver = this.resolvers[index];
        if (!resolver || resolver.resolved) {
            return;
        }
        resolver.resolved = true;
        this.failed.push(index);
        this.onFailedOne(resolver.attribute, message);
        this.checkComplete();
    }
    enableFiring(onAllPassed, onAnyFailed, hasInitialErrors) {
        this.firing = true;
        this.onAllPassedCallback = onAllPassed;
        this.onAnyFailedCallback = onAnyFailed;
        this.hasInitialErrors = hasInitialErrors;
        this.checkComplete();
    }
    checkComplete() {
        if (!this.firing || this.fired) {
            return;
        }
        if (this.passed.length + this.failed.length === this.resolversCount) {
            this.fired = true;
            if (this.failed.length === 0 && !this.hasInitialErrors) {
                this.onAllPassedCallback?.();
            }
            else {
                this.onAnyFailedCallback?.();
            }
        }
    }
}
exports.AsyncResolvers = AsyncResolvers;
//# sourceMappingURL=async.js.map