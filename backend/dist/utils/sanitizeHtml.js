"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeTeamDescription = sanitizeTeamDescription;
const sanitize_html_1 = __importDefault(require("sanitize-html"));
/**
 * Sanitize HTML content to prevent XSS attacks
 * Only allows safe tags and attributes
 */
function sanitizeTeamDescription(html) {
    return (0, sanitize_html_1.default)(html, {
        allowedTags: [
            'p',
            'br',
            'h2',
            'h3',
            'h4',
            'strong',
            'b',
            'em',
            'i',
            'u',
            's',
            'strike',
            'ul',
            'ol',
            'li',
            'a',
        ],
        allowedAttributes: {
            a: ['href', 'target', 'rel'],
        },
        allowedSchemes: ['http', 'https'],
        allowedSchemesByTag: {
            a: ['http', 'https'],
        },
        allowProtocolRelative: false,
    });
}
//# sourceMappingURL=sanitizeHtml.js.map