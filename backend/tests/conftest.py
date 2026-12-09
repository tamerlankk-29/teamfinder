import pytest
from rest_framework.test import APIClient

from api import services
from core.models import Topic, University, User

PASSWORD = "Str0ngPass!42"


@pytest.fixture
def university(db):
    return University.objects.create(name="Test University", city="Астана")


@pytest.fixture
def make_user(db, university):
    def _make(username, role=User.Role.STUDENT, **extra):
        user = User(username=username, email=f"{username}@test.local", role=role,
                    first_name=username.capitalize(), university=university, **extra)
        user.set_password(PASSWORD)
        user.save()
        return user
    return _make


@pytest.fixture
def student(make_user):
    return make_user("student1", specialty="Digital Engineering", gender="male")


@pytest.fixture
def student2(make_user):
    return make_user("student2", specialty="Digital Design", gender="female")


@pytest.fixture
def teacher(make_user):
    return make_user("teacher1", role=User.Role.TEACHER)


@pytest.fixture
def topic(teacher):
    return Topic.objects.create(teacher=teacher, title="Платформа поиска тиммейтов")


@pytest.fixture
def team(student):
    return services.create_team(student, name="Test Team", project_topic="Тема", max_members=3)


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def auth_client():
    """auth_client(user) -> APIClient с JWT-токеном этого пользователя."""
    def _client(user):
        client = APIClient()
        resp = client.post("/api/auth/login/", {"username": user.username, "password": PASSWORD}, format="json")
        assert resp.status_code == 200, resp.data
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {resp.data['access']}")
        return client
    return _client
