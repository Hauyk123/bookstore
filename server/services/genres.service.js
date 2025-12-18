const Genre = require('../models/genres.model')
const Book = require('../models/books.model')

const genreService = {
    countAll: async (query) => { 
        return await Genre.countDocuments(query);
    },
    getAllPaginated: async({ query = {}, page, limit, sort = { createdAt: -1 } }) => {
        const skip = (page - 1) * limit;
        if (limit === 0) { 
            return await Genre.find(query).sort(sort);
        }
        return await Genre.find(query).skip(skip).limit(limit).sort(sort);
    },
    
    getAll: async({page, limit}) => { 
        if (limit && page) {
             const skip = (page - 1) * limit;
             return await Genre.find({}).skip(skip).limit(limit);
        }
        return await Genre.find({});
    },
    getById: async(id) => {
        return await Genre.findById(id)
    },
    getBySlug: async(slug) => {
        return await Genre.findOne({slug})
    },
    create: async({name}) => {
        const newGenre = new Genre({name})
        return await newGenre.save()
    },
    updateById: async(id, {name}) => {
        return await Genre.findByIdAndUpdate(id, { name: name }, {new: true})
    },
    deleteById: async(id) => {

        await Book.updateMany({genre: id}, {
            $pull: { genre: id }
        })
        return await Genre.findByIdAndDelete(id)
    }
}

module.exports = genreService
