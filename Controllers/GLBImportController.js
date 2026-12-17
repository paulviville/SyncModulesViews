import { WebIO, Logger, ALL_EXTENSIONS, cloneDocument, prune } from "../libs/gltf-transform.js";
import uuid from "../../SyncModules/Core/uuid.js";

/// resolved from this file, not from the page
const DRACO_PATH = new URL( "../../three/loaders/DracoUtils/", import.meta.url ).href;
const GLB_TYPE = "model/gltf-binary";
const DRACO = "KHR_draco_mesh_compression";
const LIGHTS = "KHR_lights_punctual";

/// glTF lights shine along their local -Z, SpotLightView along its local -Y: +90° around X
const SPOT_ROTATION = [ Math.SQRT1_2, 0, 0, Math.SQRT1_2 ];
const IDENTITY = { translation: [ 0, 0, 0 ], rotation: [ 0, 0, 0, 1 ], scale: [ 1, 1, 1 ] };

/// glTF light type -> module type
const LIGHT_TYPES = {
	point: "PointLightModule",
	spot: "SpotLightModule",
	directional: "DirectionalLightModule",
};

/**
 * @typedef {Object} ImportFile
 * @property {string} name
 * @property {ArrayBuffer} buffer - glb content
 */

/**
 * @typedef {Object} ImportNode - visible part of the glTF scene graph, one module each
 * @property {number} [node] - glTF node index, undefined for lights split from their node
 * @property {string} name
 * @property {import( "../../SyncModules/objects/TransformModule.js" ).Transform} transform
 * @property {boolean} mesh - the node has a mesh
 * @property {Object} [light] - KHR_lights_punctual light, the module is a light
 * @property {ImportNode[]} children
 */

/**
 * Imports glb files into modules ( synced ):
 * - importAsMesh: the whole file in one MeshModule,
 * - importSplit: one module per visible node, under a root ObjectModule: ObjectModule for empty /
 * group nodes, MeshModule for meshes ( each with its own glb, holding only that node's mesh,
 * materials and textures: shared data is repeated ), light modules for KHR_lights_punctual.
 * Skins ( rendered as static meshes in bind pose ), bones, animations and cameras are left out,
 * nodes with nothing visible below them are dropped.
 */
export default class GLBImportController {
	static #dracoDecoder; /// promise of the Draco decoder module, loaded once when needed

	#registry;

	/**
	 * @param {import( "../../SyncModules/Core/ModulesRegistry.js" ).default} registry
	 */
	constructor ( registry ) {
		this.#registry = registry;
	}

	/**
	 * Opens a file input.
	 * @returns {Promise<ImportFile|undefined>} undefined if cancelled
	 */
	pickFile ( ) {
		return new Promise( ( resolve ) => {
			const input = document.createElement( "input" );
			input.type = "file";
			input.accept = ".glb,model/gltf-binary";

			input.onchange = async ( ) => {
				const file = input.files[ 0 ];
				resolve( file && { name: file.name, buffer: await file.arrayBuffer( ) } );
			};
			input.oncancel = ( ) => resolve( undefined );
			input.click( );
		} );
	}

	/**
	 * @param {string} url
	 * @param {string} [name] - last part of the url if omitted
	 * @returns {Promise<ImportFile>}
	 */
	async fetchFile ( url, name ) {
		const response = await fetch( url );
		if ( !response.ok ) {
			throw new Error( `GLBImportController - ${ url }: ${ response.status }` );
		}

		return {
			name: name ?? decodeURIComponent( new URL( url, location.href ).pathname.split( "/" ).pop( ) ),
			buffer: await response.arrayBuffer( ),
		};
	}

	/**
	 * Whole file in one MeshModule ( synced ).
	 * @param {ImportFile} file
	 * @param {Object} [options]
	 * @param {import( "../../SyncModules/objects/MeshModule.js" ).default} [options.module] - created if omitted
	 * @param {import( "../../SyncModules/objects/ObjectModule.js" ).default} [options.parent] - for a created module
	 * @param {string} [options.label] - for a created module, file name if omitted
	 * @returns {Promise<import( "../../SyncModules/objects/MeshModule.js" ).default>}
	 */
	async importAsMesh ( file, { module, parent, label } = { } ) {
		const data = await GLBImportController.#toDataURL( file.buffer );

		if ( module === undefined ) {
			module = this.#registry.addModule( "MeshModule", uuid( ), true, label ?? file.name );
			parent?.addChildren( [ module.UUID ], true );
		}

		module.setData( { name: file.name, type: GLB_TYPE, data }, true );
		return module;
	}

