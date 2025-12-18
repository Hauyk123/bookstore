
const mongoose = require('mongoose')

const Schema = mongoose.Schema

const voucherSchema = new Schema({
    minimum: {
        type: Number,
        default: 0
    },
    code: { type: String, required: true, unique: true },
    name: { type: String },
    by: { type: String }, // 'percent' hoặc 'amount'
    value: { type: Number },
    start: { type: Date },
    end: { type: Date },
    usedBy: [{ // Thêm trường này
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    usageLimitPerUser: { // Giới hạn sử dụng mỗi người dùng (mặc định là 1)
        type: Number,
        default: 1
    },
    // Bạn có thể thêm maxUses (tổng lượt sử dụng) nếu muốn
    // maxUses: { type: Number, default: Infinity }, 
    // currentUses: { type: Number, default: 0 } 
}, {
    timestamps: true
})

module.exports = mongoose.model('Voucher', voucherSchema)