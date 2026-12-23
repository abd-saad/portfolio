/**
 * The web addresses among a list of social links, without repeats. An email
 * link, or anything else that is not an http(s) address, is not a profile.
 */
export const profileLinks = (links: { href: string }[]): string[] => {
  const profiles = links.map((link) => link.href.trim()).filter((href) => /^https?:\/\/\S+$/i.test(href));
  return [...new Set(profiles)];
};
