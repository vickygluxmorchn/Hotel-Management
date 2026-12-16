from decimal import Decimal

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import roles_write

from .models import InventoryItem
from .serializers import InventorySerializer


class InventoryViewSet(viewsets.ModelViewSet):
    """Manager, chef and caretaker maintain stock. Everyone logged in can view."""
    queryset = InventoryItem.objects.all()
    serializer_class = InventorySerializer
    permission_classes = [roles_write("manager", "chef", "caretaker")]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    @action(detail=True, methods=["post"])
    def adjust(self, request, pk=None):
        """Body: {"change": 5} to add stock, {"change": -2} to consume stock."""
        item = self.get_object()
        try:
            change = Decimal(str(request.data.get("change", 0)))
        except Exception:
            return Response({"detail": "Change must be a number."}, status=status.HTTP_400_BAD_REQUEST)
        if item.quantity + change < 0:
            return Response({"detail": "Not enough stock to remove that amount."}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity += change
        item.save(update_fields=["quantity", "updated_at"])
        return Response(InventorySerializer(item).data)

    @action(detail=False, methods=["get"], url_path="low-stock")
    def low_stock(self, request):
        items = [i for i in InventoryItem.objects.all() if i.is_low_stock]
        return Response(InventorySerializer(items, many=True).data)
