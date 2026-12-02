import { queryOptions } from "@tanstack/react-query";
import { getCompatibilityState } from "./compatibility.functions";

export const compatibilityQuery = (owner: string) => queryOptions({
  queryKey: ["compatibility", owner],
  staleTime: 0,
  queryFn: () => getCompatibilityState(),
});