import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import FormField from "../components/FormField";
import { ErrorMessage, Loading } from "../components/StateViews";

const EMPTY = { name: "", project_topic: "", description: "", requirements: "", chat_link: "", max_members: 5, is_open: true };

/** Создание (/teams/new) и редактирование (/teams/:id/edit) команды. */
export default function TeamFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [avatar, setAvatar] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/teams/${id}/`)
      .then((t) => setForm({
        name: t.name, project_topic: t.project_topic, description: t.description,
        requirements: t.requirements, chat_link: t.chat_link, max_members: t.max_members, is_open: t.is_open,
      }))
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 3) e.name = "Название должно быть не короче 3 символов.";
    if (form.chat_link && !/^https?:\/\/\S+$/.test(form.chat_link)) e.chat_link = "Ссылка должна начинаться с http:// или https://";
    const n = Number(form.max_members);
    if (!(n >= 2 && n <= 10)) e.max_members = "От 2 до 10 человек.";
    if (avatar && !avatar.type.startsWith("image/")) e.avatar = "Аватарка должна быть картинкой.";
    if (avatar && avatar.size > 5 * 1024 * 1024) e.avatar = "Файл больше 5 МБ.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    if (avatar) data.append("avatar", avatar);
    try {
      const team = isEdit ? await api.patch(`/teams/${id}/`, data) : await api.post("/teams/", data);
      navigate(`/teams/${team.id}`);
    } catch (err) {
      setErrors(err.details || {});
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <section className="narrow">
      <div className="page-head">
        <div>
          <h1>{isEdit ? "Редактировать команду" : "Создать команду"}</h1>
          <p>{isEdit ? "Изменения сразу увидят все участники." : "Вы станете создателем команды и сможете принимать заявки и приглашать студентов."}</p>
        </div>
      </div>
      <div className="card">
      <ErrorMessage error={error} />
      <form onSubmit={onSubmit} noValidate>
        <FormField label="Название команды" name="name" value={form.name} onChange={onChange} error={errors.name} required />
        <FormField label="Аватарка" name="avatar" error={errors.avatar}>
          <input id="field-avatar" type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files[0] || null)} />
        </FormField>
        <FormField label="Тема проекта" name="project_topic" value={form.project_topic} onChange={onChange} error={errors.project_topic} />
        <FormField label="Описание проекта" name="description" as="textarea" value={form.description} onChange={onChange} error={errors.description} />
        <FormField label="Кого ищем (требования для вступления)" name="requirements" as="textarea" value={form.requirements} onChange={onChange} error={errors.requirements} />
        <FormField label="Ссылка на чат (Telegram / WhatsApp)" name="chat_link" type="url" placeholder="https://t.me/..." hint="Ссылку увидят только участники команды." value={form.chat_link} onChange={onChange} error={errors.chat_link} />
        <FormField label="Максимум участников" name="max_members" type="number" min="2" max="10" value={form.max_members} onChange={onChange} error={errors.max_members} />
        <div className="field field-check">
          <input id="field-is_open" type="checkbox" name="is_open" checked={form.is_open} onChange={onChange} />
          <label htmlFor="field-is_open">Набор открыт</label>
        </div>
        <div className="form-actions">
          <button className="btn" type="submit" disabled={submitting}>{submitting ? "Сохраняем..." : "Сохранить"}</button>
          <Link className="btn btn-ghost" to={isEdit ? `/teams/${id}` : "/teams"}>Отмена</Link>
        </div>
      </form>
      </div>
    </section>
  );
}
