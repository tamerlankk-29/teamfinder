from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsTeacher(BasePermission):
    message = "Действие доступно только преподавателям."

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_teacher


class IsOwnerOrReadOnly(BasePermission):
    """Читать могут все авторизованные, менять - только владелец (или админ)."""
    owner_field = "owner"

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        owner = getattr(obj, getattr(view, "owner_field", self.owner_field))
        return owner == request.user or request.user.is_staff
