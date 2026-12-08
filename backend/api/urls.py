"""Маршруты REST API (префикс /api/)."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import views

router = DefaultRouter()
router.register("universities", views.UniversityViewSet, basename="university")
router.register("students", views.StudentViewSet, basename="student")
router.register("teachers", views.TeacherViewSet, basename="teacher")
router.register("topics", views.TopicViewSet, basename="topic")
router.register("teams", views.TeamViewSet, basename="team")
router.register("applications", views.TeacherApplicationViewSet, basename="application")
router.register("join-requests", views.JoinRequestViewSet, basename="join-request")
router.register("invitations", views.InvitationViewSet, basename="invitation")

urlpatterns = [
    path("auth/register/", views.RegisterView.as_view(), name="register"),
    path("auth/login/", TokenObtainPairView.as_view(), name="login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("auth/me/", views.MeView.as_view(), name="me"),
    path("", include(router.urls)),
]
