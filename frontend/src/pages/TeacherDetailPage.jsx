import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import Avatar from "../components/Avatar";
import FormField from "../components/FormField";
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from "../components/StateViews";
import { useAuth } from "../context/AuthContext";
import useFetch from "../hooks/useFetch";

export default function TeacherDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: teacher, loading, error, reload } = useFetch(`/teachers/${id}/`);
  const { data: myTeams } = useFetch(user.role === "student" ? "/teams/?mine=true&page_size=50" : null);
  const [app, setApp] = useState({ team: "", topic: "", topic_title: "", letter: "" });
  const [topicForm, setTopicForm] = useState({ title: "", description: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [success, setSuccess] = useState("");

  if (loading) return <Loading />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const isMe = teacher.id === user.id;
  const ownedTeams = (myTeams?.results || []).filter((t) => t.owner.id === user.id);

  const submitApplication = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSuccess("");
    const errs = {};
    if (!app.team) errs.team = "Выберите команду.";
    if (!app.topic && !app.topic_title.trim()) errs.topic_title = "Выберите тему из списка или впишите свою.";
    if (app.letter.trim().length < 20) errs.letter = "Письмо должно быть не короче 20 символов.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await api.post("/applications/", { ...app, teacher: teacher.id, topic: app.topic || null });
      setSuccess("Заявка отправлена преподавателю.");
      setApp({ team: "", topic: "", topic_title: "", letter: "" });
    } catch (err) {
      setErrors(err.details || {});
      setFormError(err);
    }
  };

  const submitTopic = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (topicForm.title.trim().length < 5) {
      setErrors({ title: "Название темы должно быть не короче 5 символов." });
      return;
    }
    try {
      await api.post("/topics/", topicForm);
      setTopicForm({ title: "", description: "" });
      setErrors({});
      setSuccess("Тема добавлена.");
      reload();
    } catch (err) {
      setErrors(err.details || {});
      setFormError(err);
    }
  };

  const deleteTopic = async (topicId) => {
    if (!window.confirm("Удалить тему?")) return;
    try {
      await api.delete(`/topics/${topicId}/`);
      reload();
    } catch (err) {
      setFormError(err);
    }
  };

  return (
    <section className="stack">
      <p className="muted" style={{ margin: 0 }}><Link to="/teachers">← Все преподаватели</Link></p>
      <div className="card hero">
        <Avatar name={teacher.full_name} size="xl" />
        <div className="hero-body">
          <h1>{teacher.full_name}</h1>
          <p className="muted">{[teacher.university?.name, teacher.school].filter(Boolean).join(" · ")}</p>
          {teacher.bio && <p>{teacher.bio}</p>}
        </div>
      </div>

      <SuccessMessage text={success} />
      <ErrorMessage error={formError} />

      <div className="section-title"><h2>Предложенные темы</h2></div>
      {teacher.topics.length === 0 && <EmptyState text="Темы пока не добавлены." icon="📚" />}
      <div className="grid">
        {teacher.topics.map((t) => (
          <article key={t.id} className="card student-card">
            <h3>{t.title}</h3>
            <div>{t.is_open ? <span className="badge badge-open">Открыта</span> : <span className="badge badge-closed">Закрыта</span>}</div>
            {t.description && <p className="student-meta">{t.description}</p>}
            {isMe && (
              <button type="button" className="btn btn-danger-light btn-sm" onClick={() => deleteTopic(t.id)}>Удалить</button>
            )}
          </article>
        ))}
      </div>

      {isMe && (
        <form className="card" onSubmit={submitTopic} noValidate>
          <h2>Добавить тему</h2>
          <FormField label="Название темы" name="title" value={topicForm.title} error={errors.title}
            onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })} />
          <FormField label="Описание" name="description" as="textarea" value={topicForm.description}
            onChange={(e) => setTopicForm({ ...topicForm, description: e.target.value })} />
          <button className="btn" type="submit">Добавить</button>
        </form>
      )}

      {user.role === "student" && (
        <form className="card" onSubmit={submitApplication} noValidate>
          <h2>Отправить заявку преподавателю</h2>
          {ownedTeams.length === 0 ? (
            <EmptyState text="Заявку может отправить только создатель команды. Сначала создайте команду." />
          ) : (
            <>
              <FormField label="Команда" name="team" error={errors.team}>
                <select id="field-team" value={app.team} onChange={(e) => setApp({ ...app, team: e.target.value })}>
                  <option value="">— выберите —</option>
                  {ownedTeams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </FormField>
              <FormField label="Тема из списка" name="topic" error={errors.topic}>
                <select id="field-topic" value={app.topic} onChange={(e) => setApp({ ...app, topic: e.target.value })}>
                  <option value="">— своя тема —</option>
                  {teacher.topics.filter((t) => t.is_open).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </FormField>
              {!app.topic && (
                <FormField label="Своя тема" name="topic_title" value={app.topic_title} error={errors.topic_title}
                  onChange={(e) => setApp({ ...app, topic_title: e.target.value })} />
              )}
              <FormField label="Письмо преподавателю" name="letter" as="textarea" value={app.letter} error={errors.letter}
                onChange={(e) => setApp({ ...app, letter: e.target.value })} />
              <p className="field-hint">Преподаватель увидит заявку в разделе «Заявки» и примет или отклонит её.</p>
              <button className="btn" type="submit">Отправить заявку</button>
            </>
          )}
        </form>
      )}
    </section>
  );
}
