import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../api/client";

// PUT /purchases/:id  (edit a saved bill). Stock, products, vendors and purchases all change, so refresh everything.
export function useUpdatePurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }) => (await apiClient.put(`/purchases/${id}`, body)).data,
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
