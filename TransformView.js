import TransformModule from "../SyncModules/TransformModule.js";
import ViewCore from "./ViewCore.js";
import { AxesHelper } from '../three/three.module.js';

export default class TransformView extends ViewCore {
	static type = TransformModule.type;

	#axes = new AxesHelper( 1 )

	constructor ( module ) {
		super( module );

		/// debug
		this.add( this.#axes );
		/// end debug

		this.#updateTransform( module.transform );
	}

	setCallbacks ( ) {
		this.module.setOnChange( this.module.commands.updateTransform,
			( transform ) => this.#updateTransform( transform )
		);
	}

	#updateTransform ( transform ) {
		const { translation, rotation, scale } = transform;
		this.position.fromArray( translation );
		this.quaternion.fromArray( rotation );
		this.scale.fromArray( scale );
	}

	delete ( ) {
		super.delete( );

		this.#axes.dispose( ); 
	}
}