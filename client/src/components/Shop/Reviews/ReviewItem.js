// client/src/components/Shop/Reviews/ReviewItem.js
import React from 'react';
import moment from 'moment';
import { Image, Button } from 'react-bootstrap'; // Đã thêm Button
import { FaTrashAlt } from 'react-icons/fa'; // Đã thêm FaTrashAlt
import RatingStars from './RatingStars'; 
import styles from './Reviews.module.css'; 

const ReviewItem = ({ review, isAdmin, onDeleteReview }) => { // Đã thêm isAdmin và onDeleteReview
    return (
        <div className={`mb-3 p-3 border rounded ${styles?.reviewItem}`}>
            <div className="d-flex align-items-start">
                <Image 
                    src={review.user?.avatar?.url || 'https://res.cloudinary.com/dqzyv66ek/image/upload/v1748052427/avt.png'} 
                    className={`me-3 ${styles.avatarCircle}`}
                />
                <div>
                    <strong>{review.user?.fullName || 'Ẩn danh'}</strong>
                    <RatingStars rating={review.rating} readonly={true} size={16} />
                    <p className="text-muted small mb-1">
                        {moment(review.createdAt).format('DD/MM/YYYY HH:mm')}
                    </p>
                </div>
                {isAdmin && ( // Nếu là admin thì hiển thị nút xóa
                    <Button 
                        variant="outline-danger" 
                        size="sm" 
                        className="ms-auto" // ms-auto để đẩy nút sang phải
                        onClick={() => onDeleteReview(review._id)}
                        title="Xóa đánh giá này"
                    >
                        <FaTrashAlt />
                    </Button>
                )}
            </div>
            {review.comment && <p className="mt-2 mb-0">{review.comment}</p>}
        </div>
    );
};

export default ReviewItem;