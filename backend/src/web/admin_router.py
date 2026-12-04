"""
Thin Web Layer: Admin Router
Điều phối HTTP Requests cho Quản trị viên và Thủ kho (Nhập kho, Vận đơn, Doanh thu).
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..presentation.controller.AdminController import AdminController
from ..presentation.dependencies import (
    get_inventory_service,
    get_order_repo,
    require_admin,
)
from ..application.services.inventory_service import InventoryService
from ..infrastructure.repositories.order_repository import OrderRepository
from ..domain.exceptions import (
    EntityNotFoundException,
    InvalidOrderStateException,
    DroneOverweightException,
)
from .schemas import RestockWebRequest, DispatchOrderWebRequest, CreateProductWebRequest
from .serializers import serialize_order

router = APIRouter(
    prefix="/admin",
    tags=["Admin & Back-office"],
    dependencies=[Depends(require_admin)],
)


@router.get("/inventory")
def get_inventory(
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    return {"inventory": controller.get_inventory()}


@router.get("/catalog-meta")
def get_catalog_meta(
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    return controller.get_catalog_meta()


@router.post("/products", status_code=status.HTTP_201_CREATED)
def create_product(
    request: CreateProductWebRequest,
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    try:
        result = controller.create_product(
            category_id=request.category_id,
            sku=request.sku,
            name=request.name,
            unit_price=request.unit_price,
            weight_gram=request.weight_gram,
            stock_on_hand=request.stock_on_hand,
            isbn13=request.isbn13,
            publish_year=request.publish_year,
            binding_type=request.binding_type,
            author_id=request.author_id,
            publisher_id=request.publisher_id,
            description=request.description,
            cover_image=request.cover_image,
        )
        prod = result["product"]
        return {
            "message": f"Đã thêm sản phẩm '{prod.name}' vào danh mục '{result['category_name']}'.",
            "product_id": prod.product_id,
            "sku": prod.sku,
            "name": prod.name,
            "category_id": result["category_id"],
            "category_active_product_count": result["category_active_product_count"],
        }
    except EntityNotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.delete("/products/{product_id}")
def delete_product(
    product_id: int,
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    try:
        result = controller.delete_product(product_id=product_id)
        msg = (
            f"Đã xóa vĩnh viễn sản phẩm '{result['name']}' (SKU: {result['sku']})."
            if result["mode"] == "hard"
            else f"Đã ngừng kinh doanh & ẩn sản phẩm '{result['name']}' (SKU: {result['sku']}) vì đã có lịch sử đơn hàng."
        )
        return {"message": msg, **result}
    except EntityNotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/inventory/restock")
def restock(
    request: RestockWebRequest,
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    try:
        updated_edition = controller.restock(
            product_id=int(request.edition_id), quantity=request.quantity
        )
        return {
            "message": f"Nhập kho thành công +{request.quantity} cuốn cho SKU '{updated_edition.sku}'.",
            "edition_id": updated_edition.product_id,
            "sku": updated_edition.sku,
            "stock_on_hand": updated_edition.stock_on_hand,
            "available_stock": updated_edition.get_available_stock(),
        }
    except EntityNotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/orders")
def get_orders(
    status: Optional[str] = Query(None, description="Lọc theo trạng thái đơn hàng"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    orders = controller.get_orders(status=status, limit=limit, offset=offset)
    total = controller.count_orders(status=status)
    return {"total": total, "orders": orders, "limit": limit, "offset": offset}


@router.post("/orders/{order_id}/dispatch")
def dispatch_order(
    order_id: str,
    request: DispatchOrderWebRequest,
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    try:
        order = controller.dispatch_order(
            order_id=int(order_id), carrier_name=request.carrier
        )
        return serialize_order(order)
    except EntityNotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except (InvalidOrderStateException, DroneOverweightException, ValueError) as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/orders/{order_id}/delivered")
def mark_delivered(
    order_id: str,
    inventory_service: InventoryService = Depends(get_inventory_service),
):
    try:
        order = inventory_service.mark_delivered(int(order_id))
        return serialize_order(order)
    except EntityNotFoundException as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except (InvalidOrderStateException, ValueError) as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/reports/revenue")
def get_revenue_report(
    inventory_service: InventoryService = Depends(get_inventory_service),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    controller = AdminController(inventory_service, order_repo)
    return controller.get_revenue_report()