	/**
	 * One module per visible node, under a root ObjectModule ( synced ). Modules appear as their
	 * glb are written.
	 * @param {ImportFile} file
	 * @param {Object} [options]
	 * @param {import( "../../SyncModules/objects/ObjectModule.js" ).default} [options.parent]
	 * @param {string} [options.label] - root label, file name if omitted
	 * @returns {Promise<import( "../../SyncModules/objects/ObjectModule.js" ).default>} root
	 */
	async importSplit ( file, { parent, label } = { } ) {
		const bytes = new Uint8Array( file.buffer );
		const io = await GLBImportController.#createIO( GLBImportController.#readJSON( bytes ) );
		const source = await io.readBinary( bytes );

		const nodes = source.getRoot( ).listNodes( );
		const scene = source.getRoot( ).getDefaultScene( ) ?? source.getRoot( ).listScenes( )[ 0 ];
		const roots = ( scene?.listChildren( ) ?? [ ] )
			.map( node => GLBImportController.#buildNode( node, nodes ) )
			.filter( node => node !== undefined );

		const root = this.#registry.addModule( "ObjectModule", uuid( ), true, label ?? file.name );
		parent?.addChildren( [ root.UUID ], true );

		const children = [ ];
		for ( const node of roots ) {
			children.push( await this.#createModule( node, io, source, file.name ) );
		}
		root.addChildren( children.map( child => child.UUID ), true );

		return root;
	}

	/**
	 * Removes a module and all its descendants ( synced ).
	 * @param {string} UUID
	 */
	removeTree ( UUID ) {
		const module = this.#registry.getModule( UUID );
		if ( module === undefined || module === this.#registry ) {
			return;
		}

		for ( const child of module.children ?? [ ] ) {
			this.removeTree( child );
		}
		this.#registry.removeModule( UUID, true );
	}

	/**
	 * Creates the module of an import node, then its children ( synced ).
	 * @param {ImportNode} node
	 * @param {WebIO} io
	 * @param {Object} source - gltf-transform Document of the file
	 * @param {string} fileName
	 * @returns {Promise<import( "../../SyncModules/objects/ObjectModule.js" ).default>}
	 */
	async #createModule ( node, io, source, fileName ) {
		const type = node.light ? LIGHT_TYPES[ node.light.type ] : node.mesh ? "MeshModule" : "ObjectModule";
		const module = this.#registry.addModule( type, uuid( ), true, node.name );

		module.updateTransform( node.transform, true );

		if ( node.light ) {
			GLBImportController.#setLight( module, node.light );
		}

		if ( node.mesh ) {
			const glb = await GLBImportController.#exportNode( io, source, node.node );
			module.setData( {
				name: `${ fileName } - ${ node.name }`,
				type: GLB_TYPE,
				data: await GLBImportController.#toDataURL( glb ),
			}, true );
		}

		const children = [ ];
		for ( const child of node.children ) {
			children.push( await this.#createModule( child, io, source, fileName ) );
		}
		if ( children.length ) {
			module.addChildren( children.map( child => child.UUID ), true );
		}

		return module;
	}

	/**
	 * Visible part of a node subtree.
	 * @param {Object} node - gltf-transform Node
	 * @param {Object[]} nodes - every Node of the document, for indices
	 * @returns {ImportNode|undefined} undefined if nothing visible ( bones, cameras, empty nodes )
	 */
	static #buildNode ( node, nodes ) {
		const children = node.listChildren( )
			.map( child => GLBImportController.#buildNode( child, nodes ) )
			.filter( child => child !== undefined );

		const index = nodes.indexOf( node );
		const mesh = node.getMesh( ) !== null;
		const light = GLBImportController.#lightData( node.getExtension( LIGHTS ) );
		if ( !mesh && !light && children.length == 0 ) {
			return undefined;
		}

		const importNode = {
			node: index,
			name: node.getName( ) || node.getMesh( )?.getName( ) || `node ${ index }`,
			transform: {
				translation: node.getTranslation( ),
				rotation: node.getRotation( ),
				scale: node.getScale( ),
			},
			mesh,
			children,
		};

		if ( light ) {
			const spotRotation = light.type == "spot" ? SPOT_ROTATION : IDENTITY.rotation;
			if ( !mesh && children.length == 0 ) {
				/// the node is the light
				importNode.light = light;
				importNode.transform.rotation = multiplyQuaternions( importNode.transform.rotation, spotRotation );
			}
			else {
				/// rotating the node would rotate its mesh and children: the light is a child
				children.push( {
					name: light.name || `${ importNode.name } light`,
					transform: { ...IDENTITY, rotation: spotRotation },
					mesh: false,
					light,
					children: [ ],
				} );
			}
		}

		return importNode;
	}

	/**
	 * @param {Object|null} light - gltf-transform KHR_lights_punctual Light
	 * @returns {Object|undefined} plain light data, undefined if none or unknown type
	 */
	static #lightData ( light ) {
		if ( !light || LIGHT_TYPES[ light.getType( ) ] === undefined ) {
			return undefined;
		}

		return {
			type: light.getType( ),
			name: light.getName( ),
			color: light.getColor( ),
			intensity: light.getIntensity( ),
			range: light.getRange( ),
			innerConeAngle: light.getInnerConeAngle( ),
			outerConeAngle: light.getOuterConeAngle( ),
		};
	}

	/**
	 * Light parameters, glTF -> modules ( synced ). Intensities are in the same units
	 * ( candela, lux ) as three.js lights.
	 * @param {import( "../../SyncModules/lights/LightModule.js" ).default} module
	 * @param {Object} light - from #lightData
	 */
	static #setLight ( module, light ) {
		module.setColor( light.color, true );
		module.setIntensity( light.intensity, true );

		if ( light.type == "point" || light.type == "spot" ) {
			module.setDistance( light.range ?? 0, true );
			module.setDecay( 2, true );
		}

		if ( light.type == "spot" ) {
			const { innerConeAngle, outerConeAngle } = light;
			module.setAngle( outerConeAngle, true );
			module.setPenumbra( outerConeAngle > 0 ? 1 - innerConeAngle / outerConeAngle : 0, true );
		}

		if ( light.type == "directional" ) {
			module.setTarget( [ 0, 0, -1 ], true );
		}
	}

