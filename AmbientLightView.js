import AmbientLightModule from "../SyncModules/lights/AmbientLightModule.js";
import LightView from "./LightView.js";
import ViewTypes from "./ViewTypes.js";
import { AmbientLight } from "../three/three.module.js";

/**
 * Ambient light, no helper.
 */
export default class AmbientLightView extends LightView {
	static type = AmbientLightModule.type;

	#ambientLight = new AmbientLight( 0xffffff );

	/**
	 * @param {AmbientLightModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#ambientLight );
		this._initLight( );
	}

	get light ( ) {
		return this.#ambientLight;
	}
}

ViewTypes.register( AmbientLightView );
