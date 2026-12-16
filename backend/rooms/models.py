from django.conf import settings
from django.db import models

ACTIVE_BOOKING_STATUSES = ["confirmed", "checked_in"]


class Room(models.Model):
    class Type(models.TextChoices):
        STANDARD = "standard", "Standard Room"
        DELUXE = "deluxe", "Deluxe Room"
        FAMILY = "family", "Family Room"
        SUITE = "suite", "Suite Room"

    class Status(models.TextChoices):
        AVAILABLE = "available", "Available"
        MAINTENANCE = "maintenance", "Under Maintenance"

    number = models.CharField(max_length=10, unique=True)
    room_type = models.CharField(max_length=20, choices=Type.choices)
    floor = models.PositiveSmallIntegerField(default=1)
    price_per_night = models.DecimalField(max_digits=10, decimal_places=2)
    capacity = models.PositiveSmallIntegerField(default=2)
    image = models.URLField(blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.AVAILABLE)

    class Meta:
        ordering = ["number"]

    def __str__(self):
        return f"Room {self.number} ({self.get_room_type_display()})"


class Booking(models.Model):
    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CHECKED_IN = "checked_in", "Checked in"
        CHECKED_OUT = "checked_out", "Checked out"
        CANCELLED = "cancelled", "Cancelled"

    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name="bookings")
    guest_name = models.CharField(max_length=120)
    guest_mobile = models.CharField(max_length=10)
    guest_email = models.EmailField(blank=True)
    check_in = models.DateField()
    check_out = models.DateField()
    adults = models.PositiveSmallIntegerField(default=1)
    children = models.PositiveSmallIntegerField(default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.CONFIRMED)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-check_in"]

    def __str__(self):
        return f"{self.guest_name} - {self.room.number}"
