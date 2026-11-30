import { create_store, hooks, schedulers } from "@rbxts/dataforge";
import { RunService } from "@rbxts/services";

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

const scheduler = RunService.IsStudio() ? schedulers.virtual.create() : schedulers.roblox.create();
const hook = RunService.IsStudio() ? hooks.memory.create(scheduler) : hooks.roblox.create();

export const playerDataStore = create_store({
	name: "PlayerData",
	template: playerDataTemplate,

	_hook: hook,
	_scheduler: scheduler,
});

export function getPlayerProfile(player: Player) {
	return playerDataStore.get_loaded(`player_${player.UserId}`);
}
