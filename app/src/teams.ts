import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "crichome-teams";

export type SavedTeam = { id: string; name: string };

export async function loadTeams(): Promise<SavedTeam[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SavedTeam[];
    return Array.isArray(parsed) ? parsed.filter((team) => team && team.name) : [];
  } catch {
    return [];
  }
}

export async function saveTeams(teams: SavedTeam[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(teams));
}
