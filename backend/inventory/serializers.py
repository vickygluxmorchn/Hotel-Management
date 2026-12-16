from rest_framework import serializers

from .models import InventoryItem


class InventorySerializer(serializers.ModelSerializer):
    is_low_stock = serializers.BooleanField(read_only=True)
    category_label = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = InventoryItem
        fields = ["id", "name", "category", "category_label", "unit", "quantity",
                  "reorder_level", "supplier", "is_low_stock", "updated_at"]
        read_only_fields = ["updated_at"]

    def validate_quantity(self, value):
        if value < 0:
            raise serializers.ValidationError("Quantity cannot be negative.")
        return value
