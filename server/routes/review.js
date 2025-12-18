// server/routes/review.js
const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviews.controller');
const { verifyToken, checkRole } = require('../middlewares/auth');
const { RoleEnum } = require('../utils/enum');

// User routes
router.post('/book/:bookId', verifyToken, reviewController.createReview);
router.get('/book/:bookId', reviewController.getReviewsByBookId);
router.get('/my-reviews', verifyToken, reviewController.getUserReviews); 
router.put('/:reviewId', verifyToken, reviewController.updateReview); 
router.delete('/:reviewId', verifyToken, reviewController.deleteReview);

// Admin routes
router.get('/admin/all', verifyToken, checkRole([RoleEnum.Staff, RoleEnum.Admin]), reviewController.getAllReviewsAdmin);
router.patch('/admin/approve/:reviewId', verifyToken, checkRole([RoleEnum.Staff, RoleEnum.Admin]), reviewController.approveReview);
// Admin có thể dùng route delete ở trên với quyền hạn của mình

module.exports = router;