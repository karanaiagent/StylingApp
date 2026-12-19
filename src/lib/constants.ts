/** First wardrobe build: upload this many individual clothing items to unlock remix looks. */
export const FIRST_UPLOAD_TARGET = 15;

/** Starter remix looks generated after the first wardrobe build. */
export const REMIX_LOOK_COUNT = 25;

/** v10 = distinct complete outfits generated from uploaded garments. */
export const REMIX_MATCH_VERSION = 10 as const;

/** Distinct logged days tracked on Home for the streak card. */
export const THIRTY_DAY_TARGET = 30;

/** Soft-delete undo window — then hard-purge piece + image (matches Undo toast). */
export const SOFT_DELETE_UNDO_MS = 5000;
