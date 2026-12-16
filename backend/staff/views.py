from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import IsManager
from accounts.serializers import RegisterSerializer, UserSerializer

from .models import LeaveRequest
from .serializers import LeaveSerializer

User = get_user_model()


class StaffViewSet(viewsets.ModelViewSet):
    """Manager creates, activates/deactivates and removes staff accounts."""
    permission_classes = [IsManager]
    queryset = User.objects.exclude(role="manager").order_by("role", "full_name")
    serializer_class = UserSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def create(self, request, *args, **kwargs):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LeaveViewSet(viewsets.ModelViewSet):
    """Every staff member applies for leave; the manager approves or rejects."""
    serializer_class = LeaveSerializer
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        qs = LeaveRequest.objects.select_related("employee", "reviewed_by")
        if self.request.user.role == "manager":
            return qs
        return qs.filter(employee=self.request.user)

    def perform_create(self, serializer):
        serializer.save(employee=self.request.user)

    def _review(self, request, new_status):
        if request.user.role != "manager":
            return Response({"detail": "Only the manager can approve leave."}, status=status.HTTP_403_FORBIDDEN)
        leave = self.get_object()
        if leave.status != LeaveRequest.Status.PENDING:
            return Response({"detail": "This request was already reviewed."}, status=status.HTTP_400_BAD_REQUEST)
        leave.status = new_status
        leave.reviewed_by = request.user
        leave.reviewed_at = timezone.now()
        leave.save(update_fields=["status", "reviewed_by", "reviewed_at"])
        return Response(LeaveSerializer(leave).data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self._review(request, LeaveRequest.Status.APPROVED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self._review(request, LeaveRequest.Status.REJECTED)
