import { useQuery } from "@tanstack/react-query";
import apiClient from "../api/client";

export const useDashboard = () =>
  useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await apiClient.get("/dashboard")).data,
    refetchInterval: 30000,
  });
