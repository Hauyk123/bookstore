
import { useCallback, useEffect, useState } from "react";
import PaginationBookStore from "../../../components/PaginationBookStore";
import { FaEdit, FaTrashAlt } from "react-icons/fa";
import { Row, Col, Table, Spinner, Modal, Button, Form } from "react-bootstrap";
import genreApi from "../../../api/genreApi"; // Tạo API call cho genre nếu chưa có, hoặc dùng genreApi hiện tại
import { toast } from 'react-toastify';

function GenreList() {
  const [genreData, setGenreData] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [rerender, setRerender] = useState(false);
  const [genreDelete, setGenreDelete] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [newGenreName, setNewGenreName] = useState("");
  const [selectedGenre, setSelectedGenre] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
      // Giả sử genreApi.getAll trả về { data: genresArray, pagination: { totalPage, ... } }
      const response = await genreApi.getAll({ page: page, limit: 10 });
      setLoading(false);
      setGenreData({ genres: response.data, totalPage: response.pagination?.totalPage || 1 });
    } catch (error) {
        setLoading(false);
        toast.error("Lấy danh sách thể loại thất bại!");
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
      await genreApi.delete(genreDelete._id); // Sử dụng API đã có
      setShowModal(false);
      toast.success("Xóa thể loại thành công!");
      setRerender(!rerender);
    } catch (error) {
      toast.error("Xóa thể loại thất bại!");
      setShowModal(false);
    }
  };

  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    if (!newGenreName.trim()) {
      toast.error("Tên thể loại không được để trống!");
      return;
    }
    try {
      setLoading(true);
      await genreApi.create({ name: newGenreName }); // Sử dụng API đã có
      setLoading(false);
      toast.success("Thêm thể loại thành công!");
      setNewGenreName("");
      setRerender(!rerender);
      setShowAddModal(false);
    } catch (error) {
      setLoading(false);
      toast.error("Thêm thể loại thất bại!");
      console.log(error);
    }
  };

  const handleSubmitUpdate = async (e) => {
    e.preventDefault();
    if (!selectedGenre.name || !selectedGenre.name.trim()) {
        toast.error("Tên thể loại không được để trống!");
        return;
    }
    try {
      setLoading(true);
      await genreApi.update(selectedGenre._id, { name: selectedGenre.name }); // Sử dụng API đã có
      setLoading(false);
      toast.success("Cập nhật thể loại thành công!");
      setRerender(!rerender);
      setShowUpdateModal(false);
    } catch (error) {
      setLoading(false);
      toast.error("Cập nhật thể loại thất bại!");
      console.log(error);
    }
  };

  // Cập nhật API `genreApi.js` để có các hàm create, update, delete nếu chưa có
  // Ví dụ trong client/src/api/genreApi.js:
  /*
  ...
  create: (data) => {
      const url = 'genres/';
      return axiosClient.post(url, data);
  },
  update: (id, data) => {
      const url = `genres/${id}`;
      return axiosClient.put(url, data);
  },
  delete: (id) => {
      const url = `genres/${id}`;
      return axiosClient.delete(url);
  }
  ...
  */
  // Backend `server/routes/genre.js` đã có sẵn các route này rồi.

  return (
    <Row>
      {/* Modal Cập nhật Thể loại */}
      <Modal size="lg" show={showUpdateModal} onHide={() => setShowUpdateModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Cập nhật Thể loại</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmitUpdate}>
            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm="3">Tên thể loại</Form.Label>
              <Col sm="9">
                <Form.Control
                  type="text"
                  required
                  value={selectedGenre?.name || ""}
                  onChange={(e) => setSelectedGenre({ ...selectedGenre, name: e.target.value })}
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

      {/* Modal Thêm Thể loại */}
      <Modal size="lg" show={showAddModal} onHide={() => setShowAddModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Thêm Thể loại mới</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmitAdd}>
            <Form.Group as={Row} className="mb-3">
              <Form.Label column sm="3">Tên thể loại</Form.Label>
              <Col sm="9">
                <Form.Control
                  type="text"
                  required
                  value={newGenreName}
                  onChange={(e) => setNewGenreName(e.target.value)}
                  placeholder="Nhập tên thể loại"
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

      {/* Modal Xóa Thể loại */}
      <Modal size="lg" show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Xóa Thể loại</Modal.Title>
        </Modal.Header>
        <Modal.Body>Bạn có chắc muốn xóa thể loại <b>{genreDelete && genreDelete.name}</b> này không?</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Hủy</Button>
          <Button variant="danger" onClick={handleCallApiDelete}>Xóa</Button>
        </Modal.Footer>
      </Modal>

      {/* Bảng Danh sách Thể loại */}
      <Col xl={12}>
        <div className="admin-content-wrapper">
          <div className="admin-content-header">Danh sách Thể loại</div>
          <div className="admin-content-action">
            <Button variant="success" onClick={() => setShowAddModal(true)}>Thêm Thể loại</Button>
          </div>
          <div className="admin-content-body">
            <Table hover>
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Tên Thể loại</th>
                  <th>Slug</th>
                  <th colSpan="2">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center"><Spinner animation="border" variant="success" /></td></tr>
                ) : genreData.genres && genreData.genres.length > 0 ? (
                  genreData.genres.map((item, index) => (
                    <tr key={item._id}>
                      <td>{(page - 1) * 10 + (index + 1)}</td>
                      <td>{item.name}</td>
                      <td>{item.slug}</td>
                      <td>
                        <Button variant="warning" size="sm" onClick={() => {
                          setSelectedGenre(item);
                          setShowUpdateModal(true);
                        }}><FaEdit /></Button>
                      </td>
                      <td>
                        <Button variant="danger" size="sm" onClick={() => {
                          setGenreDelete(item);
                          setShowModal(true);
                        }}><FaTrashAlt /></Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={5} className="text-center">Không có thể loại nào.</td></tr>
                )}
              </tbody>
            </Table>
            {genreData.totalPage > 1 && (
              <div className="admin-content-pagination">
                <PaginationBookStore
                  totalPage={genreData.totalPage}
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

export default GenreList;