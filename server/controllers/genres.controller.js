const genreService = require('../services/genres.service')

const genreController = {
    getAll: async(req, res) => {
        try {
         const page = req.query.page ? parseInt(req.query.page) : 1;
            const limit = req.query.limit ? parseInt(req.query.limit) : 10; // Hoặc 0 để lấy tất cả nếu muốn
            const sortByDate = req.query.sortByDate;

            let sort = { createdAt: -1 }; // Mặc định sort
            if (sortByDate) sort.createdAt = sortByDate === "asc" ? 1 : -1;
            
            let query = {}; // Thêm điều kiện query nếu cần

            // Gọi đúng hàm countAll và getAllPaginated từ service
            const [count, data] = await Promise.all([
                genreService.countAll(query), 
                genreService.getAllPaginated({ query, page, limit, sort }) // SỬA Ở ĐÂY
            ]);
            
            const totalPage = limit > 0 ? Math.ceil(count / limit) : 1;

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
            })
        }
    },
    getById: async(req, res) => {
        try {
            const { id } = req.params
            const data = await genreService.getById(id)
            if (data) {
                res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                res.status(404).json({
                    message: 'Không tìm thấy thể loại!',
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
            const data = await genreService.getBySlug(slug)

            if (data) {
                res.status(200).json({
                    message: 'success',
                    error: 0,
                    data,
                })
            } else {
                res.status(404).json({
                    message: 'Không tìm thấy thể loại!',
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
    create: async(req, res) => {
        try {
            const data = await genreService.create(req.body)
            res.status(201).json({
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
            const data = await genreService.updateById(id, req.body)
            if (data) {
                return res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                return res.status(404).json({
                    message: `Không tìm thấy thể loại có id:${id}`,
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
    },
    deleteById: async(req, res) => {
        try {
            const { id } = req.params
            const data = await genreService.deleteById(id)
            if (data) {
                return res.status(200).json({
                    message: 'success',
                    error: 0,
                    data
                })
            } else {
                return res.status(404).json({
                    message: `Không tìm thấy thể loại có id:${id}`,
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

module.exports = genreController
