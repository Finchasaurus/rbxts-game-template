import { hooks, schedulers } from "@rbxts/dataforge";
import { RunService } from "@rbxts/services";

export const dataScheduler = RunService.IsStudio() ? schedulers.virtual.create() : schedulers.roblox.create();
export const dataHook = RunService.IsStudio() ? hooks.memory.create(dataScheduler) : hooks.roblox.create();
