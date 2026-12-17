import TextLogModule from "../SyncModules/values/TextLogModule.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";

/**
 * No 3D display yet, see TextLogGUI in SyncModulesTUI.
 */
export default class TextLogView extends ViewCore {
	static type = TextLogModule.type;
}

ViewTypes.register( TextLogView );
