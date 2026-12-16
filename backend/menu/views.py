from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import roles_write

from .models import MenuItem
from .serializers import MenuItemSerializer


class MenuItemViewSet(viewsets.ModelViewSet):
    """Manager and chef manage the menu. Everyone logged in can view it."""
    queryset = MenuItem.objects.all()
    serializer_class = MenuItemSerializer
    permission_classes = [roles_write("manager", "chef")]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    @action(detail=True, methods=["post"])
    def toggle(self, request, pk=None):
        """Switch an item between available and unavailable."""
        item = self.get_object()
        item.is_available = not item.is_available
        item.save(update_fields=["is_available"])
        return Response(MenuItemSerializer(item, context={"request": request}).data, status=status.HTTP_200_OK)
