from rest_framework.routers import SimpleRouter

from .views import BookingViewSet, RoomViewSet

router = SimpleRouter()
router.register("bookings", BookingViewSet, basename="booking")  # registered first to avoid clashing with room ids
router.register("", RoomViewSet, basename="room")

urlpatterns = router.urls
