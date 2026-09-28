import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "../api/client";

export const useSales = () =>
  useQuery({ queryKey: ["sales"], queryFn: async () => (await apiClient.get("/sales")).data });

// A sale changes stock, customer totals and profit, so refresh all of them.
export const useCreateSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => (await apiClient.post("/sales", payload)).data,
    onSuccess: () => {
      ["sales", "products", "customers", "dashboard"].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
    },
  });
};
