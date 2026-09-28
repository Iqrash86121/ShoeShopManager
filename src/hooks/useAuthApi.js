import { useMutation } from "@tanstack/react-query";
import apiClient from "../api/client";

export const useChangePassword = () =>
  useMutation({
    mutationFn: async ({ currentPassword, newPassword }) =>
      (await apiClient.put("/auth/change-password", { currentPassword, newPassword })).data,
  });
