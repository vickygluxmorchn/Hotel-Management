from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connection
from django.http import JsonResponse
from django.urls import include, path


def health(request):
    return JsonResponse({"status": "ok", "service": "Lux Hotel API"})


def db_check(request):
    """Temporary: shows whether the backend can reach MySQL. Remove after debugging."""
    host = connection.settings_dict["HOST"]
    try:
        connection.ensure_connection()
        return JsonResponse({"database": "ok", "engine": connection.vendor, "host": host})
    except Exception as exc:
        return JsonResponse({"database": "error", "host": host, "message": str(exc)}, status=500)


urlpatterns = [
    path("", health),
    path("api/health/db/", db_check),
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/rooms/", include("rooms.urls")),
    path("api/menu/", include("menu.urls")),
    path("api/inventory/", include("inventory.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/staff/", include("staff.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)