import django_filters

from core.models import Team, User


class StudentFilter(django_filters.FilterSet):
    """Поиск тиммейта: /api/students/?specialty=...&school=...&gender=female&university=1"""
    specialty = django_filters.CharFilter(lookup_expr="icontains")
    school = django_filters.CharFilter(lookup_expr="icontains")

    class Meta:
        model = User
        fields = ["specialty", "school", "gender", "university"]


class TeamFilter(django_filters.FilterSet):
    """/api/teams/?is_open=true&has_places=true&mine=true"""
    has_places = django_filters.BooleanFilter(method="filter_has_places")
    mine = django_filters.BooleanFilter(method="filter_mine")

    class Meta:
        model = Team
        fields = ["is_open"]

    def filter_has_places(self, qs, name, value):
        from django.db.models import F
        if value:
            return qs.filter(members_count__lt=F("max_members"))
        return qs

    def filter_mine(self, qs, name, value):
        if value:
            return qs.filter(memberships__user=self.request.user)
        return qs
