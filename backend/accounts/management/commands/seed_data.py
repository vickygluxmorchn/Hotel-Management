from django.core.management.base import BaseCommand

from accounts.models import User
from inventory.models import InventoryItem
from menu.models import MenuItem
from rooms.models import Room

ROOM_IMAGES = {
    "standard": "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900",
    "deluxe": "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=900",
    "family": "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900",
    "suite": "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=900",
}

# (type, room numbers, price per night, capacity) -> 15 rooms in total
ROOM_PLAN = [
    ("standard", ["101", "102", "103", "104", "105"], 3500, 2),
    ("deluxe", ["201", "202", "203", "204"], 6500, 2),
    ("family", ["301", "302", "303"], 9000, 4),
    ("suite", ["401", "402", "403"], 15000, 3),
]

MENU = [
    ("Paneer Tikka", "starter", 320, "Smoky cottage cheese, mint chutney", "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=800"),
    ("Chicken Malai Kebab", "starter", 380, "Creamy char-grilled chicken", "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=800"),
    ("Butter Chicken", "main", 480, "Slow-cooked tomato & butter gravy", "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800"),
    ("Dal Makhani", "main", 280, "Overnight black lentils, cream finish", "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800"),
    ("Truffle Risotto", "main", 620, "Arborio rice, parmesan, black truffle", "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=800"),
    ("Chocolate Lava Cake", "dessert", 260, "Molten centre, vanilla bean ice cream", "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800"),
    ("Masala Chai", "beverage", 90, "Hand-crushed spices, ginger", "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=800"),
    ("Continental Breakfast", "breakfast", 550, "Eggs, fruit, pastries, juice", "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=800"),
]

INVENTORY = [
    ("Basmati Rice", "food", "kg", 50, 10, "Annapurna Traders"),
    ("Chicken", "food", "kg", 20, 5, "Fresh Farms"),
    ("Fresh Milk", "food", "l", 30, 8, "Dairy Best"),
    ("Olive Oil", "food", "l", 1, 3, "Mediterra"),
    ("Coffee Beans", "beverage", "kg", 5, 2, "Blue Ridge Roasters"),
    ("Bed Linen Set", "housekeeping", "pcs", 40, 10, "Comfort Linens"),
    ("Floor Cleaner", "housekeeping", "l", 4, 4, "CleanPro"),
]


class Command(BaseCommand):
    help = "Seed Lux Hotel demo data: manager login, 15 rooms, menu and inventory."

    def handle(self, *args, **options):
        manager, created = User.objects.get_or_create(
            username="manager",
            defaults={"full_name": "Hotel Manager", "mobile": "9000000001", "role": "manager",
                      "is_staff": True, "is_superuser": True},
        )
        if created:
            manager.set_password("Manager@123")
            manager.save()

        for room_type, numbers, price, capacity in ROOM_PLAN:
            for number in numbers:
                Room.objects.get_or_create(
                    number=number,
                    defaults={"room_type": room_type, "floor": int(number[0]), "price_per_night": price,
                              "capacity": capacity, "image": ROOM_IMAGES[room_type]},
                )

        for name, category, price, description, image in MENU:
            MenuItem.objects.get_or_create(
                name=name,
                defaults={"category": category, "price": price, "description": description, "image_url": image},
            )

        for name, category, unit, qty, reorder, supplier in INVENTORY:
            InventoryItem.objects.get_or_create(
                name=name,
                defaults={"category": category, "unit": unit, "quantity": qty,
                          "reorder_level": reorder, "supplier": supplier},
            )

        self.stdout.write(self.style.SUCCESS("Seed complete. Manager login -> username: manager / password: Manager@123"))
