import { useState, useEffect, useCallback } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/users";

interface UserPayload {
  name: string;
  email: string;
  role: string;
  phone?: string;
  birthDate?: string;
  gender?: string;
  address?: string;
  password?: string;
  code?: string;
}

export const useAdminManagement = () => {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteModal, setDeleteModal] = useState({
    show: false,
    id: "",
    name: "",
    code: "",
  });
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    _id: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    birthDate: "",
    gender: "",
    role: "employee",
    address: "",
    code: "",
  });
  const [formError, setFormError] = useState("");

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔄 Đang fetch dữ liệu từ:", `${API_BASE_URL}`);
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || sessionStorage.getItem("token")
          : null;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(API_BASE_URL, {
        method: "GET",
        headers: headers,
        credentials: "include",
      });

      console.log(" Response status:", response.status);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          console.error("Lỗi 401/403: Cần đăng nhập lại.");
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Server trả về non-JSON:", text.substring(0, 200));
        throw new Error("Server trả về non-JSON response");
      }

      const data = await response.json();
      console.log("Dữ liệu nhận được:", data);

      if (data.success && Array.isArray(data.data)) {
        setUsers(data.data);
      } else if (Array.isArray(data)) {
        setUsers(data);
      } else {
        console.warn("Dữ liệu không đúng định dạng:", data);
        setUsers([]);
      }
    } catch (error) {
      console.error("Lỗi fetch users:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = users.filter((user) => {
    if (!searchTerm.trim()) return true;

    const searchLower = searchTerm.toLowerCase();
    return (
      (user.name && user.name.toLowerCase().includes(searchLower)) ||
      (user.email && user.email.toLowerCase().includes(searchLower)) ||
      (user.phone && user.phone.includes(searchTerm)) ||
      (user.code && user.code.toLowerCase().includes(searchLower))
    );
  });

  const adminList = filteredUsers.filter((user) => user.role === "admin");
  const employeeList = filteredUsers.filter((user) => user.role === "employee");

  const genderStats = {
    maleCount: users.filter((u) => u.gender === "male").length,
    femaleCount: users.filter((u) => u.gender === "female").length,
    otherCount: users.filter((u) => u.gender === "other").length,
  };

  const getDisplayId = (user: any) => {
    if (user.code) return user.code;

    const prefix = user.role === "admin" ? "AD" : "NV";
    const id = user._id ? user._id.substring(18, 24).toUpperCase() : "000";
    return `${prefix}${id}`;
  };

  const handleEdit = (user: any) => {
    setIsEditing(true);
    setForm({
      _id: user._id,
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
      birthDate: user.birthDate
        ? new Date(user.birthDate).toISOString().split("T")[0]
        : "",
      gender: user.gender || "",
      role: user.role || "employee",
      address: user.address || "",
      code: user.code || getDisplayId(user),
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setIsEditing(false);
    setForm({
      _id: "",
      name: "",
      email: "",
      phone: "",
      password: "",
      birthDate: "",
      gender: "",
      role: "employee",
      address: "",
      code: "",
    });
    setFormError("");
    setShowPassword(false);
  };

  const validateForm = () => {
    setFormError("");

    if (!form.name.trim()) {
      setFormError("Vui lòng nhập họ tên");
      return false;
    }

    if (!form.email.trim()) {
      setFormError("Vui lòng nhập email");
      return false;
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(form.email)) {
      setFormError("Email không hợp lệ");
      return false;
    }

    if (!isEditing && !form.password.trim()) {
      setFormError("Vui lòng nhập mật khẩu");
      return false;
    }

    if (form.password.trim() && form.password.length < 6) {
      setFormError("Mật khẩu phải có ít nhất 6 ký tự");
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || sessionStorage.getItem("token")
          : null;

      const payload: UserPayload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
      };

      if (form.phone.trim()) payload.phone = form.phone.trim();
      if (form.birthDate) payload.birthDate = form.birthDate;
      if (form.gender) payload.gender = form.gender;
      if (form.role === "employee" && form.address) {
        payload.address = form.address.trim();
      }
      if (form.password.trim()) {
        payload.password = form.password;
      }


      let url, method;
      if (isEditing) {
        url = `${API_BASE_URL}/${form._id}`;
        method = "PUT";
      } else {
        url = `${API_BASE_URL}`;
        method = "POST";
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
          const errorMessage =
            errorData.message ||
            "Bạn cần đăng nhập lại hoặc không có quyền thực hiện thao tác này.";
          throw new Error(`Lỗi xác thực/phân quyền: ${errorMessage}`);
        }

        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
      }

      const data = await response.json();
      console.log("Save response:", data);

      alert(isEditing ? "Cập nhật thành công!" : "Tạo tài khoản thành công!");
      fetchUsers();
      handleCloseModal();
    } catch (error: any) {
      console.error("Lỗi khi lưu:", error);
      setFormError(error.message || "Đã xảy ra lỗi. Vui lòng thử lại sau.");
    }
  };

  const confirmDelete = (id: string, name: string, code: string) => {
    setDeleteModal({ show: true, id, name, code });
  };

  const handleDelete = async (id: string) => {
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || sessionStorage.getItem("token")
          : null;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/${id}`, {
        method: "DELETE",
        headers,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
          const errorMessage =
            errorData.message ||
            "Bạn cần đăng nhập lại hoặc không có quyền thực hiện thao tác này.";
          throw new Error(`Lỗi xác thực/phân quyền: ${errorMessage}`);
        }

        throw new Error(`HTTP error! status: ${response.status}`);
      }

      setUsers((prev) => prev.filter((user) => user._id !== id));
      setDeleteModal({ show: false, id: "", name: "", code: "" });
      alert("Xóa thành công!");
    } catch (error: any) {
      console.error("Lỗi khi xóa:", error);
      alert(error.message || "Xóa thất bại. Vui lòng thử lại sau.");
    }
  };

  return {
    loading,
    searchTerm,
    deleteModal,
    showModal,
    isEditing,
    showPassword,
    form,
    formError,
    adminList,
    employeeList,
    genderStats,
    setSearchTerm,
    setShowModal,
    setShowPassword,
    setForm,
    setDeleteModal,
    handleCloseModal,
    handleEdit,
    handleSave,
    handleDelete,
    confirmDelete,
    getDisplayId,
  };
};
