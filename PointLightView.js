import PointLightModule from "../SyncModules/PointLightModule.js";
import LightView from "./LightView.js";
import ViewTypes from "./ViewTypes.js";
import { PointLight, PointLightHelper } from "../three/three.module.js";

/**
 * Point light with its helper.
 */
export default class PointLightView extends LightView {
	static type = PointLightModule.type;

	#pointLight = new PointLight( 0xffffff );
	#pointLightHelper = new PointLightHelper( this.#pointLight );

	/**
	 * @param {PointLightModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#pointLight );
		this.add( this.#pointLightHelper );

		this.#setDecay( module.decay );
		this.#setDistance( module.distance );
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

	get light ( ) {
		return this.#pointLight;
	}

	get helper ( ) {
		return this.#pointLightHelper;
	}
}

ViewTypes.register( PointLightView );
