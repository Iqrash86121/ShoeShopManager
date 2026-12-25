import React from "react";
import ProductForm from "../components/ProductForm";
import { useAlert } from "../context/AlertContext";
import { useUpdateProduct } from "../hooks/useProducts";
import { getErrorMessage } from "../utils/format";

export default function EditProductScreen({ route, navigation }) {
  const { product } = route.params;
  const alert = useAlert();
  const updateProduct = useUpdateProduct();

  const handleSubmit = (payload) =>
    updateProduct.mutate(
      { id: product._id, payload },
      {
        onSuccess: () =>
          alert.success("Product Updated", `${payload.name} details have been saved.`, () => {
            // Products list now lives inside the More tab.
            navigation.navigate("Products");
          }),
        onError: (err) => alert.error("Update Failed", getErrorMessage(err)),
      }
    );

  return (
    <ProductForm
      initialProduct={product}
      submitTitle="Update Product"
      submitIcon="save-outline"
      loading={updateProduct.isPending}
      onSubmit={handleSubmit}
    />
  );
}
