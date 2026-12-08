/**
 * Sponsor slots shown beside the hero on the home page.
 *
 * To add a sponsor, push an entry into SPONSORS (or set FEATURED_SPONSOR for the
 * headline "Powered by" slot). Put logos in /public/sponsors/ and reference them
 * as "/sponsors/name.svg". Leftover slots render as "Your brand here" so the
 * panel always looks complete and invites new sponsors.
 */

export type Sponsor = {
  name: string;
  tagline: string;
  href: string;
  /** Path to a square logo in /public, or omit to show initials. */
  logo?: string;
  /** Brand color used for the initials tile when there is no logo. */
  color?: string;
  /** Small pill next to the name, e.g. "Open source" or "+$5 free". */
  badge?: string;
};

/** Slots shown on the home page right now. */
export const SPONSOR_SLOTS = 2;
/** Slots still open for booking, shown next to "Sponsored by". */
export const SPONSOR_SLOTS_REMAINING = 6;

export const FEATURED_SPONSOR: Sponsor | null = null;

export const SPONSORS: Sponsor[] = [];

export const SPONSOR_CONTACT = {
  title: "Want one of these slots?",
  label: "DM me on X",
  href: "https://x.com/arjunnnnn_b",
};
