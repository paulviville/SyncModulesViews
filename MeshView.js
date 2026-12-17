import MeshModule from "../SyncModules/objects/MeshModule.js";
import ObjectView from "./ObjectView.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import { GLTFLoader } from "../three/loaders/GLTFLoader.js";
import { DRACOLoader } from "../three/loaders/DRACOLoader.js";

/// resolved from this file, not from the page
const DRACO_PATH = new URL( "../three/loaders/DracoUtils/", import.meta.url ).href;

/**
 * glTF / glb mesh from the module data ( `{ name, type, data: data URL }` ), placed in the scene graph.
 */
export default class MeshView extends ObjectView {
	static type = MeshModule.type;

	#mesh;
	#dataRequest = 0; /// latest parsing, older results are dropped

	/**
	 * @param {MeshModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.#setData( module.data );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setData,
			( { data } ) => this.#setData( data )
		);
	}

	/** @param {{ name?: string, data?: string }} [file] */
	#setData ( file ) {
		if ( file?.data === undefined )
			return;

		const base64 = file.data.split( ',' )[ 1 ];
		const binary = atob( base64 );
		const buffer = Uint8Array.from( binary, char => char.charCodeAt( 0 ) ).buffer;

		const dracoLoader = new DRACOLoader( );
		dracoLoader.setDecoderPath( DRACO_PATH );
		const gltfLoader = new GLTFLoader( );
		gltfLoader.setDRACOLoader( dracoLoader );

		const request = ++this.#dataRequest;
		gltfLoader.parse( buffer, '', ( gltf ) => {
			dracoLoader.dispose( );
			if ( request != this.#dataRequest ) {
				ViewCore.dispose( gltf.scene );
				return;
			}

			this.#removeMesh( );
			this.#mesh = gltf.scene;
			this.add( this.#mesh );
		}, ( error ) => {
			dracoLoader.dispose( );
			console.error( `MeshView - ${ this.module.UUID } - glTF parsing failed`, error );
		} );
	}

	#removeMesh ( ) {
		if ( this.#mesh === undefined )
			return;

		this.remove( this.#mesh );
		ViewCore.dispose( this.#mesh );
		this.#mesh = undefined;
	}

	delete ( ) {
		super.delete( );

		this.#dataRequest++;
		this.#removeMesh( );
	}
}

ViewTypes.register( MeshView );
