"""
Presentation Dependencies
Quản lý Dependency Injection (DI) cho các Router của FastAPI.
"""

from typing import Annotated

from fastapi import Depends, Header, HTTPException, status

from ..application.services.auth_service import AuthService
from ..application.services.cart_service import CartService
from ..application.services.catalog_service import CatalogService
from ..application.services.chatbot_service import ChatbotService
from ..application.services.checkout_service import CheckoutService
from ..application.services.inventory_service import InventoryService
from ..application.services.payment_service import PaymentService
from ..application.services.search_service import SearchService
from ..domain.entities.user import User
from ..domain.exceptions import DomainException
from ..infrastructure.adapters.cloudflare_llm import CloudflareLLMAdapter
from ..infrastructure.adapters.image_hasher import ImageHasher
from ..infrastructure.adapters.sentence_transformer_adapter import (
    SentenceTransformerAdapter,
)
from ..infrastructure.adapters.vietqr_service import VietQRService
from ..infrastructure.database import DatabaseSession
from ..infrastructure.repositories.cart_repository import CartRepository
from ..infrastructure.repositories.order_repository import OrderRepository
from ..infrastructure.repositories.product_repository import ProductRepository
from ..infrastructure.repositories.user_repository import UserRepository

# Khởi tạo Singleton Adapters
_vietqr_service = VietQRService()
_sentence_adapter = SentenceTransformerAdapter()
_image_hasher = ImageHasher()
_cloudflare_llm = CloudflareLLMAdapter()


def get_db_session():
    """Dependency Generator: Cung cấp kết nối CSDL riêng biệt cho từng request."""
    session = DatabaseSession()
    try:
        yield session
    finally:
        session.close()


def get_product_repo(
    session: Annotated[DatabaseSession, Depends(get_db_session)],
) -> ProductRepository:
    return ProductRepository(session)


def get_cart_repo(
    session: Annotated[DatabaseSession, Depends(get_db_session)],
) -> CartRepository:
    return CartRepository(session)


def get_order_repo(
    session: Annotated[DatabaseSession, Depends(get_db_session)],
) -> OrderRepository:
    return OrderRepository(session)


def get_user_repo(
    session: Annotated[DatabaseSession, Depends(get_db_session)],
) -> UserRepository:
    return UserRepository(session)


def get_auth_service(
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    order_repo: Annotated[OrderRepository, Depends(get_order_repo)],
) -> AuthService:
    return AuthService(user_repo, order_repo=order_repo)


def get_catalog_service(
    product_repo: Annotated[ProductRepository, Depends(get_product_repo)],
) -> CatalogService:
    return CatalogService(product_repo)


def get_cart_service(
    cart_repo: Annotated[CartRepository, Depends(get_cart_repo)],
    product_repo: Annotated[ProductRepository, Depends(get_product_repo)],
) -> CartService:
    return CartService(cart_repo, product_repo)


def get_checkout_service(
    session: Annotated[DatabaseSession, Depends(get_db_session)],
    product_repo: Annotated[ProductRepository, Depends(get_product_repo)],
    cart_repo: Annotated[CartRepository, Depends(get_cart_repo)],
    order_repo: Annotated[OrderRepository, Depends(get_order_repo)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
) -> CheckoutService:
    return CheckoutService(
        session=session,
        product_repo=product_repo,
        cart_repo=cart_repo,
        order_repo=order_repo,
        vietqr_service=_vietqr_service,
        user_repo=user_repo,
    )


def get_search_service(
    product_repo: Annotated[ProductRepository, Depends(get_product_repo)],
) -> SearchService:
    return SearchService(
        product_repo=product_repo,
        transformer_adapter=_sentence_adapter,
        image_hasher=_image_hasher,
    )


def get_chatbot_service(
    product_repo: Annotated[ProductRepository, Depends(get_product_repo)],
    search_service: Annotated[SearchService, Depends(get_search_service)],
) -> ChatbotService:
    return ChatbotService(
        product_repo=product_repo,
        search_service=search_service,
        llm_adapter=_cloudflare_llm,
    )


def get_payment_service(
    session: Annotated[DatabaseSession, Depends(get_db_session)],
    order_repo: Annotated[OrderRepository, Depends(get_order_repo)],
    product_repo: Annotated[ProductRepository, Depends(get_product_repo)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
) -> PaymentService:
    return PaymentService(session, order_repo, product_repo, user_repo)


def get_inventory_service(
    session: Annotated[DatabaseSession, Depends(get_db_session)],
    product_repo: Annotated[ProductRepository, Depends(get_product_repo)],
    order_repo: Annotated[OrderRepository, Depends(get_order_repo)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
) -> InventoryService:
    return InventoryService(session, product_repo, order_repo, user_repo)


def get_current_user_optional(
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    authorization: Annotated[str | None, Header()] = None,
) -> User | None:
    """Trích xuất User từ header Authorization: Bearer <token>. Trả về None nếu không có."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    try:
        payload = auth_service.decode_token(token)
        user_id = payload.get("sub")
        return user_repo.get_by_id(user_id)
    except (ValueError, TypeError, KeyError, DomainException):
        return None


def get_current_user(
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    user_repo: Annotated[UserRepository, Depends(get_user_repo)],
    authorization: Annotated[str | None, Header()] = None,
) -> User:
    """Bắt buộc phải có token hợp lệ."""
    user = get_current_user_optional(auth_service, user_repo, authorization)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Yêu cầu xác thực tài khoản để thực hiện thao tác này.",
        )
    return user


def require_admin(current_user: Annotated[User, Depends(get_current_user)]) -> User:
    """Bắt buộc quyền ADMIN hoặc MANAGER."""
    if current_user.role not in ("ADMIN", "STAFF", "MANAGER"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Chỉ Quản trị viên (ADMIN) mới có quyền truy cập chức năng này.",
        )
    return current_user
