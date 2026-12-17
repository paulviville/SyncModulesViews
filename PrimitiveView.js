import PrimitiveModule from "../SyncModules/objects/PrimitiveModule.js";
import TransformView from "./TransformView.js";
import { ConeGeometry, BoxGeometry, Mesh, MeshPhongMaterial, CapsuleGeometry, PlaneGeometry, SphereGeometry, CylinderGeometry } from "../three/three.module.js";
import ViewTypes from "./ViewTypes.js";

/**
 * Colored primitive shape with a transform. OPrimitiveView is the scene graph version.
 * Legacy, kept for compatibility.
 */
export default class PrimitiveView extends TransformView {
	static type = PrimitiveModule.type;

	#geometry = new BoxGeometry( 1, 1, 1 );
	#material = new MeshPhongMaterial( { color: 0xffffff } );
	#mesh = new Mesh( this.#geometry, this.#material );

	constructor ( module ) {
		super( module );

		this.#updatePrimitive( module.primitive );
		this.#updateColor( module.color );
		this.add( this.#mesh );
	}

	setCallbacks ( ) {
		super.setCallbacks( );
		this.listen( this.module.commands.updatePrimitive, 
			( { primitive } ) => this.#updatePrimitive( primitive ) 
		);

		this.listen( this.module.commands.updateColor, 
			( { color } ) => this.#updateColor( color ) 
		);
	}

	#updatePrimitive ( primitive ) {
		const primitiveTypes = this.module.primitiveTypes;
		
		switch ( primitive ) {
			case primitiveTypes.Sphere:
				this.#geometry = new SphereGeometry( 0.5, 16, 16 );
				break;
			case primitiveTypes.Cylinder:
				this.#geometry = new CylinderGeometry(0.5, 0.5, 1.0, 16, 1);
				break;
			case primitiveTypes.Cone:
				this.#geometry = new ConeGeometry(0.5, 1.0, 16);
				break;
			case primitiveTypes.Quad:
				this.#geometry = new PlaneGeometry(1.0, 1.0, 1, 1);
				break;
			case primitiveTypes.Capsule:
				this.#geometry = new CapsuleGeometry(0.5, 0.5, 8, 16);
				break;
			case primitiveTypes.Cube:
			default:
				this.#geometry = new BoxGeometry( 1, 1, 1 );
				break;
		}

		this.#mesh.geometry.dispose( );
		this.#mesh.geometry = this.#geometry;
	}
	
	#updateColor ( color ) {
		this.#material.color.fromArray( color );
		this.#material.transparent = color[ 3 ] == 1 ? false : true;
		this.#material.opacity = color[ 3 ];
		this.#material.needsUpdate = true;
	}

	delete ( ) {
		super.delete( );
		this.#mesh.geometry.dispose( );
		this.#mesh.material.dispose( );
	}
}

ViewTypes.register( PrimitiveView );
