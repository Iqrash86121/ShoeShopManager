import React from "react";
import ProductForm from "../components/ProductForm";
import { useAlert } from "../context/AlertContext";
import { useCreateProduct } from "../hooks/useProducts";
import { getErrorMessage } from "../utils/format";

export default function AddProductScreen({ navigation }) {
  const alert = useAlert();
  const createProduct = useCreateProduct();

  const handleSubmit = (payload) =>
    createProduct.mutate(payload, {
      onSuccess: () =>
        alert.success("Product Saved", `${payload.name} has been added to inventory.`, () => navigation.goBack()),
      onError: (err) => alert.error("Could Not Save Product", getErrorMessage(err)),
    });

  return <ProductForm submitTitle="Save Product" submitIcon="checkmark" loading={createProduct.isPending} onSubmit={handleSubmit} />;
}
