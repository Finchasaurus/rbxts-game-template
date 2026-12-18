import Konsole from "@kyrorblx/konsole";
import { ContextActionService } from "@rbxts/services";

ContextActionService.BindAction(
	"ToggleKonsole",
	(_, state) => {
		if (state === Enum.UserInputState.Begin) {
			Konsole.toggle();
		}
	},
	false,
	Enum.KeyCode.F2,
);

warn(Warnings.PRIVILAGED_ACCESS_ALL);
Konsole.bindRanks(() => {
	return 1000;
});
