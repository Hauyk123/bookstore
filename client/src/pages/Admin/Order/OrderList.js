import { useCallback, useEffect, useState } from "react";
import { Row, Col, Table, Spinner, Modal, Badge, Button } from "react-bootstrap";
import moment from 'moment';
import { FaEdit, FaEye } from "react-icons/fa";
import { toast } from 'react-toastify';

import PaginationBookStore from "../../../components/PaginationBookStore";
import OrderProgress from "../../../components/OrderProgress";
import OrderDetail from "../../../components/OrderDetail";

import steps from "../../../components/OrderProgress/enum";
import orderApi from "../../../api/orderApi";
import format from "../../../helper/format";

// Enum định nghĩa ở client cho dễ quản lý và nhất quán
const orderStatusEnum = {
    awaitingCheckPayment: { code: 0, text: "Chờ cửa hàng xác nhận" },
    paymentAccepted: { code: 1, text: "Đã xác nhận đơn hàng" },
    readyToShip: { code: 2, text: "Đã đóng gói. Chuẩn bị giao" },
    transit: { code: 3, text: "Đang trên đường vận chuyển" },
    pickup: { code: 4, text: "Kiện hàng sắp đến" },
    delivered: { code: 5, text: "Giao hàng thành công" },
    cancelled: { code: 6, text: "Đã hủy" }
};


