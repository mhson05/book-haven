"""
Domain Entity: Category
Thể loại & Phân mục sản phẩm trong BookHaven.
Khớp 100% với Hình 4.3. KHÔNG dùng Enum.
"""

from datetime import UTC, datetime
from typing import Any


class Category:
    def __init__(
        self,
        category_id: int | None = None,
        category_name: str = "",
        description: str = "",
        slug: str = "",
        created_at: datetime | None = None,
    ):
        self._category_id = category_id
        self._category_name = category_name
        self._description = description
        self._slug = slug
        self._created_at = created_at or datetime.now(UTC).replace(tzinfo=None)
        self._products: list[Any] = []

    @property
    def category_id(self) -> int | None:
        return self._category_id

    @property
    def category_name(self) -> str:
        return self._category_name

    @property
    def description(self) -> str:
        return self._description

    @property
    def slug(self) -> str:
        return self._slug

    @property
    def created_at(self) -> datetime:
        return self._created_at

    def add_product(self, product) -> None:
        """Gắn sản phẩm vào thể loại."""
        self._products.append(product)

    def remove_product(self, product_id: int) -> None:
        """Gỡ sản phẩm khỏi danh sách bộ nhớ của thể loại."""
        self._products = [
            p for p in self._products if getattr(p, "product_id", None) != product_id
        ]

    def get_active_product_count(self) -> int:
        """Đếm số lượng sản phẩm đang mở bán trong danh mục."""
        return sum(1 for p in self._products if getattr(p, "is_active", True))
