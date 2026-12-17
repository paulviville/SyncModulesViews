import { Box3, Box3Helper } from "../three/three.module.js";
import TriggerModule from "../SyncModules/values/TriggerModule.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";

/**
 * Placeholder: a box shown for one second on each trigger.
 */
export default class TriggerView extends ViewCore {
	static type = TriggerModule.type;

	#box = new Box3( );
	#boxHelper = new Box3Helper( this.#box, 0xFFFF00 );
	#timeout;

	/**
	 * @param {TriggerModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#boxHelper );
		this.#boxHelper.visible = false;
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.trigger,
			( ) => this.#trigger( )
		);
	}

	#trigger ( ) {
		this.#boxHelper.visible = true;
		clearTimeout( this.#timeout );
		this.#timeout = setTimeout( ( ) => {
			this.#boxHelper.visible = false;
		}, 1000 );
	}

	delete ( ) {
		super.delete( );

		clearTimeout( this.#timeout );
		this.#boxHelper.dispose( );
	}
}

ViewTypes.register( TriggerView );
