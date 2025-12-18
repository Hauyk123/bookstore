// client/src/components/Shop/Reviews/RatingStars.js
import React from 'react';
import { FaStar, FaRegStar } from 'react-icons/fa'; // Hoặc icon sao khác bạn thích

const RatingStars = ({ rating, onRatingChange, size = 24, readonly = false }) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
        stars.push(
            <span
                key={i}
                style={{ cursor: readonly ? 'default' : 'pointer', color: 'orange', marginRight: '2px' }}
                onClick={() => !readonly && onRatingChange && onRatingChange(i)}
                onMouseEnter={() => !readonly && onRatingChange && onRatingChange(i, true)} // For hover effect if desired
                onMouseLeave={() => !readonly && onRatingChange && onRatingChange(0, true)} // Reset hover
            >
                {i <= rating ? <FaStar size={size} /> : <FaRegStar size={size} />}
            </span>
        );
    }
    return <div>{stars}</div>;
};

export default RatingStars;