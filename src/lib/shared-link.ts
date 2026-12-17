/** Spotify comparte un texto con el enlace adentro. Devuelve ese enlace, o null si no hay ninguno. */
export const spotifyLink = (text: string) => /https:\/\/(?:open\.spotify\.com|spotify\.link)\/\S+/.exec(text)?.[0] ?? null;
