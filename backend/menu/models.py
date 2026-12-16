from django.db import models


class MenuItem(models.Model):
    class Category(models.TextChoices):
        STARTER = "starter", "Starter"
        MAIN = "main", "Main Course"
        DESSERT = "dessert", "Dessert"
        BEVERAGE = "beverage", "Beverage"
        BREAKFAST = "breakfast", "Breakfast"

    name = models.CharField(max_length=120)
    category = models.CharField(max_length=20, choices=Category.choices)
    description = models.CharField(max_length=255, blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image = models.ImageField(upload_to="menu/", blank=True, null=True)
    image_url = models.URLField(blank=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["category", "name"]

    def __str__(self):
        return self.name

    @property
    def display_image(self):
        if self.image:
            return self.image.url
        return self.image_url
