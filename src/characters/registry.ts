import {
  normalizeCharacterPack,
  type CharacterPackJson,
  type CharacterProfile
} from "./types";

export interface CharacterIndexJson {
  defaultId?: string;
  characters: string[];
}

export interface CharacterRegistryState {
  defaultId: string;
  characters: CharacterProfile[];
}

export const FALLBACK_DEFAULT_CHARACTER_ID = "Pandeer-chan-Q";

/**
 * Dynamically loads all character packs from `public/characters/`:
 * 1. Fetches `/characters/index.json` (dev & OBS servers also auto-merge any
 *    subfolder containing `character.json`, so dropping a new pack works immediately!)
 * 2. Fetches `/characters/<ID>/character.json` in parallel and normalizes minimal packs.
 */
export async function loadCharacterRegistry(): Promise<CharacterRegistryState> {
  const bust = `_t=${Date.now()}`;
  let indexData: CharacterIndexJson = {
    defaultId: FALLBACK_DEFAULT_CHARACTER_ID,
    characters: [FALLBACK_DEFAULT_CHARACTER_ID]
  };

  try {
    const res = await fetch(`/characters/index.json?${bust}`, {
      cache: "no-store"
    });
    if (res.ok) {
      const parsed = (await res.json()) as Partial<CharacterIndexJson>;
      if (Array.isArray(parsed.characters) && parsed.characters.length > 0) {
        indexData = {
          defaultId: parsed.defaultId || parsed.characters[0],
          characters: parsed.characters.filter(
            (id): id is string => typeof id === "string" && id.trim().length > 0
          )
        };
      }
    }
  } catch {
    // Fall back to default character ID
  }

  const settled = await Promise.all(
    indexData.characters.map(async (folderId) => {
      try {
        const res = await fetch(
          `/characters/${encodeURIComponent(folderId)}/character.json?${bust}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw = (await res.json()) as CharacterPackJson;
        return normalizeCharacterPack(raw, folderId);
      } catch (err) {
        console.warn(`[CharacterRegistry] Failed to load pack "${folderId}":`, err);
        return null;
      }
    })
  );

  const characters = settled.filter((c): c is CharacterProfile => c !== null);
  if (characters.length === 0) {
    throw new Error(
      "未找到有效角色包，请检查 public/characters/index.json 与 character.json。"
    );
  }

  const preferredDefault = indexData.defaultId || characters[0].id;
  const defaultId =
    characters.find((c) => c.id === preferredDefault)?.id ?? characters[0].id;

  return { defaultId, characters };
}

export function findCharacterById(
  characters: CharacterProfile[],
  id: string | null | undefined,
  defaultId?: string
): CharacterProfile | null {
  if (characters.length === 0) return null;
  if (id) {
    const exact = characters.find((c) => c.id === id);
    if (exact) return exact;
  }
  if (defaultId) {
    const def = characters.find((c) => c.id === defaultId);
    if (def) return def;
  }
  return characters[0];
}
