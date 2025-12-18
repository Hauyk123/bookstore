// client/src/pages/Admin/Publisher/index.js
import { useCallback, useEffect, useState } from "react";
import PaginationBookStore from "../../../components/PaginationBookStore";
import { FaEdit, FaTrashAlt } from "react-icons/fa";
import { Row, Col, Table, Spinner, Modal, Button, Form } from "react-bootstrap";
import publisherApi from "../../../api/publisherApi"; // Sử dụng publisherApi hiện tại
import { toast } from 'react-toastify';

function PublisherList() {
  const [publisherData, setPublisherData] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [rerender, setRerender] = useState(false);
  const [publisherDelete, setPublisherDelete] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [newPublisherName, setNewPublisherName] = useState("");
  const [selectedPublisher, setSelectedPublisher] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const { data } = await publisherApi.getAll({ page: page, limit: 10 }); // Giả sử API đã hỗ trợ pagination
        setLoading(false);
        // Giả sử API trả về { data: publishersArray, pagination: { totalPage } }
        setPublisherData({ publishers: data, totalPage: data.pagination?.totalPage || 1 });
      } catch (error) {
        setLoading(false);
        toast.error("Lấy danh sách nhà xuất bản thất bại!");
        console.log(error);
      }
    };
    fetchData();
  }, [page, rerender]);

  const handleChangePage = useCallback((page) => {
    setPage(page);
  }, []);

  const handleCallApiDelete = async () => {
    try {
      await publisherApi.delete(publisherDelete._id); // Cần thêm hàm delete vào publisherApi.js
      setShowModal(false);
      toast.success("Xóa nhà xuất bản thành công!");
      setRerender(!rerender);
    } catch (error) {
      toast.error("Xóa nhà xuất bản thất bại! Có thể NXB này đã được sử dụng cho sách.");
      setShowModal(false);
    }
  };

  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    if (!newPublisherName.trim()) {
        toast.error("Tên nhà xuất bản không được để trống!");
        return;
    }
    try {
      setLoading(true);
      await publisherApi.create({ name: newPublisherName }); // Cần thêm hàm create vào publisherApi.js
      setLoading(false);
      toast.success("Thêm nhà xuất bản thành công!");
      setNewPublisherName("");
      setRerender(!rerender);
      setShowAddModal(false);
    } catch (error) {
      setLoading(false);
      toast.error("Thêm nhà xuất bản thất bại!");
      console.log(error);
    }
  };

  const handleSubmitUpdate = async (e) => {
    e.preventDefault();
    if (!selectedPublisher.name || !selectedPublisher.name.trim()) {
        toast.error("Tên nhà xuất bản không được để trống!");
        return;
    }
    try {
      setLoading(true);
      await publisherApi.update(selectedPublisher._id, { name: selectedPublisher.name }); // Cần thêm hàm update
      setLoading(false);
      toast.success("Cập nhật nhà xuất bản thành công!");
      setRerender(!rerender);
      setShowUpdateModal(false);
    } catch (error) {
      setLoading(false);
      toast.error("Cập nhật nhà xuất bản thất bại!");
      console.log(error);
    }
  };

  // Cần cập nhật API `client/src/api/publisherApi.js` để có các hàm create, update, delete:
  /*
  ...
  create: (data) => {
      const url = 'publishers/';
      return axiosClient.post(url, data);
  },
  update: (id, data) => {
      const url = `publishers/${id}`;
      return axiosClient.put(url, data);
  },
  delete: (id) => {
      const url = `publishers/${id}`;
      return axiosClient.delete(url);
  }
  ...
  */
  // Backend `server/routes/publisher.js` đã có sẵn các route này.

  return (
    <Row>
      {/* Modal Cập nhật NXB */}
      <Modal size="lg" show={showUpdateModal} onHide={() => setShowUpdateModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Cập nhật Nhà xuất bản</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmitUpdate}>
            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm="3">Tên NXB</Form.Label>
              <Col sm="9">
                <Form.Control
                  type="text"
                  required
                  value={selectedPublisher?.name || ""}
                  onChange={(e) => setSelectedPublisher({ ...selectedPublisher, name: e.target.value })}
                />
              </Col>
            </Form.Group>
            <Button disabled={loading} type="submit" variant="danger">
              {loading ? <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" /> : "Lưu"}
            </Button>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowUpdateModal(false)}>Hủy</Button>
        </Modal.Footer>
      </Modal>

      {/* Modal Thêm NXB */}
      <Modal size="lg" show={showAddModal} onHide={() => setShowAddModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Thêm Nhà xuất bản mới</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmitAdd}>
            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm="3">Tên NXB</Form.Label>
              <Col sm="9">
                <Form.Control
                  type="text"
                  required
                  value={newPublisherName}
                  onChange={(e) => setNewPublisherName(e.target.value)}
                  placeholder="Nhập tên nhà xuất bản"
                />
              </Col>
            </Form.Group>
            <Button disabled={loading} type="submit" variant="success">
             {loading ? <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" /> : "Thêm"}
            </Button>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddModal(false)}>Hủy</Button>
        </Modal.Footer>
      </Modal>

      {/* Modal Xóa NXB */}
      <Modal size="lg" show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Xóa Nhà xuất bản</Modal.Title>
        </Modal.Header>
        <Modal.Body>Bạn có chắc muốn xóa nhà xuất bản <b>{publisherDelete && publisherDelete.name}</b> này không?</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Hủy</Button>
          <Button variant="danger" onClick={handleCallApiDelete}>Xóa</Button>
        </Modal.Footer>
      </Modal>

      {/* Bảng Danh sách NXB */}
      <Col xl={12}>
        <div className="admin-content-wrapper">
          <div className="admin-content-header">Danh sách Nhà xuất bản</div>
          <div className="admin-content-action">
            <Button variant="success" onClick={() => setShowAddModal(true)}>Thêm Nhà xuất bản</Button>
          </div>
          <div className="admin-content-body">
            <Table hover>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Tên Nhà xuất bản</th>
                  <th colSpan="2">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="text-center"><Spinner animation="border" variant="success" /></td></tr>
                ) : publisherData.publishers && publisherData.publishers.length > 0 ? (
                  publisherData.publishers.map((item, index) => (
                    <tr key={item._id}>
                      <td>{(page - 1) * 10 + (index + 1)}</td>
                      <td>{item.name}</td>
                      <td>
                        <Button variant="warning" size="sm" onClick={() => {
                          setSelectedPublisher(item);
                          setShowUpdateModal(true);
                        }}><FaEdit /></Button>
                      </td>
                      <td>
                        <Button variant="danger" size="sm" onClick={() => {
                          setPublisherDelete(item);
                          setShowModal(true);
                        }}><FaTrashAlt /></Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={4} className="text-center">Không có nhà xuất bản nào.</td></tr>
                )}
              </tbody>
            </Table>
            {publisherData.totalPage > 1 && (
              <div className="admin-content-pagination">
                <PaginationBookStore
                  totalPage={publisherData.totalPage}
                  currentPage={page}
                  onChangePage={handleChangePage}
                />
              </div>
            )}
          </div>
        </div>
      </Col>
    </Row>
  );
}

export default PublisherList;