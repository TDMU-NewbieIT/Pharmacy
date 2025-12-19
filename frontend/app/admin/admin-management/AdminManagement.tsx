"use client";
import React from "react";
import {
  User,
  Shield,
  Search,
  Trash,
  Pencil,
  Plus,
  X,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Calendar,
  MapPin,
  UserCircle,
  Hash,
  IdCard,
} from "lucide-react";
import { useAdminManagement } from "@/app/admin/hooks/useAdmin";

export default function AdminManagement() {
  const {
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
  } = useAdminManagement();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
        <p className="ml-4 text-xl text-gray-600">Đang tải dữ liệu...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl md:text-3xl font-bold flex items-center text-gray-800">
          <Shield className="mr-3 text-green-600" size={28} />
          Quản lý Admin & Nhân viên
        </h1>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên, email, mã..."
              className="pl-9 pr-3 py-2 border rounded-lg w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
          >
            <Plus size={18} />
            Thêm tài khoản
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-700 font-medium">Quản trị viên</p>
              <p className="text-2xl font-bold text-red-800">{adminList.length}</p>
            </div>
            <Shield className="text-red-600" size={28} />
          </div>
        </div>
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-700 font-medium">Nhân viên</p>
              <p className="text-2xl font-bold text-blue-800">{employeeList.length}</p>
            </div>
            <User className="text-blue-600" size={28} />
          </div>
        </div>
        <div className="bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-purple-700 font-medium">Nam</p>
              <p className="text-2xl font-bold text-purple-800">
                {genderStats.maleCount}
              </p>
            </div>
            <UserCircle className="text-purple-600" size={28} />
          </div>
        </div>
        <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700 font-medium">Tổng số</p>
              <p className="text-2xl font-bold text-green-800">{adminList.length + employeeList.length}</p>
            </div>
            <Hash className="text-green-600" size={28} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white shadow-lg rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-red-50 to-red-100 border-b">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-red-700 flex items-center">
                <Shield className="mr-2" size={20} />
                Quản trị viên
                <span className="ml-2 bg-red-200 text-red-800 text-xs px-2 py-1 rounded-full">
                  {adminList.length}
                </span>
              </h2>
              <div className="text-xs text-red-600 font-medium">
                Mã: AD001 - AD{adminList.length.toString().padStart(3, '0')}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thông tin
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Chi tiết
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {adminList.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-red-100 rounded-full flex items-center justify-center">
                          <Shield className="h-5 w-5 text-red-600" />
                        </div>
                        <div className="ml-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold bg-red-100 text-red-800 px-2 py-1 rounded">
                              {getDisplayId(user)}
                            </span>
                            <div className="text-sm font-medium text-gray-900">
                              {user.name}
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            <span className={`px-1.5 py-0.5 rounded ${
                              user.gender === 'male' ? 'bg-blue-100 text-blue-800' :
                              user.gender === 'female' ? 'bg-pink-100 text-pink-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {user.gender === 'male' ? 'Nam' : 
                               user.gender === 'female' ? 'Nữ' : 
                               user.gender === 'other' ? 'Khác' : 'Chưa cập nhật'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <div className="text-xs text-gray-900 flex items-center">
                          <Mail size={12} className="mr-2 text-gray-400" />
                          {user.email}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center">
                          <Phone size={12} className="mr-2 text-gray-400" />
                          {user.phone || "N/A"}
                        </div>
                        {user.birthDate && (
                          <div className="text-xs text-gray-500 flex items-center">
                            <Calendar size={12} className="mr-2 text-gray-400" />
                            {new Date(user.birthDate).toLocaleDateString('vi-VN')}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="px-3 py-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors flex items-center gap-1 text-xs"
                          title="Chỉnh sửa"
                        >
                          <Pencil size={12} />
                          Sửa
                        </button>
                        <button
                          onClick={() => confirmDelete(user._id, user.name, getDisplayId(user))}
                          className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors flex items-center gap-1 text-xs"
                          title="Xóa"
                        >
                          <Trash size={12} />
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {adminList.length === 0 && (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={3}>
                      <div className="flex flex-col items-center justify-center">
                        <Shield className="h-10 w-10 text-gray-300 mb-2" />
                        <p className="text-sm">Chưa có quản trị viên</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white shadow-lg rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-blue-100 border-b">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-blue-700 flex items-center">
                <User className="mr-2" size={20} />
                Nhân viên
                <span className="ml-2 bg-blue-200 text-blue-800 text-xs px-2 py-1 rounded-full">
                  {employeeList.length}
                </span>
              </h2>
              <div className="text-xs text-blue-600 font-medium">
                Mã: NV001 - NV{employeeList.length.toString().padStart(3, '0')}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thông tin
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Chi tiết
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {employeeList.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="ml-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              {getDisplayId(user)}
                            </span>
                            <div className="text-sm font-medium text-gray-900">
                              {user.name}
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            <span className={`px-1.5 py-0.5 rounded ${
                              user.gender === 'male' ? 'bg-blue-100 text-blue-800' :
                              user.gender === 'female' ? 'bg-pink-100 text-pink-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {user.gender === 'male' ? 'Nam' : 
                               user.gender === 'female' ? 'Nữ' : 
                               user.gender === 'other' ? 'Khác' : 'Chưa cập nhật'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <div className="text-xs text-gray-900 flex items-center">
                          <Mail size={12} className="mr-2 text-gray-400" />
                          {user.email}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center">
                          <Phone size={12} className="mr-2 text-gray-400" />
                          {user.phone || "N/A"}
                        </div>
                        {user.birthDate && (
                          <div className="text-xs text-gray-500 flex items-center">
                            <Calendar size={12} className="mr-2 text-gray-400" />
                            {new Date(user.birthDate).toLocaleDateString('vi-VN')}
                          </div>
                        )}
                        {user.address && (
                          <div className="text-xs text-gray-500 flex items-center">
                            <MapPin size={12} className="mr-2 text-gray-400" />
                            <span className="truncate max-w-[120px]" title={user.address}>
                              {user.address}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="px-3 py-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors flex items-center gap-1 text-xs"
                          title="Chỉnh sửa"
                        >
                          <Pencil size={12} />
                          Sửa
                        </button>
                        <button
                          onClick={() => confirmDelete(user._id, user.name, getDisplayId(user))}
                          className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors flex items-center gap-1 text-xs"
                          title="Xóa"
                        >
                          <Trash size={12} />
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {employeeList.length === 0 && (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={3}>
                      <div className="flex flex-col items-center justify-center">
                        <User className="h-10 w-10 text-gray-300 mb-2" />
                        <p className="text-sm">Chưa có nhân viên</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-3">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-white flex items-center">
                  {isEditing ? (
                    <>
                      <Pencil className="mr-2" size={20} />
                      Chỉnh sửa tài khoản
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2" size={20} />
                      Thêm tài khoản mới
                    </>
                  )}
                </h3>
                <button
                  onClick={handleCloseModal}
                  className="text-white hover:bg-white/20 p-1 rounded-full"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {isEditing && form.code && (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <IdCard className="text-gray-600 mr-2" size={18} />
                    <span className="text-sm font-medium text-gray-700">Mã:</span>
                  </div>
                  <span className={`font-mono font-bold text-lg px-3 py-1 rounded border ${
                    form.role === 'admin' ? 'bg-red-100 text-red-800 border-red-200' :
                    form.role === 'employee' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                    'bg-gray-100 text-gray-800 border-gray-200'
                  }`}>
                    {form.code}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <User className="inline mr-2" size={14} />
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Nhập họ và tên"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Mail className="inline mr-2" size={14} />
                    Email *
                  </label>
                  <input
                    type="email"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Nhập email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Phone className="inline mr-2" size={14} />
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Nhập số điện thoại"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Lock className="inline mr-2" size={14} />
                    Mật khẩu {isEditing && "(Bỏ trống nếu không đổi)"}
                    {!isEditing && " *"}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder={isEditing ? "Nhập mật khẩu mới" : "Nhập mật khẩu"}
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      required={!isEditing}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Calendar className="inline mr-2" size={14} />
                    Ngày sinh
                  </label>
                  <input
                    type="date"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    value={form.birthDate}
                    onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <UserCircle className="inline mr-2" size={14} />
                    Giới tính
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    value={form.gender}
                    onChange={(e) =>
                      setForm({ ...form, gender: e.target.value as "male" | "female" | "other" | "" })
                    }
                  >
                    <option value="">Chọn giới tính</option>
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="other">Khác</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Shield className="inline mr-2" size={14} />
                    Vai trò *
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    value={form.role}
                    onChange={(e) => {
                      const newRole = e.target.value as "admin" | "employee";
                      setForm({
                        ...form,
                        role: newRole,
                        address: newRole === "employee" ? form.address : ""
                      });
                    }}
                    required
                  >
                    <option value="employee">Nhân viên</option>
                    <option value="admin">Quản trị viên</option>
                  </select>
                </div>

                {form.role === "employee" && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <MapPin className="inline mr-2" size={14} />
                      Địa chỉ (chỉ dành cho nhân viên)
                    </label>
                    <textarea
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Nhập địa chỉ đầy đủ"
                      rows={2}
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                )}
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-600 text-sm">{formError}</p>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <button
                  onClick={handleCloseModal}
                  className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                >
                  Hủy bỏ
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition-colors flex items-center justify-center gap-1 text-sm"
                >
                  {isEditing ? (
                    <>
                      <Pencil size={16} />
                      Cập nhật
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Tạo tài khoản
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-xl shadow-xl overflow-hidden">
            <div className="p-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <Trash className="h-8 w-8 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Xác nhận xóa
                </h3>
                <div className="mb-4 p-3 bg-gray-50 rounded-lg w-full">
                  <div className="font-mono font-bold text-center text-lg mb-1">
                    {deleteModal.code}
                  </div>
                  <div className="text-center font-medium text-gray-900">
                    {deleteModal.name}
                  </div>
                </div>
                <p className="text-gray-600 mb-6">
                  Bạn có chắc chắn muốn xóa tài khoản này?
                  <br />
                  <span className="text-red-600 font-medium">Hành động này không thể hoàn tác!</span>
                </p>
                <div className="flex gap-3 w-full">
                  <button
                    onClick={() => setDeleteModal({ show: false, id: "", name: "", code: "" })}
                    className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    onClick={() => handleDelete(deleteModal.id)}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-lg transition-colors"
                  >
                    Xác nhận xóa
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}