	/**
	 * glb holding only one node, at the origin, with its mesh, materials and textures.
	 * Children, skin, camera, light and animations are removed. Draco geometry is written
	 * uncompressed.
	 * @param {WebIO} io
	 * @param {Object} source - gltf-transform Document, unchanged
	 * @param {number} index - node index
	 * @returns {Promise<Uint8Array>}
	 */
	static async #exportNode ( io, source, index ) {
		const document = cloneDocument( source );
		const root = document.getRoot( );
		const node = root.listNodes( )[ index ];

		for ( const scene of root.listScenes( ) ) {
			scene.dispose( );
		}
		node.getParentNode( )?.removeChild( node );
		for ( const child of node.listChildren( ) ) {
			node.removeChild( child );
		}

		node.setTranslation( IDENTITY.translation )
			.setRotation( IDENTITY.rotation )
			.setScale( IDENTITY.scale )
			.setSkin( null )
			.setCamera( null )
			.setExtension( LIGHTS, null );

		for ( const animation of root.listAnimations( ) ) {
			animation.dispose( );
		}

		const scene = document.createScene( );
		scene.addChild( node );
		root.setDefaultScene( scene );

		await document.transform( prune( ) );

		root.listExtensionsUsed( )
			.find( extension => extension.extensionName == DRACO )
			?.dispose( );

		return io.writeBinary( document );
	}

	/**
	 * @param {Object} json - glTF JSON of the file
	 * @returns {Promise<WebIO>} with every extension, and the Draco decoder if the file needs it
	 */
	static async #createIO ( json ) {
		const io = new WebIO( )
			.setLogger( new Logger( Logger.Verbosity.WARN ) ) /// prune reports every removal at INFO
			.registerExtensions( ALL_EXTENSIONS );

		if ( json.extensionsUsed?.includes( DRACO ) ) {
			io.registerDependencies( {
				"draco3d.decoder": await GLBImportController.#loadDracoDecoder( ),
			} );
		}

		return io;
	}

	/**
	 * three.js Draco decoder ( global script ), loaded once.
	 * @returns {Promise<Object>}
	 */
	static #loadDracoDecoder ( ) {
		GLBImportController.#dracoDecoder ??= new Promise( ( resolve, reject ) => {
			const script = document.createElement( "script" );
			script.src = `${ DRACO_PATH }draco_decoder.js`;
			script.onload = ( ) => DracoDecoderModule( ).then( resolve, reject );
			script.onerror = ( ) => reject( new Error( `GLBImportController - cannot load ${ script.src }` ) );
			document.head.appendChild( script );
		} );

		return GLBImportController.#dracoDecoder;
	}

	/**
	 * @param {Uint8Array} bytes - glb
	 * @returns {Object} glTF JSON chunk
	 */
	static #readJSON ( bytes ) {
		const view = new DataView( bytes.buffer, bytes.byteOffset, bytes.byteLength );
		if ( view.getUint32( 0, true ) != 0x46546C67 ) { /// "glTF"
			throw new Error( "GLBImportController - not a glb file" );
		}

		const length = view.getUint32( 12, true );
		return JSON.parse( new TextDecoder( ).decode( bytes.subarray( 20, 20 + length ) ) );
	}

	/**
	 * @param {ArrayBuffer|Uint8Array} buffer
	 * @returns {Promise<string>} data URL, glb mime type
	 */
	static #toDataURL ( buffer ) {
		return new Promise( ( resolve, reject ) => {
			const reader = new FileReader( );
			reader.onload = ( ) => resolve( reader.result );
			reader.onerror = ( ) => reject( reader.error );
			reader.readAsDataURL( new Blob( [ buffer ], { type: GLB_TYPE } ) );
		} );
	}
}

/**
 * @param {number[]} a - quaternion [ x, y, z, w ]
 * @param {number[]} b - quaternion [ x, y, z, w ]
 * @returns {number[]} a * b ( b applied first )
 */
function multiplyQuaternions ( a, b ) {
	const [ ax, ay, az, aw ] = a;
	const [ bx, by, bz, bw ] = b;
	return [
		aw * bx + ax * bw + ay * bz - az * by,
		aw * by - ax * bz + ay * bw + az * bx,
		aw * bz + ax * by - ay * bx + az * bw,
		aw * bw - ax * bx - ay * by - az * bz,
	];
}
