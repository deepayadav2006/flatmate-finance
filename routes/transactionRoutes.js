const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    getTransactions,
    getDashboardSummary,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    exportTransactionsCsv,
    exportUserDataJson
} = require('../controllers/transactionController');

router.use(protect);

router.get('/summary', getDashboardSummary);
router.get('/export', exportTransactionsCsv);
router.get('/export-json', exportUserDataJson);
router.route('/').get(getTransactions).post(createTransaction);
router.route('/:id').put(updateTransaction).delete(deleteTransaction);

module.exports = router;
