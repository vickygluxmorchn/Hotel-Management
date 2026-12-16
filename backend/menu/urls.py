from rest_framework.routers import SimpleRouter

from .views import MenuItemViewSet

router = SimpleRouter()
router.register("", MenuItemViewSet, basename="menu")

urlpatterns = router.urls
