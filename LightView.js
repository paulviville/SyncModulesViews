import LightModule from "../SyncModules/lights/LightModule.js";
import ObjectView from "./ObjectView.js";
import ViewTypes from "./ViewTypes.js";

/**
 * Abstract light view: color and intensity. Children define the `light` and `helper` getters,
 * add them, and call _initLight( ) at the end of their constructor.
 */
export default class LightView extends ObjectView {
	static type = LightModule.type;

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setIntensity,
			( { intensity } ) => this.#setIntensity( intensity )
		);
		this.listen( this.module.commands.setColor,
			( { color } ) => this.#setColor( color )
		);
	}

	/**
	 * Applies the module color and intensity, once light and helper exist.
	 */
	_initLight ( ) {
		this.#setColor( this.module.color );
		this.#setIntensity( this.module.intensity );
	}

	/** @param {number} intensity */
	#setIntensity ( intensity ) {
		if ( this.light )
			this.light.intensity = intensity;
		this.helper?.update( );
	}

	/** @param {number[]} color - rgb, 0 to 1 */
	#setColor ( color ) {
		if ( this.light )
			this.light.color.fromArray( color );
		this.helper?.update( );
	}

	/** @returns {import( "../three/three.module.js" ).Light|undefined} defined in children */
	get light ( ) {
		return undefined;
	}

	/** @returns {import( "../three/three.module.js" ).Object3D|undefined} defined in children */
	get helper ( ) {
		return undefined;
	}

	delete ( ) {
		super.delete( );

		this.light?.dispose( );
		this.helper?.dispose?.( );
	}
}

ViewTypes.register( LightView );
