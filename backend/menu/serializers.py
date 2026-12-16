from rest_framework import serializers

from .models import MenuItem


class MenuItemSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)
    image_display = serializers.SerializerMethodField()

    class Meta:
        model = MenuItem
        fields = ["id", "name", "category", "category_label", "description", "price",
                  "image", "image_url", "image_display", "is_available", "created_at"]
        read_only_fields = ["created_at"]
        extra_kwargs = {"image": {"required": False, "allow_null": True}}

    def get_image_display(self, obj):
        request = self.context.get("request")
        if obj.image:
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return obj.image_url

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return value
