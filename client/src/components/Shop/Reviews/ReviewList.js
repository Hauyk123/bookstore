// client/src/components/Shop/Reviews/ReviewList.js
import React, { useState, useEffect, useCallback } from 'react';
import reviewApi from '../../../api/reviewApi'; 
import ReviewItem from './ReviewItem';
import PaginationBookStore from '../../PaginationBookStore'; 
import { Spinner, Alert } from 'react-bootstrap';

const ReviewList = ({ bookId, refreshTrigger, isAdmin, onDeleteReviewByAdmin }) => { // Đã thêm isAdmin và onDeleteReviewByAdmin
    const [reviewsData, setReviewsData] = useState({ reviews: [], totalPages: 1, currentPage: 1, totalReviews: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);

    const fetchReviews = useCallback(async (currentPage) => {
        if (!bookId) return;
        setLoading(true);
        setError(null);
        try {
            const response = await reviewApi.getReviewsByBookId(bookId, { page: currentPage, limit: 5 });
             // Giả sử API trả về { data: { reviews: [], totalPages: X, currentPage: Y, totalReviews: Z } }
            if (response && response.data) {
                 setReviewsData({
                    reviews: response.data.reviews || [],
                    totalPages: response.data.totalPages || 1,
                    currentPage: response.data.currentPage || 1,
                    totalReviews: response.data.totalReviews || 0, 
                });
            } else {
                throw new Error("Dữ liệu đánh giá không hợp lệ");
            }
        } catch (err) {
            console.error("Failed to fetch reviews", err);
            setError("Không thể tải đánh giá. Vui lòng thử lại sau.");
        } finally {
            setLoading(false);
        }
    }, [bookId]);

    useEffect(() => {
        fetchReviews(page);
    }, [page, fetchReviews, refreshTrigger]);

    const handleChangePage = (newPage) => {
        setPage(newPage);
    };

    if (loading && reviewsData.reviews.length === 0) {
        return <div className="text-center p-3"><Spinner animation="border" /></div>;
    }
    
    if (error) {
        return <Alert variant="danger" className="mt-3">{error}</Alert>;
    }

    if (!loading && reviewsData.reviews.length === 0) {
        return <p className="mt-3 fst-italic">Chưa có đánh giá nào cho sản phẩm này.</p>;
    }

    return (
        <div className="mt-4">
            <h4 className="mb-3">Đánh giá sản phẩm ({reviewsData.totalReviews || 0})</h4>
            {reviewsData.reviews.map(review => (
                <ReviewItem 
                  key={review._id} 
                  review={review} 
                  isAdmin={isAdmin}
                  onDeleteReview={onDeleteReviewByAdmin} // Truyền hàm xử lý xóa
                />
            ))}
            {reviewsData.totalPages > 1 && (
                <div className="mt-3 d-flex justify-content-center">
                    <PaginationBookStore
                        currentPage={reviewsData.currentPage}
                        totalPage={reviewsData.totalPages}
                        onChangePage={handleChangePage}
                    />
                </div>
            )}
        </div>
    );
};

export default ReviewList;