import { useSearchParams } from "react-router-dom";

/**
 * Хранит фильтры в адресной строке (?search=...&page=2),
 * чтобы ссылку с фильтрами можно было отправить другу.
 */
export default function useQueryParams(defaults = {}) {
  const [params, setParams] = useSearchParams();
  const values = { ...defaults, ...Object.fromEntries(params.entries()) };

  const update = (changes) => {
    const next = { ...values, ...changes };
    if (!("page" in changes)) next.page = "1";
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== "" && v !== undefined));
    setParams(clean);
  };

  const apiQuery = new URLSearchParams(
    Object.entries(values).filter(([, v]) => v !== "")
  ).toString();

  return [values, update, apiQuery];
}
