import { useAuth } from "../context/AuthContext";
import useFetch from "./useFetch";

/** Команды, которые создал текущий студент (нужны для приглашений и заявок преподавателю). */
export default function useMyTeams() {
  const { user } = useAuth();
  const { data, loading, reload } = useFetch(user.role === "student" ? "/teams/?mine=true&page_size=50" : null);
  const owned = (data?.results || []).filter((t) => t.owner.id === user.id);
  return { teams: data?.results || [], owned, loading, reload };
}
