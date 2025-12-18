
const Voucher = require('../models/vouchers.model')

const voucherService = {
    getAll: async({query, page, limit, sort}) => {
        const skip = (page - 1) * limit
        return Promise.all([Voucher.countDocuments(query), Voucher.find(query).skip(skip).limit(limit).sort(sort)])

    },
    getById: async(id) => {
        return await Voucher.findById(id);
    },
    getByCode: async(code) => {
        return await Voucher.findOne({code: code});
    },
    create: async({name, code, by, value, start, end, minimum, usageLimitPerUser}) => { // Thêm usageLimitPerUser nếu cần
        const newVoucher = new Voucher({
            name, 
            code, 
            by, 
            value, 
            start, 
            end, 
            minimum,
            usedBy: [], // Khởi tạo mảng rỗng
            usageLimitPerUser: usageLimitPerUser || 1 // Mặc định là 1 nếu không cung cấp
        });
        return await newVoucher.save();
    },
    updateById: async(id, data) => { // Sửa để nhận data linh hoạt hơn
        // Chỉ cho phép cập nhật một số trường nhất định, ví dụ: name, start, end, value, minimum
        // không cho cập nhật usedBy trực tiếp qua API này.
        const allowedUpdates = { name: data.name, start: data.start, end: data.end, value: data.value, minimum: data.minimum };
        if (data.usageLimitPerUser !== undefined) {
            allowedUpdates.usageLimitPerUser = data.usageLimitPerUser;
        }
        return await Voucher.findByIdAndUpdate(id, allowedUpdates, {new: true});
    },
    recordVoucherUsage: async (voucherId, userId) => {
        // Hàm này sẽ được gọi sau khi đơn hàng được tạo thành công
        return await Voucher.findByIdAndUpdate(voucherId, {
            $addToSet: { usedBy: userId } // $addToSet để đảm bảo userId không bị trùng lặp
            // Nếu bạn có trường currentUses, thì $inc: { currentUses: 1 }
        });
    },
    deleteById: async(id) => {
        return await Voucher.findByIdAndDelete(id);
    }
}

module.exports = voucherService