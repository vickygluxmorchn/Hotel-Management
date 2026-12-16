from rest_framework.routers import SimpleRouter

from .views import LeaveViewSet, StaffViewSet

router = SimpleRouter()
router.register("users", StaffViewSet, basename="staff")
router.register("leave", LeaveViewSet, basename="leave")

urlpatterns = router.urls
