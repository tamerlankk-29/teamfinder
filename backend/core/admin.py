from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import (Invitation, JoinRequest, Team, TeamMember, TeacherApplication,
                     Topic, University, User)


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ("username", "first_name", "last_name", "role", "university", "specialty", "is_verified")
    list_filter = ("role", "university", "is_verified")
    fieldsets = UserAdmin.fieldsets + (
        ("Профиль TeamFinder", {"fields": ("role", "university", "school", "specialty",
                                           "gender", "bio", "student_card", "is_verified")}),
    )


class TeamMemberInline(admin.TabularInline):
    model = TeamMember
    extra = 0


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "project_topic", "is_open", "created_at")
    inlines = [TeamMemberInline]


@admin.register(Topic)
class TopicAdmin(admin.ModelAdmin):
    list_display = ("title", "teacher", "is_open")


@admin.register(TeacherApplication)
class TeacherApplicationAdmin(admin.ModelAdmin):
    list_display = ("team", "teacher", "topic_display", "status", "created_at")
    list_filter = ("status",)


@admin.register(JoinRequest)
class JoinRequestAdmin(admin.ModelAdmin):
    list_display = ("user", "team", "status", "created_at")


@admin.register(Invitation)
class InvitationAdmin(admin.ModelAdmin):
    list_display = ("invited_user", "team", "invited_by", "status", "created_at")


admin.site.register(University)
admin.site.register(TeamMember)
