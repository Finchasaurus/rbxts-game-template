import { getPlayerProfile } from "../data";

export async function updatePlaytime(player: Player, session: number) {
	const profile = getPlayerProfile(player);

	if (!profile) return;

	profile.update((data) => {
		const elapsed = session - data.profile.lastSessionPlaytime;

		if (elapsed <= 0) return false;

		return {
			...data,
			profile: {
				...data.profile,
				totalPlaytime: data.profile.totalPlaytime + elapsed,
				lastSessionPlaytime: session,
			},
		};
	});
}
