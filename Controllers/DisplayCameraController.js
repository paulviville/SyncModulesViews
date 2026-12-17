import { Matrix4, Quaternion, Vector3 } from "../../three/three.module.js";
import DisplaysModule from "../../SyncModules/objects/DisplaysModule.js";
import OCameraModule from "../../SyncModules/objects/OCameraModule.js";

const rootUUID = "00000000-0000-0000-0000-000000000000";

/**
 * Display client side: waits for the DisplaysModule with the given id, declares an OCameraModule,
 * attaches it at the camera index and drives a three.js camera with the matrices it receives.
 *
 * The matrices are in the DisplaysModule space: the camera world matrix is the scene graph
 * transforms of the camera ancestors, times the inverse view matrix.
 */
export default class DisplayCameraController {
	#registry;
	#displayId;
	#index;
	#camera;

	#displays;
	#cameraModule;
	#unsubscribes = [ ];

	/**
	 * @param {import( "../../SyncModules/Core/ModulesRegistry.js" ).default} registry
	 * @param {string} displayId - DisplaysModule id, from the URL
	 * @param {number} index - camera number, geometry index in the DisplaysModule
	 * @param {import( "../../three/three.module.js" ).PerspectiveCamera} camera - driven camera
	 */
	constructor ( registry, displayId, index, camera ) {
		this.#registry = registry;
		this.#displayId = `${ displayId }`;
		this.#index = index;
		this.#camera = camera;

		this.#unsubscribes.push( registry.setOnChange( registry.commands.addModule,
			( { type, UUID } ) => {
				if ( type == DisplaysModule.type ) {
					this.#watch( registry.getModule( UUID ) );
				}
			}
		) );

		for ( const module of registry.modules.values( ) ) {
			if ( module.type == DisplaysModule.type ) {
				this.#watch( module );
			}
		}
	}

	/** @returns {OCameraModule|undefined} declared camera, once the display is found */
	get cameraModule ( ) {
		return this.#cameraModule;
	}

	/** Stops listening, the camera module is kept. */
	dispose ( ) {
		this.#unsubscribes.forEach( unsubscribe => unsubscribe( ) );
		this.#unsubscribes.length = 0;
	}

	/**
	 * Attaches now if the id matches, or when it is set ( ADD_MODULE comes before the state ).
	 * @param {DisplaysModule} [displays]
	 */
	#watch ( displays ) {
		if ( displays === undefined || this.#displays !== undefined ) {
			return;
		}

		if ( displays.id == this.#displayId ) {
			this.#attach( displays );
			return;
		}

		const unsubscribe = displays.setOnChange( displays.commands.setId, ( { id } ) => {
			if ( id == this.#displayId && this.#displays === undefined ) {
				unsubscribe( );
				this.#attach( displays );
			}
		} );
		this.#unsubscribes.push( unsubscribe );
	}

	/** @param {DisplaysModule} displays */
	#attach ( displays ) {
		this.#displays = displays;

		this.#cameraModule = this.#registry.addModule( OCameraModule.type, undefined, true,
			`${ this.#displayId } camera ${ this.#index }` );
		const { near, far } = this.#camera;
		this.#cameraModule.updateCamera( { near, far }, true );

		this.#unsubscribes.push( this.#cameraModule.setOnChange( this.#cameraModule.commands.updateMatrix,
			( ) => this.#apply( )
		) );
		this.#unsubscribes.push( displays.setOnChange( displays.commands.updateTransform,
			( ) => this.#apply( )
		) );

		displays.attachCamera( this.#index, this.#cameraModule.UUID, true );
	}

	/** Writes the module matrices to the three.js camera. */
	#apply ( ) {
		const { view, projection } = this.#cameraModule.matrices;
		if ( view === undefined || projection === undefined ) {
			return;
		}

		const camera = this.#camera;
		camera.matrixAutoUpdate = false;

		camera.matrixWorld
			.copy( DisplayCameraController.#parentWorld( this.#cameraModule ) )
			.multiply( new Matrix4( ).fromArray( view ).invert( ) );
		camera.matrixWorldInverse.copy( camera.matrixWorld ).invert( );
		camera.matrix.copy( camera.matrixWorld );
		camera.matrix.decompose( camera.position, camera.quaternion, camera.scale );

		camera.projectionMatrix.fromArray( projection );
		camera.projectionMatrixInverse.copy( camera.projectionMatrix ).invert( );
	}

	/**
	 * @param {import( "../../SyncModules/objects/ObjectModule.js" ).default} module
	 * @returns {Matrix4} world matrix of the module parent, from the module transforms
	 */
	static #parentWorld ( module ) {
		const world = new Matrix4( );
		const registry = module.registry;
		const visited = new Set( );
		let UUID = module.parent;
		while ( UUID != rootUUID && UUID !== undefined && !visited.has( UUID ) ) {
			visited.add( UUID );
			const parent = registry?.getModule( UUID );
			if ( parent?.transform === undefined ) {
				break;
			}

			const { translation, rotation, scale } = parent.transform;
			const local = new Matrix4( ).compose(
				new Vector3( ).fromArray( translation ),
				new Quaternion( ).fromArray( rotation ),
				new Vector3( ).fromArray( scale )
			);
			world.premultiply( local );
			UUID = parent.parent;
		}
		return world;
	}
}
