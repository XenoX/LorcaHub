"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const SetService_1 = require("../services/sets/SetService");
const router = (0, express_1.Router)();
// Get all sets
router.get('/', async (req, res) => {
    try {
        const { language } = req.query;
        const sets = await SetService_1.SetService.getAllSets(language);
        res.json(sets);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get set by code
router.get('/:setCode', async (req, res) => {
    try {
        const { setCode } = req.params;
        const { language } = req.query;
        const set = await SetService_1.SetService.getSetByCode(setCode, language);
        if (!set) {
            return res.status(404).json({ error: 'Set not found' });
        }
        res.json(set);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=sets.routes.js.map