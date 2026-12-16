from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsManager(BasePermission):
    message = "Only the manager can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "manager")


def roles_write(*roles):
    """Any logged-in user can read; only the listed roles can write."""

    class RolePermission(BasePermission):
        message = "Your role is not allowed to perform this action."

        def has_permission(self, request, view):
            if not (request.user and request.user.is_authenticated):
                return False
            if request.method in SAFE_METHODS:
                return True
            return request.user.role in roles

    return RolePermission
