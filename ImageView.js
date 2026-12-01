import ImageModule from "../SyncModules/ImageModule.js";
import TransformView from "./TransformView.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import decodeImage from "./ImageDecoder.js";
import { DoubleSide, PlaneGeometry, MeshBasicMaterial, Mesh } from "../three/three.module.js";

/**
 * Image on a quad, scaled to the image aspect ratio.
 */
export default class ImageView extends TransformView {
	static type = ImageModule.type;

	#quadMesh = new Mesh(
		new PlaneGeometry( 1, 1 ),
		new MeshBasicMaterial( { map: null, side: DoubleSide } ),
	);
	#imageRequest = 0; /// latest decoding, older results are dropped

	/**
	 * @param {ImageModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#quadMesh );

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

			const material = this.#quadMesh.material;
			material.map?.dispose( );
			material.map = texture;
			material.needsUpdate = true;

			this.#quadMesh.scale.set( width / height, 1, 1 );
		} ).catch( error => console.error( `ImageView - ${ this.module.UUID } - image decoding failed`, error ) );
	}

	delete ( ) {
		super.delete( );

		this.#imageRequest++;
		ViewCore.dispose( this.#quadMesh );
	}
}

ViewTypes.register( ImageView );
