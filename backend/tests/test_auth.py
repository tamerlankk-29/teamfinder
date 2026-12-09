"""Тесты аутентификации и прав доступа."""
from core.models import User

from .conftest import PASSWORD


def test_register_creates_student_with_hashed_password(api_client, university):
    resp = api_client.post("/api/auth/register/", {
        "username": "newuser", "email": "new@test.local", "password": PASSWORD,
        "first_name": "New", "last_name": "User", "university_id": university.id,
    }, format="json")
    assert resp.status_code == 201
    user = User.objects.get(username="newuser")
    assert user.role == User.Role.STUDENT
    assert user.password != PASSWORD and user.check_password(PASSWORD)
    assert "password" not in resp.data


def test_register_rejects_weak_password(api_client, university):
    resp = api_client.post("/api/auth/register/", {
        "username": "weak", "email": "weak@test.local", "password": "12345678",
        "first_name": "W", "last_name": "P", "university_id": university.id,
    }, format="json")
    assert resp.status_code == 400
    assert resp.data["error"]["code"] == "validation_error"
    assert "password" in resp.data["error"]["details"]


def test_register_duplicate_username(api_client, student, university):
    resp = api_client.post("/api/auth/register/", {
        "username": student.username, "email": "other@test.local", "password": PASSWORD,
        "first_name": "A", "last_name": "B", "university_id": university.id,
    }, format="json")
    assert resp.status_code == 400


def test_login_returns_tokens(api_client, student):
    resp = api_client.post("/api/auth/login/", {"username": "student1", "password": PASSWORD}, format="json")
    assert resp.status_code == 200
    assert {"access", "refresh"} <= resp.data.keys()


def test_login_wrong_password(api_client, student):
    resp = api_client.post("/api/auth/login/", {"username": "student1", "password": "wrong"}, format="json")
    assert resp.status_code == 401


def test_private_endpoint_requires_token(api_client):
    resp = api_client.get("/api/teams/")
    assert resp.status_code == 401
    assert resp.data["error"]["code"] == "not_authenticated"


def test_me_returns_current_user(auth_client, student):
    resp = auth_client(student).get("/api/auth/me/")
    assert resp.status_code == 200
    assert resp.data["username"] == "student1"


def test_student_cannot_create_topic(auth_client, student):
    resp = auth_client(student).post("/api/topics/", {"title": "Тема студента"}, format="json")
    assert resp.status_code == 403


def test_teacher_can_create_topic(auth_client, teacher):
    resp = auth_client(teacher).post("/api/topics/", {"title": "Новая тема"}, format="json")
    assert resp.status_code == 201


def test_non_owner_cannot_edit_team(auth_client, team, student2):
    resp = auth_client(student2).patch(f"/api/teams/{team.id}/", {"name": "Hacked"}, format="json")
    assert resp.status_code == 403
