import re
from datetime import date

from rest_framework import serializers

from .models import ACTIVE_BOOKING_STATUSES, Booking, Room


class RoomSerializer(serializers.ModelSerializer):
    type_label = serializers.CharField(source="get_room_type_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Room
        fields = ["id", "number", "room_type", "type_label", "floor", "price_per_night",
                  "capacity", "image", "status", "status_label"]


class BookingSerializer(serializers.ModelSerializer):
    room_number = serializers.CharField(source="room.number", read_only=True)
    room_type = serializers.CharField(source="room.get_room_type_display", read_only=True)

    class Meta:
        model = Booking
        fields = ["id", "room", "room_number", "room_type", "guest_name", "guest_mobile", "guest_email",
                  "check_in", "check_out", "adults", "children", "total_amount", "status", "created_at"]
        read_only_fields = ["total_amount", "status", "created_at"]

    def validate_guest_mobile(self, value):
        digits = re.sub(r"\D", "", value)[-10:]
        if not re.fullmatch(r"[6-9]\d{9}", digits):
            raise serializers.ValidationError("Enter a valid 10-digit mobile number.")
        return digits

    def validate(self, data):
        room = data.get("room", getattr(self.instance, "room", None))
        check_in = data.get("check_in", getattr(self.instance, "check_in", None))
        check_out = data.get("check_out", getattr(self.instance, "check_out", None))
        adults = data.get("adults", getattr(self.instance, "adults", 1))
        children = data.get("children", getattr(self.instance, "children", 0))

        if self.instance is None and check_in < date.today():
            raise serializers.ValidationError({"check_in": "Check-in date cannot be in the past."})
        if check_out <= check_in:
            raise serializers.ValidationError({"check_out": "Check-out must be after check-in."})
        if room.status != Room.Status.AVAILABLE:
            raise serializers.ValidationError({"room": "This room is under maintenance."})
        if adults + children > room.capacity:
            raise serializers.ValidationError(
                {"adults": f"{room.get_room_type_display()} holds up to {room.capacity} guests."})

        clashes = Booking.objects.filter(room=room, status__in=ACTIVE_BOOKING_STATUSES,
                                         check_in__lt=check_out, check_out__gt=check_in)
        if self.instance:
            clashes = clashes.exclude(pk=self.instance.pk)
        if clashes.exists():
            raise serializers.ValidationError({"room": "This room is already booked for the selected dates."})

        nights = (check_out - check_in).days
        data["total_amount"] = room.price_per_night * nights
        return data
