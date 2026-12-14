"""Бизнес-логика: заявки, приглашения, вступление в команду.

Контроллеры (views.py) только принимают запрос и вызывают эти функции,
поэтому логику легко покрыть unit-тестами.
"""
from django.db import transaction
from rest_framework.exceptions import PermissionDenied, ValidationError

from core.models import Invitation, JoinRequest, Status, Team, TeamMember, User


@transaction.atomic
def create_team(owner: User, **data) -> Team:
    team = Team.objects.create(owner=owner, **data)
    TeamMember.objects.create(team=team, user=owner, role=TeamMember.Role.OWNER)
    return team


def _ensure_has_place(team: Team):
    if team.memberships.count() >= team.max_members:
        raise ValidationError({"team": "В команде нет свободных мест."})


def add_member(team: Team, user: User) -> TeamMember:
    _ensure_has_place(team)
    member, _ = TeamMember.objects.get_or_create(team=team, user=user)
    return member


def request_to_join(team: Team, user: User, message: str = "") -> JoinRequest:
    if user.is_teacher:
        raise PermissionDenied("Преподаватель не может вступать в команды.")
    if not team.is_open:
        raise ValidationError({"team": "Набор в команду закрыт."})
    if team.memberships.filter(user=user).exists():
        raise ValidationError({"team": "Вы уже состоите в этой команде."})
    if JoinRequest.objects.filter(team=team, user=user, status=Status.PENDING).exists():
        raise ValidationError({"team": "Вы уже отправили заявку в эту команду."})
    _ensure_has_place(team)
    return JoinRequest.objects.create(team=team, user=user, message=message)


def remove_member(team: Team, actor: User, user_id: int) -> None:
    """Создатель исключает участника из команды."""
    if team.owner != actor:
        raise PermissionDenied("Исключать участников может только создатель команды.")
    if team.owner_id == user_id:
        raise ValidationError({"user": "Создатель не может исключить сам себя."})
    deleted, _ = team.memberships.filter(user_id=user_id).delete()
    if not deleted:
        raise ValidationError({"user": "Этот пользователь не состоит в команде."})


def invite(team: Team, invited_by: User, username: str) -> Invitation:
    if team.owner != invited_by:
        raise PermissionDenied("Приглашать может только создатель команды.")
    try:
        user = User.objects.get(username=username, role=User.Role.STUDENT)
    except User.DoesNotExist:
        raise ValidationError({"username": "Студент с таким логином не найден."})
    if team.memberships.filter(user=user).exists():
        raise ValidationError({"username": "Этот студент уже в команде."})
    if Invitation.objects.filter(team=team, invited_user=user, status=Status.PENDING).exists():
        raise ValidationError({"username": "Приглашение уже отправлено."})
    return Invitation.objects.create(team=team, invited_user=user, invited_by=invited_by)


def _ensure_pending(obj):
    if obj.status != Status.PENDING:
        raise ValidationError({"status": "Заявка уже рассмотрена."})


@transaction.atomic
def decide_join_request(jr: JoinRequest, actor: User, status: str) -> JoinRequest:
    if jr.team.owner != actor:
        raise PermissionDenied("Решение принимает создатель команды.")
    _ensure_pending(jr)
    if status == Status.ACCEPTED:
        add_member(jr.team, jr.user)
    jr.status = status
    jr.save(update_fields=["status", "updated_at"])
    return jr


@transaction.atomic
def decide_invitation(inv: Invitation, actor: User, status: str) -> Invitation:
    if inv.invited_user != actor:
        raise PermissionDenied("Ответить на приглашение может только приглашённый.")
    _ensure_pending(inv)
    if status == Status.ACCEPTED:
        add_member(inv.team, actor)
    inv.status = status
    inv.save(update_fields=["status", "updated_at"])
    return inv


def decide_teacher_application(app, actor: User, status: str):
    if app.teacher != actor:
        raise PermissionDenied("Решение принимает преподаватель, которому отправлена заявка.")
    _ensure_pending(app)
    app.status = status
    app.save(update_fields=["status", "updated_at"])
    return app
