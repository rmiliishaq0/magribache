import { useQuery } from "@tanstack/react-query";
import { getAllPartners } from "../../actions/get-all-partners";


export function useGetAllPartners(reference?: string) {
  return useQuery({
      queryKey: ["allPartners", reference ?? null],
      queryFn: () => getAllPartners(reference),
    })
}