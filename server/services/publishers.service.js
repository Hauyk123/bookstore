const Publisher = require('../models/publishers.model')
const Book = require('../models/books.model')

const publisherService = {
    countAll: async (query) => {
        return await Publisher.countDocuments(query);
    },
    getAllPaginated: async({ query = {}, page, limit, sort = { createdAt: -1 } }) => {
        const skip = (page - 1) * limit;
        if (limit === 0) {
            return await Publisher.find(query).sort(sort);
        }
        return await Publisher.find(query).skip(skip).limit(limit).sort(sort);
    },
    getById: async(id) => {
        return await Publisher.findById(id)
    },
    create: async({name}) => {
        const newPublisher = new Publisher({name})
        return await newPublisher.save()
    },
    updateById: async(id, {name}) => {
        return await Publisher.findByIdAndUpdate(id, { name: name }, {new: true})
    },
    deleteById: async(id) => {
            // Khi xóa 1 NXB=> Cần update lại các sách có NXB cần xóa = null
        await Book.updateMany({publisher: id }, { publisher: null})
        return await Publisher.findByIdAndDelete(id)
    }
}

module.exports = publisherService
