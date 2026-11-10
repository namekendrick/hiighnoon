import { GAMES } from "@/features/games/lib/registry";
import { IICEBREAKER } from "@/features/iicebreaker/lib/game";
import { PIICASSO } from "@/features/piicasso/lib/game";

export const LANDING = "/";
export const DEFAULT_LOGIN_REDIRECT = LANDING;

export const publicRoutes = [LANDING, "/api/webhooks/resend"];
// Each prefix, written without a trailing slash, makes its own path and every
// path beneath it public.
export const publicPrefixes = ["/join", ...GAMES.map((game) => game.path)];
export const authRoutes = ["/login"];
export const apiAuthPrefix = "/api/auth";

export const settingsRoute = (section) => `/settings/${section}`;
export const iicebreakerRoute = IICEBREAKER.path;
export const iicebreakerRoomRoute = (code) => `${iicebreakerRoute}/${code}`;
export const piicassoRoute = PIICASSO.path;
