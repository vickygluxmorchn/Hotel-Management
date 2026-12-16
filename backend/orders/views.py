from datetime import timedelta

from django.db.models import Sum
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsManager
from inventory.models import InventoryItem
from rooms.models import Booking, Room
from staff.models import LeaveRequest

from .models import Order
from .serializers import OrderSerializer

# Which statuses each role may move an order to
ROLE_TRANSITIONS = {
    "chef": {"preparing", "ready"},
    "waiter": {"served", "cancelled"},
    "manager": {"pending", "preparing", "ready", "served", "cancelled"},
}


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.prefetch_related("items").select_related("waiter")
    serializer_class = OrderSerializer
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        qs = super().get_queryset()
        status_filter = self.request.query_params.get("status")
        return qs.filter(status=status_filter) if status_filter else qs

    def create(self, request, *args, **kwargs):
        if request.user.role not in ("manager", "waiter"):
            return Response({"detail": "Only waiters or managers can place orders."},
                            status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

    @action(detail=True, methods=["post"], url_path="status")
    def set_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get("status")
        allowed = ROLE_TRANSITIONS.get(request.user.role, set())
        if new_status not in allowed:
            return Response({"detail": "Your role cannot set this status."}, status=status.HTTP_403_FORBIDDEN)
        if order.status in (Order.Status.PAID, Order.Status.CANCELLED):
            return Response({"detail": "This order is closed."}, status=status.HTTP_400_BAD_REQUEST)
        order.status = new_status
        order.save(update_fields=["status"])
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        if request.user.role not in ("cashier", "manager"):
            return Response({"detail": "Only cashiers can collect payment."}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        method = request.data.get("payment_method")
        if order.status in (Order.Status.PAID, Order.Status.CANCELLED):
            return Response({"detail": "This order is already closed."}, status=status.HTTP_400_BAD_REQUEST)
        if method not in dict(Order.Payment.choices):
            return Response({"detail": "Choose a valid payment method."}, status=status.HTTP_400_BAD_REQUEST)
        order.status = Order.Status.PAID
        order.payment_method = method
        order.paid_at = timezone.now()
        order.save(update_fields=["status", "payment_method", "paid_at"])
        return Response(OrderSerializer(order).data)


class DashboardSummaryView(APIView):
    """Manager dashboard: order totals, revenue (food + rooms) and occupancy."""
    permission_classes = [IsManager]

    def get(self, request):
        today = timezone.localdate()
        paid = Order.objects.filter(status=Order.Status.PAID)
        food_revenue = paid.aggregate(s=Sum("total"))["s"] or 0
        today_revenue = paid.filter(paid_at__date=today).aggregate(s=Sum("total"))["s"] or 0
        room_revenue = Booking.objects.exclude(status=Booking.Status.CANCELLED).aggregate(
            s=Sum("total_amount"))["s"] or 0

        daily = []
        for offset in range(6, -1, -1):
            day = today - timedelta(days=offset)
            amount = paid.filter(paid_at__date=day).aggregate(s=Sum("total"))["s"] or 0
            daily.append({"date": day.strftime("%d %b"), "revenue": float(amount)})

        occupied = Booking.objects.filter(status__in=["confirmed", "checked_in"],
                                          check_in__lte=today, check_out__gt=today).count()
        return Response({
            "total_orders": Order.objects.count(),
            "open_orders": Order.objects.exclude(status__in=["paid", "cancelled"]).count(),
            "paid_orders": paid.count(),
            "food_revenue": float(food_revenue),
            "room_revenue": float(room_revenue),
            "total_revenue": float(food_revenue + room_revenue),
            "today_revenue": float(today_revenue),
            "rooms_total": Room.objects.count(),
            "rooms_occupied": occupied,
            "low_stock_count": sum(1 for i in InventoryItem.objects.all() if i.is_low_stock),
            "pending_leaves": LeaveRequest.objects.filter(status="pending").count(),
            "daily_revenue": daily,
        })
