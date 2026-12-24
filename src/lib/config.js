/**
 * The "Send a correction" form emails its messages through Web3Forms
 * (web3forms.com, free up to 250 messages a month).
 *
 * - Live site: VITE_WEB3FORMS_KEY is set at build time from a repository
 *   variable (see the deploy workflow). Messages go to the email address
 *   the key was created with.
 * - Click-through preview: `npm run build:preview` sets VITE_PREVIEW=1.
 *   Nothing is sent.
 * - Neither: the buttons stay hidden, so the site looks as before.
 */
const env = (import.meta && import.meta.env) || {};

export const WEB3FORMS_KEY = env.VITE_WEB3FORMS_KEY || "";
export const IS_PREVIEW = env.VITE_PREVIEW === "1";
export const SUGGESTIONS_ON = IS_PREVIEW || Boolean(WEB3FORMS_KEY);

/** Who the messages go to, as relatives know him. */
export const OWNER_NAME = "Steven";
