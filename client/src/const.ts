export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Start OAuth through the same-host server route. OAuth configuration stays on
// the server, and the callback returns to the admin route on the official host.
export const startLogin = () => {
  const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  window.location.assign(
    `/api/oauth/start?returnTo=${encodeURIComponent(returnTo)}`,
  );
};
