"""
Thin Web Layer: Book Catalog Router
Điều phối HTTP Requests cho Duyệt danh mục sách, Chi tiết sản phẩm và Thể loại.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..presentation.controller.ProductCatalogController import ProductCatalogController
from ..application.services.catalog_service import CatalogService
from ..presentation.dependencies import get_catalog_service

router = APIRouter(tags=["Books & Categories"])


@router.get("/books")
def list_books(
    category_id: Optional[str] = Query(None, description="Lọc theo mã thể loại"),
    min_price: Optional[int] = Query(None, description="Giá thấp nhất"),
    max_price: Optional[int] = Query(None, description="Giá cao nhất"),
    max_weight: Optional[int] = Query(None, description="Trọng lượng tối đa (gram)"),
    sort: Optional[str] = Query(None, description="Sắp xếp: default | price_asc | price_desc | title_asc"),
    limit: int = Query(500, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    catalog_service: CatalogService = Depends(get_catalog_service),
):
    controller = ProductCatalogController(catalog_service)
    books = controller.list_books(
        category_id=category_id,
        min_price=min_price,
        max_price=max_price,
        max_weight=max_weight,
        sort=sort,
        limit=limit,
        offset=offset,
    )
    total = controller.count_books(
        category_id=category_id,
        min_price=min_price,
        max_price=max_price,
        max_weight=max_weight,
    )
    return {"total": total, "books": books, "limit": limit, "offset": offset}


@router.get("/books/{book_id}")
def get_book_detail(
    book_id: str,
    catalog_service: CatalogService = Depends(get_catalog_service),
):
    controller = ProductCatalogController(catalog_service)
    detail = controller.get_book_detail(book_id)
    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Không tìm thấy đầu sách với ID '{book_id}'.",
        )
    return detail


@router.get("/categories")
def list_categories(catalog_service: CatalogService = Depends(get_catalog_service)):
    controller = ProductCatalogController(catalog_service)
    categories = controller.list_categories()
    return {"total": len(categories), "categories": categories}
