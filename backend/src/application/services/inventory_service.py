"""
Application Service: InventoryService
Điều phối nhập kho (Restock), xử lý tự động giải phóng giữ chỗ quá hạn 15 phút (Background Worker),
và nghiệp vụ xuất kho/bàn giao giao vận Drone/GHN của Quản trị viên & Thủ kho.
Tuân thủ chuẩn UML Visual Paradigm: Nhận tham số nguyên thủy, trả về trực tiếp Domain Entity Product và Order.
"""

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from ...domain.entities.book import Book
from ...domain.entities.order import Order
from ...domain.entities.product import Product
from ...domain.exceptions import (
    DroneOverweightException,
    EntityNotFoundException,
    InvalidOrderStateException,
)
from ...infrastructure.database import DatabaseSession
from ...infrastructure.repositories.product_repository import ProductRepository
from ...infrastructure.repositories.order_repository import OrderRepository
from ...infrastructure.repositories.user_repository import UserRepository
from .loyalty_helper import award_loyalty_points_for_order


class InventoryService:
    def __init__(
        self,
        session: DatabaseSession,
        product_repo: ProductRepository,
        order_repo: OrderRepository,
        user_repo: Optional[UserRepository] = None,
    ):
        self.session = session
        self.product_repo = product_repo
        self.order_repo = order_repo
        self.user_repo = user_repo or UserRepository(session)

    def get_catalog_meta(self) -> Dict[str, Any]:
        """Lấy danh sách thể loại, tác giả và nhà xuất bản phục vụ tạo sản phẩm mới."""
        return {
            "categories": self.product_repo.get_all_categories(),
            "authors": self.product_repo.get_all_authors(),
            "publishers": self.product_repo.get_all_publishers(),
        }

    def create_product(
        self,
        category_id: int,
        sku: str,
        name: str,
        unit_price: int,
        weight_gram: int,
        stock_on_hand: int,
        isbn13: str,
        publish_year: int = 2026,
        binding_type: str = "PAPERBACK",
        author_id: Optional[int] = None,
        publisher_id: Optional[int] = None,
        description: str = "",
        cover_image: str = "",
    ) -> Dict[str, Any]:
        """Tạo mới sản phẩm sách và gắn vào danh mục thông qua Category.add_product()."""
        self.session.begin_transaction()
        try:
            category = self.product_repo.get_category_by_id(int(category_id))
            if not category:
                raise EntityNotFoundException("Category", str(category_id))

            clean_binding = binding_type.strip().upper()
            if clean_binding not in ("PAPERBACK", "HARDCOVER"):
                raise ValueError("Hình thức bìa phải là PAPERBACK hoặc HARDCOVER.")

            book = Book(
                sku=sku.strip(),
                name=name.strip(),
                unit_price=int(unit_price),
                weight_gram=int(weight_gram),
                stock_on_hand=int(stock_on_hand),
                stock_reserved=0,
                category_id=int(category_id),
                description=description.strip(),
                cover_image=cover_image.strip(),
                is_active=True,
                isbn13=isbn13.strip(),
                publish_year=int(publish_year),
                binding_type=clean_binding,
                author_id=int(author_id) if author_id else None,
                publisher_id=int(publisher_id) if publisher_id else None,
            )
            if not book.is_valid_isbn13():
                raise ValueError(
                    "Mã ISBN-13 không hợp lệ (cần 13 chữ số bắt đầu bằng 978 hoặc 979)."
                )

            saved_book = self.product_repo.create_book_product(book)
            category.add_product(saved_book)
            active_count = category.get_active_product_count()

            self.session.commit()
            return {
                "product": saved_book,
                "category_id": category.category_id,
                "category_name": category.category_name,
                "category_active_product_count": active_count,
            }
        except Exception as e:
            self.session.rollback()
            raise e

    def restock(self, product_id: int, quantity: int) -> Product:
        """Thủ kho nhập thêm sản phẩm vào kho (UC12)."""
        if quantity <= 0:
            raise ValueError("Số lượng nhập kho phải lớn hơn 0.")

        self.session.begin_transaction()
        try:
            product = self.product_repo.get_product_by_id(product_id)
            if not product:
                raise EntityNotFoundException("Product", str(product_id))

            product.restock(quantity)
            self.product_repo.update_product_stock(product)
            self.session.commit()
            return product
        except Exception as e:
            self.session.rollback()
            raise e

    def cleanup_expired_reservations(
        self, current_time: Optional[datetime] = None
    ) -> int:
        """
        Background Worker định kỳ quét và giải phóng các bản ghi giữ chỗ quá hạn 15 phút (BR03).
        Hoàn trả lại tồn kho khả dụng cho khách hàng khác và hủy đơn hàng chưa thanh toán.
        """
        expired_list = self.order_repo.get_pending_expired_reservations()
        if not expired_list:
            return 0

        self.session.begin_transaction()
        try:
            released_count = 0
            affected_order_ids = set()

            for res in expired_list:
                prod = self.product_repo.get_product_by_id(res["product_id"])
                if prod:
                    prod.release_stock(res["reserved_quantity"])
                    self.product_repo.update_product_stock(prod)

                self.order_repo.update_reservation_status(
                    res["reservation_id"], "RELEASED"
                )
                affected_order_ids.add(res["order_id"])
                released_count += 1

            for oid in affected_order_ids:
                order = self.order_repo.get_order_by_id(oid)
                if order and order.status in ("AWAITING_PAYMENT", "PENDING_PAYMENT"):
                    order.cancel("Hết hạn thanh toán 15 phút")
                    self.order_repo.save_order(order)

            self.session.commit()
            return released_count

        except Exception as e:
            self.session.rollback()
            raise e

    def dispatch_order(
        self, order_id: int, carrier_name: Optional[str] = None
    ) -> Order:
        """
        Thủ kho đóng gói và bàn giao bưu kiện cho Đối tác vận chuyển (Hanoi Drone hoặc GHN).
        Khởi tạo mã vận đơn (tracking_code), chuyển trạng thái sang SHIPPING và trả về đối tượng Order.
        """
        self.session.begin_transaction()
        try:
            order = self.order_repo.get_order_by_id(order_id)
            if not order:
                raise EntityNotFoundException("Order", str(order_id))

            if order.status == "PAID":
                order.transition_to("PACKED")
            elif (
                order.status in ("PENDING_CASH", "AWAITING_PAYMENT")
                and order.payment_method == "COD"
            ):
                order.transition_to("PACKED")
            elif order.status != "PACKED":
                raise InvalidOrderStateException(
                    f"Đơn hàng đang ở trạng thái '{order.status}', chưa thể giao vận."
                )

            carrier = carrier_name if carrier_name else (order.carrier or "GHN")

            if "DRONE" in carrier.upper():
                total_pkg_weight = order.calculate_total_weight() + 150
                if total_pkg_weight > 2000:
                    raise DroneOverweightException(
                        total_weight_grams=total_pkg_weight, max_allowed=2000
                    )
                tracking_code = f"DRONE-HN-{uuid.uuid4().hex[:6].upper()}"
            elif "EXP" in carrier.upper():
                tracking_code = f"GHN-EXP-{uuid.uuid4().hex[:8].upper()}"
            else:
                tracking_code = f"GHN-STD-{uuid.uuid4().hex[:8].upper()}"

            order.transition_to("SHIPPING")
            order._carrier = carrier
            order._tracking_code = tracking_code
            self.order_repo.save_order(order)
            self.session.commit()
            return order

        except Exception as e:
            self.session.rollback()
            raise e

    def mark_delivered(self, order_id: int) -> Order:
        """Cập nhật đơn hàng đã giao thành công và trả về đối tượng Order."""
        self.session.begin_transaction()
        try:
            order = self.order_repo.get_order_by_id(order_id)
            if not order:
                raise EntityNotFoundException("Order", str(order_id))

            if order.status in ("PAID", "PENDING_CASH"):
                carrier = order.carrier or "HANOI_DRONE"
                tracking = (
                    order.tracking_code or f"DRONE-HN-{uuid.uuid4().hex[:6].upper()}"
                )
                order.transition_to("PACKED")
                order.transition_to("SHIPPING")
                order._carrier = carrier
                order._tracking_code = tracking
            elif order.status == "PACKED":
                order.transition_to("SHIPPING")

            order.transition_to("DELIVERED")
            self.order_repo.save_order(order)

            if order.payment_method == "COD":
                for item in order.items:
                    prod = self.product_repo.get_product_by_id(item.product_id)
                    if prod:
                        prod.commit_stock(item.quantity)
                        self.product_repo.update_product_stock(prod)
                self.order_repo.update_reservations_status_by_order(
                    order_id, "COMMITTED"
                )
                from ...domain.entities.payment import Payment

                payment = Payment(
                    order_id=order_id,
                    payment_method="COD",
                    amount=order.final_amount,
                    transaction_code=f"COD_{order_id}_{int(datetime.now().timestamp())}",
                    status="SUCCESS",
                    paid_at=datetime.utcnow(),
                )
                self.order_repo.save_payment_record(payment)
                award_loyalty_points_for_order(self.user_repo, order)

            self.session.commit()
            return order
        except Exception as e:
            self.session.rollback()
            raise e

    def get_inventory_status(self) -> List[Dict[str, Any]]:
        """Lấy danh sách tất cả sản phẩm và trạng thái tồn kho thực tế / giữ chỗ / khả dụng."""
        return self.product_repo.get_inventory_status()

    def delete_product(self, product_id: int) -> Dict[str, Any]:
        """Xóa hoặc ngừng kinh doanh sản phẩm khỏi danh mục."""
        self.session.begin_transaction()
        try:
            product = self.product_repo.get_product_by_id(int(product_id))
            if not product:
                raise EntityNotFoundException("Product", str(product_id))

            if product.stock_reserved > 0:
                raise ValueError(
                    f"Sản phẩm '{product.name}' đang có {product.stock_reserved} cuốn giữ chỗ trong đơn hàng, không thể xóa."
                )

            res = self.product_repo.delete_product(int(product_id))
            if product.category_id:
                category = self.product_repo.get_category_by_id(product.category_id)
                if category:
                    category.remove_product(int(product_id))

            self.session.commit()
            return {
                "product_id": int(product_id),
                "name": product.name,
                "sku": product.sku,
                "mode": res["mode"],
            }
        except Exception as e:
            self.session.rollback()
            raise e

    def get_orders(
        self, status: Optional[str] = None, limit: int = 50, offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Lấy danh sách đơn hàng cho quản trị và tự động cập nhật đơn Drone hoàn tất."""
        orders = self.order_repo.get_all_orders(
            status=status, limit=limit, offset=offset
        )
        for ord_dict in orders:
            if (
                ord_dict.get("status") == "SHIPPING"
                and ord_dict.get("carrier") == "HANOI_DRONE"
                and ord_dict.get("updated_at")
            ):
                try:
                    raw_time = str(ord_dict["updated_at"]).split(".")[0]
                    updated_dt = datetime.strptime(raw_time, "%Y-%m-%d %H:%M:%S")
                    if (datetime.now() - updated_dt).total_seconds() >= 25:
                        self.mark_delivered(int(ord_dict["order_id"]))
                        ord_dict["status"] = "DELIVERED"
                except Exception:
                    pass
        return orders

    def count_orders(self, status: Optional[str] = None) -> int:
        """Đếm tổng số đơn hàng theo trạng thái."""
        return self.order_repo.count_all_orders(status=status)

    def get_revenue_report(self) -> Dict[str, Any]:
        """Báo cáo doanh thu thực thu và top bán chạy (BR06)."""
        return self.order_repo.get_revenue_summary()
