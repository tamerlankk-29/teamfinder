"""Модель данных TeamFinder.

Таблицы:
  University          - университет
  User                - пользователь (студент / преподаватель; админ = is_staff)
  Topic               - тема, которую предлагает преподаватель
  Team                - команда (группа студентов)
  TeamMember          - участник команды (связь Team <-> User)
  TeacherApplication  - заявка команды преподавателю (тема + письмо)
  JoinRequest         - заявка студента на вступление в команду
  Invitation          - приглашение студента в команду
"""
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models import Q


class Status(models.TextChoices):
    PENDING = "pending", "На рассмотрении"
    ACCEPTED = "accepted", "Принята"
    REJECTED = "rejected", "Отклонена"


class TimeStamped(models.Model):
    created_at = models.DateTimeField("Создано", auto_now_add=True)
    updated_at = models.DateTimeField("Изменено", auto_now=True)

    class Meta:
        abstract = True


class University(models.Model):
    name = models.CharField("Название", max_length=200, unique=True)
    city = models.CharField("Город", max_length=100, blank=True)

    class Meta:
        verbose_name = "Университет"
        verbose_name_plural = "Университеты"
        ordering = ["name"]

    def __str__(self):
        return self.name


class User(AbstractUser):
    class Role(models.TextChoices):
        STUDENT = "student", "Студент"
        TEACHER = "teacher", "Преподаватель"

    class Gender(models.TextChoices):
        MALE = "male", "Мужской"
        FEMALE = "female", "Женский"

    email = models.EmailField("Email", unique=True)
    role = models.CharField("Роль", max_length=10, choices=Role.choices, default=Role.STUDENT)
    university = models.ForeignKey(
        University, verbose_name="Университет", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="users",
    )
    school = models.CharField("Школа / факультет", max_length=150, blank=True)
    specialty = models.CharField("Специальность", max_length=150, blank=True)
    gender = models.CharField("Пол", max_length=10, choices=Gender.choices, blank=True)
    bio = models.TextField("О себе", blank=True)
    student_card = models.FileField("Студенческий билет", upload_to="student_cards/", blank=True)
    is_verified = models.BooleanField("Студбилет проверен", default=False)

    class Meta:
        verbose_name = "Пользователь"
        verbose_name_plural = "Пользователи"
        indexes = [
            models.Index(fields=["role"]),
            models.Index(fields=["specialty"]),
            models.Index(fields=["school"]),
        ]

    def __str__(self):
        return self.get_full_name() or self.username

    @property
    def is_teacher(self):
        return self.role == self.Role.TEACHER


class Topic(TimeStamped):
    teacher = models.ForeignKey(
        User, verbose_name="Преподаватель", on_delete=models.CASCADE,
        related_name="topics", limit_choices_to={"role": User.Role.TEACHER},
    )
    title = models.CharField("Тема", max_length=255)
    description = models.TextField("Описание", blank=True)
    is_open = models.BooleanField("Открыта для заявок", default=True)

    class Meta:
        verbose_name = "Тема преподавателя"
        verbose_name_plural = "Темы преподавателей"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["teacher", "title"], name="unique_topic_per_teacher"),
        ]

    def __str__(self):
        return self.title


class Team(TimeStamped):
    name = models.CharField("Название", max_length=150, unique=True)
    avatar = models.ImageField("Аватарка", upload_to="team_avatars/", blank=True)
    project_topic = models.CharField("Тема проекта", max_length=255, blank=True)
    description = models.TextField("Описание проекта", blank=True)
    requirements = models.TextField("Требования для вступления", blank=True)
    chat_link = models.URLField("Ссылка на чат (Telegram / WhatsApp)", blank=True)
    max_members = models.PositiveSmallIntegerField("Максимум участников", default=5)
    owner = models.ForeignKey(
        User, verbose_name="Создатель", on_delete=models.CASCADE, related_name="owned_teams",
    )
    members = models.ManyToManyField(User, through="TeamMember", related_name="teams")
    is_open = models.BooleanField("Набор открыт", default=True)

    class Meta:
        verbose_name = "Команда"
        verbose_name_plural = "Команды"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["is_open", "-created_at"])]

    def __str__(self):
        return self.name


class TeamMember(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "Создатель"
        MEMBER = "member", "Участник"

    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField("Роль в команде", max_length=10, choices=Role.choices, default=Role.MEMBER)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Участник команды"
        verbose_name_plural = "Участники команд"
        constraints = [
            models.UniqueConstraint(fields=["team", "user"], name="unique_team_member"),
        ]

    def __str__(self):
        return f"{self.user} в {self.team}"


class TeacherApplication(TimeStamped):
    """Заявка команды преподавателю: тема, команда, письмо."""
    team = models.ForeignKey(Team, verbose_name="Команда", on_delete=models.CASCADE,
                             related_name="teacher_applications")
    teacher = models.ForeignKey(
        User, verbose_name="Преподаватель", on_delete=models.CASCADE,
        related_name="incoming_applications", limit_choices_to={"role": User.Role.TEACHER},
    )
    topic = models.ForeignKey(
        Topic, verbose_name="Тема из списка преподавателя", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="applications",
    )
    topic_title = models.CharField("Своя тема (если не из списка)", max_length=255, blank=True)
    letter = models.TextField("Письмо преподавателю")
    sender = models.ForeignKey(User, verbose_name="Отправитель", on_delete=models.CASCADE,
                               related_name="sent_applications")
    status = models.CharField("Статус", max_length=10, choices=Status.choices, default=Status.PENDING)

    class Meta:
        verbose_name = "Заявка преподавателю"
        verbose_name_plural = "Заявки преподавателям"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["teacher", "status"])]
        constraints = [
            models.UniqueConstraint(fields=["team", "teacher"], condition=Q(status="pending"),
                                    name="one_pending_application_per_teacher"),
        ]

    def __str__(self):
        return f"{self.team} → {self.teacher}"

    @property
    def topic_display(self):
        return self.topic.title if self.topic else self.topic_title


class JoinRequest(TimeStamped):
    """Студент подаёт заявку на вступление в команду."""
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="join_requests")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="join_requests")
    message = models.TextField("Сообщение", blank=True)
    status = models.CharField("Статус", max_length=10, choices=Status.choices, default=Status.PENDING)

    class Meta:
        verbose_name = "Заявка на вступление"
        verbose_name_plural = "Заявки на вступление"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["team", "status"])]
        constraints = [
            models.UniqueConstraint(fields=["team", "user"], condition=Q(status="pending"),
                                    name="one_pending_join_request"),
        ]

    def __str__(self):
        return f"{self.user} → {self.team}"


class Invitation(TimeStamped):
    """Владелец команды приглашает студента."""
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="invitations")
    invited_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="invitations")
    invited_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sent_invitations")
    status = models.CharField("Статус", max_length=10, choices=Status.choices, default=Status.PENDING)

    class Meta:
        verbose_name = "Приглашение в команду"
        verbose_name_plural = "Приглашения в команды"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["invited_user", "status"])]
        constraints = [
            models.UniqueConstraint(fields=["team", "invited_user"], condition=Q(status="pending"),
                                    name="one_pending_invitation"),
        ]

    def __str__(self):
        return f"{self.team} → {self.invited_user}"
