// Minimal stand-in for next/navigation hooks used by the original Counselling-Tutor UI.
import { useMemo } from "react";
import { useLocation, useNavigate, useParams as useRouterParams, useSearchParams as useRouterSearchParams } from "react-router-dom";

// Must be referentially stable like Next's router: pages list `router` in effect
// dependencies, and a new object per render re-ran those effects in a loop.
export function useRouter() {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, { replace: true }),
      back: () => navigate(-1),
      refresh: () => window.location.reload(),
    }),
    [navigate]
  );
}

export function usePathname(): string {
  return useLocation().pathname;
}

export function useParams<T extends Record<string, string | undefined>>(): T {
  return useRouterParams() as T;
}

export function useSearchParams(): URLSearchParams {
  return useRouterSearchParams()[0];
}
