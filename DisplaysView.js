import DisplaysModule from "../SyncModules/objects/DisplaysModule.js";
import ObjectView from "./ObjectView.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import * as THREE from "../three/three.module.js";

/**
 * Display geometries as translucent quads, and the eye as a small sphere. The frustums are shown
 * by the views of the attached cameras ( children ).
 */
export default class DisplaysView extends ObjectView {
	static type = DisplaysModule.type;

	#displayGroup = new THREE.Group( );
	#eye = new THREE.Mesh(
		new THREE.SphereGeometry( 0.05, 12, 12 ),
		new THREE.MeshBasicMaterial( { color: 0xff8800 } )
	);

	/**
	 * @param {DisplaysModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.add( this.#displayGroup, this.#eye );

		this.#setGeometries( module.geometries );
		this.#setEye( module.eye );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setGeometries,
			( { geometries } ) => this.#setGeometries( geometries )
		);
		this.listen( this.module.commands.setEye,
			( { eye } ) => this.#setEye( eye )
		);
	}

	/** @param {import( "../SyncModules/objects/DisplaysModule.js" ).DisplayGeometry[]} geometries */
	#setGeometries ( geometries ) {
		this.#clearGeometries( );

		for ( const { corners } of geometries ) {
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
		}
	}

	/** @param {number[]} eye - vec3, module space */
	#setEye ( eye ) {
		this.#eye.position.fromArray( eye );
	}

	#clearGeometries ( ) {
		for ( const displayObject of [ ...this.#displayGroup.children ] ) {
			displayObject.removeFromParent( );
			ViewCore.dispose( displayObject );
		}
	}

	delete ( ) {
		super.delete( );

		this.#clearGeometries( );
		ViewCore.dispose( this.#eye );
	}
}

ViewTypes.register( DisplaysView );
