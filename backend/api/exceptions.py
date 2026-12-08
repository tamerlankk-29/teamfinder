"""Централизованная обработка ошибок API.

Любая ошибка возвращается в одном формате:
    {"error": {"code": "validation_error", "message": "...", "details": {...}}}
Внутренние ошибки (500) не раскрывают детали клиенту.
"""
import logging

from django.db import IntegrityError
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def _message_from(details):
    if isinstance(details, dict):
        if "detail" in details:
            return str(details["detail"])
        first = next(iter(details.values()), "")
        return _message_from(first)
    if isinstance(details, list) and details:
        return _message_from(details[0])
    return str(details) or "Ошибка запроса"


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is None:
        if isinstance(exc, IntegrityError):
            return Response(
                {"error": {"code": "conflict", "message": "Такая запись уже существует.", "details": {}}},
                status=status.HTTP_409_CONFLICT,
            )
        logger.exception("Unhandled API error", exc_info=exc)
        return Response(
            {"error": {"code": "server_error", "message": "Внутренняя ошибка сервера.", "details": {}}},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    code = "validation_error" if isinstance(exc, ValidationError) else getattr(exc, "default_code", "error")
    details = response.data if isinstance(response.data, (dict, list)) else {"detail": response.data}
    response.data = {"error": {"code": code, "message": _message_from(details), "details": details}}
    return response
