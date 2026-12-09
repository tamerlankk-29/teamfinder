import { useState } from "react";
import { api } from "../api/client";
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
    <section className="card narrow">
      <h1>Мой профиль</h1>
      <p className="muted">
        {user.username} · {user.role === "teacher" ? "Преподаватель" : "Студент"} · {user.university?.name}
        {user.role === "student" && (user.is_verified ? " · студбилет проверен" : " · студбилет на проверке")}
      </p>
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
    </section>
  );
}
