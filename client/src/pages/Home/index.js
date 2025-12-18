import { Container, Row, Col } from "react-bootstrap";
import BookItem from "../../components/Shop/BookItem";
import bookApi from "../../api/bookApi";
import { useEffect, useState } from "react";
import styles from './Home.module.css'
import Loading from "../../components/Loading"
import { useLocation } from "react-router-dom";
function Home() {
  const [books, setBooks] = useState([])
  const location = useLocation();
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await bookApi.getAll({page: 1, limit: 6})
        setBooks(data)
      } catch (error) {
        console.log(error)
      }
    }

   fetchData();
}, [location.key]);
  
  return (
    <div className="main">
      <Container>
        <div className={styles.booksList}>
          <div className={styles.title}>
            <h2 className={styles.titleHeading}>Sản phẩm mới nhất</h2>
          </div>
          <Row className={styles.row}>
            {books && books.length > 0 ? (
               books.map(book => 
                <Col xl={2} xs={6} key={book._id}>
                  <BookItem data={book} />
                </Col>)
            ) : <Loading />}
          </Row>
        </div>
      </Container>
    </div>
  );
}

export default Home;
