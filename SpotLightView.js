import SpotLightModule from "../SyncModules/lights/SpotLightModule.js";
import LightView from "./LightView.js";
import ViewTypes from "./ViewTypes.js";
import { SpotLight, SpotLightHelper } from "../three/three.module.js";

/// direction of the spot in the module space: rotate the module to aim it
const DIRECTION = [ 0, -1, 0 ];

/**
 * Spot light at the module position, shining along the module's local -Y ( down when not rotated ),
 * with its helper.
 */
export default class SpotLightView extends LightView {
	static type = SpotLightModule.type;

	#spotLight = new SpotLight( 0xffffff );
	#spotLightHelper = new SpotLightHelper( this.#spotLight );

	/**
	 * @param {SpotLightModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		/// three.js puts the light at ( 0, 1, 0 ): it belongs at the module position
		this.#spotLight.position.set( 0, 0, 0 );
		/// the target must be in the scene for its matrix to be updated, and follows the module
		this.#spotLight.target.position.fromArray( DIRECTION );
		this.add( this.#spotLight );
		this.add( this.#spotLight.target );
		this.add( this.#spotLightHelper );

		this.#setDistance( module.distance );
		this.#setDecay( module.decay );
		this.#setPenumbra( module.penumbra );
		this.#setAngle( module.angle );
		this._initLight( );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setDecay,
			( { decay } ) => this.#setDecay( decay )
		);
		this.listen( this.module.commands.setDistance,
			( { distance } ) => this.#setDistance( distance )
		);
		this.listen( this.module.commands.setPenumbra,
			( { penumbra } ) => this.#setPenumbra( penumbra )
		);
		this.listen( this.module.commands.setAngle,
			( { angle } ) => this.#setAngle( angle )
		);
	}

	/** @param {number} decay */
	#setDecay ( decay ) {
		this.light.decay = decay;
		this.helper.update( );
	}

	/** @param {number} distance */
	#setDistance ( distance ) {
		this.light.distance = distance;
		this.helper.update( );
	}

	/** @param {number} penumbra - 0 to 1 */
	#setPenumbra ( penumbra ) {
		this.light.penumbra = penumbra;
		this.helper.update( );
	}

	/** @param {number} angle - radians */
	#setAngle ( angle ) {
		this.light.angle = angle;
		this.helper.update( );
	}

	get light ( ) {
		return this.#spotLight;
	}

	get helper ( ) {
		return this.#spotLightHelper;
	}
}

ViewTypes.register( SpotLightView );
