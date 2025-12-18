// server/services/reviews.service.js
const Review = require('../models/reviews.model');
const Book = require('../models/books.model'); // Để cập nhật sách
const Order = require('../models/orders.model'); // Để kiểm tra người dùng đã mua sách chưa
const mongoose = require('mongoose');

// Hàm helper để cập nhật đánh giá trung bình cho sách
async function updateBookRating(bookId) {
    const stats = await Review.aggregate([
        { $match: { book: new mongoose.Types.ObjectId(bookId), isApproved: true } }, // Chỉ tính review đã duyệt
        {
            $group: {
                _id: '$book',
                numReviews: { $sum: 1 },
                averageRating: { $avg: '$rating' }
            }
        }
    ]);

    if (stats.length > 0) {
        await Book.findByIdAndUpdate(bookId, {
            averageRating: parseFloat(stats[0].averageRating.toFixed(1)), // Làm tròn 1 chữ số thập phân
            numReviews: stats[0].numReviews
        });
    } else {
        await Book.findByIdAndUpdate(bookId, {
            averageRating: 0,
            numReviews: 0
        });
    }
}

const reviewService = {
    createReview: async ({ bookId, userId, rating, comment }) => {
        // (Tùy chọn) Kiểm tra xem người dùng đã mua sản phẩm này chưa trước khi cho đánh giá
        const existingOrder = await Order.findOne({ 
            user: userId, 
            'products.product': bookId,
            'orderStatus.code': 5 // Giả sử code 5 là "Giao hàng thành công"
        });

        if (!existingOrder) {
            // Hoặc bạn có thể bỏ qua kiểm tra này nếu muốn ai cũng được review
            throw new Error('Bạn cần mua sản phẩm này trước khi có thể đánh giá.');
        }

        // (Tùy chọn) Kiểm tra xem người dùng đã đánh giá sản phẩm này chưa
        const existingReview = await Review.findOne({ book: bookId, user: userId });
        if (existingReview) {
            throw new Error('Bạn đã đánh giá sản phẩm này rồi.');
        }

        const review = new Review({ book: bookId, user: userId, rating, comment });
        await review.save();
        await updateBookRating(bookId); // Cập nhật lại rating cho sách
        return review;
    },

    getReviewsByBookId: async ({ bookId, page = 1, limit = 5, isApproved = true }) => {
        const skip = (page - 1) * limit;
        const query = { book: bookId, isApproved };

        const reviews = await Review.find(query)
            .populate('user', 'fullName avatar') // Chỉ lấy tên và avatar người dùng
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const totalReviews = await Review.countDocuments(query);
        const totalPages = Math.ceil(totalReviews / limit);

        return { reviews, totalReviews, totalPages, currentPage: page };
    },

    getUserReviews: async ({ userId, page = 1, limit = 5 }) => {
    const skip = (page - 1) * limit;
    const query = { user: new mongoose.Types.ObjectId(userId) }; // Đảm bảo userId là ObjectId

    const reviews = await Review.find(query)
        .populate('book', 'name slug imageUrl averageRating numReviews') 
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

    const totalReviews = await Review.countDocuments(query);
    const totalPages = limit > 0 ? Math.ceil(totalReviews / limit) : 1;

    return { reviews, totalReviews, totalPages, currentPage: page };
},
updateReview: async (reviewId, userId, { rating, comment }) => {
    const review = await Review.findById(reviewId);
    if (!review) throw new Error('Không tìm thấy đánh giá.');
    if (review.user.toString() !== userId.toString()) {
        throw new Error('Không có quyền sửa đánh giá này.');
    }
    if (rating !== undefined) review.rating = rating; // Chỉ cập nhật nếu có
    if (comment !== undefined) review.comment = comment; // Chỉ cập nhật nếu có
    // review.isApproved = false; // Xem xét nếu bạn muốn duyệt lại sau khi sửa
    await review.save();
    await updateBookRating(review.book);
    return review;
},
deleteReview: async (reviewId, userId, userRole) => {
    const review = await Review.findById(reviewId);
    if (!review) throw new Error('Không tìm thấy đánh giá.');
    // Admin (role 3) hoặc chủ nhân của review mới được xóa
    // Giả sử RoleEnum.Staff = 2, RoleEnum.Admin = 3
    if (userRole < 2 && review.user.toString() !== userId.toString()) { 
        throw new Error('Không có quyền xóa đánh giá này.');
    }
    const bookId = review.book;
    // await review.remove(); // .remove() is deprecated
    await Review.findByIdAndDelete(reviewId);
    await updateBookRating(bookId);
    return { message: 'Xóa đánh giá thành công.' };
},
    // Các hàm cho Admin
    getAllReviewsAdmin: async ({ page = 1, limit = 10, isApproved, sortByDate = 'desc' }) => {
        const skip = (page - 1) * limit;
        let query = {};
        if (typeof isApproved === 'boolean') {
            query.isApproved = isApproved;
        }
        const sort = { createdAt: sortByDate === 'asc' ? 1 : -1 };

        const reviews = await Review.find(query)
            .populate('user', 'fullName email')
            .populate('book', 'name slug')
            .sort(sort)
            .skip(skip)
            .limit(limit);
        const totalReviews = await Review.countDocuments(query);
        const totalPages = Math.ceil(totalReviews / limit);
        return { reviews, totalReviews, totalPages, currentPage: page };
    },

    approveReview: async (reviewId, approvedStatus) => {
        const review = await Review.findByIdAndUpdate(reviewId, { isApproved: approvedStatus }, { new: true });
        if (review) {
            await updateBookRating(review.book);
        }
        return review;
    }
};

module.exports = reviewService;