"""Unit-тесты бизнес-логики (api/services.py)."""
import pytest
from rest_framework.exceptions import PermissionDenied, ValidationError

from api import services
from core.models import Status, TeamMember


def test_create_team_adds_owner_as_member(student):
    team = services.create_team(student, name="Alpha")
    member = TeamMember.objects.get(team=team, user=student)
    assert member.role == TeamMember.Role.OWNER


def test_join_request_and_accept_adds_member(team, student, student2):
    jr = services.request_to_join(team, student2, "Хочу в команду")
    assert jr.status == Status.PENDING
    services.decide_join_request(jr, student, Status.ACCEPTED)
    assert team.memberships.filter(user=student2).exists()


def test_duplicate_join_request_rejected(team, student2):
    services.request_to_join(team, student2)
    with pytest.raises(ValidationError):
        services.request_to_join(team, student2)


def test_teacher_cannot_join_team(team, teacher):
    with pytest.raises(PermissionDenied):
        services.request_to_join(team, teacher)


def test_closed_team_rejects_requests(team, student2):
    team.is_open = False
    team.save()
    with pytest.raises(ValidationError):
        services.request_to_join(team, student2)


def test_full_team_rejects_new_member(team, make_user):
    services.add_member(team, make_user("m2"))
    services.add_member(team, make_user("m3"))  # max_members = 3
    with pytest.raises(ValidationError):
        services.add_member(team, make_user("m4"))


def test_only_owner_can_decide(team, student2, make_user):
    jr = services.request_to_join(team, student2)
    with pytest.raises(PermissionDenied):
        services.decide_join_request(jr, make_user("stranger"), Status.ACCEPTED)


def test_decision_cannot_be_changed(team, student, student2):
    jr = services.request_to_join(team, student2)
    services.decide_join_request(jr, student, Status.REJECTED)
    with pytest.raises(ValidationError):
        services.decide_join_request(jr, student, Status.ACCEPTED)


def test_invite_and_accept(team, student, student2):
    inv = services.invite(team, student, "student2")
    services.decide_invitation(inv, student2, Status.ACCEPTED)
    assert team.memberships.filter(user=student2).exists()


def test_invite_unknown_user(team, student):
    with pytest.raises(ValidationError):
        services.invite(team, student, "nobody")
