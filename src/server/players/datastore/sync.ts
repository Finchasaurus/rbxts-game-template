import type { AnyProfile } from "@rbxts/dataforge";
import type { Entity } from "@rbxts/jecs";
import { type World } from "@rbxts/jecs";
import { ref } from "@rbxts/jecs-utils";
import { Phase } from "@rbxts/planck";
import { Players } from "@rbxts/services";
import { scheduler } from "shared/core/scheduler";
import { playerDataStore, type PlayerSaveData } from "./data";
import * as syncers from "./syncers";

export type DataInitializer = (ctx: { world: World; player: Player; playerId: Entity; data: PlayerSaveData }) => void;

export function syncProfile(
	world: World,
	profile: AnyProfile<PlayerSaveData>,
	newData: PlayerSaveData,
	oldData?: PlayerSaveData,
) {
	// key originally formatted as: `player_userid`
	const playerUserId = tonumber(profile.key.split("_")[1]);
	if (playerUserId === undefined) return;

	const player = Players.GetPlayerByUserId(playerUserId);
	if (player === undefined) return;

	const playerId = ref(player);

	for (const [key, newValue] of pairs(newData)) {
		const oldValue = oldData?.[key];

		if (newValue !== oldValue) {
			syncers[key]({ world, player, playerId, data: newData });
		}
	}
}

function SyncFromStore(world: World) {
	playerDataStore.on_change((profile, newData, oldData) => {
		syncProfile(world, profile, newData, oldData);
	});
}
scheduler().addSystem({
	system: SyncFromStore,
	phase: Phase.Startup,
});
