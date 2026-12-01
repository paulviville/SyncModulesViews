import CameraModule from "../SyncModules/CameraModule.js";
import TransformView from "./TransformView.js";
import { CameraHelper, PerspectiveCamera } from "../three/three.module.js";

export default class CameraView extends TransformView {
	static type = CameraModule.type;

	#cameraHelper = new CameraHelper( new PerspectiveCamera( 50, 4 / 3, 0.01, 1 ) );


	constructor ( module ) {
		super( module );

		this.#updateCamera( module.camera );
		this.add( this.#cameraHelper );
	}

	setCallbacks ( ) {
		super.setCallbacks( );
		this.module.setOnChange( this.module.commands.updateCamera, 
			( camera ) => this.#updateCamera( camera ) 
		);
	}

	#updateCamera ( camera ) {
		const { fov, aspect, near, far } = camera;
		this.#cameraHelper.camera.fov = fov;
		this.#cameraHelper.camera.aspect = aspect;
		this.#cameraHelper.camera.near = near;
		this.#cameraHelper.camera.far = far;
		this.#cameraHelper.camera.updateProjectionMatrix( );
		this.#cameraHelper.update()
	}
}