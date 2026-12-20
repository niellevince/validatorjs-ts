"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.en = exports.Lang = exports.Messages = exports.Errors = exports.Validator = void 0;
var validator_1 = require("./validator");
Object.defineProperty(exports, "Validator", { enumerable: true, get: function () { return validator_1.Validator; } });
var errors_1 = require("./errors");
Object.defineProperty(exports, "Errors", { enumerable: true, get: function () { return errors_1.Errors; } });
var messages_1 = require("./messages");
Object.defineProperty(exports, "Messages", { enumerable: true, get: function () { return messages_1.Messages; } });
var lang_1 = require("./lang");
Object.defineProperty(exports, "Lang", { enumerable: true, get: function () { return lang_1.Lang; } });
var en_1 = require("./lang/en");
Object.defineProperty(exports, "en", { enumerable: true, get: function () { return en_1.en; } });
const validator_2 = require("./validator");
exports.default = validator_2.Validator;
//# sourceMappingURL=index.js.map