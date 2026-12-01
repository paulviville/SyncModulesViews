import Image360Module from "../SyncModules/Image360Module.js";
import TransformView from "./TransformView.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import decodeImage from "./ImageDecoder.js";
import { DoubleSide, MeshBasicMaterial, Mesh, SphereGeometry } from "../three/three.module.js";

/**
 * 360 image inside a sphere of radius 10.
 */
export default class Image360View extends TransformView {
	static type = Image360Module.type;

	#sphereMesh = new Mesh(
		new SphereGeometry( 10, 16, 16 ),
		new MeshBasicMaterial( { map: null, side: DoubleSide } ),
	);
	#imageRequest = 0; /// latest decoding, older results are dropped

	/**
	 * @param {Image360Module} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#sphereMesh );

		this.#setImage( module.image );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setImage,
			( { image } ) => this.#setImage( image )
		);
	}

	/** @param {string} [image] - data URL */
	#setImage ( image ) {
		if ( image === undefined )
			return;

		const request = ++this.#imageRequest;
		decodeImage( image ).then( ( { texture, width, height } ) => {
			if ( request != this.#imageRequest ) {
				texture.dispose( );
				return;
			}

			const material = this.#sphereMesh.material;
			material.map?.dispose( );
			material.map = texture;
			material.needsUpdate = true;

			this.#sphereMesh.scale.set( width / height, 1, 1 );
		} ).catch( error => console.error( `Image360View - ${ this.module.UUID } - image decoding failed`, error ) );
	}

	delete ( ) {
		super.delete( );

		this.#imageRequest++;
		ViewCore.dispose( this.#sphereMesh );
	}
}

ViewTypes.register( Image360View );
