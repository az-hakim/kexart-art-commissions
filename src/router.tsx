import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  // Serialises the query cache on the server and rehydrates it before the first client
  // render. Without this, loaders run on the server but the client starts with an empty
  // cache, so the first paint disagrees with the server HTML (React hydration error #418).
  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
};
