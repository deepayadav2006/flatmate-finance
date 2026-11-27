const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    getBudget,
    getBudgetHistory,
    upsertBudget,
    setCategoryBudget
} = require('../controllers/budgetController');

router.use(protect);

router.get('/history', getBudgetHistory);
router.route('/').get(getBudget).put(upsertBudget).post(upsertBudget);
router.put('/category', setCategoryBudget);

module.exports = router;
