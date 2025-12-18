// server/models/reviews.model.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
    book: { // Sản phẩm được đánh giá
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
        required: true,
        index: true
    },
    user: { // Người dùng đánh giá
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    rating: { // Số sao đánh giá
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comment: { // Nội dung bình luận
        type: String,
        trim: true
    },
    isApproved: { // Quản trị viên có thể cần duyệt bình luận
        type: Boolean,
        default: true // Hoặc true nếu không cần duyệt
    }
}, {
    timestamps: true
});

// Để tối ưu query, có thể tạo index
reviewSchema.index({ book: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);