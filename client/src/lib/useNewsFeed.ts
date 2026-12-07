import { trpc } from "@/lib/trpc";

export function useNewsFeed() {
  return trpc.news.feed.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
    retry: 1,
  });
}
