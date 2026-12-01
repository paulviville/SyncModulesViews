import { Box3, Box3Helper } from "../three/three.module.js";
import TriggerModule from "../SyncModules/TriggerModule.js";
import ViewCore from "./ViewCore.js";

export default class TriggerView extends ViewCore {
	static type = TriggerModule.type;

	/// placeholder mesh
	#box = new Box3();
	#boxHelper = new Box3Helper( this.#box, 0xFFFF00 );

	constructor ( module ) {
		super( module );

		/// debug
		this.add( this.#boxHelper );
		this.#boxHelper.visible = false;
	}

	setCallbacks ( ) {
		this.module.setOnChange( this.module.commands.trigger,
			( ) => this.#trigger( )
		);
	}

	#trigger ( ) {
		this.#boxHelper.visible = true;
		setTimeout( ( ) => {
			this.#boxHelper.visible = false
		}, 1000);
	}
}