// server/controllers/reviews.controller.js
const reviewService = require('../services/reviews.service');

const reviewController = {
    createReview: async (req, res) => {
        try {
            const { bookId } = req.params; // Hoặc lấy từ req.body
            const { rating, comment } = req.body;
            const userId = req.user.userId; // Lấy từ middleware verifyToken

            if (!rating) {
                return res.status(400).json({ message: 'Đánh giá sao là bắt buộc.', error: 1 });
            }

            const review = await reviewService.createReview({ bookId, userId, rating, comment });
            res.status(201).json({ message: 'Tạo đánh giá thành công.', error: 0, data: review });
        } catch (error) {
            res.status(400).json({ message: error.message || 'Có lỗi xảy ra khi tạo đánh giá.', error: 1 });
        }
    },

    getReviewsByBookId: async (req, res) => {
        try {
            const { bookId } = req.params;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 5;

            const data = await reviewService.getReviewsByBookId({ bookId, page, limit });
            res.status(200).json({ message: 'success', error: 0, data });
        } catch (error) {
            res.status(500).json({ message: `Có lỗi xảy ra! ${error.message}`, error: 1 });
        }
    },

    updateReview: async (req, res) => {
        try {
            const { reviewId } = req.params;
            const userId = req.user.userId;
            const review = await reviewService.updateReview(reviewId, userId, req.body);
            res.status(200).json({ message: 'Cập nhật đánh giá thành công.', error: 0, data: review });
        } catch (error) {
            res.status(400).json({ message: error.message || 'Có lỗi xảy ra khi cập nhật đánh giá.', error: 1 });
        }
    },

    deleteReview: async (req, res) => {
        try {
            const { reviewId } = req.params;
            const userId = req.user.userId;
            const userRole = req.user.role;
            const result = await reviewService.deleteReview(reviewId, userId, userRole);
            res.status(200).json({ message: result.message, error: 0 });
        } catch (error) {
            res.status(400).json({ message: error.message || 'Có lỗi xảy ra khi xóa đánh giá.', error: 1 });
        }
    },

    // Admin: Get all reviews
    getAllReviewsAdmin: async (req, res) => {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const isApproved = req.query.isApproved ? req.query.isApproved === 'true' : undefined;
            const sortByDate = req.query.sortByDate || 'desc';

            const data = await reviewService.getAllReviewsAdmin({ page, limit, isApproved, sortByDate });
            res.status(200).json({ message: 'success', error: 0, data });
        } catch (error) {
            res.status(500).json({ message: `Có lỗi xảy ra! ${error.message}`, error: 1 });
        }
    },
    getUserReviews: async (req, res) => {
    try {
        const userId = req.user.userId; 
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 5;

        const result = await reviewService.getUserReviews({ userId, page, limit });
        res.status(200).json({ message: 'success', error: 0, data: result });
    } catch (error) {
        console.error("Error in getUserReviews controller:", error);
        res.status(500).json({ message: `Có lỗi xảy ra! ${error.message}`, error: 1 });
    }
},
    // Admin: Approve a review
    approveReview: async (req, res) => {
        try {
            const { reviewId } = req.params;
            const { approvedStatus } = req.body; // true hoặc false
            if (typeof approvedStatus !== 'boolean') {
                 return res.status(400).json({ message: 'Trạng thái duyệt không hợp lệ.', error: 1 });
            }
            const review = await reviewService.approveReview(reviewId, approvedStatus);
            if (!review) return res.status(404).json({ message: 'Không tìm thấy đánh giá.', error: 1 });
            res.status(200).json({ message: 'Cập nhật trạng thái duyệt thành công.', error: 0, data: review });
        } catch (error) {
            res.status(400).json({ message: error.message || 'Có lỗi xảy ra.', error: 1 });
        }
    }
};

module.exports = reviewController;