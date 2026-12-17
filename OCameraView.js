import OCameraModule from "../SyncModules/objects/OCameraModule.js";
import ObjectView from "./ObjectView.js";
import ViewTypes from "./ViewTypes.js";
import { CameraHelper, PerspectiveCamera } from "../three/three.module.js";

/**
 * Camera frustum helper placed in the scene graph. Uses the module matrices when set ( off
 * axis frustum, in the parent space ), the fov based projection at the transform otherwise.
 */
export default class OCameraView extends ObjectView {
	static type = OCameraModule.type;

	#cameraHelper = new CameraHelper( new PerspectiveCamera( 50, 4 / 3, 0.01, 1 ) );
	#hasMatrices = false;

	/**
	 * @param {OCameraModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.#updateCamera( module.camera );
		this.#updateMatrix( module.matrices );
		this.add( this.#cameraHelper );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.updateCamera,
			( { camera } ) => this.#updateCamera( camera )
		);

		this.listen( this.module.commands.updateMatrix,
			( { matrices } ) => this.#updateMatrix( matrices )
		);
	}

	/** @param {import( "../SyncModules/objects/OCameraModule.js" ).Camera} camera */
	#updateCamera ( camera ) {
		if ( this.#hasMatrices ) {
			return;
		}

		const { fov, aspect, near, far } = camera;
		const helperCamera = this.#cameraHelper.camera;
		if ( fov !== undefined )
			helperCamera.fov = fov;
		if ( aspect !== undefined )
			helperCamera.aspect = aspect;
		if ( near !== undefined )
			helperCamera.near = near;
		if ( far !== undefined )
			helperCamera.far = far;
		helperCamera.updateProjectionMatrix( );
		this.#cameraHelper.update( );
	}

	/**
	 * The helper is a child of this view: its matrix is the camera placement in the parent space.
	 * @param {import( "../SyncModules/objects/OCameraModule.js" ).CameraMatrices} matrices
	 */
	#updateMatrix ( matrices ) {
		const { view, projection } = matrices;
		if ( view === undefined && projection === undefined ) {
			return;
		}
		this.#hasMatrices = true;

		const helperCamera = this.#cameraHelper.camera;
		if ( view )
			helperCamera.matrixWorld.fromArray( view ).invert( );
		if ( projection ) {
			helperCamera.projectionMatrix.fromArray( projection );
			helperCamera.projectionMatrixInverse.copy( helperCamera.projectionMatrix ).invert( );
		}
		this.#cameraHelper.update( );
	}

	delete ( ) {
		super.delete( );

		this.#cameraHelper.dispose( );
	}
}

ViewTypes.register( OCameraView );
