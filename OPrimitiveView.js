import OPrimitiveModule from "../SyncModules/objects/OPrimitiveModule.js";
import { ConeGeometry, BoxGeometry, Mesh, MeshPhongMaterial, CapsuleGeometry, PlaneGeometry, SphereGeometry, CylinderGeometry } from "../three/three.module.js";
import ObjectView from "./ObjectView.js";
import ViewTypes from "./ViewTypes.js";

/**
 * Colored primitive shape placed in the scene graph.
 */
export default class OPrimitiveView extends ObjectView {
	static type = OPrimitiveModule.type;

	#geometry = new BoxGeometry( 1, 1, 1 );
	#material = new MeshPhongMaterial( { color: 0xffffff } );
	#mesh = new Mesh( this.#geometry, this.#material );

	/**
	 * @param {OPrimitiveModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.#setPrimitive( module.primitive );
		this.#setColor( module.color );
		this.add( this.#mesh );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setPrimitive,
			( { primitive } ) => this.#setPrimitive( primitive )
		);
		this.listen( this.module.commands.setColor,
			( { color } ) => this.#setColor( color )
		);
	}

	/** @param {string} primitive - one of OPrimitiveModule.primitiveTypes */
	#setPrimitive ( primitive ) {
		const primitiveTypes = OPrimitiveModule.primitiveTypes;

		switch ( primitive ) {
			case primitiveTypes.Sphere:
				this.#geometry = new SphereGeometry( 0.5, 16, 16 );
				break;
			case primitiveTypes.Cylinder:
				this.#geometry = new CylinderGeometry( 0.5, 0.5, 1.0, 16, 1 );
				break;
			case primitiveTypes.Cone:
				this.#geometry = new ConeGeometry( 0.5, 1.0, 16 );
				break;
			case primitiveTypes.Quad:
				this.#geometry = new PlaneGeometry( 1.0, 1.0, 1, 1 );
				break;
			case primitiveTypes.Capsule:
				this.#geometry = new CapsuleGeometry( 0.5, 0.5, 8, 16 );
				break;
			case primitiveTypes.Cube:
			default:
				this.#geometry = new BoxGeometry( 1, 1, 1 );
				break;
		}

		this.#mesh.geometry.dispose( );
		this.#mesh.geometry = this.#geometry;
	}

	/** @param {number[]} color - rgba, 0 to 1 */
	#setColor ( color ) {
		this.#material.color.fromArray( color );
		this.#material.transparent = color[ 3 ] != 1;
		this.#material.opacity = color[ 3 ];
		this.#material.needsUpdate = true;
	}

	delete ( ) {
		super.delete( );

		this.#mesh.geometry.dispose( );
		this.#mesh.material.dispose( );
	}
}

ViewTypes.register( OPrimitiveView );
