import CameraModule from "../SyncModules/legacy/CameraModule.js";
import TransformView from "./TransformView.js";
import ViewTypes from "./ViewTypes.js";
import { CameraHelper, PerspectiveCamera } from "../three/three.module.js";

/**
 * Camera frustum helper placed at the module transform.
 */
export default class CameraView extends TransformView {
	static type = CameraModule.type;

	#cameraHelper = new CameraHelper( new PerspectiveCamera( 50, 4 / 3, 0.01, 1 ) );

	/**
	 * @param {CameraModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.#updateCamera( module.camera );
		this.add( this.#cameraHelper );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.updateCamera,
			( { camera } ) => this.#updateCamera( camera )
		);
	}

	/** @param {import( "../SyncModules/legacy/CameraModule.js" ).Camera} camera */
	#updateCamera ( camera ) {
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

	delete ( ) {
		super.delete( );

		this.#cameraHelper.dispose( );
	}
}

ViewTypes.register( CameraView );
