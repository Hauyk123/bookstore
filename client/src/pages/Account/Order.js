import { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { Row, Col, Table, Spinner, Modal, Badge, Button } from "react-bootstrap";
import { toast } from 'react-toastify';
import { FaEye } from "react-icons/fa";
import PaginationBookStore from "../../components/PaginationBookStore"; //
import OrderDetail from "../../components/OrderDetail"; //
import format from "../../helper/format"; //
import moment from "moment";
import { v4 as uuidv4 } from 'uuid';

import methodData from "../Checkout/methodData"; //
import steps from "../../components/OrderProgress/enum"; //
import orderApi from "../../api/orderApi"; //

// Định nghĩa orderStatusEnum ở client, bao gồm cả trạng thái "Đã hủy"
// Bạn có thể tạo một file enum riêng ở client hoặc định nghĩa trực tiếp ở đây
const orderStatusEnum = {
    awaitingCheckPayment: {
        code: 0,
        text: "Chờ cửa hàng xác nhận"
    },
    paymentAccepted: {
        code: 1,
        text: "Đã xác nhận đơn hàng"
    },
    readyToShip: {
        code: 2,
        text: "Đã đóng gói. Chuẩn bị giao"
    },
    transit: {
        code: 3,
        text: "Đang trên đường vận chuyển"
    },
    pickup: {
        code: 4,
        text: "Kiện hàng sắp đến"
    },
    delivered: {
        code: 5,
        text: "Giao hàng thành công"
    },
    cancelled: {
        code: 6,
        text: "Đã hủy"
    }
};

const paymentStatusEnum = { // Thêm paymentStatusEnum nếu bạn cần tham chiếu đến mã thanh toán
    unPaid: {
        code: 0,
        text: "Chưa thanh toán"
    },
    Failed: {
        code: 1,
        text: "Thanh toán thất bại"
    },
    Paid: {
        code: 2,
        text: "Thanh toán thành công"
    },
    // Consider adding a "Refunded" status if applicable
    // Refunded: {
    //     code: 3,
    //     text: "Đã hoàn tiền"
    // }
};


export default function Order() {
  const { userId } = useSelector((state) => state.auth);

  const [orderData, setOrderData] = useState({ orders: [], totalPage: 0 });
  const [orderDetail, setOrderDetail] = useState({});
  const [page, setPage] = useState(1);
  
  const [loading, setLoading] = useState(false);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  // State cho việc hủy đơn hàng
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [loadingCancel, setLoadingCancel] = useState(false);
  const [refreshData, setRefreshData] = useState(false); // State để trigger fetch lại dữ liệu

  const fetchOrders = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const { data, pagination } = await orderApi.getAll({
        userId: userId,
        page: page,
        limit: 5, // Số lượng đơn hàng mỗi trang
      });
      setOrderData({ orders: data || [], totalPage: pagination?.totalPage || 0 });
    } catch (error) {
      console.error("Lỗi khi tải danh sách đơn hàng:", error);
      toast.error("Không thể tải danh sách đơn hàng.");
      setOrderData({ orders: [], totalPage: 0 });
    } finally {
      setLoading(false);
    }
  }, [userId, page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, refreshData]);

  const handleChangePage = useCallback((newPage) => {
    setPage(newPage);
  }, []);

  const handleGetOrderDetail = async (orderId) => {
    try {
      const { data } = await orderApi.getById(orderId, { userId: userId }); //
      setOrderDetail(data);
      setShowModal(true);
    } catch (error) {
      console.error("Lỗi khi tải chi tiết đơn hàng:", error);
      toast.error("Không thể tải chi tiết đơn hàng.");
    }
  };

  const handleCheckout = async () => {
    if (!selectedOrder) return;
    if (selectedMethod === 1) { // Giả sử 1 là MoMo
      try {
          const { cost: { total }, _id } = selectedOrder;
          const paymentId = uuidv4();
          setLoadingCheckout(true);
          await orderApi.updatePaymentId(_id, { paymentId }); //
          const { payUrl } = await orderApi.getPayUrlMoMo({ amount: total, paymentId }); //
          setLoadingCheckout(false);
          window.location.href = payUrl;
      } catch (error) {
          setLoadingCheckout(false);
          console.error("Lỗi thanh toán MoMo:", error);
          toast.error("Thanh toán MoMo thất bại.");
      }
    } else {
        toast.info("Tính năng đang phát triển!");
    }
};

  const handleShowCancelModal = (order) => {
    setOrderToCancel(order);
    setShowCancelModal(true);
  };

  const handleConfirmCancelOrder = async () => {
    if (!orderToCancel) return;
    setLoadingCancel(true);
    try {
        // Giả định orderApi đã có hàm cancelOrder
        await orderApi.cancelOrder(orderToCancel._id); //
        toast.success("Hủy đơn hàng thành công!");
        setShowCancelModal(false);
        setOrderToCancel(null);
        setRefreshData(prev => !prev); // Trigger tải lại danh sách đơn hàng
    } catch (error) {
        toast.error(error.response?.data?.message || "Hủy đơn hàng thất bại!");
        console.error("Lỗi khi hủy đơn hàng:", error);
    } finally {
        setLoadingCancel(false);
    }
  };


  return (
    <div>
      <Modal size="lg" show={showCheckoutModal} onHide={() => setShowCheckoutModal(false)}>
        <Modal.Header closeButton>
            <Modal.Title>Thông tin hóa đơn</Modal.Title>
        </Modal.Header>
          <Modal.Body>
            <div>
              <Row>
                <label>Hình thức thanh toán</label>
                {methodData && methodData.map(method => { //
                  if (method?.value !== 0) { // Không hiển thị COD ở đây
                    return (
                      <div key={method.value}>
                        <input type="radio" name="method" value={method.value} id={method.name} checked={+selectedMethod === method.value}
                        onChange={(e) => setSelectedMethod(+e.target.value)} /> 
                        <label htmlFor={method.name}>{method.name}</label>
                        {method.image && <label htmlFor={method.name}> <img className="icon-method" src={method.image} alt="" /></label>}
                        <br />
                      </div>
                    )
                  } else return null;
                })}
              </Row>
              <Button onClick={handleCheckout} className="mt-4" disabled={loadingCheckout}>{loadingCheckout ? "THANH TOÁN..." : "THANH TOÁN"}</Button>
            </div>
        </Modal.Body>
        <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCheckoutModal(false)}>
                Hủy
            </Button>
        </Modal.Footer>
    </Modal>

    <Modal size="lg" show={showModal} onHide={() => setShowModal(false)} dialogClassName="modal-w1100">
      <Modal.Header closeButton>
        <Modal.Title>Hóa đơn</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {showModal && orderDetail && Object.keys(orderDetail).length > 0 && (
          <OrderDetail data={orderDetail} /> //
        )}
      </Modal.Body>
    </Modal>

    {/* Modal xác nhận hủy đơn hàng */}
    <Modal show={showCancelModal} onHide={() => setShowCancelModal(false)}>
        <Modal.Header closeButton>
            <Modal.Title>Xác nhận hủy đơn hàng</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            Bạn có chắc chắn muốn hủy đơn hàng <strong>#{orderToCancel?._id}</strong> không?
        </Modal.Body>
        <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCancelModal(false)} disabled={loadingCancel}>
                Không
            </Button>
            <Button variant="danger" onClick={handleConfirmCancelOrder} disabled={loadingCancel}>
                {loadingCancel ? <Spinner as="span" animation="border" size="sm" /> : "Xác nhận hủy"}
            </Button>
        </Modal.Footer>
    </Modal>

      <div style={{border: "1px solid #ccc", fontSize: 13}}>
        <Table hover responsive>
          <thead>
            <tr>
              <th>STT</th>
              <th>Thông tin giao hàng</th>
              <th>Ngày đặt hàng</th>
              <th>Tổng tiền</th>
              <th>Tình trạng</th>
              <th>Phương thức</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center">
                  <Spinner animation="border" variant="success" />
                </td>
              </tr>
            ) : orderData?.orders && orderData.orders.length > 0 ? (
              orderData.orders.map((item, index) => {
                const currentStep = steps.find(step => step.code === item?.orderStatus?.code);
                const paymentStatusCode = item?.paymentStatus?.code;
                const orderStatusCode = item?.orderStatus?.code;
                const methodCode = item?.method?.code;

                const canCancel = (
                    orderStatusCode === orderStatusEnum.awaitingCheckPayment.code ||
                    orderStatusCode === orderStatusEnum.paymentAccepted.code
                ) && paymentStatusCode !== paymentStatusEnum.Paid.code; // Chỉ cho hủy nếu chưa thanh toán thành công, hoặc đã thanh toán nhưng logic hoàn tiền phức tạp hơn

                return (
                  <tr key={item._id}>
                    <td>{(page - 1) * 5 + (index + 1)}</td>
                    <td className="text-start" style={{ fontSize: 14, minWidth: '250px' }}>
                      <p>
                        Người nhận: <b>{item?.delivery?.fullName}</b>
                      </p>
                      <p>
                        Email: <b>{item?.delivery?.email}</b>
                      </p>
                      <p>
                        Điện thoại: <b>{item?.delivery?.phoneNumber}</b>
                      </p>
                      <p>
                        Địa chỉ: <b>{item?.delivery?.address}</b>
                      </p>
                    </td>
                    <td style={{ fontSize: 14 }}>
                      {moment(item?.createdAt).format("DD-MM-YYYY HH:mm:ss")}
                    </td>
                    <td className="price fw-bold">
                      {format.formatPrice(item?.cost?.total)}
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: currentStep?.color || (orderStatusCode === orderStatusEnum.cancelled.code ? '#dc3545' : "#6c757d"),
                        }}
                      >
                        {item?.orderStatus?.text}
                      </span>
                    </td>
                    <td>
                      <p>
                        <b>{item?.method?.text}</b>
                      </p>
                      {methodCode !== 0 && (
                        <Badge
                          bg={
                            paymentStatusCode === paymentStatusEnum.Paid.code
                              ? "success"
                              : "danger"
                          }
                        >
                          {item?.paymentStatus?.text}
                        </Badge>
                      )}
                    </td>
                    <td style={{ minWidth: '150px' }}>
                      <Button
                        variant="primary"
                        size="sm"
                        className="me-2 mb-1"
                        onClick={() => handleGetOrderDetail(item?._id)}
                      >
                        <FaEye /> Xem
                      </Button>

                      {canCancel && orderStatusCode !== orderStatusEnum.cancelled.code && (
                        <Button
                            variant="danger"
                            size="sm"
                            className="mb-1"
                            onClick={() => handleShowCancelModal(item)}
                        >
                            Hủy đơn
                        </Button>
                      )}
                      
                      {methodCode !== 0 &&
                        paymentStatusCode !== paymentStatusEnum.Paid.code && 
                        orderStatusCode !== orderStatusEnum.cancelled.code && (
                          <Button
                            variant="warning"
                            size="sm"
                            className="mt-1" // Thêm mt-1 để có khoảng cách nếu nút hủy cũng hiển thị
                            onClick={() => {
                              setSelectedOrder(item);
                              setShowCheckoutModal(true);
                            }}
                          >
                            Thanh toán
                          </Button>
                        )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="text-center">Không có đơn hàng nào!</td>
              </tr>
            )}
          </tbody>
        </Table>
        {orderData?.totalPage > 1 && !loading && (
          <div className="admin-content-pagination d-flex justify-content-center py-2">
            <Row>
              <Col xl={12}>
                <PaginationBookStore
                  totalPage={orderData.totalPage}
                  currentPage={page}
                  onChangePage={handleChangePage}
                />
              </Col>
            </Row>
          </div>
        )}
      </div>
    </div>
  );
}