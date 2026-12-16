from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import DashboardSummaryView, OrderViewSet

router = SimpleRouter()
router.register("", OrderViewSet, basename="order")

urlpatterns = [path("summary/", DashboardSummaryView.as_view(), name="summary")] + router.urls
