from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import roles_write

from .models import ACTIVE_BOOKING_STATUSES, Booking, Room
from .serializers import BookingSerializer, RoomSerializer


class RoomViewSet(viewsets.ModelViewSet):
    """Manager can edit rooms; caretaker can toggle maintenance status."""
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [roles_write("manager", "caretaker")]
    http_method_names = ["get", "post", "patch", "head", "options"]

    @action(detail=False, methods=["get"])
    def availability(self, request):
        check_in = request.query_params.get("check_in")
        check_out = request.query_params.get("check_out")
        if not check_in or not check_out:
            return Response({"detail": "check_in and check_out are required."}, status=status.HTTP_400_BAD_REQUEST)
        busy = Booking.objects.filter(status__in=ACTIVE_BOOKING_STATUSES, check_in__lt=check_out,
                                      check_out__gt=check_in).values_list("room_id", flat=True)
        free = Room.objects.exclude(id__in=busy).order_by("number")
        return Response(RoomSerializer(free, many=True).data)


class BookingViewSet(viewsets.ModelViewSet):
    """Manager books and cancels rooms. Everyone logged in can view bookings."""
    queryset = Booking.objects.select_related("room").all()
    serializer_class = BookingSerializer
    permission_classes = [roles_write("manager")]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        booking = self.get_object()
        if booking.status in (Booking.Status.CANCELLED, Booking.Status.CHECKED_OUT):
            return Response({"detail": "This booking cannot be cancelled."}, status=status.HTTP_400_BAD_REQUEST)
        booking.status = Booking.Status.CANCELLED
        booking.save(update_fields=["status"])
        return Response(BookingSerializer(booking).data)
