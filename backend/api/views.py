"""Контроллеры REST API. Бизнес-логика вынесена в services.py."""
from django.db.models import Count, Prefetch
from drf_spectacular.utils import extend_schema
from rest_framework import generics, mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from core.models import (Invitation, JoinRequest, Team, TeamMember, TeacherApplication, Topic,
                         University, User)

from . import services
from .filters import StudentFilter, TeamFilter
from .permissions import IsOwnerOrReadOnly, IsTeacher
from .serializers import (DecisionSerializer, InvitationSerializer, InviteSerializer,
                          JoinRequestSerializer, RegisterSerializer, RemoveMemberSerializer,
                          TeacherApplicationSerializer,
                          TeacherSerializer, TeamSerializer, TopicSerializer, UniversitySerializer,
                          UserSerializer)


# ---------- Авторизация ----------

class RegisterView(generics.CreateAPIView):
    """Регистрация студента (с выбором университета и студбилетом)."""
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/auth/me/ - профиль текущего пользователя."""
    serializer_class = UserSerializer
    http_method_names = ["get", "patch"]

    def get_object(self):
        return self.request.user


# ---------- Справочники и люди ----------

class UniversityViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = University.objects.all()
    serializer_class = UniversitySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class StudentViewSet(viewsets.ReadOnlyModelViewSet):
    """Найти тиммейта: фильтры по специальности, школе, полу, университету + поиск по имени."""
    serializer_class = UserSerializer
    filterset_class = StudentFilter
    search_fields = ["username", "first_name", "last_name", "specialty"]
    ordering_fields = ["last_name", "date_joined"]
    ordering = ["last_name"]

    def get_queryset(self):
        return User.objects.filter(role=User.Role.STUDENT, is_active=True, is_staff=False).select_related("university")


class TeacherViewSet(viewsets.ReadOnlyModelViewSet):
    """Преподаватели и предложенные ими темы."""
    serializer_class = TeacherSerializer
    search_fields = ["first_name", "last_name", "school", "topics__title"]
    ordering = ["last_name"]

    def get_queryset(self):
        return (User.objects.filter(role=User.Role.TEACHER)
                .select_related("university").prefetch_related("topics").distinct())


class TopicViewSet(viewsets.ModelViewSet):
    """Темы преподавателей. Создавать/менять может только преподаватель-автор."""
    serializer_class = TopicSerializer
    owner_field = "teacher"
    search_fields = ["title", "description"]
    filterset_fields = ["teacher", "is_open"]

    def get_queryset(self):
        return Topic.objects.select_related("teacher")

    def get_permissions(self):
        perms = [permissions.IsAuthenticated(), IsOwnerOrReadOnly()]
        if self.action == "create":
            perms.append(IsTeacher())
        return perms

    def perform_create(self, serializer):
        serializer.save(teacher=self.request.user)


# ---------- Команды ----------

class TeamViewSet(viewsets.ModelViewSet):
    """CRUD команд + подать заявку, пригласить, выйти, исключить участника."""
    serializer_class = TeamSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filterset_class = TeamFilter
    search_fields = ["name", "project_topic", "description"]
    ordering_fields = ["created_at", "name", "members_count"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return (Team.objects.select_related("owner")
                .annotate(members_count=Count("memberships", distinct=True))
                .prefetch_related(Prefetch("memberships", queryset=TeamMember.objects.select_related("user"))))

    def get_permissions(self):
        # join / leave / invite проверяют права в services.py
        if self.action in ("join", "leave", "invite", "remove_member"):
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

    def perform_create(self, serializer):
        team = services.create_team(self.request.user, **serializer.validated_data)
        serializer.instance = self.get_queryset().get(pk=team.pk)

    @extend_schema(request=JoinRequestSerializer, responses=JoinRequestSerializer)
    @action(detail=True, methods=["post"])
    def join(self, request, pk=None):
        jr = services.request_to_join(self.get_object(), request.user, request.data.get("message", ""))
        return Response(JoinRequestSerializer(jr).data, status=status.HTTP_201_CREATED)

    @extend_schema(request=InviteSerializer, responses=InvitationSerializer)
    @action(detail=True, methods=["post"])
    def invite(self, request, pk=None):
        data = InviteSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        inv = services.invite(self.get_object(), request.user, data.validated_data["username"])
        return Response(InvitationSerializer(inv).data, status=status.HTTP_201_CREATED)

    @extend_schema(request=None, responses={204: None})
    @action(detail=True, methods=["post"])
    def leave(self, request, pk=None):
        team = self.get_object()
        if team.owner == request.user:
            return Response({"error": {"code": "forbidden", "message": "Создатель не может выйти из своей команды.",
                                       "details": {}}}, status=status.HTTP_400_BAD_REQUEST)
        team.memberships.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(request=RemoveMemberSerializer, responses={204: None})
    @action(detail=True, methods=["post"], url_path="remove-member")
    def remove_member(self, request, pk=None):
        data = RemoveMemberSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.remove_member(self.get_object(), request.user, data.validated_data["user"])
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---------- Заявки и приглашения ----------

class DecisionMixin:
    """PATCH /<id>/  {"status": "accepted" | "rejected"}"""
    decide = None

    @extend_schema(request=DecisionSerializer)
    def partial_update(self, request, *args, **kwargs):
        obj = self.get_object()
        data = DecisionSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        obj = type(self).decide(obj, request.user, data.validated_data["status"])
        return Response(self.get_serializer(obj).data)


class TeacherApplicationViewSet(DecisionMixin, mixins.CreateModelMixin, mixins.ListModelMixin,
                                mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                                viewsets.GenericViewSet):
    """Заявки преподавателю. Преподаватель видит входящие, студент - отправленные."""
    serializer_class = TeacherApplicationSerializer
    filterset_fields = ["status"]
    http_method_names = ["get", "post", "patch"]
    decide = staticmethod(services.decide_teacher_application)

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # генерация схемы Swagger
            return TeacherApplication.objects.none()
        qs = TeacherApplication.objects.select_related("team", "teacher", "topic", "sender")
        u = self.request.user
        return qs.filter(teacher=u) if u.is_teacher else qs.filter(team__memberships__user=u).distinct()

    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)


class JoinRequestViewSet(DecisionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                         mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """Заявки на вступление: ?box=incoming (в мои команды) или ?box=outgoing (мои)."""
    serializer_class = JoinRequestSerializer
    filterset_fields = ["status"]
    http_method_names = ["get", "patch"]
    decide = staticmethod(services.decide_join_request)

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # генерация схемы Swagger
            return JoinRequest.objects.none()
        qs = JoinRequest.objects.select_related("team", "user")
        u = self.request.user
        box = self.request.query_params.get("box")
        if box == "incoming":
            return qs.filter(team__owner=u)
        if box == "outgoing":
            return qs.filter(user=u)
        return qs.filter(team__owner=u) | qs.filter(user=u)


class InvitationViewSet(DecisionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                        mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """Приглашения: ?box=incoming (мне) или ?box=outgoing (я пригласил)."""
    serializer_class = InvitationSerializer
    filterset_fields = ["status"]
    http_method_names = ["get", "patch"]
    decide = staticmethod(services.decide_invitation)

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # генерация схемы Swagger
            return Invitation.objects.none()
        qs = Invitation.objects.select_related("team", "invited_user", "invited_by")
        u = self.request.user
        box = self.request.query_params.get("box")
        if box == "incoming":
            return qs.filter(invited_user=u)
        if box == "outgoing":
            return qs.filter(invited_by=u)
        return qs.filter(invited_user=u) | qs.filter(invited_by=u)
