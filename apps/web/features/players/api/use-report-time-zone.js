import { useRouter } from "next/navigation";

import { useMutation } from "@workspace/react-query";

import { reportTimeZone } from "@/features/players/server/report-time-zone";

export const useReportTimeZone = () => {
  const router = useRouter();

  return useMutation({
    // Not `mutationFn: reportTimeZone`: TanStack Query passes a second
    // argument, holding the query client, that can't be sent to a server action.
    mutationFn: (timeZone) => reportTimeZone(timeZone),
    onSuccess: (response) => {
      if (response.data?.changed) router.refresh();
    },
  });
};
