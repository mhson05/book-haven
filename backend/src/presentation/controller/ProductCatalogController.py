"""
Presentation Tier: ProductCatalogController
Bộ điều khiển danh mục và chi tiết sản phẩm / sách (Pure OOP).
Sinh mã từ Visual Paradigm: Không phụ thuộc Framework Web (FastAPI), không dùng DTO.
"""
from typing import Dict, Any, List, Optional
from ...application.services.catalog_service import CatalogService


class ProductCatalogController:
    """Bộ điều khiển danh mục và chi tiết sản phẩm / sách."""

    def __init__(self, catalog_service: CatalogService):
        self.catalog_service = catalog_service

    def list_books(
        self,
        category_id: Optional[str] = None,
        min_price: Optional[int] = None,
        max_price: Optional[int] = None,
        max_weight: Optional[int] = None,
        sort: Optional[str] = None,
        limit: int = 500,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        return self.catalog_service.list_books(
            category_id=category_id,
            min_price=min_price,
            max_price=max_price,
            max_weight=max_weight,
            sort=sort,
            limit=limit,
            offset=offset,
        )

    def count_books(
        self,
        category_id: Optional[str] = None,
        min_price: Optional[int] = None,
        max_price: Optional[int] = None,
        max_weight: Optional[int] = None,
    ) -> int:
        return self.catalog_service.count_books(
            category_id=category_id,
            min_price=min_price,
            max_price=max_price,
            max_weight=max_weight,
        )

    def get_book_detail(self, book_id: str) -> Dict[str, Any]:
        return self.catalog_service.get_book_detail(book_id)

    def list_categories(self) -> List[Dict[str, Any]]:
        return self.catalog_service.list_categories()
