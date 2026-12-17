import { GLTFLoader } from "../../three/loaders/GLTFLoader.js";
import { DRACOLoader } from "../../three/loaders/DRACOLoader.js";
import { GLTFExporter } from "../../three/exporters/GLTFExporter.js";
import { Vector3, Matrix4, Quaternion } from "../../three/three.module.js";
import { SceneGraph } from "../../SyncModules/objects/GLTFModule.js";
import uuid from "../../SyncModules/Core/uuid.js";
// import { SceneNode } from "../../SyncModules/objects/GLTFModule.js";

/// resolved from this file, not from the page
const DRACO_PATH = new URL( "../../three/loaders/DracoUtils/", import.meta.url ).href;

/**
 * Imports a glTF / glb file chosen by the user into a GLTFModule or MeshModule ( synced ).
 * @deprecated use GLBImportController. Kept for GLTFModule ( GLTFGUI, deployed XR client ).
 */
export default class GLTFImportController {
	#module;

	#loader;
	#parser;
	#exporter;

	#scene;

	#file;
	#nodesMap;
	#sceneGraph;

	constructor ( ) {
		const dracoLoader = new DRACOLoader( );
		dracoLoader.setDecoderPath( DRACO_PATH );
		this.#loader = new GLTFLoader( );
		this.#loader.setDRACOLoader( dracoLoader );
		this.#exporter = new GLTFExporter( );
	}

	setModule ( module ) {
		this.#module = module;
	}

	inputFile ( ) {
		const input = document.createElement("input");
		input.type = "file";
		input.accept = ".glb,model/gltf-binary";

		input.onchange = ( ) => {
			const file = input.files[0];
			if ( file === undefined )
				return;
			this.#readFile( file );
		};
		input.click();
	}

	loadFile ( path, name = "fileName.glb" ) {
		fetch( path ).then( response => {
			return response.blob( )
		} ).then( blob => {
			const file = new File( [ blob ], name, {
				type: "model/gltf-binary"
			} );

			this.#readFile( file );
		} );
	}

	preload ( path, name = "fileName.glb" ) {
		fetch( path ).then( response => {
			return response.blob( )
		} ).then( blob => {
			const file = new File( [ blob ], name, {
				type: "model/gltf-binary"
			} );

			this.#file = {
				name: file.name,
				type: file.type,
				data: 'data:model/gltf-binary;base64,',
			}

			const reader = new FileReader( );
			reader.onload = ( ) => {
				const { result } = reader;
				this.fileBuffer = this.#getFileBuffer( result );
				this.result = result;

				this.#loader.parse( this.fileBuffer, " ", ( gltf ) => {
					this.#parser = gltf.parser;
					this.gltf = gltf;
				} );

				// this.#parseFileBuffer( fileBuffer ).then( ( ) => {

				// } );
			};
			reader.readAsDataURL( file );
		} );
	}

	postload ( ) {
		this.#setModuleGLB( {
			name: this.#file.name,
			type: this.#file.type,
			data: this.result
		} );

		this.#buildNodesMap( )
		this.#buildSceneGraph( this.gltf.scenes[ 0 ] );
	}



	#readFile ( file ) {
		this.#file = {
			name: file.name,
			type: file.type,
			data: 'data:model/gltf-binary;base64,',
		}

		const reader = new FileReader( );
		reader.onload = ( ) => {
			const { result } = reader;
			const fileBuffer = this.#getFileBuffer( result );
			this.#parseFileBuffer( fileBuffer ).then( ( ) => {
				this.#setModuleGLB( {
					name: this.#file.name,
					type: this.#file.type,
					data: result
				} );
			} );
		};
		reader.readAsDataURL( file );
	}

	#getFileBuffer ( fileData ) {
		return Uint8Array.from( atob( fileData.split( ',' )[ 1 ] ), c => c.charCodeAt(0) ).buffer;
	}

	async #parseFileBuffer ( fileBuffer ) {
		this.#loader.parse( fileBuffer, " ", ( gltf ) => {
			this.#parser = gltf.parser;
			this.#buildNodesMap( )
			this.#buildSceneGraph( gltf.scenes[ 0 ] );
		} );
	}

	#buildNodesMap ( ) {
		const nodes = this.#parser.json.nodes;
		const nodesMap = [ ];
		this.#nodesMap = new Map( );
		for ( const nodeId in nodes ) {
			const nodeUUID = uuid( );
			const nodeData = { nodeId: parseInt( nodeId ), nodeUUID }
			nodesMap.push( nodeData );
			this.#nodesMap.set( nodeData.nodeId, nodeData.nodeUUID );
		}
		
		this.#module.setNodesMap( nodesMap, true );
	}

	#buildSceneGraph ( scene ) {
		const nodes = this.#parser.json.nodes;
		const nodesData = [ ];

		for ( const nodeId in nodes ) {

			const { children, translation, rotation, scale, matrix } = nodes[ nodeId ];
			const nodeUUID = this.#nodesMap.get( parseInt( nodeId ) );

			const transform = {
				translation: translation?.map( s => parseFloat( s ) ),
				scale: scale?.map( s => parseFloat( s ) ),
				rotation: rotation?.map( s => parseFloat( s ) ),
			}

			if ( matrix !== undefined ) {
				const t = new Vector3( );
				const r = new Quaternion( );
				const s = new Vector3( );
				( new Matrix4( ).fromArray( matrix ) ).decompose( t, r, s );

				transform.translation = t.toArray( );
				transform.rotation = r.toArray( );
				transform.scale = s.toArray( );
			}

			const nodeData = {
				UUID: nodeUUID,
				children: children?.map( childId => this.#nodesMap.get( parseInt( childId ) ) ),
				transform: transform,
			}
			nodesData.push( nodeData );
		}
		this.#module.setNodes( nodesData, true );
	}

	#setModuleGLB ( file ) {
		this.#module.updateFile( { ...file }, true );
	}
}