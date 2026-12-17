import DirectionalLightModule from "../SyncModules/lights/DirectionalLightModule.js";
import LightView from "./LightView.js";
import ViewTypes from "./ViewTypes.js";
import { DirectionalLight, DirectionalLightHelper, Matrix4 } from "../three/three.module.js";

/// used when the target is the module position ( default [ 0, 0, 0 ] ): straight down
const DEFAULT_DIRECTION = [ 0, -1, 0 ];

/**
 * Directional light at the module position, shining toward target, in the module space
 * ( [ 0, 0, 0 ], the default, shines down ), with its helper.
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

		/// three.js puts the light at ( 0, 1, 0 ): it belongs at the module position
		this.#directionalLight.position.set( 0, 0, 0 );
		/// the helper uses the light world matrix as its own matrix, which applies the module
		/// transform twice under this view: the light is at the view origin, identity is enough
		this.#directionalLightHelper.matrix = new Matrix4( );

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
		const atLight = target.every( coordinate => coordinate == 0 );
		this.light.target.position.fromArray( atLight ? DEFAULT_DIRECTION : target );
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
