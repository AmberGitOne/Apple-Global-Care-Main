import { api } from "../http-client";

export interface Label {
  id: string;
  name: string;
  colour: string;
  createdAt: string;
}

// Matches backend/src/labels.
export const labelsApi = {
  list: () => api.get<Label[]>("/labels"),
  create: (payload: { name: string; colour: string }) => api.post<Label>("/labels", payload),
  remove: (id: string) => api.delete<{ success: boolean }>(`/labels/${id}`),
};
