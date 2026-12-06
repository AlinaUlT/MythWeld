// CONT-158: a spell option's key as a person reads it. An option has no name of its own, only a key
// (`clenchedFist`, `warmShield`, `red`), so its words are the key's words: split at each capital
// letter, the first word capitalized. A pack's own key reads the same way.
export function optionName(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}
