"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Eye, Search, User as UserIcon, Users, Calendar, Mail, ShieldCheck, ChevronLeft, ChevronRight, MoreHorizontal, Trash2, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import CustomerDetailModal from "./CustomerDetailModal";

interface User {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
}

interface UserTableProps {
  totalPages?: number;
  currentPage?: number;
  totalCount?: number;
}

const getPageList = (total: number, current: number): (number | string)[] => {
  const range: (number | string)[] = [];
  const maxVisible = 4;

  if (total <= maxVisible + 2) {
    for (let i = 1; i <= total; i++) range.push(i);
  } else {
    range.push(1);
    if (current > maxVisible - 1) range.push("...");
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) range.push(i);
    if (current < total - (maxVisible - 2)) range.push("...");
    range.push(total);
  }
  return range;
};

export default function CustomerTable({
  totalPages: externalTotalPages = 1,
  currentPage: externalCurrentPage = 1,
  totalCount: externalTotalCount = 0,
}: UserTableProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState<number>(externalCurrentPage);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [totalPages, setTotalPages] = useState<number>(externalTotalPages);
  const [totalCount, setTotalCount] = useState<number>(externalTotalCount);

  const roleFilter = "user";

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `http://localhost:5000/api/users?page=${page}&limit=10&search=${searchTerm}&role=${roleFilter}`,
          {
            method: "GET",
            credentials: "include",
          }
        );

        if (res.status === 401) {
          setError("Chưa đăng nhập. Vui lòng đăng nhập để xem dữ liệu.");
          setUsers([]);
          return;
        }

        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(
            errorData.message || "Lỗi khi fetch dữ liệu người dùng"
          );
        }

        const data = await res.json();
        const apiUsers = data.data || [];
        setUsers(apiUsers);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.totalCount || 0);
      } catch (err: any) {
        setError(err.message || "Lỗi khi fetch dữ liệu");
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [page, searchTerm, roleFilter]);

  const pageList = useMemo(
    () => getPageList(totalPages, page),
    [totalPages, page]
  );

  const handlePageChange = (newPage: number) => setPage(newPage);
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const handleBatchDelete = async () => {
    if (selectedUserIds.length === 0) return;
    if (confirm(`Bạn có chắc muốn xóa ${selectedUserIds.length} khách hàng đã chọn?`)) {
      try {
        const res = await fetch(`http://localhost:5000/api/users/admin/batch`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ ids: selectedUserIds }),
        });

        if (!res.ok) throw new Error("Xóa hàng loạt thất bại");

        setUsers(prev => prev.filter(u => !selectedUserIds.includes(u._id)));
        setSelectedUserIds([]);
        alert("Đã xóa thành công!");
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  return (
    <div className="p-8 bg-slate-50/30 min-h-screen space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-8">
        <div>
          <h2 className="text-4xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-100">
              <Users size={24} />
            </div>
            Quản lý Khách hàng
          </h2>
          <p className="text-slate-500 font-bold mt-2 uppercase tracking-widest text-[10px]">Cơ sở dữ liệu người dùng và lịch sử hoạt động</p>
        </div>

        <div className="flex items-center gap-4 bg-white/70 backdrop-blur-md p-2 rounded-2xl shadow-xl border border-white/50">
          <div className="flex -space-x-2 mr-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-black text-slate-400">
                {i}
              </div>
            ))}
          </div>
          <div className="pr-4 border-r border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Đang hoạt động</p>
            <p className="text-lg font-black text-indigo-600">{totalCount.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Filter & Search Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/70 backdrop-blur-md p-6 rounded-3xl shadow-xl border border-white/50"
      >
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-6">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={20} />
            <input
              type="text"
              placeholder="Tìm kiếm theo Tên, Email hoặc Số điện thoại..."
              className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all text-sm font-bold text-slate-700 placeholder:text-slate-400"
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="px-4 py-4 bg-slate-50 rounded-2xl border border-slate-100/50 flex items-center gap-3">
              <ShieldCheck size={18} className="text-emerald-500" />
              <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Đã xác thực hệ thống</span>
            </div>
          </div>
        </div>
      </motion.div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">Đang truy xuất dữ liệu...</p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-6 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100 font-bold text-sm text-center">
          {error}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white/70 backdrop-blur-md p-8 rounded-3xl shadow-2xl border border-white/50"
      >
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/50">
              <tr>
                <th className="px-6 py-5 text-left">
                  <div className="flex items-center gap-4">
                    <input
                      type="checkbox"
                      checked={users.length > 0 && selectedUserIds.length === users.length}
                      onChange={() => {
                        if (selectedUserIds.length === users.length) {
                          setSelectedUserIds([]);
                        } else {
                          setSelectedUserIds(users.map(u => u._id));
                        }
                      }}
                      className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 transition-all cursor-pointer"
                    />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Khách hàng</span>
                  </div>
                </th>
                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Tài khoản</th>
                <th className="px-6 py-5 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Vai trò</th>
                <th className="px-6 py-5 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Ngày tham gia</th>
                <th className="px-6 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Hành động</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-50">
              {users.length > 0 ? (
                users.map((c) => (
                  <tr key={c._id} className={`hover:bg-slate-50/50 transition-all duration-300 group ${selectedUserIds.includes(c._id) ? 'bg-indigo-50/30' : ''}`}>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center gap-4">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(c._id)}
                          onChange={() => {
                            const newSelected = selectedUserIds.includes(c._id)
                              ? selectedUserIds.filter(id => id !== c._id)
                              : [...selectedUserIds, c._id];
                            setSelectedUserIds(newSelected);
                          }}
                          className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 transition-all cursor-pointer"
                        />
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-[2px] shadow-lg group-hover:rotate-6 transition-transform">
                          <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
                            <span className="text-xs font-black bg-gradient-to-br from-indigo-500 to-purple-600 bg-clip-text text-transparent">
                              {getInitials(c.name)}
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-800 uppercase tracking-tight">{c.name}</div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">UID: {c._id.slice(-8).toUpperCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Mail size={14} className="text-slate-300" />
                        <span className="text-sm font-bold">{c.email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-emerald-100 shadow-sm">
                        {c.role === 'admin' ? 'Quản trị viên' : 'Khách hàng'}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center text-sm font-bold text-slate-500">
                      <div className="flex items-center justify-center gap-2">
                        <Calendar size={14} className="text-slate-300" />
                        {new Date(c.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2 opacity-40 group-hover:opacity-100 transition-all">
                        <button
                          onClick={() => setSelectedUser(c)}
                          className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-800 hover:text-white transition-all shadow-sm"
                          title="Xem chi tiết"
                        >
                          <Eye size={16} />
                        </button>
                        <button className="p-3 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-200 hover:text-slate-600 transition-all shadow-sm">
                          <MoreHorizontal size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-300">
                    <div className="flex flex-col items-center gap-2">
                      <UserIcon size={48} strokeWidth={1} />
                      <p className="text-sm font-bold uppercase tracking-widest">Không có dữ liệu khách hàng</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Section */}
        {totalPages > 1 && (
          <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Trang {page} / {totalPages} • Tổng {totalCount} hồ sơ</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-30 transition-all shadow-sm cursor-pointer"
                onClick={() => handlePageChange(1)}
                disabled={page === 1}
              >
                <ChevronLeft size={16} strokeWidth={3} />
              </button>

              <div className="flex items-center gap-1 mx-2">
                {pageList.map((p, idx) =>
                  p === "..." ? (
                    <span key={idx} className="px-2 text-slate-300 font-bold">...</span>
                  ) : (
                    <button
                      key={idx}
                      onClick={() => handlePageChange(p as number)}
                      className={`w-10 h-10 rounded-xl font-black text-xs transition-all tracking-tighter ${p === page
                        ? "bg-slate-800 text-white shadow-lg"
                        : "bg-white border border-slate-200 text-slate-500 hover:border-indigo-200 hover:text-indigo-600 shadow-sm"
                        }`}
                    >
                      {p}
                    </button>
                  )
                )}
              </div>

              <button
                className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-indigo-600 hover:border-indigo-200 disabled:opacity-30 transition-all shadow-sm cursor-pointer"
                onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
              >
                <ChevronRight size={16} strokeWidth={3} />
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {selectedUser && (
        <CustomerDetailModal
          customer={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}

      {/* Floating Batch Action Bar */}
      <AnimatePresence>
        {selectedUserIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur-xl border border-white/10 px-8 py-5 rounded-[2.5rem] shadow-2xl flex items-center gap-8 min-w-[400px]"
          >
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-white/50">Đã chọn</span>
              <span className="text-xl font-black text-white">{selectedUserIds.length} <span className="text-xs font-bold text-white/40">khách hàng</span></span>
            </div>
            <div className="h-10 w-[1px] bg-white/10" />
            <div className="flex items-center gap-3">
              <button
                onClick={handleBatchDelete}
                className="flex items-center gap-2 px-6 py-3 bg-rose-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20"
              >
                Xóa hàng loạt
              </button>
              <button
                onClick={() => setSelectedUserIds([])}
                className="px-6 py-3 text-white/40 font-black text-xs uppercase tracking-widest hover:text-white transition-colors"
              >
                Hủy
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
