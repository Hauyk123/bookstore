const bookService = require('../services/books.service')
//const redis = require('../config/redis')
const { cloudinary } = require('../config/cloudinary')

const bookController = {
    getAll: async(req, res) => {
        try {
            const page = req.query.page ? parseInt(req.query.page) : 1
            const limit = req.query.limit ? parseInt(req.query.limit) : 0
            const sort = req.query.sort ? req.query.sort : { createdAt: -1 }
            const { query } = req.query

            const queryObj = !!query ? query : {}

            const key = `Book::${JSON.stringify({queryObj, page, limit, sort})}`

            let count, data, totalPage

            /*try {
                const cache = await redis.get(key)

                if (cache) {
                    const json = JSON.parse(cache)
                    count = json.count
                    data = json.data
                } else {
                    const [countNum, bookList] = await bookService.getAll({query: queryObj, page, limit, sort})
                    count = countNum
                    data = bookList
                    redis.setex(key, 600, JSON.stringify({count, data}))
                }

            } catch (error) {
                const [countNum, bookList] = await bookService.getAll({query: queryObj, page, limit, sort})
                count = countNum
                data = bookList
                console.log('Redis error::::' + error.message)
            }

            totalPage = Math.ceil(count / limit)
            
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
        }*/
        const [countNum, bookList] = await bookService.getAll({query: queryObj, page, limit, sort});
            count = countNum;
            data = bookList;

            totalPage = Math.ceil(count / limit);
            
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
            });
        } catch (error) {
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            });
        }
    },
    getByBookId: async(req, res) => {
        try {
            const { bookId } = req.params
            const data = await bookService.getByBookId(bookId) 

            if (data) {
                res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                res.status(200).json({
                    message: 'Không tìm thấy sách!',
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
    getById: async(req, res) => {
        try {
            const { id } = req.params
           const data = await bookService.getById(id)

            if (data) {
                res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                res.status(404).json({
                    message: 'Không tìm thấy sách!',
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
    getBySlug: async(req, res) => {
        try {
            const { slug } = req.params

            let response

            const key = `Book::${slug}`

            try {
                const cache = await redis.get(key)

                if (cache) {
                    response = JSON.parse(cache).response
                } else {
                    response = await bookService.getBySlug(slug)
                    redis.setex(key, 600, JSON.stringify({response}))
                }

            } catch (error) {
                response = await bookService.getBySlug(slug)
                console.log('Redis error::::' + error.message)
            }

            if (response) {
                res.status(200).json({
                    message: 'success',
                    error: 0,
                    data: response
                })
            } else {
                res.status(404).json({
                    message: 'Không tìm thấy sách!',
                    error: 1,
                    data: response
                })
            }
        } catch (error) {
            res.status(500).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    },
    checkIsOrdered: async(req, res) => {
        try {
            const { bookId } = req.params
            const data = await bookService.checkIsOrdered(bookId)

            if (data.length > 0) {
                res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                res.status(200).json({
                    message: 'Không tìm thấy!',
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
    searchBook: async(req, res) => {
        try {
            const { key } = req.query
            const page = req.query.page ? parseInt(req.query.page) : 1
            const limit = req.query.limit ? parseInt(req.query.limit) : 0
            const data = await bookService.search({key, page, limit})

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
    create: async(req, res) => {
        try {
            const { bookId } = req.body
            const isExist = await bookService.getByBookId(bookId)
            if (isExist) return res.status(400).json({message: "bookId đã tồn tại!", error: 1}) 
            const data = await bookService.create(req.body)
            return res.status(201).json({
                message: 'success',
                error: 0,
                data
            })
        } catch (error) {
            res.status(400).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    },
    updateById: async(req, res) => {
        try {
            const { id } = req.params
            const { imageUrl, publicId } = req.body
            let data = null

            // Kiểm tra xem có ảnh mới được gửi lên không
            if (imageUrl && publicId) {
                const bookToUpdate = await bookService.getById(id)

                // THÊM KIỂM TRA bookToUpdate Ở ĐÂY
                if (!bookToUpdate) {
                    return res.status(404).json({
                        message: `Không tìm thấy sách với ID: ${id} để cập nhật ảnh!`,
                        error: 1,
                        data: null
                    })
                }

                const publicIdDelete = bookToUpdate.publicId // Lấy publicId của ảnh cũ
                if (publicIdDelete) { // Chỉ xóa nếu publicIdDelete tồn tại
                    await cloudinary.uploader.destroy(publicIdDelete)
                }
                data = await bookService.updateById(id, req.body) // Cập nhật sách với ảnh mới
            } else {
                // Nếu không có ảnh mới, chỉ cập nhật các thông tin khác (không bao gồm imageUrl, publicId)
                // Đảm bảo body không chứa imageUrl/publicId nếu chúng không thay đổi để tránh ghi đè null/undefined
                const updateBody = { ...req.body };
                delete updateBody.imageUrl; // Đảm bảo không gửi lại imageUrl cũ nếu không muốn thay đổi
                delete updateBody.publicId; // Đảm bảo không gửi lại publicId cũ nếu không muốn thay đổi
                data = await bookService.updateById(id, updateBody);
            }
         
            if (data) {
                // Xóa tất cả các khóa cache Redis liên quan đến sách
                const keys = await redis.keys('Book::*')
                if (keys && keys.length > 0) {
                    await redis.del(...keys) // Sử dụng spread operator
                } else {
                    console.log('No Redis keys found for Book::* to delete during update.');
                }
                
                return res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                // Trường hợp sách không được tìm thấy bởi updateById (nếu nó trả về null)
                return res.status(404).json({
                    message: `Không tìm thấy sách có id:${id} để cập nhật!`,
                    error: 1,
                    data: null // Gửi null data khi không tìm thấy sách
                })
            }
            
        } catch (error) {
            console.error('Lỗi khi cập nhật sách:', error); // Log toàn bộ lỗi để debug
            res.status(400).json({
                message: `Có lỗi xảy ra! ${error.message}`, // Sử dụng error.message để có thông báo chi tiết
                error: 1,
            })
        }
    },
    deleteById: async(req, res) => {
        try {
            const { id } = req.params
            const isOrdered = await bookService.checkIsOrdered(id)
            if (isOrdered.length > 0) return res.status(400).json({message: 'Sản phẩm đã được mua!',error: 1})
            const data = await bookService.deleteById(id)
            if (data) {
                await cloudinary.uploader.destroy(data?.publicId)

                return res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                return res.status(404).json({
                    message: `Không tìm thấy sách có id:${id}`,
                    error: 1,
                    data
                })
            }
            
        } catch (error) {
            res.status(400).json({
                message: `Có lỗi xảy ra! ${error.message}`,
                error: 1,
            })
        }
    }
}

module.exports = bookController
