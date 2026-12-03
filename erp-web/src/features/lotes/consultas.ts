import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, datos } from "@/api/cliente";

export const TAMANO_PAGINA = 20;

export function useLotes(q: string, pagina: number) {
  return useQuery({
    queryKey: ["lotes", { q, pagina }],
    queryFn: () =>
      datos(
        api.GET("/api/v1/lotes", {
          params: {
            query: { q: q || undefined, page: pagina, size: TAMANO_PAGINA, sort: ["createdAt,desc"] },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useLote(id: string) {
  return useQuery({
    queryKey: ["lotes", id],
    queryFn: () => datos(api.GET("/api/v1/lotes/{id}", { params: { path: { id } } })),
  });
}

export function useCompraLote(loteId: string) {
  return useQuery({
    queryKey: ["lotes", loteId, "compra"],
    queryFn: () => datos(api.GET("/api/v1/lotes/{loteId}/compra", { params: { path: { loteId } } })),
  });
}

export function usePendientesPago() {
  return useQuery({
    queryKey: ["compras", "pendientes"],
    queryFn: () => datos(api.GET("/api/v1/compras/pendientes")),
  });
}
