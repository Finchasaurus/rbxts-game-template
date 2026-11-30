import type { World } from "@rbxts/jecs";
import { Phase } from "@rbxts/planck";
import { Player, PlayerSession } from "shared/components";
import { scheduler } from "shared/core/scheduler";
import { playerDataStore } from "./data";
import { updatePlaytime } from "./transformers/playtime";

/**
 * Saves playtime when server shuts down then closes the store.
 *
 * Registers shutdown manager to run once at Startup.
 */
function DataBindToClose(world: World) {
	game.BindToClose(() => {
		for (const [, player, session] of world.query(Player, PlayerSession)) {
			updatePlaytime(player, session);
		}

		playerDataStore.close();
	});
}
scheduler().addSystem(DataBindToClose, Phase.Startup);
