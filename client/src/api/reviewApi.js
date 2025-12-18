// client/src/api/reviewApi.js
import axiosClient from "./axiosClient";

const reviewApi = {
    getReviewsByBookId: (bookId, { page, limit }) => {
        const url = `reviews/book/${bookId}`;
        return axiosClient.get(url, { params: { page, limit } });
    },
    createReview: (bookId, data) => { // data: { rating, comment }
        const url = `reviews/book/${bookId}`;
        return axiosClient.post(url, data);
    },
    getMyReviews: ({ page, limit }) => {
        const url = `reviews/my-reviews`;
        return axiosClient.get(url, { params: { page, limit } });
    },
    updateReview: (reviewId, data) => {
        const url = `reviews/${reviewId}`;
        return axiosClient.put(url, data);
    },
    deleteReview: (reviewId) => {
        const url = `reviews/${reviewId}`;
        return axiosClient.delete(url);
    },
    // Admin
    getAllReviewsAdmin: ({ page, limit, isApproved, sortByDate }) => {
        const url = 'reviews/admin/all';
        return axiosClient.get(url, { params: { page, limit, isApproved, sortByDate } });
    },
    approveReview: (reviewId, approvedStatus) => {
        const url = `reviews/admin/approve/${reviewId}`;
        return axiosClient.patch(url, { approvedStatus });
    },
};
export default reviewApi;