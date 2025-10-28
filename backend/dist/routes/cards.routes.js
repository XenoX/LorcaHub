"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CardService_1 = require("../services/cards/CardService");
const router = (0, express_1.Router)();
// Search cards
router.get('/search', async (req, res) => {
    try {
        const { query, language, color, bicolorOnly, type, rarity, cost, inkwell, setCode, subtype, includeSongs, format, strengthOperator, strengthValue, willpowerOperator, willpowerValue, loreOperator, loreValue, limit, offset, sortOrder, sortBy, searchMode, deduplicate, } = req.query;
        const result = await CardService_1.CardService.searchCards({
            query: query,
            language: language,
            color: color,
            bicolorOnly: bicolorOnly === 'true',
            type: type,
            rarity: rarity,
            cost: cost ? (Array.isArray(cost) ? cost.map((c) => parseInt(c)) : parseInt(cost)) : undefined,
            inkwell: inkwell === 'true' ? true : inkwell === 'false' ? false : undefined,
            setCode: setCode,
            subtype: subtype,
            includeSongs: includeSongs === 'true',
            format: format,
            strengthOperator: strengthOperator,
            strengthValue: strengthValue ? parseInt(strengthValue) : undefined,
            willpowerOperator: willpowerOperator,
            willpowerValue: willpowerValue ? parseInt(willpowerValue) : undefined,
            loreOperator: loreOperator,
            loreValue: loreValue ? parseInt(loreValue) : undefined,
            limit: limit ? parseInt(limit) : undefined,
            offset: offset ? parseInt(offset) : undefined,
            sortOrder: sortOrder,
            sortBy: sortBy,
            searchMode: searchMode,
            deduplicate: deduplicate === 'true',
        });
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get all cards
router.get('/', async (req, res) => {
    try {
        const { language } = req.query;
        const cards = await CardService_1.CardService.getAllCards(language);
        res.json(cards);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get card by globalId
router.get('/global/:globalId', async (req, res) => {
    try {
        const { globalId } = req.params;
        const { language } = req.query;
        const card = await CardService_1.CardService.getCardByGlobalId(parseInt(globalId), language);
        if (!card) {
            return res.status(404).json({ error: 'Card not found' });
        }
        res.json(card);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get card by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { language } = req.query;
        const card = await CardService_1.CardService.getCardById(id, language);
        if (!card) {
            return res.status(404).json({ error: 'Card not found' });
        }
        res.json(card);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get card reprints (all cards with same fullName)
router.get('/:id/reprints', async (req, res) => {
    try {
        const { id } = req.params;
        const { language = 'en' } = req.query;
        const reprints = await CardService_1.CardService.getCardReprints(id, language);
        res.json(reprints);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=cards.routes.js.map