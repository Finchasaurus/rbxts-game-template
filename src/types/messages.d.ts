declare const enum Errors {
	KICK_DATA_LOST = "Your data was loaded elsewhere.",
	DATA_LOAD_ERR = "Failed to load data for {user}: {error}",
	KICK_DATA_LOAD_ERR = "There was a problem loading your data. Please try again.",
	DATAFORGE_STORE_CLOSED = "Store is closed",
}

declare const enum Warnings {
	PRIVILAGED_ACCESS_ALL = "Privilaged access is enabled for all users. Remember to remove this in production builds!",
	INVALID_INTERACTABLE_TREE = "Scene Entity has Interactable but doesn't conform to tree: {entityName}",

	SCENE_BAKE_FAIL = "Tried to Scene Bake instance: {name} {msg}.",
	SCENE_BAKE_FAIL_TYPE_ATTR = "but couldn't find Type attribute",
	SCENE_BAKE_FAIL_UNKNOWN = "of unknown type {type}",
	SCENE_BAKE_FAIL_VALIDATION = "but couldn't validate against provided tree",
	SCENE_BAKE_REJECTION = "Refused to Scene Bake instance: {name} of type: {type}: {msg}",
}
