"""
Domain Entity: Publisher
Nhà xuất bản đối tác của BookHaven.
Khớp 100% với Hình 4.3. KHÔNG dùng Enum.
"""

from datetime import UTC, datetime
from typing import Any


class Publisher:
    def __init__(
        self,
        publisher_id: int | None = None,
        publisher_name: str = "",
        address: str = "",
        contact_email: str = "",
        phone: str = "",
        created_at: datetime | None = None,
    ):
        self._publisher_id = publisher_id
        self._publisher_name = publisher_name
        self._address = address
        self._contact_email = contact_email
        self._phone = phone
        self._created_at = created_at or datetime.now(UTC).replace(tzinfo=None)
        self._books: list[Any] = []

    @property
    def publisher_id(self) -> int | None:
        return self._publisher_id

    @property
    def publisher_name(self) -> str:
        return self._publisher_name

    @property
    def address(self) -> str:
        return self._address

    @property
    def contact_email(self) -> str:
        return self._contact_email

    @property
    def phone(self) -> str:
        return self._phone

    @property
    def created_at(self) -> datetime:
        return self._created_at

    def get_published_books(self) -> list[Any]:
        return self._books
