
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Col, Modal, Row, Spinner, Table } from "react-bootstrap";
import { FaEye, FaSearch } from "react-icons/fa";

import moment from "moment";
import format from "../../../helper/format";
import { roleEnum } from "../../../layouts/components/SideBar/routes"; 
import { toast } from 'react-toastify';
import PaginationBookStore from "../../../components/PaginationBookStore";
import OrderDetail from "../../../components/OrderDetail";
import steps from "../../../components/OrderProgress/enum";
import userApi from "../../../api/userApi"
import orderApi from "../../../api/orderApi"

export default function CustomerList() {
  const [customerData, setCustomerData] = useState({})
  const [orderList, setOrderList] = useState([])
  const [orderDetail, setOrderDetail] = useState({})
  
  const [rerender, setRerender] = useState(false);
  const [page, setPage] = useState(1)

  
  const [showOrderDetailModal, setShowOrderDetailModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [itemLoading, setItemLoading] = useState(null);
  
  const [loading, setLoading] = useState(false)

  const [searchInput, setSearchInput] = useState("")
  const [searchString, setSearchString] = useState("")

   useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const query = {
          "$or": [
            { fullName: { "$regex": searchString, "$options": "i" } },
            { email: { "$regex": searchString, "$options": "i" } },
            { phoneNumber: { "$regex": searchString, "$options": "i" } },
          ],
          role: roleEnum.Customer // Sử dụng roleEnum cho nhất quán
        };
        const { data, pagination } = await userApi.getAll({ 
          page, 
          limit: 10,
          query
        });
        setCustomerData({ list: data || [], totalPage: pagination?.totalPage || 0 });
      } catch (error) {
        console.error("Lỗi khi tải danh sách khách hàng:", error); // Nên dùng console.error cho lỗi
        toast.error("Không thể tải danh sách khách hàng.");
        setCustomerData({ list: [], totalPage: 0 });
      } finally {
        setLoading(false); // Đảm bảo setLoading(false) được gọi cả khi thành công và thất bại
      }
    };
    fetchData();
  }, [page, searchString, rerender]); 

  const handleChangePage = useCallback((page) => {
    setPage(page);
  }, []);

  const getOrderHistory = async (userId) => {
    try {
      const { data } = await orderApi.getAll({
        userId,
        limit: 10,
      })
      setOrderList(data)
      setShowHistoryModal(true)
    } catch (error) {
      console.log(error)
    }
  }
  
  const handleToggleLockStatus = async (customer) => {
    // Ensure 'customer' and 'customer.role' are valid before proceeding
    if (!customer || typeof customer.role === 'undefined') {
      toast.error("Thông tin khách hàng không hợp lệ.");
      return;
    }

    // Check if the action is allowed for this customer's role
    // Assuming roleEnum.Customer is 0 (or the correct value for customers)
    if (customer.role !== roleEnum.Customer && customer.role !== 0) {
      toast.error("Chỉ có thể khóa/mở khóa tài khoản khách hàng.");
      return;
    }

    const newStatus = customer.status === 1 ? 0 : 1; // 1 is active, 0 is locked
    const actionText = newStatus === 0 ? "khóa" : "mở khóa";

    if (window.confirm(`Bạn có chắc muốn ${actionText} tài khoản "${customer.fullName}" không?`)) {
      try {
        setItemLoading(customer._id); // Set loading state for this specific item
        
        await userApi.updateStatus(customer._id, { status: newStatus });
        
        toast.success(`Đã ${actionText} tài khoản "${customer.fullName}" thành công!`);
        setRerender(prev => !prev); // Trigger re-fetch of the customer list
      } catch (error) {
        console.error(`Lỗi khi ${actionText} tài khoản:`, error);
        toast.error(error.response?.data?.message || `Thao tác ${actionText} tài khoản thất bại!`);
      } finally {
        setItemLoading(null); // Reset loading state for this item, regardless of success or failure
      }
    }
  };
  const handleGetOrderDetail = async (orderId) => {
    try {
      const { data } = await orderApi.getById(orderId, {});
      setOrderDetail(data);
      setShowOrderDetailModal(true);
    } catch (error) {
      console.log(error)
      
    }
  }

  return (
    <Row>
      {/* Modal Chi tiết đơn hàng */}
      <Modal size="lg" dialogClassName="modal-w1100" show={showOrderDetailModal} onHide={() => setShowOrderDetailModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>
            Hóa đơn <Badge bg="secondary">{orderDetail?._id}</Badge>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {showOrderDetailModal && orderDetail && Object.keys(orderDetail).length > 0 && (
            <OrderDetail data={orderDetail} />
          )}
        </Modal.Body>
      </Modal>

      {/* Modal Lịch sử giao dịch */}
      <Modal size="lg" show={showHistoryModal} onHide={() => setShowHistoryModal(false)} dialogClassName="modal-w1100">
        <Modal.Header closeButton>
          <Modal.Title>Lịch sử giao dịch</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div style={{ maxHeight: "500px", overflowY: "scroll" }}>
            <Table hover responsive>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Thông tin giao hàng</th>
                  <th>Ngày đặt hàng</th>
                  <th>Tổng tiền</th>
                  <th>Tình trạng</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {loading && !orderList.length ? (
                  <tr>
                    <td colSpan={6} className="text-center">
                      <Spinner animation="border" variant="success" />
                    </td>
                  </tr>
                ) : orderList && orderList.length > 0 ? (
                  orderList.map((item, index) => (
                    <tr key={item?._id}>
                      <td>{index + 1}</td>
                      <td className="text-start">
                        <p>Người nhận: <b>{item?.delivery?.fullName}</b></p>
                        <p>Email: <b>{item?.delivery?.email}</b></p>
                        <p>Điện thoại: <b>{item?.delivery?.phoneNumber}</b></p>
                        <p>Địa chỉ: <b>{item?.delivery?.address}</b> </p>
                      </td>
                      <td>
                        <p>{moment(item?.createdAt).format('DD-MM-yyyy HH:mm:ss')}</p>
                        {moment(item.createdAt).isSame(moment(), 'day') && (
                          <span style={{ backgroundColor: "#ff709e" }} className="badge">{moment(item?.createdAt).fromNow()}</span>
                        )}
                      </td>
                      <td className="price fw-bold">
                        {format.formatPrice(item?.cost?.total)}
                      </td>
                      <td><span className="badge" style={{ backgroundColor: steps?.[item?.orderStatus?.code]?.color }}>{item?.orderStatus?.text}</span></td>
                      <td>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setShowHistoryModal(false); 
                            handleGetOrderDetail(item?._id);
                          }}
                        >
                          <FaEye /> Xem
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center">Không có đơn hàng nào!</td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowHistoryModal(false)}>
            Đóng
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Phần chính của trang: Danh sách khách hàng */}
      <Col xl={12}>
        <div className="admin-content-wrapper">
          <div className="admin-content-header">Danh sách khách hàng</div>
          <div className="admin-content-action">
            <div className="d-flex">
              <input className="form-control search" placeholder="Tìm kiếm bằng tên, email, SĐT" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
              <Button type="button" style={{ color: "white" }} variant="info"
                onClick={() => {
                  setSearchString(searchInput);
                  setPage(1);
                }}
              >
                <FaSearch />
              </Button>
            </div>
          </div>
          <div className="admin-content-body">
            <Table hover responsive>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Khách hàng</th>
                  <th>Tài khoản</th>
                  <th>Trạng thái</th>
                  <th>Hành động</th> {/* Đã sửa thành 1 cột */}
                </tr>
              </thead>
              <tbody>
                {loading && !customerData?.list?.length ? (
                  <tr>
                    <td colSpan={5} className="text-center"> {/* Cập nhật colSpan */}
                      <Spinner animation="border" variant="success" />
                    </td>
                  </tr>
                ) : customerData?.list && customerData?.list?.length > 0 ? (
                  customerData.list.map((item, index) => (
                    <tr key={item._id}>
                      <td>{(page - 1) * 10 + (index + 1)}</td>
                      <td className="text-start">
                        <div className="d-flex align-items-center">
                          <img className="avatar" src={item?.avatar?.url} alt="" style={{width: '50px', height: '50px', borderRadius: '50%', marginRight: '10px'}} />
                          <div>
                            <p>Họ tên: <b>{item?.fullName}</b></p>
                            <p>Email: <b>{item?.email}</b></p>
                            <p>Điện thoại: <b>{item?.phoneNumber || '-'}</b></p>
                          </div>
                        </div>
                      </td>
                      <td><p>{item?.serviceId ? item?.service : "Tài khoản BookStore"}</p></td>
                      <td>
                        <Badge bg={item.status === 1 ? "success" : "danger"}>
                          {item.status === 1 ? "Hoạt động" : "Bị khóa"}
                        </Badge>
                      </td>
                      <td> {/* Một cột <td> duy nhất cho tất cả các nút hành động */}
                        <Button
                          variant="info"
                          size="sm"
                          className="me-2 mb-1"
                          onClick={() => getOrderHistory(item?._id)}
                        >
                          Lịch sử
                        </Button>

                        {(item.role === 0 || item.role === roleEnum.Customer) && ( // Sử dụng roleEnum (chữ "r" thường)
                          <Button
                            variant={item.status === 1 ? "warning" : "success"}
                            size="sm"
                            className="mb-1"
                            onClick={() => handleToggleLockStatus(item)}
                            disabled={itemLoading === item._id}
                          >
                            {itemLoading === item._id
                              ? <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
                              : (item.status === 1 ? "Khóa" : "Mở khóa")
                            }
                          </Button>
                        )}
                        
                        {/* Nếu có nút Xóa, đặt ở đây với logic tương tự
                        {(item.role === 0 || item.role === roleEnum.Customer) && (
                            <Button
                                variant="danger"
                                size="sm"
                                className="ms-2 mb-1"
                                // onClick={() => handleDeleteClick(item)} // Cần hàm handleDeleteClick
                            >
                                Xóa
                            </Button>
                        )}
                        */}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center">Không có khách hàng nào!</td> {/* Cập nhật colSpan */}
                  </tr>
                )}
              </tbody>
            </Table>
            {customerData.totalPage > 1 && (
              <div className="admin-content-pagination">
                <Row>
                  <Col xl={12} className="d-flex justify-content-center">
                    <PaginationBookStore
                      totalPage={customerData.totalPage}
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