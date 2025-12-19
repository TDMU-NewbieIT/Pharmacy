"use client";

import { useState } from "react";
import useProducts from "@/hooks/useProducts";
import { Trash2, Edit2, Plus, XCircle, AlertTriangle, List, CheckCircle, Package } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ProductTable() {
  const { products, createProduct, updateProduct, deleteProduct, batchDeleteProducts, batchUpdateProducts } =
    useProducts();

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [unit, setUnit] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const filtered = (products ?? []).filter(
    (p: any) =>
      (p?.name ?? "").toLowerCase().includes((search ?? "").toLowerCase()) &&
      (unit ? p.unit === unit : true)
  );

  const getPageList = (total: number, current: number) => {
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

  const start = (page - 1) * limit;
  const end = start + limit;
  const display = filtered.slice(start, end);
  const totalPages = Math.ceil(filtered.length / limit);

  const submit = async (e: any) => {
    e.preventDefault();
    const form = new FormData();
    form.append("name", e.target.name.value);
    form.append("desc", e.target.desc.value);
    form.append("price", e.target.price.value);
    form.append("unit", e.target.unit.value);
    form.append("discount", e.target.discount.value);
    if (e.target.image.files[0]) form.append("image", e.target.image.files[0]);

    if (editing) {
      await updateProduct(editing._id, form, true);
    } else {
      await createProduct(form, true);
    }

    setShowForm(false);
    setEditing(null);
  };

  const handleBatchDelete = async () => {
    if (selectedProductIds.length === 0) return;
    if (confirm(`Bạn có chắc muốn xóa ${selectedProductIds.length} sản phẩm đã chọn?`)) {
      await batchDeleteProducts(selectedProductIds);
      setSelectedProductIds([]);
    }
  };

  const handleBatchUpdateDiscount = async () => {
    const discount = prompt("Nhập % giảm giá áp dụng cho các sản phẩm đã chọn:");
    if (discount !== null) {
      const d = parseInt(discount);
      if (!isNaN(d) && d >= 0 && d <= 100) {
        await batchUpdateProducts(selectedProductIds, { discount: d });
        setSelectedProductIds([]);
      } else {
        alert("Vui lòng nhập số từ 0 đến 100");
      }
    }
  };

  return (
    <div className="p-8 bg-slate-50/30 min-h-screen space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-8">
        <div>
          <h2 className="text-4xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-xl text-white shadow-lg shadow-emerald-100">
              <Plus size={24} />
            </div>
            Quản lý Sản phẩm
          </h2>
          <p className="text-slate-500 font-bold mt-2 uppercase tracking-widest text-[10px]">Cập nhật và quản lý kho dược phẩm hệ thống</p>
        </div>

        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="bg-emerald-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 shadow-xl shadow-emerald-100 hover:bg-emerald-700 hover:-translate-y-1 transition-all active:scale-95 cursor-pointer"
        >
          <Plus size={18} /> Thêm sản phẩm mới
        </button>
      </div>


      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/70 backdrop-blur-md p-6 rounded-3xl shadow-xl border border-white/50"
      >
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-6">
          <div className="relative flex-1 group">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <input
              className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-bold text-slate-700 placeholder:text-slate-400"
              placeholder="Tìm kiếm theo tên thuốc, thành phần..."
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100/50">
              <span className="pl-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Đơn vị</span>
              <select
                className="bg-white border-none rounded-xl py-2 px-4 text-xs font-bold text-slate-600 focus:ring-0 shadow-sm cursor-pointer"
                onChange={(e) => setUnit(e.target.value)}
              >
                <option value="">Tất cả</option>
                <option value="Vỉ">Vỉ</option>
                <option value="Hộp">Hộp</option>
                <option value="Chai">Chai</option>
                <option value="Gói">Gói</option>
              </select>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100/50">
              <span className="pl-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Hiển thị</span>
              <select
                className="bg-white border-none rounded-xl py-2 px-4 text-xs font-bold text-slate-600 focus:ring-0 shadow-sm cursor-pointer"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={5}>5 mục</option>
                <option value={10}>10 mục</option>
                <option value={20}>20 mục</option>
                <option value={50}>50 mục</option>
              </select>
            </div>
          </div>
        </div>
      </motion.div>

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
                      checked={display.length > 0 && selectedProductIds.length === display.length}
                      onChange={() => {
                        if (selectedProductIds.length === display.length) {
                          setSelectedProductIds([]);
                        } else {
                          setSelectedProductIds(display.map((p: any) => p._id));
                        }
                      }}
                      className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500 transition-all cursor-pointer"
                    />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sản phẩm</span>
                  </div>
                </th>
                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Giá niêm yết</th>
                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Ưu đãi</th>
                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Đơn vị</th>
                <th className="px-6 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-50">
              {display.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-300">
                    <div className="flex flex-col items-center gap-2">
                      <Plus size={48} strokeWidth={1} />
                      <p className="text-sm font-bold uppercase tracking-widest">Không có dữ liệu</p>
                    </div>
                  </td>
                </tr>
              ) : (
                display.map((p: any) => (
                  <tr key={p._id} className={`hover:bg-slate-50/50 transition-all duration-300 group ${selectedProductIds.includes(p._id) ? 'bg-emerald-50/30' : ''}`}>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center gap-4">
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(p._id)}
                          onChange={() => {
                            const newSelected = selectedProductIds.includes(p._id)
                              ? selectedProductIds.filter(id => id !== p._id)
                              : [...selectedProductIds, p._id];
                            setSelectedProductIds(newSelected);
                          }}
                          className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500 transition-all cursor-pointer"
                        />
                        <div className="relative w-16 h-16 rounded-2xl overflow-hidden shadow-lg border border-slate-100 bg-white">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-full h-full object-contain p-2 group-hover:scale-110 transition-transform duration-500"
                          />
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-800">{p.name}</div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Mã thuốc: {p._id.slice(-6).toUpperCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                      <div className="text-sm font-black text-emerald-600">
                        {(p.price - (p.price * p.discount) / 100).toLocaleString()}₫
                      </div>
                      {p.discount > 0 && (
                        <div className="text-[10px] text-slate-400 font-bold line-through mt-0.5">
                          {p.price.toLocaleString()}₫
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                      {p.discount > 0 ? (
                        <span className="px-3 py-1 bg-rose-50 text-rose-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-rose-100 shadow-sm">
                          -{p.discount}%
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Không</span>
                      )}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-center">
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-slate-200 shadow-sm">
                        {p.unit}
                      </span>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2 opacity-40 group-hover:opacity-100 transition-all">
                        <button
                          className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-800 hover:text-white transition-all shadow-sm"
                          onClick={() => {
                            setEditing(p);
                            setShowForm(true);
                          }}
                          title="Chỉnh sửa sản phẩm"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="p-3 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                          onClick={() => setDeleting(p)}
                          title="Xóa sản phẩm"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Section */}
        {totalPages > 1 && (
          <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Trang {page} / {totalPages} • Tổng {filtered.length} sản phẩm</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-emerald-600 hover:border-emerald-200 disabled:opacity-30 disabled:hover:text-slate-400 disabled:hover:border-slate-200 transition-all shadow-sm cursor-pointer"
                onClick={() => setPage(1)}
                disabled={page === 1}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
                </svg>
              </button>

              <button
                className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-emerald-600 hover:border-emerald-200 disabled:opacity-30 transition-all shadow-sm cursor-pointer"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                </svg>
              </button>

              <div className="flex items-center gap-1 mx-2">
                {getPageList(totalPages, page).map((item, idx) =>
                  item === "..." ? (
                    <span key={`dot-${idx}`} className="px-2 text-slate-300 font-bold">...</span>
                  ) : (
                    <button
                      key={`page-${item}-${idx}`}
                      onClick={() => setPage(item as number)}
                      className={`w-10 h-10 rounded-xl font-black text-xs transition-all tracking-tighter ${page === item
                        ? "bg-slate-800 text-white shadow-lg"
                        : "bg-white border border-slate-200 text-slate-500 hover:border-emerald-200 hover:text-emerald-600 shadow-sm"
                        }`}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>

              <button
                className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-emerald-600 hover:border-emerald-200 disabled:opacity-30 transition-all shadow-sm cursor-pointer"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                </svg>
              </button>

              <button
                className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-emerald-600 hover:border-emerald-200 disabled:opacity-30 transition-all shadow-sm cursor-pointer"
                onClick={() => setPage(totalPages)}
                disabled={page === totalPages}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m5.25 4.5 7.5 7.5-7.5 7.5m6-15 7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {/* Form Modal */}
      {
        showForm && (
          <div className="fixed inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-md z-50 p-4">
            <form
              onSubmit={submit}
              className="bg-white p-8 rounded-[2rem] w-full max-w-lg shadow-2xl border border-white/50 space-y-6 overflow-y-auto max-h-[90vh]"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">
                    {editing ? "Cập nhật sản phẩm" : "Thêm mới sản phẩm"}
                  </h2>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Vui lòng điền đầy đủ các thông tin bên dưới</p>
                </div>
                <button onClick={() => setShowForm(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400">
                  <XCircle size={24} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tên sản phẩm</label>
                  <input
                    name="name"
                    defaultValue={editing?.name}
                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-bold text-slate-700 placeholder:text-slate-300"
                    placeholder="Nhập tên thuốc hoặc sản phẩm..."
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mô tả ngắn</label>
                  <textarea
                    name="desc"
                    defaultValue={editing?.desc}
                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-bold text-slate-700 placeholder:text-slate-300 min-h-[100px]"
                    placeholder="Công dụng, liều dùng, lưu ý..."
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Giá bán (VNĐ)</label>
                    <input
                      name="price"
                      defaultValue={editing?.price}
                      type="number"
                      className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-black text-slate-700"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Giảm giá (%)</label>
                    <input
                      name="discount"
                      defaultValue={editing?.discount}
                      type="number"
                      className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-black text-slate-700"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Đơn vị</label>
                    <select
                      name="unit"
                      defaultValue={editing?.unit || "Hộp"}
                      className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-bold text-slate-700 cursor-pointer"
                    >
                      <option value="Vỉ">Vỉ</option>
                      <option value="Hộp">Hộp</option>
                      <option value="Chai">Chai</option>
                      <option value="Gói">Gói</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Hình ảnh</label>
                    <div className="relative">
                      <input
                        name="image"
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        required={!editing}
                        onChange={(e) => {
                          const file = e.target.files && e.target.files.length > 0 ? e.target.files[0] : null;
                          setSelectedFile(file);
                        }}
                      />
                      <div className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-400 truncate">
                        {selectedFile ? selectedFile.name : (editing ? "Thay đổi ảnh..." : "Chọn tệp ảnh...")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button className="flex-1 px-4 py-5 bg-slate-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition-all shadow-xl active:scale-95 cursor-pointer">
                  {editing ? "Cập nhật" : "Lưu sản phẩm"}
                </button>
              </div>
            </form>
          </div>
        )
      }

      {/* Delete Confirmation Modal */}
      {
        deleting && (
          <div className="fixed inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-md z-50 p-4">
            <div className="bg-white p-10 rounded-[2rem] w-full max-w-sm text-center shadow-2xl border border-white/50">
              <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-rose-100">
                <AlertTriangle size={40} />
              </div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-2">Xác nhận xóa</h2>
              <p className="text-sm font-bold text-slate-400 mb-8 leading-relaxed">
                Bạn có chắc chắn muốn xóa sản phẩm <span className="text-slate-800 underline decoration-rose-300 decoration-4">{deleting.name}</span>? <br /> Hành động này không thể hoàn tác.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setDeleting(null)}
                  className="flex-1 px-4 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  onClick={async () => {
                    await deleteProduct(deleting._id);
                    setDeleting(null);
                  }}
                  className="flex-1 px-4 py-4 bg-rose-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-500 transition-all shadow-xl shadow-rose-100 active:scale-95 cursor-pointer"
                >
                  Xóa ngay
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* Floating Batch Action Bar */}
      <AnimatePresence>
        {selectedProductIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur-xl border border-white/10 px-8 py-5 rounded-[2.5rem] shadow-2xl flex items-center gap-8 min-w-[500px]"
          >
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-white/50">Đã chọn</span>
              <span className="text-xl font-black text-white">{selectedProductIds.length} <span className="text-xs font-bold text-white/40">sản phẩm</span></span>
            </div>
            <div className="h-10 w-[1px] bg-white/10" />
            <div className="flex items-center gap-3">
              <button
                onClick={handleBatchUpdateDiscount}
                className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
              >
                Cập nhật ưu đãi
              </button>
              <button
                onClick={handleBatchDelete}
                className="flex items-center gap-2 px-6 py-3 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all"
              >
                Xóa hàng loạt
              </button>
              <button
                onClick={() => setSelectedProductIds([])}
                className="px-6 py-3 text-white/40 font-black text-xs uppercase tracking-widest hover:text-white transition-colors"
              >
                Hủy
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div >
  );
}
