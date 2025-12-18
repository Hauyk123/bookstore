const crypto = require('crypto') 
const axios = require('axios')

const orderService = require('../services/orders.service')
const voucherService = require('../services/vouchers.service')

const { paymentStatusEnum, methodEnum, orderStatusEnum,RoleEnum } = require('../utils/enum')
const { orderSuccess } = require('../utils/sendMail')

const orderController = {
    getAll: async(req, res) => {
        try {
            const page = req.query.page ? parseInt(req.query.page) : 1
            const limit = req.query.limit ? parseInt(req.query.limit) : 2
            const sort = req.query.sort ? req.query.sort : { createdAt: -1 }
            const userId = req.query.userId

            let query = {}
            if (userId) query.user = { $in : userId}

            const [count, data] = await orderService.getAll({query, page, limit, sort})
            const totalPage = Math.ceil(count / limit)

            res.status(200).json({
                message: 'success',
                error: 0,
                data,
                count,
                pagination: {
                    page,
                    limit,
                    totalPage,
                }
            })
        } catch (error) {
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    },
    getById: async(req, res) => {
        try {
            const { id } = req.params
            const data = await orderService.getById(id)
            if (data) {
                res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                res.status(404).json({
                    message: 'Không tìm thấy đơn hàng!',
                    error: 1,
                    data
                })
            }
        } catch (error) {
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    },
    getPayUrlMoMo: async (req, res) => {
        try {
            const { amount, paymentId } = req.body

            const host = req.get('origin')
            const link = `${host}/thanhtoan/momo/callback`

            const partnerCode = "MOMO";
            const accessKey = "F8BBA842ECF85";
            const secretkey = "K951B6PE1waDMi640xX08PD3vg6EkVlz";
            const requestId = paymentId;
            const orderId = requestId;
            const orderInfo = "Thanh toán mua hàng tại BookStore";
            const redirectUrl = link;
            const ipnUrl = "https://callback.url/notify";
            const requestType = "captureWallet"
            const extraData = "";

            const rawSignature = "accessKey="+accessKey+"&amount=" + amount+"&extraData=" + extraData+"&ipnUrl=" + ipnUrl+"&orderId=" + orderId+"&orderInfo=" + orderInfo+"&partnerCode=" + partnerCode +"&redirectUrl=" + redirectUrl+"&requestId=" + requestId+"&requestType=" + requestType
           
            const signature = crypto.createHmac('sha256', secretkey).update(rawSignature).digest('hex');
            const requestBody = JSON.stringify({
                partnerCode : partnerCode,
                accessKey : accessKey,
                requestId : requestId,
                amount : amount,
                orderId : orderId,
                orderInfo : orderInfo,
                redirectUrl : redirectUrl,
                ipnUrl : ipnUrl,
                extraData : extraData,
                requestType : requestType,
                signature : signature,
                lang: 'en'
            });
          
            axios.post('https://test-payment.momo.vn/v2/gateway/api/create', requestBody, {
                headers: {
                    'accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            })
            .then(({data}) =>  res.status(200).json({ message: "Ok", payUrl: data.payUrl }))
            .catch (err => res.status(500).json({ message: err.message }))
            
        } catch (error) {
            console.log(error)
            res.status(500).json({
                error: 1,
                message: error.message
            })
        }
    },
    verifyMoMo: async (req, res) => {
        try {
            const { paymentId } = req.body

            const partnerCode = "MOMO";
            const accessKey = "F8BBA842ECF85";
            const secretkey = "K951B6PE1waDMi640xX08PD3vg6EkVlz";

            const rawSignature = "accessKey=" + accessKey + "&orderId=" + paymentId + "&partnerCode=" + partnerCode + "&requestId=" + paymentId
            const signature = crypto.createHmac('sha256', secretkey).update(rawSignature).digest('hex');
           
            const requestBody = JSON.stringify({
                partnerCode : "MOMO",
                requestId : paymentId,
                orderId : paymentId,
                signature : signature,
                lang: 'en'
            });

            axios.post('https://test-payment.momo.vn/v2/gateway/api/query', requestBody, {
                headers: {
                    'accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            })
            .then(async ({data}) =>  {
                const { resultCode } = data
                if (resultCode === 0) {
                        await orderService.updatePaymentStatusByPaymentId(paymentId, { paymentStatus: paymentStatusEnum?.Paid, method: methodEnum?.momo })
                        return  res.status(200).json({ message: "Ok" })
                }
                await orderService.updatePaymentStatusByPaymentId(paymentId, { paymentStatus: paymentStatusEnum?.Failed, method: methodEnum?.momo })
                res.status(200).json({ message: "Thanh toán lỗi!" })
            })
            .catch (async (err) => {
                // await orderService.updatePaymentStatusByPaymentId(paymentId, { paymentStatus: paymentStatusEnum?.Failed, method: methodEnum?.momo?.code })
                // res.status(500).json({ error: err.message })
            })
            
        } catch (error) {
            console.log(error)
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    },
    create: async(req, res) => {
        try {
            const { userId, products, delivery, voucherId, cost, method, paymentId } = req.body;
            // Lấy userId từ req.user nếu đã xác thực token, hoặc từ req.body nếu chưa
          
            const currentUserId = req.user ? req.user.userId : userId; 

            if (!currentUserId) {
                return res.status(401).json({ error: 1, message: "Vui lòng đăng nhập để đặt hàng." });
            }

            if (products.length <= 0) return res.status(400).json({error: 1, message: "Giỏ hàng rỗng. Không thể thực hiện!!"});

            if (voucherId) {
                const voucher = await voucherService.getById(voucherId);
                if (!voucher) {
                    return res.status(400).json({ message: 'Voucher không hợp lệ.', error: 1 });
                }

                const { minimum, start, end, usedBy, usageLimitPerUser } = voucher;
                const now = new Date();

                if (cost?.subTotal < minimum) {
                    return res.status(400).json({
                        message: `Đơn hàng không đủ giá trị tối thiểu ${minimum}đ để áp dụng voucher.`,
                        error: 1,
                    });
                }
                if (!(now >= new Date(start) && now <= new Date(end))) {
                    return res.status(400).json({
                        message: `Voucher không còn hiệu lực hoặc chưa đến thời gian áp dụng.`,
                        error: 1,
                    });
                }

                // Kiểm tra số lần sử dụng của người dùng này
                const userUses = usedBy.filter(id => id.toString() === currentUserId.toString()).length;
                if (userUses >= usageLimitPerUser) {
                    return res.status(400).json({
                        message: 'Bạn đã sử dụng voucher này số lần tối đa.',
                        error: 1,
                    });
                }
            }

            const data = await orderService.create({
                user: currentUserId, // Sử dụng currentUserId
                products, 
                delivery, 
                voucher: voucherId, // Truyền voucherId để model tự populate
                cost, 
                method, 
                paymentId
            });


            if (data && voucherId) {
                // Ghi nhận việc sử dụng voucher sau khi đơn hàng được tạo thành công
                await voucherService.recordVoucherUsage(voucherId, currentUserId);
            }

            if (data) {
                await orderSuccess({ clientURL: req.get('origin'), delivery, products, method, cost });
            }

            return res.status(201).json({
                message: 'success',
                error: 0,
                data
            });
        } catch (error) {
           
            console.log(error);
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            });
        }
    },
    updatePaymentId: async(req, res) => {
        try {
            const { id } = req.params
            const { paymentId } = req.body
            const data = await orderService.updatePaymentId(id, { paymentId })
            res.status(200).json({
                message: 'success',
                error: 0,
                data
            })
        } catch (error) {
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    },
    updateOrderStatus: async(req, res) => {
        try {
            const { id } = req.params
            const { orderStatusCode } = req.body
            const { user: { userId } } = req
            const order = await orderService.getById(id)

            const { method, paymentStatus, orderStatus: { code: oldCode } } = order

            if (method?.code !== methodEnum?.cash?.code && paymentStatus?.code !== paymentStatusEnum?.Paid?.code) {
                return res.status(400).json({error: 1, message: "Khách hàng chưa thanh toán! Không thể thực hiện!"})
            }

            const orderStatus = (Object.entries(orderStatusEnum).find(([a, b]) => +b.code === +orderStatusCode))?.[1]

            if (!orderStatus) return res.status(400).json({error: 1, message: "Trạng thái không hợp lệ!"})
                
            const { code } = orderStatus

            if (code <= oldCode) {
                return res.status(400).json({error: 1, message: "Trạng thái không hợp lệ!"})
            }

            let newPaymentStatus = { ...paymentStatus }

            if (method?.code === methodEnum?.cash?.code && code === orderStatusEnum?.delivered?.code) {
                newPaymentStatus = paymentStatusEnum?.Paid
            }

            const data = await orderService.updateStatus(id, {
                orderStatus, paymentStatus: newPaymentStatus
            })
            if (data) {
                await orderService.addTracking(id, { status: orderStatus?.text, time: new Date(), userId })
            }
            res.status(200).json({
                message: 'success',
                error: 0,
                data: data
            })
        } catch (error) {
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    },
    cancelOrder: async(req, res) => {
        try {
            const { id } = req.params;
            const { userId, role } = req.user;

            const order = await orderService.getById(id);

            if (!order) {
                return res.status(404).json({ message: 'Không tìm thấy đơn hàng!', error: 1 });
            }

            // Kiểm tra cơ bản nhất, nếu orderStatus không tồn tại hoặc không có code
            if (!order.orderStatus || typeof order.orderStatus.code === 'undefined') {
                console.error("Lỗi nghiêm trọng: Đơn hàng ID:", id, "không có orderStatus.code hợp lệ.");
                return res.status(500).json({ message: 'Lỗi dữ liệu đơn hàng: Trạng thái không xác định.', error: 1 });
            }

            let orderOwnerIdString;
            if (order.user && order.user._id) {
                orderOwnerIdString = order.user._id.toString();
            } else if (order.user) {
                orderOwnerIdString = order.user.toString();
            } else {
                console.error("Lỗi: Không tìm thấy thông tin người dùng của đơn hàng ID:", id);
                return res.status(500).json({ message: 'Lỗi dữ liệu đơn hàng: Thiếu thông tin người đặt.', error: 1 });
            }

            // --- BẮT ĐẦU LOGIC HỦY ĐƠN THEO YÊU CẦU ---

            // 1. Nếu đơn hàng đã bị hủy rồi, không làm gì cả
            if (order.orderStatus.code === orderStatusEnum.cancelled?.code) { // Thêm ? an toàn
                return res.status(400).json({ message: 'Đơn hàng này đã được hủy trước đó.', error: 1 });
            }

            // 2. Xử lý cho Admin
            if (role === RoleEnum.Admin) {
                // Admin có thể hủy nếu đơn hàng CHƯA "Hoàn thành"
                if (order.orderStatus.code === orderStatusEnum.completed?.code) { // Thêm ? an toàn
                    return res.status(400).json({ message: 'Admin không thể hủy đơn hàng đã hoàn thành.', error: 1 });
                }
                // Admin bỏ qua các kiểm tra trạng thái khác
                console.log(`Admin (userId: ${userId}) thực hiện hủy đơn hàng ${id}`);
            } else {
                // 3. LOGIC GỐC CỦA BẠN CHO CUSTOMER VÀ STAFF
                // Kiểm tra quyền sở hữu
                if (orderOwnerIdString !== userId && role < RoleEnum.Staff) {
                    return res.status(403).json({ message: 'Bạn không có quyền hủy đơn hàng này!', error: 1 });
                }

                // Kiểm tra trạng thái cho phép hủy (theo logic cũ của bạn)
                // Đảm bảo các enum này có tồn tại và có .code
                if (!orderStatusEnum.awaitingCheckPayment || !orderStatusEnum.paymentAccepted ||
                    typeof orderStatusEnum.awaitingCheckPayment.code === 'undefined' ||
                    typeof orderStatusEnum.paymentAccepted.code === 'undefined' ) {
                        console.error("Lỗi cấu hình: enum awaitingCheckPayment hoặc paymentAccepted không đúng.");
                        return res.status(500).json({ message: 'Lỗi cấu hình hệ thống.', error: 1 });
                }
                const allowedToCancelStatusCodes = [
                    orderStatusEnum.awaitingCheckPayment.code,
                    orderStatusEnum.paymentAccepted.code
                ];
                if (!allowedToCancelStatusCodes.includes(order.orderStatus.code)) {
                    return res.status(400).json({ message: 'Không thể hủy đơn hàng ở trạng thái hiện tại.', error: 1 });
                }

                // Kiểm tra thanh toán online (theo logic cũ của bạn)
                // Đảm bảo các enum này có tồn tại và có .code
                if (!methodEnum.cash || typeof methodEnum.cash.code === 'undefined' ||
                    !paymentStatusEnum.Paid || typeof paymentStatusEnum.Paid.code === 'undefined' ||
                    !order.method || typeof order.method.code === 'undefined' || // Kiểm tra cả order.method
                    !order.paymentStatus || typeof order.paymentStatus.code === 'undefined' // Kiểm tra cả order.paymentStatus
                ) {
                    console.error("Lỗi cấu hình: enum cash, Paid hoặc dữ liệu method/paymentStatus của đơn hàng không đúng.");
                    return res.status(500).json({ message: 'Lỗi cấu hình hoặc dữ liệu đơn hàng.', error: 1 });
                }
                if (order.method.code !== methodEnum.cash.code && order.paymentStatus.code === paymentStatusEnum.Paid.code) {
                    return res.status(400).json({ message: 'Không thể hủy đơn hàng đã thanh toán online. Vui lòng liên hệ hỗ trợ.', error: 1 });
                }
            }
            
            // --- KẾT THÚC LOGIC HỦY ĐƠN ---
            
            const updatedOrder = await orderService.updateStatus(id, {
                orderStatus: orderStatusEnum.cancelled, 
            });

            if (updatedOrder) {
                await orderService.addTracking(id, {
                    status: orderStatusEnum.cancelled?.text || "Đã hủy", // An toàn hơn
                    time: new Date(),
                    userId 
                });

                // Cân nhắc nghiệp vụ hoàn tiền/hoàn kho
                if (order.paymentStatus?.code === paymentStatusEnum.Paid?.code) {
                    console.log(`Đơn hàng ${id} đã thanh toán và vừa được hủy. Cần xử lý hoàn tiền.`);
                }

            } else {
                return res.status(500).json({ message: 'Không thể cập nhật trạng thái đơn hàng.', error: 1 });
            }

            res.status(200).json({
                message: 'Hủy đơn hàng thành công!',
                error: 0,
                data: updatedOrder
            });

        } catch (error) {
            console.error("[SERVER ERROR] in cancelOrder:", error);
            res.status(500).json({
                message: `Có lỗi xảy ra phía server! ${error.message}`,
                error: 1,
            });
        }
    },
}

module.exports = orderController
