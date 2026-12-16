from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from menu.models import MenuItem

from .models import Order, OrderItem


class OrderItemReadSerializer(serializers.ModelSerializer):
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "name", "price", "quantity", "subtotal"]


class OrderItemInputSerializer(serializers.Serializer):
    menu_item = serializers.PrimaryKeyRelatedField(queryset=MenuItem.objects.all())
    quantity = serializers.IntegerField(min_value=1, max_value=50)


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemReadSerializer(many=True, read_only=True)
    order_items = OrderItemInputSerializer(many=True, write_only=True)
    waiter_name = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = ["id", "order_number", "table_no", "status", "status_label", "payment_method",
                  "total", "waiter_name", "items", "order_items", "created_at", "paid_at"]
        read_only_fields = ["order_number", "status", "payment_method", "total", "created_at", "paid_at"]

    def get_waiter_name(self, obj):
        return obj.waiter.username if obj.waiter else "-"

    def validate_order_items(self, value):
        if not value:
            raise serializers.ValidationError("Add at least one menu item.")
        for entry in value:
            if not entry["menu_item"].is_available:
                raise serializers.ValidationError(f"{entry['menu_item'].name} is currently unavailable.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop("order_items")
        order = Order.objects.create(
            order_number=f"LUX-{timezone.now():%y%m%d%H%M%S}",
            waiter=self.context["request"].user,
            **validated_data,
        )
        total = 0
        for entry in items:
            item, qty = entry["menu_item"], entry["quantity"]
            OrderItem.objects.create(order=order, menu_item=item, name=item.name, price=item.price, quantity=qty)
            total += item.price * qty
        order.total = total
        order.save(update_fields=["total"])
        return order
