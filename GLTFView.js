import GLTFModule from "../SyncModules/objects/GLTFModule.js";
import ViewCore from "./ViewCore.js";
// import { GLTFLoader } from "loaders/GLTFLoader.js";
import { GLTFLoader } from "../three/loaders/GLTFLoader.js";
import { DRACOLoader } from "../three/loaders/DRACOLoader.js";
import ViewTypes from "./ViewTypes.js";

/// resolved from this file, not from the page
const DRACO_PATH = new URL( "../three/loaders/DracoUtils/", import.meta.url ).href;

/**
 * glTF scene from a GLTFModule file, with its synchronized node transforms.
 * Legacy, kept for compatibility.
 */
export default class GLTFView extends ViewCore {
	static type = GLTFModule.type;

	#prior = undefined;
	#root = new Set( );
	#nodeObjects = new Map( );
	#nodesMap = new Map( );
	
	#initFunc;

	constructor ( module ) {
		super( module );

	}

	setCallbacks ( ) {
		this.listen( this.module.commands.updateFile,
			( { file } ) => this.#updateFile( file )
		);
		this.listen( this.module.commands.updateNodes,
			( { nodes } ) => this.#updateNodes( nodes )
		);
		this.listen( this.module.commands.setNodesMap,
			( { nodesMap } ) => this.#setNodesMap( nodesMap )
		);
	}

	#setNodesMap ( nodesMap ) {
		for ( const { nodeId, nodeUUID } of nodesMap ) {
			this.#nodesMap.set( parseInt( nodeId ), nodeUUID );
		}
		if ( this.#initFunc !== undefined ) {
			this.#initFunc( );
			this.#initFunc = undefined;
		}
	} 

	#updateFile ( file ) {
		if ( file.data === undefined )
			return;

		if ( this.#prior !== undefined )
			this.remove( this.#prior );

		const base64 = file.data.split( ',' )[ 1 ];
		const binary = atob( base64 );
		const bytes = new Uint8Array( binary.length );
		for ( let i = 0; i < binary.length; ++i ) {
			bytes[ i ] = binary.charCodeAt( i );
		}
		const buffer = bytes.buffer;


		const dracoLoader = new DRACOLoader( );
		dracoLoader.setDecoderPath( DRACO_PATH );
		const gltfLoader = new GLTFLoader( );
		gltfLoader.setDRACOLoader( dracoLoader );

		gltfLoader.parse( buffer, ' ', ( gltf ) => {
			const associations = gltf.parser.associations;
			let scene = gltf.scene;

			this.#initFunc = ( ) => {
				this.#setMapping( scene, gltf.parser ).then( 
					( ) => {
						this.add( scene );
						this.#prior = scene;
						this.#updateNodes( )
					}
				)
			}

			if( this.#nodesMap.size != 0 ) {
				this.#initFunc( );
				this.#initFunc = undefined;
			}
		});
	}

	async #setMapping ( scene, parser ) {
		const nodes = parser.json.nodes;
		for ( const nodeId in nodes ) {
			const nodeUUID = this.#nodesMap.get( parseInt( nodeId ) );
			
			if ( nodeUUID === undefined )
				continue;

			const obj = await parser.getDependency("node", nodeId);
			this.#nodeObjects.set( nodeUUID, obj );
		}
	}
	
	#updateNodes ( nodes ) {
        nodes ??= this.module.nodes;

		for ( const node of nodes ) {
			const { UUID, parent, children, transform } = node;
			const object = this.#nodeObjects.get( UUID );

			if ( object === undefined )
				return; 

			if ( parent ) { }
			if ( children ) { }

			if ( transform ) {
				const { translation, rotation, scale } = transform;
				if ( translation ) {
					object.position.fromArray( translation );
				}
				if ( rotation ) {
					object.quaternion.fromArray( rotation );
				}
				if ( scale ) {
					object.scale.fromArray( scale );
				}
			}
		}
	}
}

ViewTypes.register( GLTFView );
