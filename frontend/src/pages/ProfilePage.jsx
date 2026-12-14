import { useState } from "react";
import { api } from "../api/client";
import { Link } from "react-router-dom";
import Avatar from "../components/Avatar";
import FormField from "../components/FormField";
import { ErrorMessage, SuccessMessage } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { user, reload } = useAuth();
  const [form, setForm] = useState({
    first_name: user.first_name, last_name: user.last_name, email: user.email,
    school: user.school, specialty: user.specialty, gender: user.gender, bio: user.bio,
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess("");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setErrors({ email: "Введите корректный email." });
      return;
    }
    try {
      await api.patch("/auth/me/", form);
      setErrors({});
      setSuccess("Профиль сохранён.");
      reload();
    } catch (err) {
      setErrors(err.details || {});
      setError(err);
    }
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Мой профиль</h1>
          <p>Заполненный профиль помогает другим найти вас по специальности и школе.</p>
        </div>
      </div>
      <div className="layout-2">
      <div className="card">
      <SuccessMessage text={success} />
      <ErrorMessage error={error} />
      <form onSubmit={onSubmit} noValidate>
        <div className="row">
          <FormField label="Имя" name="first_name" value={form.first_name} onChange={onChange} error={errors.first_name} />
          <FormField label="Фамилия" name="last_name" value={form.last_name} onChange={onChange} error={errors.last_name} />
        </div>
        <FormField label="Email" name="email" type="email" value={form.email} onChange={onChange} error={errors.email} />
        <div className="row">
          <FormField label="Школа / факультет" name="school" value={form.school} onChange={onChange} />
          <FormField label="Специальность" name="specialty" value={form.specialty} onChange={onChange} />
        </div>
        <FormField label="Пол" name="gender">
          <select id="field-gender" name="gender" value={form.gender} onChange={onChange}>
            <option value="">— не указывать —</option>
            <option value="male">Мужской</option>
            <option value="female">Женский</option>
          </select>
        </FormField>
        <FormField label="О себе" name="bio" as="textarea" value={form.bio} onChange={onChange} />
        <button className="btn" type="submit">Сохранить</button>
      </form>
      </div>
      <aside className="card status-panel">
        <Avatar name={user.full_name} size="xl" />
        <div>
          <h2 style={{ margin: 0 }}>{user.full_name}</h2>
          <p className="muted">@{user.username}</p>
        </div>
        <div className="badges">
          <span className="badge badge-primary">{user.role === "teacher" ? "Преподаватель" : "Студент"}</span>
          {user.role === "student" && (user.is_verified
            ? <span className="badge badge-accepted">Студбилет проверен</span>
            : <span className="badge badge-pending">Студбилет на проверке</span>)}
        </div>
        <p className="muted">{user.university?.name}</p>
        {user.role === "student" ? (
          <Link className="btn btn-light btn-sm" to="/teams?mine=true">Мои команды</Link>
        ) : (
          <Link className="btn btn-light btn-sm" to={`/teachers/${user.id}`}>Мои темы</Link>
        )}
      </aside>
      </div>
    </section>
  );
}
