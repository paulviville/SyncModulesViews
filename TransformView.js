import TransformModule from "../SyncModules/objects/TransformModule.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import { AxesHelper } from '../three/three.module.js';

/**
 * Applies the module transform to the view ( and so to its children ).
 */
export default class TransformView extends ViewCore {
	static type = TransformModule.type;

	#axes;

	/**
	 * @param {TransformModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		if ( ViewCore.debug ) {
			this.#axes = new AxesHelper( 1 );
			this.add( this.#axes );
		}

		this.#updateTransform( module.transform );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.updateTransform,
			( { transform } ) => this.#updateTransform( transform )
		);
	}

	/** @param {import( "../SyncModules/objects/TransformModule.js" ).Transform} transform */
	#updateTransform ( transform ) {
		const { translation, rotation, scale } = transform;
		if ( translation )
			this.position.fromArray( translation );
		if ( rotation )
			this.quaternion.fromArray( rotation );
		if ( scale )
			this.scale.fromArray( scale );
	}

	delete ( ) {
		super.delete( );

		this.#axes?.dispose( );
	}
}

ViewTypes.register( TransformView );
