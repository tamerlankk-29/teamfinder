// Все настройки фронтенда в одном месте. Адрес API берётся из frontend/.env
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
export const TOKEN_KEY = "teamfinder_tokens";
export const PAGE_SIZE = 10;
