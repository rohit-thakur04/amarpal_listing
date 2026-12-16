import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

export const useSettings = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ["settings"], queryFn: async () => (await api.get("/admin/settings")).data, enabled });
