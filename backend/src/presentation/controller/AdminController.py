"""
Presentation Tier: AdminController
Bộ điều khiển quản trị kho, bàn giao bưu kiện và báo cáo doanh thu (Pure OOP).
Sinh mã từ Visual Paradigm: Không phụ thuộc Framework Web (FastAPI), không dùng DTO.
"""
from typing import Dict, Any, List, Optional
from ...domain.entities.order import Order
from ...domain.entities.product import Product
from ...application.services.inventory_service import InventoryService


class AdminController:
    """Bộ điều khiển quản trị back-office dành cho Admin và Thủ kho."""

    def __init__(self, inventory_service: InventoryService):
        self.inventory_service = inventory_service

    def get_inventory(self) -> List[Dict[str, Any]]:
        return self.inventory_service.get_inventory_status()

    def get_catalog_meta(self) -> Dict[str, Any]:
        return self.inventory_service.get_catalog_meta()

    def create_product(self, **kwargs) -> Dict[str, Any]:
        return self.inventory_service.create_product(**kwargs)

    def delete_product(self, product_id: int) -> Dict[str, Any]:
        return self.inventory_service.delete_product(int(product_id))

    def restock(self, product_id: int, quantity: int) -> Product:
        return self.inventory_service.restock(int(product_id), int(quantity))

    def get_orders(
        self, status: Optional[str] = None, limit: int = 50, offset: int = 0
    ) -> List[Dict[str, Any]]:
        return self.inventory_service.get_orders(
            status=status, limit=limit, offset=offset
        )

    def count_orders(self, status: Optional[str] = None) -> int:
        return self.inventory_service.count_orders(status=status)

    def dispatch_order(
        self, order_id: int, carrier_name: Optional[str] = None
    ) -> Order:
        return self.inventory_service.dispatch_order(
            int(order_id), carrier_name=carrier_name
        )

    def mark_delivered(self, order_id: int) -> Order:
        return self.inventory_service.mark_delivered(int(order_id))

    def get_revenue_report(self) -> Dict[str, Any]:
        return self.inventory_service.get_revenue_report()
