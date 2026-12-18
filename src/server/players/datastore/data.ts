import { create_store } from "@rbxts/dataforge";
import { dataHook, dataScheduler } from "server/datastore/backend";

export interface ProfileData {
	// Increment everytime we update and need to migrate data once game is published
	saveVersion: 1;
	totalPlaytime: number;
	lastSessionPlaytime: number;
	firstJoin: number;
	lastLogin: number;
}

export interface PlayerSaveData {
	profile: ProfileData;
}

const playerDataTemplate: PlayerSaveData = {
	profile: {
		saveVersion: 1,
		totalPlaytime: 0,
		lastSessionPlaytime: 0,
		firstJoin: 0,
		lastLogin: 0,
	},
};

export const playerDataStore = create_store({
	name: "PlayerData",
	template: playerDataTemplate,

	_hook: dataHook,
	_scheduler: dataScheduler,
});

export function getPlayerProfile(player: Player) {
	return playerDataStore.get_loaded(`player_${player.UserId}`);
}
