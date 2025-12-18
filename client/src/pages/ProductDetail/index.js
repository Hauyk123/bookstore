// client/src/pages/ProductDetail/index.js
import React, {useEffect, useState} from 'react'
import { Col, Container, Row } from 'react-bootstrap' // Đã thêm Button
import { AiOutlineMinus, AiOutlinePlus, AiOutlineShoppingCart } from 'react-icons/ai'
//import { FaTrashAlt } from 'react-icons/fa' // Đã thêm FaTrashAlt
import { toast } from 'react-toastify';

import DetailedBookInfo from '../../components/Shop/DetailedBookInfo'
import Loading from "../../components/Loading"

import { useNavigate, useParams } from 'react-router-dom';
import bookApi from "../../api/bookApi";
import userApi from "../../api/userApi";
import reviewApi from '../../api/reviewApi'; // Đã thêm reviewApi
import { addToCart } from "../../redux/actions/cart"
import { useDispatch, useSelector } from "react-redux"
import format from "../../helper/format";
import styles from './ProductDetail.module.css'

import AddReviewForm from '../../components/Shop/Reviews/AddReviewForm';
import ReviewList from '../../components/Shop/Reviews/ReviewList';
// import RatingStars from '../../components/Shop/Reviews/RatingStars'; // Đã được import trong ReviewList & AddReviewForm

