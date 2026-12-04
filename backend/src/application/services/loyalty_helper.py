"""
Helper dùng chung cho nghiệp vụ tích lũy điểm thưởng thành viên (Loyalty Points).
"""

from ...domain.entities.customer import Customer
from ...domain.entities.order import Order
from ...infrastructure.repositories.user_repository import UserRepository


def award_loyalty_points_for_order(user_repo: UserRepository, order: Order) -> int:
    """
    Tính và cộng điểm thưởng thành viên cho khách hàng từ đơn hàng đã thanh toán.
    Trả về số điểm đã cộng (0 nếu không hợp lệ hoặc không phải Customer).
    """
    if not order.customer_id:
        return 0
    customer = user_repo.get_by_id(order.customer_id)
    if not isinstance(customer, Customer):
        return 0
    points = Customer.calculate_loyalty_points(order.final_amount)
    if points <= 0:
        return 0
    customer.add_loyalty_points(points)
    user_repo.update_loyalty_points(customer.user_id, customer.loyalty_points)
    return points
