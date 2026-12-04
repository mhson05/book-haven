import React from "react";

export default function SpecsTable({ book, selectedEdition }) {
  const specs = selectedEdition?.specifications || book?.specifications || {};
  const kind = specs.kind || book?.product_kind || "BOOK";
  const weightGram =
    selectedEdition?.weight_gram ??
    selectedEdition?.weight_grams ??
    book?.weight_gram ??
    350;

  let rows;
  if (kind === "STATIONERY") {
    rows = [
      {
        label: "Thương hiệu:",
        value: specs.brand || book?.publisher_name || "Đang cập nhật",
      },
      { label: "Chất liệu:", value: specs.material || "Đang cập nhật" },
      { label: "Màu sắc:", value: specs.color || "Đang cập nhật" },
      {
        label: "Mã sản phẩm (SKU):",
        value: selectedEdition?.sku || book?.sku || "Đang cập nhật",
        mono: true,
      },
      { label: "Trọng lượng thực tế:", value: `${weightGram}g` },
      { label: "Danh mục:", value: book?.category_name || "Văn phòng phẩm" },
    ];
  } else if (kind === "COLLECTIBLE") {
    rows = [
      { label: "Xuất xứ:", value: specs.origin || "Đang cập nhật" },
      { label: "Chất liệu:", value: specs.material || "Đang cập nhật" },
      { label: "Kích thước:", value: specs.dimensions || "Đang cập nhật" },
      {
        label: "Mã sản phẩm (SKU):",
        value: selectedEdition?.sku || book?.sku || "Đang cập nhật",
        mono: true,
      },
      { label: "Trọng lượng thực tế:", value: `${weightGram}g` },
      { label: "Danh mục:", value: book?.category_name || "Đồ sưu tầm" },
    ];
  } else {
    const bindingType = specs.binding_type || selectedEdition?.binding_type;
    rows = [
      {
        label: "Nhà xuất bản:",
        value: book?.publisher_name || "NXB Trẻ / Kim Đồng",
      },
      {
        label: "Năm xuất bản:",
        value: specs.publish_year || book?.publish_year || 2023,
      },
      {
        label: "Mã chuẩn ISBN-13:",
        value:
          specs.isbn13 ||
          selectedEdition?.isbn13 ||
          selectedEdition?.isbn ||
          "Đang cập nhật",
        mono: true,
      },
      { label: "Trọng lượng thực tế:", value: `${weightGram}g` },
      {
        label: "Tác giả tác phẩm:",
        value: book?.author_name || "Đang cập nhật",
      },
      {
        label: "Quy cách ấn bản:",
        value:
          bindingType === "HARDCOVER"
            ? "Bìa Cứng cao cấp"
            : "Bìa Mềm tiêu chuẩn",
      },
    ];
  }

  return (
    <div className="bg-stone-50 rounded-2xl border border-stone-200 p-4 text-xs">
      <h4 className="font-bold text-stone-900 mb-3 uppercase tracking-wider text-[11px]">
        {kind === "BOOK"
          ? "Thông Số Kỹ Thuật Chế Tác"
          : "Thông Số Chi Tiết Sản Phẩm"}
      </h4>

      <div className="grid grid-cols-2 gap-y-2.5 gap-x-4">
        {rows.map((row) => (
          <div key={row.label}>
            <span className="text-stone-500 block text-[10px]">
              {row.label}
            </span>
            <span
              className={`font-semibold text-stone-800 ${row.mono ? "font-mono" : ""}`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
