// Commands and their output can hold keys. The room is private, but a screenshot of it is not.
const KNOWN =
  /\b(?:sk|pk|rk|ghp|gho|ghs|ghu|github_pat|xox[abprs]|glpat|npm|AKIA|ASIA|AIza)[-_A-Za-z0-9]{12,}/g;
const BEARER = /\b(Bearer|Basic)\s+[-\w.~+/=]{12,}/gi;
const NAMED =
  /((?:api[-_]?key|access[-_]?key|token|secret|passw(?:or)?d|pwd)[\w-]*["']?\s*[=:]\s*["']?)(?!\$)[^\s"',;&]{6,}/gi;
const IN_URL = /(\w+:\/\/[^\s:/@]+:)[^\s@/]+(?=@)/g;

export const mask = (text: string): string =>
  text
    .replace(KNOWN, '•••')
    .replace(BEARER, '$1 •••')
    .replace(IN_URL, '$1•••')
    .replace(NAMED, '$1•••');

/** The end of a long text, because that is where the result stands. */
export const tailOf = (text: string, limit: number): string =>
  text.length > limit ? `…${text.slice(-limit)}` : text;

export const headOf = (text: string, limit: number): string =>
  text.length > limit ? `${text.slice(0, limit)}…` : text;
