import LineModule from "../SyncModules/legacy/LineModule.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import { Vector3, BufferGeometry, LineBasicMaterial, Line } from "../three/three.module.js";

/**
 * Segment from origin to end.
 */
export default class LineView extends ViewCore {
	static type = LineModule.type;

	#lineMesh;

	/**
	 * @param {LineModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		const lineGeometry = new BufferGeometry( ).setFromPoints( [
			new Vector3( ),	new Vector3( )
		] );

		const lineMaterial = new LineBasicMaterial( { color: 0xffffff } );

		this.#lineMesh = new Line( lineGeometry, lineMaterial );
		this.add( this.#lineMesh );

		this.#updateLine( module.line );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.updateLine,
			( { line } ) => this.#updateLine( line )
		);
	}

	/** @param {{ origin: number[], end: number[] }} line */
	#updateLine ( line ) {
		const position = this.#lineMesh.geometry.attributes.position;
		position.array.set( [ ...line.origin, ...line.end ] );
		position.needsUpdate = true;
		this.#lineMesh.geometry.computeBoundingSphere( );
	}

	delete ( ) {
		super.delete( );

		ViewCore.dispose( this.#lineMesh );
	}
}

ViewTypes.register( LineView );
