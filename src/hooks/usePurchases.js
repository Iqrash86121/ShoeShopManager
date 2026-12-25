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
export const useScanBill = () => {
  return useMutation({
    mutationFn: async (imageAsset) => {
      const formData = new FormData();
      formData.append("billImage", {
        uri: imageAsset.uri,
        name: imageAsset.fileName || "bill.jpg",
        type: imageAsset.type || "image/jpeg",
      });

      const res = await apiClient.post("/purchases/scan-bill", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return res.data;
    },
  });
};
export const useDeletePurchase = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const res = await apiClient.delete(`/purchases/${id}`);
      return res.data;
    },
    onSuccess: () => {
      // Purchases, Products aur Dashboard stats caches ko refresh karein
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
    },
  });
};
