import { ChildOf, pair, type World } from "@rbxts/jecs";
import { ref } from "@rbxts/jecs-utils";
import { onEvent, Phase } from "@rbxts/planck";
import { CollectionService } from "@rbxts/services";
import { validateTree } from "@rbxts/validate-tree";
import { ServerReplicator } from "server/network/replicator";
import { ServerSettingsProvider } from "server/server-settings";
import { Interactable, InteractableTree, ServerLoadState } from "shared/components";
import { Renderable } from "shared/components/util";
import { scheduler } from "shared/core/scheduler";
import { formatMessage } from "shared/messages";
import type { SceneType } from "./types";
import { SceneTypes } from "./types";

const [hasAddedTagInstances, addedTagInstances] = onEvent(CollectionService.GetInstanceAddedSignal(Tag.Entity));
const [hasRemovedTagInstances, removedTagInstances] = onEvent(CollectionService.GetInstanceRemovedSignal(Tag.Entity));
const tagInstances = CollectionService.GetTagged(Tag.Entity);

function FindParentEntity(instance: Instance) {
	let parent = instance.Parent;

	while (parent?.IsA("DataModel") === false) {
		if (parent.HasTag(Tag.Entity)) {
			return ref(parent);
		}

		parent = parent.Parent;
	}

	return undefined;
}

function BakeEntity(world: World, instance: Instance) {
	if (!instance.HasTag(Tag.Entity)) {
		return;
	}

	const t = instance.GetAttribute<SceneType>(Attributes.SceneType);
	if (t === undefined) {
		warn(
			formatMessage(Warnings.SCENE_BAKE_FAIL, {
				name: instance.GetFullName(),
				msg: Warnings.SCENE_BAKE_FAIL_TYPE_ATTR,
			}),
		);
		return;
	}

	const sceneType = SceneTypes[t];
	if (sceneType === undefined) {
		warn(
			formatMessage(Warnings.SCENE_BAKE_FAIL, {
				name: instance.GetFullName(),
				msg: Warnings.SCENE_BAKE_FAIL_UNKNOWN,
			}),
		);
		return;
	}

	if (validateTree(instance, sceneType.tree) === false) {
		warn(
			formatMessage(Warnings.SCENE_BAKE_FAIL, {
				name: instance.GetFullName(),
				msg: Warnings.SCENE_BAKE_FAIL_VALIDATION,
			}),
		);
		return;
	}

	const rejection = sceneType.reject?.(instance as never);
	if (rejection !== undefined) {
		warn(
			formatMessage(Warnings.SCENE_BAKE_REJECTION, {
				name: instance.GetFullName(),
				type: t,
				msg: rejection,
			}),
		);
		return;
	}

	const id = ref(instance);

	const insCmp = sceneType.renderable ?? Renderable;

	world.set(id, insCmp, instance);

	ServerReplicator.set_networked(id);

	// Anything with a Prompt attachment can be interacted with. Clients make the prompt.
	if (validateTree(instance, InteractableTree)) {
		world.add(id, Interactable);
		ServerReplicator.set_reliable(id, Interactable);
	}

	ServerReplicator.setInstance(id, insCmp);

	// The registry lookup erased the correlation between
	// `tree` and `callback`, so restore it at this boundary.
	sceneType.callback(world, id, instance as never);

	const parentId = FindParentEntity(instance);
	if (parentId !== undefined) {
		world.add(id, pair(ChildOf, parentId));
	}

	return id;
}

// Instances waiting to be baked. Startup ones go first, `queued` stops one from being queued twice.
const startupQueue = new Array<Instance>();
const additionQueue = new Array<Instance>();

const queued = new Set<Instance>();

let startupComplete = false;

function QueueStartup(instance: Instance) {
	if (queued.has(instance)) {
		return;
	}

	queued.add(instance);
	startupQueue.push(instance);
}

function QueueAddition(instance: Instance) {
	if (queued.has(instance)) {
		return;
	}

	queued.add(instance);
	additionQueue.push(instance);
}

function FindEntitiesToBake() {
	for (const instance of tagInstances) {
		QueueStartup(instance);
	}
}

function CollectAddedEntities() {
	for (const [, instance] of addedTagInstances()) {
		QueueAddition(instance);
	}
}

/** Bakes queued instances, a little each frame so a large scene doesn't stall the server. */
function BakeEntities(world: World) {
	// ~2ms budget for baking
	const deadline = os.clock() + 0.002;

	while (os.clock() < deadline) {
		const instance = startupQueue.pop();

		if (instance !== undefined) {
			queued.delete(instance);

			if (instance.HasTag(Tag.Entity)) {
				BakeEntity(world, instance);
			}

			continue;
		}

		// Everything from startup is baked: tell clients the server is ready.
		if (!startupComplete && startupQueue.isEmpty()) {
			startupComplete = true;
			ServerSettingsProvider.setLoadState(ServerLoadState.Ready);
		}

		const added = additionQueue.pop();

		if (added === undefined) {
			break;
		}

		queued.delete(added);

		if (added.HasTag(Tag.Entity)) {
			BakeEntity(world, added);
		}
	}
}

function EatEntities(world: World) {
	for (const [, instance] of removedTagInstances()) {
		const instanceId = ref(instance);

		world.delete(instanceId);
		ref.delete(instanceId);
	}
}

scheduler().addSystems([
	{ system: FindEntitiesToBake, phase: Phase.Startup },
	{ system: CollectAddedEntities, runConditions: [hasAddedTagInstances] },
	BakeEntities,
	{ system: EatEntities, runConditions: [hasRemovedTagInstances] },
]);
