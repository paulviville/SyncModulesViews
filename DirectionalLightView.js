import DirectionalLightModule from "../SyncModules/DirectionalLightModule.js";
import LightView from "./LightView.js";
import ViewTypes from "./ViewTypes.js";
import { DirectionalLight, DirectionalLightHelper } from "../three/three.module.js";

/**
 * Directional light with its helper. The target is in the view space.
 */
export default class DirectionalLightView extends LightView {
	static type = DirectionalLightModule.type;

	#directionalLight = new DirectionalLight( 0xffffff );
	#directionalLightHelper = new DirectionalLightHelper( this.#directionalLight );

	/**
	 * @param {DirectionalLightModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#directionalLight );
		/// the target must be in the scene for its matrix to be updated
		this.add( this.#directionalLight.target );
		this.add( this.#directionalLightHelper );

		this.#setTarget( module.target );
		this._initLight( );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setTarget,
			( { target } ) => this.#setTarget( target )
		);
	}

	/** @param {number[]} target - vec3 */
	#setTarget ( target ) {
		this.light.target.position.fromArray( target );
		this.helper.update( );
	}

	get light ( ) {
		return this.#directionalLight;
	}

	get helper ( ) {
		return this.#directionalLightHelper;
	}
}

ViewTypes.register( DirectionalLightView );
