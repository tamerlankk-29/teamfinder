import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import FormField from "../components/FormField";
import { ErrorMessage } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const validate = () => {
    const e = {};
    if (!form.username.trim()) e.username = "Введите логин.";
    if (!form.password) e.password = "Введите пароль.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login(form.username.trim(), form.password);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (err) {
      setError(err.status === 401 ? new Error("Неверный логин или пароль.") : err);
    } finally {
      setSubmitting(false);
    }
  };

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <section className="card narrow">
      <h1>Вход</h1>
      <ErrorMessage error={error} />
      <form onSubmit={onSubmit} noValidate>
        <FormField label="Логин" name="username" value={form.username} onChange={onChange}
          error={errors.username} autoComplete="username" />
        <FormField label="Пароль" name="password" type="password" value={form.password} onChange={onChange}
          error={errors.password} autoComplete="current-password" />
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? "Входим..." : "Войти"}
        </button>
      </form>
      <p className="muted">
        Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </p>
    </section>
  );
}
