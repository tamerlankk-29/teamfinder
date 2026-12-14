"""Сериализаторы = валидаторы входных данных и формат JSON-ответов."""
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from core.models import (Invitation, JoinRequest, Status, Team, TeamMember, TeacherApplication,
                         Topic, University, User)

MAX_UPLOAD_MB = 5


def validate_file_size(f):
    if f and f.size > MAX_UPLOAD_MB * 1024 * 1024:
        raise serializers.ValidationError(f"Файл больше {MAX_UPLOAD_MB} МБ.")
    return f


class UniversitySerializer(serializers.ModelSerializer):
    class Meta:
        model = University
        fields = ["id", "name", "city"]


class UserShortSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "full_name", "role"]

    def get_full_name(self, obj) -> str:
        return obj.get_full_name() or obj.username


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    university = UniversitySerializer(read_only=True)
    university_id = serializers.PrimaryKeyRelatedField(
        source="university", queryset=University.objects.all(), write_only=True, required=False, allow_null=True,
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "full_name", "role",
                  "university", "university_id", "school", "specialty", "gender", "bio",
                  "is_verified", "is_staff"]
        read_only_fields = ["id", "username", "role", "is_verified", "is_staff"]

    def get_full_name(self, obj) -> str:
        return obj.get_full_name() or obj.username


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})
    university_id = serializers.PrimaryKeyRelatedField(
        source="university", queryset=University.objects.all(), required=True,
    )
    student_card = serializers.FileField(required=False, validators=[validate_file_size])

    class Meta:
        model = User
        fields = ["username", "email", "password", "first_name", "last_name", "university_id",
                  "school", "specialty", "gender", "student_card"]
        extra_kwargs = {"first_name": {"required": True}, "last_name": {"required": True},
                        "email": {"required": True}}

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        # Через регистрацию создаются только студенты. Преподавателей добавляет администратор.
        password = validated_data.pop("password")
        user = User(role=User.Role.STUDENT, **validated_data)
        user.set_password(password)  # пароль хранится только в виде хэша
        user.save()
        return user


class TopicSerializer(serializers.ModelSerializer):
    teacher = UserShortSerializer(read_only=True)

    class Meta:
        model = Topic
        fields = ["id", "teacher", "title", "description", "is_open", "created_at"]
        read_only_fields = ["id", "teacher", "created_at"]

    def validate_title(self, value):
        if len(value.strip()) < 5:
            raise serializers.ValidationError("Название темы должно быть не короче 5 символов.")
        return value.strip()


class TeacherSerializer(UserSerializer):
    topics = TopicSerializer(many=True, read_only=True)

    class Meta(UserSerializer.Meta):
        fields = ["id", "username", "full_name", "university", "school", "bio", "topics"]


class TeamMemberSerializer(serializers.ModelSerializer):
    user = UserShortSerializer(read_only=True)

    class Meta:
        model = TeamMember
        fields = ["id", "user", "role", "joined_at"]


class TeamSerializer(serializers.ModelSerializer):
    owner = UserShortSerializer(read_only=True)
    members = TeamMemberSerializer(source="memberships", many=True, read_only=True)
    members_count = serializers.IntegerField(read_only=True)
    is_member = serializers.SerializerMethodField()
    avatar = serializers.ImageField(required=False, allow_null=True, validators=[validate_file_size])

    class Meta:
        model = Team
        fields = ["id", "name", "avatar", "project_topic", "description", "requirements", "chat_link",
                  "max_members", "is_open", "owner", "members", "members_count", "is_member",
                  "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]

    def get_is_member(self, obj) -> bool:
        user = self.context["request"].user
        return any(m.user_id == user.id for m in obj.memberships.all())

    def to_representation(self, obj):
        data = super().to_representation(obj)
        # Ссылку на чат видят только участники команды
        if not data.get("is_member"):
            data["chat_link"] = ""
        return data

    def validate_name(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Название должно быть не короче 3 символов.")
        return value.strip()

    def validate_max_members(self, value):
        if not 2 <= value <= 10:
            raise serializers.ValidationError("В команде может быть от 2 до 10 человек.")
        return value


class TeacherApplicationSerializer(serializers.ModelSerializer):
    team = serializers.PrimaryKeyRelatedField(queryset=Team.objects.all())
    team_name = serializers.CharField(source="team.name", read_only=True)
    teacher = serializers.PrimaryKeyRelatedField(queryset=User.objects.filter(role=User.Role.TEACHER))
    teacher_name = serializers.CharField(source="teacher.get_full_name", read_only=True)
    topic = serializers.PrimaryKeyRelatedField(queryset=Topic.objects.all(), required=False, allow_null=True)
    topic_display = serializers.CharField(read_only=True)
    sender = UserShortSerializer(read_only=True)

    class Meta:
        model = TeacherApplication
        fields = ["id", "team", "team_name", "teacher", "teacher_name", "topic", "topic_title",
                  "topic_display", "letter", "sender", "status", "created_at"]
        read_only_fields = ["id", "sender", "status", "created_at"]

    def validate(self, attrs):
        request = self.context["request"]
        team, teacher, topic = attrs["team"], attrs["teacher"], attrs.get("topic")
        if team.owner != request.user:
            raise serializers.ValidationError({"team": "Отправить заявку может только создатель команды."})
        if not topic and not attrs.get("topic_title", "").strip():
            raise serializers.ValidationError({"topic_title": "Выберите тему из списка или впишите свою."})
        if topic and topic.teacher_id != teacher.id:
            raise serializers.ValidationError({"topic": "Эта тема принадлежит другому преподавателю."})
        if len(attrs.get("letter", "").strip()) < 20:
            raise serializers.ValidationError({"letter": "Письмо должно быть не короче 20 символов."})
        return attrs


class JoinRequestSerializer(serializers.ModelSerializer):
    user = UserShortSerializer(read_only=True)
    team_name = serializers.CharField(source="team.name", read_only=True)

    class Meta:
        model = JoinRequest
        fields = ["id", "team", "team_name", "user", "message", "status", "created_at"]
        read_only_fields = ["id", "team", "user", "status", "created_at"]


class InvitationSerializer(serializers.ModelSerializer):
    team_name = serializers.CharField(source="team.name", read_only=True)
    invited_user = UserShortSerializer(read_only=True)
    invited_by = UserShortSerializer(read_only=True)

    class Meta:
        model = Invitation
        fields = ["id", "team", "team_name", "invited_user", "invited_by", "status", "created_at"]
        read_only_fields = fields


class InviteSerializer(serializers.Serializer):
    username = serializers.CharField()


class RemoveMemberSerializer(serializers.Serializer):
    user = serializers.IntegerField(help_text="id пользователя, которого нужно исключить")


class DecisionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[Status.ACCEPTED, Status.REJECTED])
