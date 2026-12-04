import React, { useState, useEffect } from "react";
import {
  Layers,
  Plus,
  RefreshCw,
  AlertCircle,
  BookPlus,
  ChevronDown,
  ChevronUp,
  Trash2,
} from "lucide-react";
import { adminApi } from "../../api";
import { useToast } from "../../context/ToastContext";

const formatBindingLabel = (bindingType, withIcon = false) => {
  const normalized = String(bindingType || "").toUpperCase();
  if (normalized === "PAPERBACK") return withIcon ? "📖 Bìa Mềm" : "Bìa Mềm";
  if (normalized === "HARDCOVER") return withIcon ? "📕 Bìa Cứng" : "Bìa Cứng";
  return withIcon ? "📦 Sản Phẩm" : "Sản Phẩm";
};

const INITIAL_PRODUCT_FORM = {
  name: "",
  sku: "",
  isbn13: "",
  category_id: "",
  author_id: "",
  publisher_id: "",
  unit_price: 120000,
  weight_gram: 350,
  stock_on_hand: 20,
  publish_year: 2026,
  binding_type: "PAPERBACK",
  description: "",
};

export default function InventoryRestockTab() {
  const { showToast } = useToast();
  const [inventory, setInventory] = useState([]);
  const [selectedEditionId, setSelectedEditionId] = useState("");
  const [restockQty, setRestockQty] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [catalogMeta, setCatalogMeta] = useState({
    categories: [],
    authors: [],
    publishers: [],
  });
  const [productForm, setProductForm] = useState(INITIAL_PRODUCT_FORM);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchInventory = () => {
    setIsLoading(true);
    adminApi
      .getInventory()
      .then((data) => {
        const items = data.inventory || [];
        setInventory(items);
        if (items.length > 0) {
          const stillExists = items.some(
            (it) => String(it.product_id) === String(selectedEditionId),
          );
          if (!selectedEditionId || !stillExists) {
            setSelectedEditionId(items[0].product_id);
          }
        } else {
          setSelectedEditionId("");
        }
      })
      .catch((err) => showToast("Lỗi tải tồn kho: " + err.message, "error"))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchInventory();
    adminApi
      .getCatalogMeta()
      .then((meta) => {
        setCatalogMeta(meta);
        setProductForm((prev) => ({
          ...prev,
          category_id:
            prev.category_id || meta.categories?.[0]?.category_id || "",
          author_id: prev.author_id || meta.authors?.[0]?.author_id || "",
          publisher_id:
            prev.publisher_id || meta.publishers?.[0]?.publisher_id || "",
        }));
      })
      .catch(() => {});
  }, []);

  const handleCreateProductSubmit = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const payload = {
        ...productForm,
        category_id: parseInt(productForm.category_id, 10),
        author_id: productForm.author_id
          ? parseInt(productForm.author_id, 10)
          : null,
        publisher_id: productForm.publisher_id
          ? parseInt(productForm.publisher_id, 10)
          : null,
        unit_price: parseInt(productForm.unit_price, 10),
        weight_gram: parseInt(productForm.weight_gram, 10),
        stock_on_hand: parseInt(productForm.stock_on_hand, 10),
        publish_year: parseInt(productForm.publish_year, 10),
      };
      const res = await adminApi.createProduct(payload);
      showToast(
        `${res.message} (Danh mục hiện có ${res.category_active_product_count} sản phẩm mở bán)`,
        "success",
      );
      setProductForm((prev) => ({
        ...INITIAL_PRODUCT_FORM,
        category_id: prev.category_id,
        author_id: prev.author_id,
        publisher_id: prev.publisher_id,
      }));
      setShowCreateForm(false);
      fetchInventory();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsCreating(false);
    }
  };

  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEditionId || restockQty <= 0) return;

    setIsSubmitting(true);
    try {
      await adminApi.restock(selectedEditionId, restockQty);
      showToast(
        `Đã nhập kho thành công +${restockQty} cuốn cho ấn bản!`,
        "success",
      );
      fetchInventory();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    setDeletingId(productId);
    try {
      const res = await adminApi.deleteProduct(productId);
      showToast(res.message || "Đã xóa sản phẩm!", "success");
      setConfirmDeleteId(null);
      fetchInventory();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Create New Product Form */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <BookPlus className="w-5 h-5 text-crimson-700" />
            <div>
              <h3 className="font-serif-title font-bold text-base text-stone-900">
                Thêm Sản Phẩm Sách Mới Vào Danh Mục
              </h3>
              <p className="text-[11px] text-stone-500">
                Khởi tạo sản phẩm mới và gắn vào thể loại (Category.add_product)
              </p>
            </div>
          </div>
          {showCreateForm ? (
            <ChevronUp className="w-5 h-5 text-stone-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-stone-400" />
          )}
        </button>

        {showCreateForm && (
          <form
            onSubmit={handleCreateProductSubmit}
            className="mt-4 pt-4 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Tên Sách *
              </label>
              <input
                type="text"
                required
                placeholder="VD: Thiết Kế Hệ Thống Hướng Miền"
                value={productForm.name}
                onChange={(e) =>
                  setProductForm({ ...productForm, name: e.target.value })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Mã SKU *
              </label>
              <input
                type="text"
                required
                placeholder="VD: BH-NEW-001"
                value={productForm.sku}
                onChange={(e) =>
                  setProductForm({ ...productForm, sku: e.target.value })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                ISBN-13 (978/979...) *
              </label>
              <input
                type="text"
                required
                placeholder="9786041234567"
                value={productForm.isbn13}
                onChange={(e) =>
                  setProductForm({ ...productForm, isbn13: e.target.value })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Danh Mục *
              </label>
              <select
                value={productForm.category_id}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    category_id: e.target.value,
                  })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              >
                {catalogMeta.categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.category_name} ({c.product_count} sp)
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Tác Giả
              </label>
              <select
                value={productForm.author_id}
                onChange={(e) =>
                  setProductForm({ ...productForm, author_id: e.target.value })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              >
                {catalogMeta.authors.map((a) => (
                  <option key={a.author_id} value={a.author_id}>
                    {a.author_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Nhà Xuất Bản
              </label>
              <select
                value={productForm.publisher_id}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    publisher_id: e.target.value,
                  })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              >
                {catalogMeta.publishers.map((p) => (
                  <option key={p.publisher_id} value={p.publisher_id}>
                    {p.publisher_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Giá Bán (VNĐ) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={productForm.unit_price}
                onChange={(e) =>
                  setProductForm({ ...productForm, unit_price: e.target.value })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Nặng (gram) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={productForm.weight_gram}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    weight_gram: e.target.value,
                  })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Tồn Đầu *
              </label>
              <input
                type="number"
                min="0"
                required
                value={productForm.stock_on_hand}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    stock_on_hand: e.target.value,
                  })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Loại Bìa
              </label>
              <select
                value={productForm.binding_type}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    binding_type: e.target.value,
                  })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              >
                <option value="PAPERBACK">Bìa Mềm (Paperback)</option>
                <option value="HARDCOVER">Bìa Cứng (Hardcover)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Năm XB
              </label>
              <input
                type="number"
                min="1900"
                max="2100"
                value={productForm.publish_year}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    publish_year: e.target.value,
                  })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-9">
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Mô Tả Ngắn
              </label>
              <input
                type="text"
                placeholder="Giới thiệu nội dung sách..."
                value={productForm.description}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    description: e.target.value,
                  })
                }
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
              />
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-2 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition shadow disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <BookPlus className="w-4 h-4" />
                <span>{isCreating ? "Đang Tạo..." : "Thêm Sản Phẩm"}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Restock Form */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 pb-3 mb-4 border-b border-stone-100">
          <Plus className="w-5 h-5 text-crimson-700" />
          <h3 className="font-serif-title font-bold text-base text-stone-900">
            Lập Phiếu Nhập Kho Ấn Bản Mới (UC12)
          </h3>
        </div>

        <form
          onSubmit={handleRestockSubmit}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-7">
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              Chọn Tựa Sách & Quy Cách Ấn Bản (SKU):
            </label>
            <select
              value={selectedEditionId}
              onChange={(e) => setSelectedEditionId(e.target.value)}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-800 font-medium focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
            >
              {inventory.map((item) => (
                <option key={item.product_id} value={item.product_id}>
                  {item.name} ({formatBindingLabel(item.binding_type)}) - SKU:{" "}
                  {item.sku}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              Số Lượng Nhập (Cuốn):
            </label>
            <input
              type="number"
              min="1"
              max="500"
              value={restockQty}
              onChange={(e) => setRestockQty(parseInt(e.target.value, 10) || 1)}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-crimson-700/20"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2 px-4 rounded-xl bg-crimson-700 hover:bg-crimson-800 text-white text-xs font-bold transition shadow disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{isSubmitting ? "Đang Nhập..." : "Nhập Kho"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3-State Inventory Table */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-serif-title font-bold text-base text-stone-900">
              Kiểm Soát Tồn Kho 3 Trạng Thái Thời Gian Thực
            </h3>
            <p className="text-xs text-stone-500">
              Tồn thực tế = Tồn giữ chỗ 15 phút + Tồn khả dụng (Invariant Check)
            </p>
          </div>
          <button
            onClick={fetchInventory}
            className="p-2 text-stone-500 hover:text-crimson-700 rounded-lg hover:bg-stone-50 transition"
            title="Làm mới"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-xs text-stone-500">
            Đang đồng bộ số liệu tồn kho...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-400 font-semibold uppercase text-[10px]">
                  <th className="py-3 px-2">SKU</th>
                  <th className="py-3 px-2">Tác Phẩm & Quy Cách</th>
                  <th className="py-3 px-2 text-center">Tồn Thực Tế</th>
                  <th className="py-3 px-2 text-center">Đang Giữ Chỗ (15p)</th>
                  <th className="py-3 px-2 text-center">Khả Dụng Bán</th>
                  <th className="py-3 px-2 text-center">Trạng Thái</th>
                  <th className="py-3 px-2 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {inventory.map((item) => {
                  const isLowStock = (item.available_stock || 0) <= 2;
                  const isConfirming = confirmDeleteId === item.product_id;
                  const isDeleting = deletingId === item.product_id;
                  return (
                    <tr
                      key={item.product_id}
                      className="hover:bg-stone-50/70 transition"
                    >
                      <td className="py-3 px-2 font-mono font-bold text-stone-700">
                        {item.sku}
                      </td>
                      <td className="py-3 px-2">
                        <span className="font-bold text-stone-900 block">
                          {item.name}
                        </span>
                        <span className="text-[10px] text-stone-500">
                          {formatBindingLabel(item.binding_type, true)} •{" "}
                          {item.weight_gram}g
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center font-bold text-stone-800">
                        {item.stock_on_hand}
                      </td>
                      <td className="py-3 px-2 text-center font-bold text-amber-600">
                        {item.stock_reserved || 0}
                      </td>
                      <td className="py-3 px-2 text-center font-bold text-emerald-700 text-sm">
                        {item.available_stock}
                      </td>
                      <td className="py-3 px-2 text-center">
                        {isLowStock ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                            Sắp Hết
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Dồi Dào
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2 text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() =>
                                handleDeleteProduct(item.product_id)
                              }
                              className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition disabled:opacity-50"
                            >
                              {isDeleting ? "Đang xóa..." : "Xác nhận"}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 text-[11px] font-bold transition disabled:opacity-50"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.product_id)}
                            aria-label={`Xóa ${item.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 font-semibold text-[11px] transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