export default function ProductDetail() {

  const dispatch = useDispatch()
  const navigate = useNavigate()
  const params = useParams()
  const { slug } = params

  const cartData = useSelector((state) => state.cart);
  const currentUser = useSelector((state) => state.auth); // Chứa thông tin role

  const [bookData, setBookData] = useState({})
  const [loading, setLoading] = useState(false)

  const [quantity, setQuantity] = useState(1);

  const [refreshReviewTrigger, setRefreshReviewTrigger] = useState(0);

  useEffect(() => {
    const addToCart = async() => {
      try {
        const { list } = cartData
        const newList = list.map(item => {
          return { product: item.product._id, quantity: item.quantity }
        })
        await userApi.updateCart(currentUser.userId, {cart: newList})
      } catch (error) {
        console.log(error)
      }
    }
    if (currentUser && currentUser.userId) {
      addToCart()
    }
  }, [cartData, currentUser])

  useEffect(() => {
    const fetchBook = async () => {
      try {
        setLoading(true)
        const res = await bookApi.getBySlug(slug);
        setLoading(false)
        setBookData(res.data)
      } catch (error) {
        setLoading(false)
        console.log(error);
      }
    };
    fetchBook();
  }, [slug, refreshReviewTrigger]);


  const decQuantity = () => {
    if(quantity > 1) {
      setQuantity(quantity - 1)
    }
  }

  const incQuantity = () => {
    setQuantity(parseInt(quantity + 1))
  }

  const handleChange = (e) => {
    const newQuantity = parseInt(e.target.value)
    if(newQuantity){
      setQuantity(newQuantity)
    }
    else {
      setQuantity('')
    }
  }

  const handleAddToCart = () => {
    if (currentUser && currentUser.userId) {
      const { _id: productId, name, imageUrl, slug, price, discount } = bookData
      let newPrice = price
      if (discount > 0) {
        newPrice = price - price * discount / 100
      }
      const action = addToCart({quantity, productId, name, imageUrl, slug, 
        price: newPrice, 
        totalPriceItem: newPrice * quantity})
      dispatch(action)
      toast.success('Thêm sản phẩm vào giỏ hàng thành công!', {autoClose: 2000})
    } else {
      toast.info('Vui lòng đăng nhập để thực hiện!', {autoClose: 2000})
    }
  }

  const handleBuyNow = () => {
    if (currentUser && currentUser.userId) {
      const { _id: productId, name, imageUrl, slug, price, discount } = bookData
      let newPrice = price
      if (discount > 0) {
        newPrice = price - price * discount / 100
      }
      const action = addToCart({quantity, productId, name, imageUrl, slug, 
        price: newPrice, 
        totalPriceItem: newPrice * quantity})
      dispatch(action)
      navigate({ pathname: "/gio-hang" });
    } else {
      toast.info('Vui lòng đăng nhập để thực hiện!', {autoClose: 2000})
    }
  }
  const handleReviewAdded = () => {
    setRefreshReviewTrigger(prev => prev + 1); 
  };

  const handleDeleteReviewByAdmin = async (reviewId) => {
    if (window.confirm('Bạn có chắc muốn xóa đánh giá này?')) {
      try {
        await reviewApi.deleteReview(reviewId); // API client/src/api/reviewApi.js đã có hàm deleteReview
        toast.success('Xóa đánh giá thành công!');
        setRefreshReviewTrigger(prev => prev + 1); // Làm mới danh sách đánh giá
      } catch (error) {
        toast.error(error.response?.data?.message || 'Không thể xóa đánh giá.');
        console.error("Delete review error", error.response?.data || error);
      }
    }
  };

  // Giả sử roleEnum.Admin = 3 dựa trên server/utils/enum.js
  const isAdmin = currentUser && currentUser.role === 3; // Hoặc sử dụng RoleEnum.Admin đã import

  return (
    <div className="main">
      <Container>
        {!loading ?
        <Row className={styles.productBriefing}>
           <Col xl={4} xs={12}>
            <div className={styles.imgBriefing}>
                <img src={bookData && bookData.imageUrl} alt="" />
              </div>
            </Col>

            <Col xl={8}>
              <div className={styles.infoBriefing}>
                <div>
                  <h2>{bookData && bookData.name}</h2>
                  <div className={styles.price}>
                    {bookData.discount > 0 ? 
                    (<p>
                      <span>{format.formatPrice(bookData.price - bookData.price * bookData.discount / 100)}</span>
                      <span className={styles.oldPrice}>{format.formatPrice(bookData.price)}</span>
                    </p>)
                    : format.formatPrice(bookData.price)}
                  </div>
                  <div className={`d-flex ${styles.itemBriefing}`}>
                    <div>Tác giả: &nbsp;</div>
                    <div className={styles.author}>{bookData && format.arrayToString(bookData?.author || [])}</div>
                  </div>

                  <div className={`d-flex ${styles.itemBriefing}`}>
                    <div>Nhà xuất bản: &nbsp;</div>
                    <div className={styles.author}>
                      {bookData && bookData.publisher?.name} - {bookData && bookData.year} 
                    </div>
                  </div>

                  <div className={`d-flex ${styles.itemBriefing} ${styles.description}`}>
                    <div dangerouslySetInnerHTML={{__html:bookData?.description}} />
                  </div>

                  <div className={`d-flex ${styles.itemBriefing}`}>
                    <div className={styles.textBold}>Số lượng: </div>
                    <div className='d-flex'>
                      <button className={styles.descreaseBtn} onClick={decQuantity}>
                        <AiOutlineMinus />
                      </button>
                      <input type="text" className={styles.quantityInput} value={quantity} onChange={handleChange} />
                      <button className={styles.increaseBtn} onClick={incQuantity}>
                        <AiOutlinePlus />
                      </button>
                    </div>
                  </div>

                  <div className={styles.actions}>
                    <div className={styles.actions_bottom}>
                      <button className={styles.addToCartBtn} onClick={handleAddToCart}>
                        <AiOutlineShoppingCart className={styles.addToCartIcon} />
                        Thêm vào giỏ hàng
                      </button>
                      <button className={styles.buyBtn} onClick={handleBuyNow}>Mua ngay</button>
                    </div>
                  </div>
                </div>
             </div> 
            </Col>
          <DetailedBookInfo data={bookData} /> 
          <Col xs={12} className="mt-4">
                <hr />
                <AddReviewForm bookId={bookData._id} onReviewAdded={handleReviewAdded} />
                <ReviewList 
                  bookId={bookData._id} 
                  refreshTrigger={refreshReviewTrigger} 
                  isAdmin={isAdmin}
                  onDeleteReviewByAdmin={handleDeleteReviewByAdmin}
                />
              </Col>
        </Row> : <Loading />}
      </Container>
    </div>
  )
}