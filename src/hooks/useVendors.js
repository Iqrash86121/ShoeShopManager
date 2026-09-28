import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "../api/client";

export const useVendors = () =>
  useQuery({ queryKey: ["vendors"], queryFn: async () => (await apiClient.get("/vendors")).data });

export const useVendor = (id) =>
  useQuery({
    queryKey: ["vendors", id],
    queryFn: async () => (await apiClient.get(`/vendors/${id}`)).data,
    enabled: !!id,
  });

export const useCreateVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => (await apiClient.post("/vendors", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendors"] }),
  });
};

export const useDeleteVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => (await apiClient.delete(`/vendors/${id}`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vendors"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
};
