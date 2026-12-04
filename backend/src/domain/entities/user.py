"""
Domain Entity: User (Base Identity Class)
Lớp tài khoản người dùng cơ sở.
Khớp 100% với Hình 4.3. KHÔNG dùng Enum - role là chuỗi ('CUSTOMER', 'STAFF', 'ADMIN', 'MANAGER').
"""

import bcrypt
from typing import Optional
from datetime import datetime


class User:
    def __init__(
        self,
        user_id: Optional[int] = None,
        username: str = "",
        password_hash: str = "",
        email: str = "",
        full_name: str = "",
        phone: Optional[str] = None,
        role: str = "CUSTOMER",
        created_at: Optional[datetime] = None,
    ):
        self._user_id = user_id
        self._username = username
        self._password_hash = password_hash
        self._email = email
        self._full_name = full_name
        self._phone = phone
        self._role = role
        self._created_at = created_at or datetime.utcnow()

    @property
    def user_id(self) -> Optional[int]:
        return self._user_id

    @property
    def username(self) -> str:
        return self._username

    @property
    def password_hash(self) -> str:
        return self._password_hash

    @property
    def email(self) -> str:
        return self._email

    @property
    def full_name(self) -> str:
        return self._full_name

    @property
    def phone(self) -> Optional[str]:
        return self._phone

    @property
    def role(self) -> str:
        return self._role

    @property
    def created_at(self) -> datetime:
        return self._created_at

    # Business Operations from UML
    def verify_password(self, plain_password: str) -> bool:
        """Xác thực mật khẩu plaintext với băm bcrypt."""
        if not self._password_hash:
            return False
        return bcrypt.checkpw(
            plain_password.encode("utf-8"), self._password_hash.encode("utf-8")
        )

    def change_password(self, new_password_hash: str) -> None:
        """Cập nhật mã băm mật khẩu mới."""
        self._password_hash = new_password_hash
