import SpotLightModule from "../SyncModules/SpotLightModule.js";
import LightView from "./LightView.js";
import ViewTypes from "./ViewTypes.js";
import { SpotLight, SpotLightHelper } from "../three/three.module.js";

/**
 * Spot light with its helper.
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

		this.add( this.#spotLight );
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
