import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import FormField from "../components/FormField";
import { ErrorMessage } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";

const EMPTY = {
  username: "", email: "", password: "", password2: "", first_name: "", last_name: "",
  university_id: "", school: "", specialty: "", gender: "",
};

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [card, setCard] = useState(null);
  const [universities, setUniversities] = useState([]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get("/universities/").then(setUniversities).catch(setError);
  }, []);

  // Клиентская валидация (сервер всё равно проверяет повторно)
  const validate = () => {
    const e = {};
    if (!/^[\w.@+-]{3,150}$/.test(form.username)) e.username = "От 3 символов: буквы, цифры, . @ + - _";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Введите корректный email.";
    if (form.password.length < 8) e.password = "Пароль должен быть не короче 8 символов.";
    if (form.password !== form.password2) e.password2 = "Пароли не совпадают.";
    if (!form.first_name.trim()) e.first_name = "Введите имя.";
    if (!form.last_name.trim()) e.last_name = "Введите фамилию.";
    if (!form.university_id) e.university_id = "Выберите университет.";
    if (card && card.size > 5 * 1024 * 1024) e.student_card = "Файл больше 5 МБ.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => k !== "password2" && v && data.append(k, v));
    if (card) data.append("student_card", card);
    try {
      await api.post("/auth/register/", data);
      await login(form.username, form.password);
      navigate("/");
    } catch (err) {
      setErrors(err.details || {});
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth auth-wide">
      <div className="auth-head">
        <div className="logo-mark" aria-hidden="true">TF</div>
        <h1>Регистрация студента</h1>
        <p>Создайте профиль, чтобы находить команду и тиммейтов. Преподавателей добавляет администратор.</p>
      </div>
      <div className="card">
      <ErrorMessage error={error} />
      <form onSubmit={onSubmit} noValidate>
        <div className="row">
          <FormField label="Имя" name="first_name" value={form.first_name} onChange={onChange} error={errors.first_name} />
          <FormField label="Фамилия" name="last_name" value={form.last_name} onChange={onChange} error={errors.last_name} />
        </div>
        <FormField label="Логин" name="username" value={form.username} onChange={onChange} error={errors.username} autoComplete="username" />
        <FormField label="Email" name="email" type="email" value={form.email} onChange={onChange} error={errors.email} autoComplete="email" />
        <div className="row">
          <FormField label="Пароль" name="password" type="password" value={form.password} onChange={onChange}
            error={errors.password} autoComplete="new-password" />
          <FormField label="Повторите пароль" name="password2" type="password" value={form.password2} onChange={onChange}
            error={errors.password2} autoComplete="new-password" />
        </div>
        <FormField label="Университет" name="university_id" error={errors.university_id}>
          <select id="field-university_id" name="university_id" value={form.university_id} onChange={onChange}>
            <option value="">— выберите —</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </FormField>
        <div className="row">
          <FormField label="Школа / факультет" name="school" value={form.school} onChange={onChange} error={errors.school} />
          <FormField label="Специальность" name="specialty" value={form.specialty} onChange={onChange} error={errors.specialty} />
        </div>
        <FormField label="Пол" name="gender" error={errors.gender}>
          <select id="field-gender" name="gender" value={form.gender} onChange={onChange}>
            <option value="">— не указывать —</option>
            <option value="male">Мужской</option>
            <option value="female">Женский</option>
          </select>
        </FormField>
        <FormField label="Студенческий билет (фото или PDF, до 5 МБ)" name="student_card" error={errors.student_card}>
          <input id="field-student_card" type="file" accept="image/*,.pdf" onChange={(e) => setCard(e.target.files[0] || null)} />
        </FormField>
        <button className="btn btn-block" type="submit" disabled={submitting}>
          {submitting ? "Создаём аккаунт..." : "Зарегистрироваться"}
        </button>
      </form>
      </div>
      <p className="auth-foot">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </section>
  );
}
