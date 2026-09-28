import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "../api/client";

export const usePurchases = () =>
  useQuery({ queryKey: ["purchases"], queryFn: async () => (await apiClient.get("/purchases")).data });

// A purchase changes product cost/stock and vendor totals, so refresh all of them.
export const useCreatePurchase = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => (await apiClient.post("/purchases", payload)).data,
    onSuccess: () => {
      ["purchases", "products", "vendors", "dashboard"].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
    },
  });
};
