from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        MANAGER = "manager", "Manager"
        WAITER = "waiter", "Waiter"
        CASHIER = "cashier", "Cashier"
        CHEF = "chef", "Chef"
        CARETAKER = "caretaker", "Caretaker"

    full_name = models.CharField(max_length=120, blank=True)
    mobile = models.CharField(max_length=10, unique=True, null=True, blank=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CARETAKER)

    def __str__(self):
        return f"{self.full_name or self.username} ({self.get_role_display()})"
