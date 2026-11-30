import type { World } from "@rbxts/jecs";
import { Workspace } from "@rbxts/services";
import { Player, PlayerDataState, PlayerDataStatus } from "shared/components";
import { scheduler } from "shared/core/scheduler";
import { playerDataStore } from "./data";
import { syncProfile } from "./sync";

async function loadPlayerData(world: World, player: Player) {
	const key = `player_${player.UserId}`;

	const result = playerDataStore.load(key, [player.UserId]);
	if (!result.success) {
		throw result.error;
	}

	const profile = result.value;

	profile.on_lock_lost(() => {
		player.Kick("Your data was loaded elsewhere.");
	});

	syncProfile(world, profile, profile.get_data());

	const now = Workspace.GetServerTimeNow();

	profile.update((data) => {
		const firstJoin = data.profile.firstJoin === 0 ? now : data.profile.firstJoin;
		const lastLogin = now;

		return {
			...data,
			profile: {
				...data.profile,
				firstJoin,
				lastLogin,
			},
		};
	});

	return profile;
}

function MakePlayerDataState(world: World) {
	for (const [playerId] of world.query(Player).without(PlayerDataState)) {
		world.set(playerId, PlayerDataState, PlayerDataStatus.Unloaded);
	}
}

function LoadPlayerData(world: World) {
	for (const [playerId, player, state] of world.query(Player, PlayerDataState)) {
		if (state !== PlayerDataStatus.Unloaded) continue;

		world.set(playerId, PlayerDataState, PlayerDataStatus.Loading);

		loadPlayerData(world, player)
			.then(() => {
				// Entity may have been destroyed while we were loading
				if (!world.has(playerId, Player, PlayerDataState)) return;
				if (world.get(playerId, Player) !== player) return;

				world.set(playerId, PlayerDataState, PlayerDataStatus.Loaded);
			})
			.catch((err) => {
				if (!world.has(playerId, Player, PlayerDataState)) return;
				if (world.get(playerId, Player) !== player) return;

				world.set(playerId, PlayerDataState, PlayerDataStatus.Failed);

				warn(`Failed to load data for ${player.Name}:`, err);

				player.Kick(`There was a problem loading your data:\n${err}`);
			});
	}
}
scheduler().addSystems([LoadPlayerData, MakePlayerDataState]);
