import DisplaysModule from "../SyncModules/DisplaysModule.js";
import TransformView from "./TransformView.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import * as THREE from "../three/three.module.js";

/**
 * Displays as translucent quads, with the frustum of their view / projection matrices.
 * The frustums are kept in the room space: the module transform is undone for them.
 */
export default class DisplaysView extends TransformView {
	static type = DisplaysModule.type;

	#displayObjects = new Map( ); /// display UUID -> Group
	#cameraObjects = new Map( ); /// display UUID -> CameraHelper
	#displayGroup = new THREE.Group( );
	#cameraGroup = new THREE.Group( );

	/**
	 * @param {DisplaysModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#displayGroup );
		this.add( this.#cameraGroup );

		for ( const display of module.displays ) {
			this.#addDisplay( display );
			if ( display.matrices ) {
				this.#setMatrices( { UUID: display.UUID, ...display.matrices } );
			}
		}
		this.#updateTransform( module.transform );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.addDisplay,
			( { display } ) => this.#addDisplay( display )
		);
		this.listen( this.module.commands.setMatrices,
			( { matrices } ) => this.#setMatrices( matrices )
		);
		this.listen( this.module.commands.updateTransform,
			( { transform } ) => this.#updateTransform( transform )
		);
	}

	/**
	 * Adds a display, or replaces the one with the same UUID.
	 * @param {import( "../SyncModules/DisplaysModule.js" ).Display} display
	 */
	#addDisplay ( display ) {
		this.#removeDisplay( display.UUID );

		const { corners } = display;

		const indices = [ 0, 1, 2,	1, 3, 2 ];
		const vertices = new Float32Array( corners.flat( ) );

		const geometry = new THREE.BufferGeometry( );
		geometry.setAttribute( "position", new THREE.BufferAttribute( vertices, 3 ) );
		geometry.setIndex( indices );
		geometry.computeVertexNormals( );

		const material = new THREE.MeshBasicMaterial( { color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.2 } );
		const displayQuad = new THREE.Mesh( geometry, material );

		const edgeGeometry = new THREE.EdgesGeometry( geometry );
		const edgeMaterial = new THREE.LineBasicMaterial( { color: 0x000000 } );
		const displayEdges = new THREE.LineSegments( edgeGeometry, edgeMaterial );

		const displayObject = new THREE.Group( );
		displayObject.add( displayEdges, displayQuad );
		this.#displayGroup.add( displayObject );
		this.#displayObjects.set( display.UUID, displayObject );

		const camera = new THREE.PerspectiveCamera( );
		camera.matrixAutoUpdate = false;
		const cameraHelper = new THREE.CameraHelper( camera );
		this.#cameraObjects.set( display.UUID, cameraHelper );
		this.#cameraGroup.add( cameraHelper );
	}

	/** @param {string} UUID - display UUID */
	#removeDisplay ( UUID ) {
		const displayObject = this.#displayObjects.get( UUID );
		if ( displayObject !== undefined ) {
			displayObject.removeFromParent( );
			ViewCore.dispose( displayObject );
			this.#displayObjects.delete( UUID );
		}

		const cameraHelper = this.#cameraObjects.get( UUID );
		if ( cameraHelper !== undefined ) {
			cameraHelper.removeFromParent( );
			cameraHelper.dispose( );
			this.#cameraObjects.delete( UUID );
		}
	}

	/**
	 * Ignores unknown displays, applies only the matrices present.
	 * @param {{ UUID: string, view?: number[], projection?: number[] }} matrices
	 */
	#setMatrices ( matrices ) {
		const cameraHelper = this.#cameraObjects.get( matrices.UUID );
		if ( cameraHelper === undefined )
			return;

		if ( matrices.view )
			cameraHelper.camera.matrixWorld.fromArray( matrices.view ).invert( );
		if ( matrices.projection )
			cameraHelper.camera.projectionMatrixInverse.fromArray( matrices.projection ).invert( );
		cameraHelper.update( );
	}

	/** @param {import( "../SyncModules/TransformModule.js" ).Transform} transform */
	#updateTransform ( transform ) {
		if ( transform.translation ) {
			this.#cameraGroup.position.fromArray( transform.translation ).negate( );
		}
		if ( transform.scale ) {
			this.#cameraGroup.scale.set( 1 / transform.scale[ 0 ], 1 / transform.scale[ 1 ], 1 / transform.scale[ 2 ] );
		}
	}

	delete ( ) {
		super.delete( );

		for ( const UUID of [ ...this.#displayObjects.keys( ) ] ) {
			this.#removeDisplay( UUID );
		}
	}
}

ViewTypes.register( DisplaysView );