export default function OrderList() {
 
  const [orderData, setOrderData] = useState({ orders: [], totalPage: 0 });
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [loadingUpdateStatus, setLoadingUpdateStatus] = useState(false);

  const [showModalDetail, setShowModalDetail] = useState(false);
  const [showModalUpdateStatus, setShowModalUpdateStatus] = useState(false);

  const [currentOrderDetail, setCurrentOrderDetail] = useState({});
  const [refreshDataTrigger, setRefreshDataTrigger] = useState(false);

  const [showAdminConfirmCancelModal, setShowAdminConfirmCancelModal] = useState(false);
  const [loadingAdminCancel, setLoadingAdminCancel] = useState(false);

  const fetchOrdersForAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const { data, pagination } = await orderApi.getAll({
        page: page,
        limit: 10,
      });
      setOrderData({ orders: data || [], totalPage: pagination?.totalPage || 0 });
    } catch (error) {
      console.error("Lỗi khi tải danh sách đơn hàng cho admin:", error);
      toast.error("Không thể tải danh sách đơn hàng.");
      setOrderData({ orders: [], totalPage: 0 });
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchOrdersForAdmin();
  }, [fetchOrdersForAdmin, refreshDataTrigger]);


  const handleChangePage = useCallback((newPage) => {
    setPage(newPage);
  }, []);

  const handleShowOrderDetailModal = async (orderId) => {
    try {
      const { data } = await orderApi.getById(orderId, {});
      setCurrentOrderDetail(data);
      setShowModalDetail(true);
    } catch (error) {
      console.error("Lỗi khi tải chi tiết đơn hàng (admin):", error);
      toast.error("Không thể tải chi tiết đơn hàng.");
    }
  };

  const handleShowUpdateStatusModal = (order) => {
    setCurrentOrderDetail(order);
    setShowModalUpdateStatus(true);
  };

  const handleProceedToNextStatus = async () => {
    if (!currentOrderDetail || !currentOrderDetail._id) return;
    
    setLoadingUpdateStatus(true);
    try {
      const nextStatusCode = currentOrderDetail.orderStatus.code + 1;
      const validNextStep = steps.find(step => step.code === nextStatusCode && step.code !== orderStatusEnum.cancelled.code);
      
      if (!validNextStep) {
        toast.warn("Không thể chuyển sang trạng thái tiếp theo hoặc đơn hàng đã ở trạng thái cuối.");
        setLoadingUpdateStatus(false);
        return;
      }

      const { data } = await orderApi.updateOrderStatus(currentOrderDetail._id, { orderStatusCode: nextStatusCode });
      
      setCurrentOrderDetail(prev => ({ ...prev, orderStatus: data.orderStatus, paymentStatus: data.paymentStatus }));
      setRefreshDataTrigger(prev => !prev);
      toast.success("Cập nhật trạng thái đơn hàng thành công!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Cập nhật trạng thái thất bại!");
      console.error("Lỗi khi cập nhật trạng thái đơn hàng (admin):", error);
    } finally {
      setLoadingUpdateStatus(false);
    }
  };

  const handleShowAdminConfirmCancelModal = () => {
    // currentOrderDetail đã chứa thông tin đơn hàng đang được thao tác trong modal update
    setShowAdminConfirmCancelModal(true);
  };

  const handleConfirmAdminCancelOrder = async () => {
    if (!currentOrderDetail || !currentOrderDetail._id) return;
    setLoadingAdminCancel(true);
    try {
        await orderApi.cancelOrder(currentOrderDetail._id);
        toast.success(`Đơn hàng #${currentOrderDetail._id} đã được hủy thành công!`);
        setShowAdminConfirmCancelModal(false);
        setShowModalUpdateStatus(false); 
        setRefreshDataTrigger(prev => !prev);
    } catch (error) {
        toast.error(error.response?.data?.message || "Hủy đơn hàng thất bại!");
        console.error("Lỗi khi hủy đơn hàng (admin):", error);
    } finally {
        setLoadingAdminCancel(false);
    }
  };

  return (
    <Row>
      {/* Modal Cập nhật trạng thái đơn hàng */}
      <Modal
        dialogClassName="modal-w1100"
        size="lg"
        show={showModalUpdateStatus}
        onHide={() => setShowModalUpdateStatus(false)}
      >
        <Modal.Header closeButton>
          <Modal.Title>Cập nhật trạng thái đơn hàng #{currentOrderDetail?._id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {currentOrderDetail && Object.keys(currentOrderDetail).length > 0 && currentOrderDetail?.orderStatus?.text && (
            <div>
              <p className="mb-4">Trạng thái đơn hàng hiện tại: <b>{currentOrderDetail?.orderStatus?.text}</b></p>
              <OrderProgress current={currentOrderDetail?.orderStatus?.code} />
              
              <div className="d-flex justify-content-center mt-4">
                {/* Nút chuyển trạng thái */}
                {currentOrderDetail?.orderStatus?.code < orderStatusEnum.delivered.code && 
                 currentOrderDetail?.orderStatus?.code !== orderStatusEnum.cancelled.code && (
                  <Button 
                    variant="success" 
                    disabled={loadingUpdateStatus || loadingAdminCancel} 
                    className="me-3" // Thêm class me-3 để tạo khoảng cách
                    onClick={handleProceedToNextStatus}
                  >
                    {loadingUpdateStatus ? <Spinner as="span" size="sm" /> : "Chuyển sang trạng thái tiếp theo"}
                  </Button>
                )}

                {/* Nút hủy đơn hàng cho Admin/Staff */}
                {currentOrderDetail?.orderStatus?.code !== orderStatusEnum.cancelled.code &&
                 currentOrderDetail?.orderStatus?.code < orderStatusEnum.delivered.code && 
                  (
                  <Button
                    variant="danger"
                    disabled={loadingUpdateStatus || loadingAdminCancel}
                    onClick={handleShowAdminConfirmCancelModal} 
                  >
                    Hủy đơn hàng
                  </Button>
                )}
              </div>
            </div>
          )}
        </Modal.Body>
         <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModalUpdateStatus(false)}>
                Đóng
            </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal xác nhận hủy đơn hàng cho Admin/Staff */}
      <Modal show={showAdminConfirmCancelModal} onHide={() => setShowAdminConfirmCancelModal(false)}>
          <Modal.Header closeButton>
              <Modal.Title>Xác nhận hủy đơn hàng</Modal.Title>
          </Modal.Header>
          <Modal.Body>
              Bạn có chắc chắn muốn hủy đơn hàng <strong>#{currentOrderDetail?._id}</strong> không?
          </Modal.Body>
          <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowAdminConfirmCancelModal(false)} disabled={loadingAdminCancel}>
                  Không
              </Button>
              <Button variant="danger" onClick={handleConfirmAdminCancelOrder} disabled={loadingAdminCancel}>
                  {loadingAdminCancel ? <Spinner as="span" animation="border" size="sm" /> : "Xác nhận hủy"}
              </Button>
          </Modal.Footer>
      </Modal>

      {/* Modal xem chi tiết đơn hàng */}
      <Modal
        size="lg"
        dialogClassName="modal-w1100"
        show={showModalDetail}
        onHide={() => setShowModalDetail(false)}
      >
        <Modal.Header closeButton>
          <Modal.Title>
            Hóa đơn <Badge bg="secondary">{currentOrderDetail?._id}</Badge>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {showModalDetail && currentOrderDetail && Object.keys(currentOrderDetail).length > 0 && (
              <OrderDetail data={currentOrderDetail} />
          )}
        </Modal.Body>
      </Modal>

      {/* Bảng danh sách đơn hàng */}
      <Col xl={12}>
        <div className="admin-content-wrapper">
          <div className="admin-content-header">Danh sách đơn hàng</div>
          <div className="admin-content-body">
            <Table hover responsive>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Thông tin giao hàng</th>
                  <th>Ngày đặt hàng</th>
                  <th>Tổng tiền</th>
                  <th>Tình trạng</th>
                  <th colSpan="2">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center">
                      <Spinner animation="border" variant="success" />
                    </td>
                  </tr>
                ) : orderData.orders && orderData.orders.length > 0 ? (
                  orderData.orders.map((item, index) => {
                    const currentStep = steps.find(step => step.code === item?.orderStatus?.code);
                    return (
                      <tr key={item?._id}>
                        <td>{(page - 1) * 10 + (index + 1)}</td>
                        <td className="text-start" style={{minWidth: '250px'}}>
                          <p>Người nhận: <b>{item?.delivery?.fullName}</b></p>
                          <p>Email: <b>{item?.delivery?.email}</b></p>
                          <p>Điện thoại: <b>{item?.delivery?.phoneNumber}</b></p>
                          <p>Địa chỉ: <b>{item?.delivery?.address}</b> </p>
                        </td>
                        <td>
                          <p>{moment(item?.createdAt).format('DD-MM-YYYY HH:mm:ss')}</p>
                          {moment(item.createdAt).isSame(moment(), 'day') && (
                             <span style={{backgroundColor: "#ff709e"}} className="badge">{moment(item?.createdAt).fromNow()}</span>
                          )}
                        </td>
                        <td className="price fw-bold">
                          {format.formatPrice(item?.cost?.total)}
                        </td>
                        <td>
                            <span 
                                className="badge" 
                                style={{backgroundColor: currentStep?.color || (item?.orderStatus?.code === orderStatusEnum.cancelled.code ? '#dc3545' : "#6c757d")}}
                            >
                                {item?.orderStatus?.text}
                            </span>
                        </td>
                        <td>
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => handleShowUpdateStatusModal(item)}
                            disabled={
                              item?.orderStatus?.code === orderStatusEnum.delivered.code || 
                              item?.orderStatus?.code === orderStatusEnum.cancelled.code
                            }
                          >
                            <FaEdit /> Sửa
                          </Button>
                        </td>
                        <td>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleShowOrderDetailModal(item?._id)}
                          >
                            <FaEye /> Xem
                          </Button>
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
            {orderData.totalPage > 1 && !loading && (
              <div className="admin-content-pagination d-flex justify-content-center py-3">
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
      </Col>
    </Row>
  );
}
