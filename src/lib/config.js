/**
 * Where suggestions go.
 *
 * - Live site with Supabase set up: VITE_SUPABASE_URL and
 *   VITE_SUPABASE_PUBLISHABLE_KEY are set at build time (see the deploy
 *   workflow), and suggestions go to the real review queue.
 * - Click-through preview: built with `npm run build:preview`, which sets
 *   VITE_PREVIEW=1. Everything is kept in the viewer's own browser.
 * - Neither: the suggestion buttons stay hidden, so the site looks as before.
 */
const env = (import.meta && import.meta.env) || {};

export const SUPABASE_URL = env.VITE_SUPABASE_URL || "";
export const SUPABASE_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
export const IS_PREVIEW = env.VITE_PREVIEW === "1";
export const SUGGESTIONS_ON = IS_PREVIEW || Boolean(SUPABASE_URL && SUPABASE_KEY);

/** The family code that works in the preview only. */
export const PREVIEW_CODE = "preview";
