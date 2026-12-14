"""Интеграционные тесты API: запросы проходят через HTTP-слой и пишут в БД."""
from api import services
from core.models import Status, Team, TeacherApplication


def test_team_crud(auth_client, student):
    client = auth_client(student)
    # Create
    resp = client.post("/api/teams/", {"name": "CRUD Team", "project_topic": "Тест", "max_members": 4}, format="json")
    assert resp.status_code == 201
    team_id = resp.data["id"]
    assert resp.data["members_count"] == 1
    # Read
    resp = client.get(f"/api/teams/{team_id}/")
    assert resp.status_code == 200 and resp.data["name"] == "CRUD Team"
    # Update
    resp = client.patch(f"/api/teams/{team_id}/", {"description": "Новое описание"}, format="json")
    assert resp.status_code == 200
    assert Team.objects.get(pk=team_id).description == "Новое описание"
    # Delete
    resp = client.delete(f"/api/teams/{team_id}/")
    assert resp.status_code == 204
    assert not Team.objects.filter(pk=team_id).exists()


def test_team_validation_error_format(auth_client, student):
    resp = auth_client(student).post("/api/teams/", {"name": "A"}, format="json")
    assert resp.status_code == 400
    assert set(resp.data["error"]) == {"code", "message", "details"}
    assert "name" in resp.data["error"]["details"]


def test_team_search_and_pagination(auth_client, student):
    client = auth_client(student)
    for i in range(12):
        client.post("/api/teams/", {"name": f"Team {i:02d}", "project_topic": "AI" if i % 2 else "Web"}, format="json")
    resp = client.get("/api/teams/?page=2")
    assert resp.status_code == 200
    assert resp.data["count"] == 12 and len(resp.data["results"]) == 2
    resp = client.get("/api/teams/?search=AI")
    assert resp.data["count"] == 6


def test_chat_link_hidden_from_non_members(auth_client, team, student2):
    team.chat_link = "https://t.me/test"
    team.save()
    resp = auth_client(student2).get(f"/api/teams/{team.id}/")
    assert resp.data["chat_link"] == ""


def test_join_flow_via_api(auth_client, team, student, student2):
    resp = auth_client(student2).post(f"/api/teams/{team.id}/join/", {"message": "Привет"}, format="json")
    assert resp.status_code == 201
    jr_id = resp.data["id"]
    owner = auth_client(student)
    incoming = owner.get("/api/join-requests/?box=incoming").data["results"]
    assert [r["id"] for r in incoming] == [jr_id]
    resp = owner.patch(f"/api/join-requests/{jr_id}/", {"status": "accepted"}, format="json")
    assert resp.status_code == 200 and resp.data["status"] == Status.ACCEPTED
    assert team.memberships.filter(user=student2).exists()


def test_teacher_application_flow(auth_client, team, student, teacher, topic):
    resp = auth_client(student).post("/api/applications/", {
        "team": team.id, "teacher": teacher.id, "topic": topic.id,
        "letter": "Здравствуйте! Хотим взять эту тему для диплома.",
    }, format="json")
    assert resp.status_code == 201
    teacher_client = auth_client(teacher)
    assert teacher_client.get("/api/applications/").data["count"] == 1
    resp = teacher_client.patch(f"/api/applications/{resp.data['id']}/", {"status": "accepted"}, format="json")
    assert resp.status_code == 200
    assert TeacherApplication.objects.get().status == Status.ACCEPTED


def test_application_requires_topic(auth_client, team, student, teacher):
    resp = auth_client(student).post("/api/applications/", {
        "team": team.id, "teacher": teacher.id, "letter": "Здравствуйте! Хотим взять тему для диплома.",
    }, format="json")
    assert resp.status_code == 400
    assert "topic_title" in resp.data["error"]["details"]


def test_student_filters(auth_client, student, student2):
    client = auth_client(student)
    resp = client.get("/api/students/?gender=female")
    assert [s["username"] for s in resp.data["results"]] == ["student2"]
    resp = client.get("/api/students/?specialty=engineering")
    assert [s["username"] for s in resp.data["results"]] == ["student1"]


def test_teacher_profile_contains_topics(auth_client, student, teacher, topic):
    resp = auth_client(student).get(f"/api/teachers/{teacher.id}/")
    assert resp.status_code == 200
    assert resp.data["topics"][0]["title"] == topic.title


def test_non_owner_cannot_invite(auth_client, team, student2, make_user):
    make_user("student3")
    resp = auth_client(student2).post(f"/api/teams/{team.id}/invite/", {"username": "student3"}, format="json")
    assert resp.status_code == 403


def test_admin_hidden_from_teammate_search(auth_client, student, make_user):
    make_user("admin1", is_staff=True)
    resp = auth_client(student).get("/api/students/")
    assert "admin1" not in [s["username"] for s in resp.data["results"]]


def test_owner_can_remove_member(auth_client, team, student, student2):
    services.add_member(team, student2)
    resp = auth_client(student).post(f"/api/teams/{team.id}/remove-member/", {"user": student2.id}, format="json")
    assert resp.status_code == 204
    assert not team.memberships.filter(user=student2).exists()


def test_member_cannot_remove_others(auth_client, team, student, student2, make_user):
    student3 = make_user("student3")
    services.add_member(team, student2)
    services.add_member(team, student3)
    resp = auth_client(student2).post(f"/api/teams/{team.id}/remove-member/", {"user": student3.id}, format="json")
    assert resp.status_code == 403
    assert team.memberships.filter(user=student3).exists()


def test_owner_cannot_remove_self(auth_client, team, student):
    resp = auth_client(student).post(f"/api/teams/{team.id}/remove-member/", {"user": student.id}, format="json")
    assert resp.status_code == 400
    assert resp.data["error"]["code"] == "validation_error"
