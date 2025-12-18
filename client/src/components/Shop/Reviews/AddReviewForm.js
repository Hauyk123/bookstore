// client/src/components/Shop/Reviews/AddReviewForm.js
import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Button, Form, FloatingLabel, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import reviewApi from '../../../api/reviewApi'; // Điều chỉnh đường dẫn cho đúng
import RatingStars from './RatingStars'; // Import component RatingStars

const AddReviewForm = ({ bookId, onReviewAdded }) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const currentUser = useSelector(state => state.auth);

    const handleRatingChange = (newRating, isHover = false) => {
        if (isHover) {
            setHoverRating(newRating);
        } else {
            setRating(newRating);
            setHoverRating(newRating); 
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!currentUser.userId) {
            toast.error('Bạn cần đăng nhập để đánh giá.');
            return;
        }
        if (rating === 0) {
            toast.error('Vui lòng chọn số sao đánh giá.');
            return;
        }
        setLoading(true);
        try {
            await reviewApi.createReview(bookId, { rating, comment });
            toast.success('Cảm ơn bạn đã đánh giá sản phẩm!');
            setRating(0);
            setHoverRating(0);
            setComment('');
            if (onReviewAdded) onReviewAdded(); 
        } catch (error) {
            toast.error(error.response?.data?.message || 'Không thể gửi đánh giá. Bạn có thể đã đánh giá sản phẩm này.');
            console.error("Submit review error", error.response?.data || error);
        } finally {
            setLoading(false);
        }
    };

    if (!currentUser.userId) {
        return <p className="text-info mt-3">Vui lòng <a href="/dang-nhap">đăng nhập</a> để gửi đánh giá của bạn.</p>;
    }

    return (
        <Form onSubmit={handleSubmit} className="mt-4 p-3 border rounded bg-light">
            <h5>Viết đánh giá của bạn</h5>
            <Form.Group className="mb-3">
                <Form.Label>Đánh giá của bạn:</Form.Label>
                <RatingStars rating={hoverRating || rating} onRatingChange={handleRatingChange} />
            </Form.Group>
            <FloatingLabel controlId="floatingTextareaComment" label="Bình luận của bạn (tùy chọn)" className="mb-3">
                <Form.Control
                    as="textarea"
                    placeholder="Để lại bình luận ở đây"
                    style={{ height: '100px' }}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                />
            </FloatingLabel>
            <Button variant="primary" type="submit" disabled={loading}>
                {loading ? <><Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" /> Đang gửi...</> : 'Gửi đánh giá'}
            </Button>
        </Form>
    );
};

export default AddReviewForm;