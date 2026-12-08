"""Заполняет базу тестовыми данными: python manage.py seed_demo
Пароль у всех демо-пользователей: demo12345
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import (Invitation, JoinRequest, Team, TeamMember, TeacherApplication,
                         Topic, University, User)

PASSWORD = "demo12345"


class Command(BaseCommand):
    help = "Создаёт демо-данные (университеты, преподаватели, студенты, темы, команды, заявки)"

    @transaction.atomic
    def handle(self, *args, **options):
        if User.objects.filter(username="ivanov").exists():
            self.stdout.write(self.style.WARNING("Демо-данные уже есть, пропускаю."))
            return

        aitu = University.objects.create(name="Astana IT University", city="Астана")
        kbtu = University.objects.create(name="КБТУ", city="Алматы")

        def mk(username, first, last, role=User.Role.STUDENT, **extra):
            u = User(username=username, first_name=first, last_name=last, role=role,
                     email=f"{username}@teamfinder.test", **extra)
            u.set_password(PASSWORD)
            u.save()
            return u

        # Преподаватели (п.1 ТЗ: «сначала добавить преподавателей»)
        ivanov = mk("ivanov", "Сергей", "Иванов", User.Role.TEACHER, university=aitu,
                    school="School of Software Engineering", bio="Веб-разработка, базы данных.")
        akhmetova = mk("akhmetova", "Айгуль", "Ахметова", User.Role.TEACHER, university=aitu,
                       school="School of Digital Design", bio="UX/UI, продуктовый дизайн.")
        mk("petrov", "Дмитрий", "Петров", User.Role.TEACHER, university=kbtu,
           school="School of IT", bio="Машинное обучение.")

        # Темы преподавателей (п.3)
        t1 = Topic.objects.create(teacher=ivanov, title="Платформа поиска тиммейтов для студентов",
                                  description="Веб-приложение для сбора команд на диплом и хакатоны.")
        Topic.objects.create(teacher=ivanov, title="Система бронирования аудиторий",
                             description="Расписание и бронирование аудиторий университета.")
        Topic.objects.create(teacher=akhmetova, title="Редизайн мобильного приложения университета")

        # Студенты (п.7: универ + студбилет; для демо без файла)
        s = {}
        for username, first, last, spec, gender in [
            ("tamerlan", "Тамерлан", "К.", "Digital Engineering", "male"),
            ("aruzhan", "Аружан", "С.", "Digital Engineering", "female"),
            ("dias", "Диас", "Н.", "Digital Engineering", "male"),
            ("madina", "Мадина", "Т.", "Digital Management", "female"),
            ("alina", "Алина", "Б.", "Digital Design", "female"),
            ("nursultan", "Нурсултан", "Е.", "Software Engineering", "male"),
        ]:
            s[username] = mk(username, first, last, university=aitu, specialty=spec,
                             gender=gender, school="School of Software Engineering", is_verified=True)

        # Команды (п.6)
        tf = Team.objects.create(
            name="TeamFinder", owner=s["tamerlan"], project_topic=t1.title,
            description="Делаем приложение для поиска тиммейтов к диплому и хакатонам.",
            requirements="Знание Python/Django или Figma, готовность работать 10 ч/неделю.",
            chat_link="https://t.me/+teamfinder_demo",
        )
        TeamMember.objects.create(team=tf, user=s["tamerlan"], role=TeamMember.Role.OWNER)
        TeamMember.objects.create(team=tf, user=s["aruzhan"])

        hack = Team.objects.create(
            name="Hackathon Crew", owner=s["nursultan"], project_topic="Бот для расписания",
            description="Собираемся на весенний хакатон.", requirements="Любой стек, главное желание.",
        )
        TeamMember.objects.create(team=hack, user=s["nursultan"], role=TeamMember.Role.OWNER)

        # Заявка преподавателю (п.2)
        TeacherApplication.objects.create(
            team=tf, teacher=ivanov, topic=t1, sender=s["tamerlan"],
            letter="Здравствуйте! Наша команда хотела бы взять эту тему для дипломного проекта.",
        )
        # Заявка на вступление (п.5) и приглашение (п.6)
        JoinRequest.objects.create(team=tf, user=s["dias"], message="Хочу заниматься бэкендом.")
        Invitation.objects.create(team=tf, invited_user=s["madina"], invited_by=s["tamerlan"])
        Invitation.objects.create(team=tf, invited_user=s["alina"], invited_by=s["tamerlan"])

        if not User.objects.filter(is_superuser=True).exists():
            User.objects.create_superuser("admin", "admin@teamfinder.test", "admin12345")

        self.stdout.write(self.style.SUCCESS(
            f"Готово. Пароль демо-пользователей: {PASSWORD}; админка: admin / admin12345"))
