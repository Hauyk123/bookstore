// client/src/pages/Account/MyReviews.js
import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Table, Button, Spinner, Alert, Modal, Form, FloatingLabel } from 'react-bootstrap';
import { FaTrashAlt, FaEdit } from 'react-icons/fa';
import moment from 'moment';
import reviewApi from '../../api/reviewApi';
import PaginationBookStore from '../../components/PaginationBookStore';
import RatingStars from '../../components/Shop/Reviews/RatingStars'; // Đảm bảo đường dẫn này đúng
import { toast } from 'react-toastify';

const MyReviewsPage = () => {
    const [reviewsData, setReviewsData] = useState({ reviews: [], totalPages: 1, currentPage: 1, totalReviews: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const currentUser = useSelector(state => state.auth);

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [reviewToDelete, setReviewToDelete] = useState(null);

    const [showEditModal, setShowEditModal] = useState(false);
    const [reviewToEdit, setReviewToEdit] = useState(null);
    const [editRating, setEditRating] = useState(0);
    const [editHoverRating, setEditHoverRating] = useState(0);
    const [editComment, setEditComment] = useState('');
    const [loadingEdit, setLoadingEdit] = useState(false);

    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const fetchMyReviews = useCallback(async (currentPage) => {
        if (!currentUser.userId) {
            setError("Vui lòng đăng nhập để xem đánh giá của bạn.");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const response = await reviewApi.getMyReviews({ page: currentPage, limit: 5 });
            if (response && response.data) {
                setReviewsData({
                    reviews: response.data.reviews || [],
                    totalPages: response.data.totalPages || 1,
                    currentPage: response.data.currentPage || 1,
                    totalReviews: response.data.totalReviews || 0
                });
            } else {
                throw new Error("Dữ liệu đánh giá không hợp lệ từ server");
            }
        } catch (err) {
            console.error("Failed to fetch my reviews:", err.response?.data || err.message);
            setError(err.response?.data?.message || "Không thể tải đánh giá của bạn. Vui lòng thử lại sau.");
            setReviewsData({ reviews: [], totalPages: 1, currentPage: 1, totalReviews: 0 });
        } finally {
            setLoading(false);
        }
    }, [currentUser.userId]);

    useEffect(() => {
        fetchMyReviews(page);
    }, [page, fetchMyReviews, refreshTrigger]);

    const handleChangePage = (newPage) => {
        setPage(newPage);
    };

    const handleDeleteClick = (review) => {
        setReviewToDelete(review);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!reviewToDelete) return;
        try {
            await reviewApi.deleteReview(reviewToDelete._id);
            toast.success('Xóa đánh giá thành công!');
            setShowDeleteModal(false);
            setReviewToDelete(null);
            setRefreshTrigger(prev => prev + 1); 
        } catch (err) {
            toast.error(err.response?.data?.message || 'Không thể xóa đánh giá.');
            setShowDeleteModal(false);
        }
    };

    const handleEditClick = (review) => {
        setReviewToEdit(review);
        setEditRating(review.rating);
        setEditHoverRating(review.rating);
        setEditComment(review.comment || '');
        setShowEditModal(true);
    };

    const handleEditRatingChange = (newRating, isHover = false) => {
        if (isHover) {
            setEditHoverRating(newRating);
        } else {
            setEditRating(newRating);
            setEditHoverRating(newRating); 
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!reviewToEdit) return;
        if (editRating === 0) {
            toast.error('Vui lòng chọn số sao đánh giá.');
            return;
        }
        setLoadingEdit(true);
        try {
            await reviewApi.updateReview(reviewToEdit._id, { rating: editRating, comment: editComment });
            toast.success('Cập nhật đánh giá thành công!');
            setShowEditModal(false);
            setReviewToEdit(null);
            setRefreshTrigger(prev => prev + 1);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Không thể cập nhật đánh giá.');
            console.error("Update review error", err.response?.data || err);
        } finally {
            setLoadingEdit(false);
        }
    };

    if (!currentUser.userId && !loading) {
         return <Alert variant="warning">Vui lòng <Alert.Link as={Link} to="/dang-nhap">đăng nhập</Alert.Link> để xem đánh giá của bạn.</Alert>;
    }

    if (loading && reviewsData.reviews.length === 0) {
        return <div className="text-center p-5"><Spinner animation="border" /></div>;
    }

    if (error && reviewsData.reviews.length === 0) { // Chỉ hiển thị lỗi nếu không có review nào để hiển thị
        return <Alert variant="danger" className="mt-3">{error}</Alert>;
    }

    return (
        <div>
            <h4>Đánh giá của tôi ({reviewsData.totalReviews || 0})</h4>
            {error && <Alert variant="warning" className="mt-3">{error}</Alert>} {/* Vẫn hiển thị lỗi nếu có nhưng vẫn có review cũ */}

            {reviewsData.reviews.length === 0 && !loading && !error && (
                <p className="mt-3">Bạn chưa có đánh giá nào.</p>
            )}

            {reviewsData.reviews.length > 0 && (
                <Table striped bordered hover responsive className="mt-3">
                    <thead>
                        <tr>
                            <th>Sản phẩm</th>
                            <th>Đánh giá</th>
                            <th>Bình luận</th>
                            <th>Ngày</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {reviewsData.reviews.map((review) => (
                            <tr key={review._id}>
                                <td style={{minWidth: '200px'}}>
                                    {review.book ? (
                                        <Link to={`/chi-tiet-san-pham/${review.book.slug}`}>
                                            {review.book.name}
                                        </Link>
                                    ) : 'Sách không tồn tại'}
                                </td>
                                <td><RatingStars rating={review.rating} readonly={true} size={18}/></td>
                                <td style={{minWidth: '250px'}}>{review.comment || '-'}</td>
                                <td>{moment(review.createdAt).format('DD/MM/YYYY')}</td>
                                <td style={{minWidth: '120px'}}>
                                    <Button variant="outline-primary" size="sm" className="me-2" onClick={() => handleEditClick(review)}>
                                        <FaEdit /> Sửa
                                    </Button>
                                    <Button variant="outline-danger" size="sm" onClick={() => handleDeleteClick(review)}>
                                        <FaTrashAlt /> Xóa
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            )}

            {reviewsData.totalPages > 1 && (
                <div className="mt-3 d-flex justify-content-center">
                    <PaginationBookStore
                        currentPage={reviewsData.currentPage}
                        totalPage={reviewsData.totalPages}
                        onChangePage={handleChangePage}
                    />
                </div>
            )}

            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Xác nhận xóa</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Bạn có chắc muốn xóa đánh giá cho sản phẩm "<strong>{reviewToDelete?.book?.name || 'này'}</strong>"?
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                        Hủy
                    </Button>
                    <Button variant="danger" onClick={confirmDelete}>
                        Xóa
                    </Button>
                </Modal.Footer>
            </Modal>

            {reviewToEdit && (
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)}>
                    <Modal.Header closeButton>
                        <Modal.Title>Sửa đánh giá cho: {reviewToEdit.book?.name}</Modal.Title>
                    </Modal.Header>
                    <Form onSubmit={handleEditSubmit}>
                        <Modal.Body>
                            <Form.Group className="mb-3">
                                <Form.Label>Đánh giá của bạn:</Form.Label>
                                <RatingStars 
                                    rating={editHoverRating || editRating} 
                                    onRatingChange={handleEditRatingChange} 
                                    size={28}
                                />
                            </Form.Group>
                            <FloatingLabel controlId="floatingTextareaEditComment" label="Bình luận của bạn (tùy chọn)" className="mb-3">
                                <Form.Control
                                    as="textarea"
                                    placeholder="Chỉnh sửa bình luận của bạn"
                                    style={{ height: '100px' }}
                                    value={editComment}
                                    onChange={(e) => setEditComment(e.target.value)}
                                />
                            </FloatingLabel>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={loadingEdit}>
                                Hủy
                            </Button>
                            <Button variant="primary" type="submit" disabled={loadingEdit}>
                                {loadingEdit ? <><Spinner as="span" animation="border" size="sm" /> Đang lưu...</> : 'Lưu thay đổi'}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>
            )}
        </div>
    );
};

export default MyReviewsPage;