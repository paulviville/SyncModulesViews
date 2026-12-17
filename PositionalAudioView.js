import PositionalAudioModule from "../SyncModules/audio/PositionalAudioModule.js";
import AudioView from "./AudioView.js";
import ViewTypes from "./ViewTypes.js";
import { PositionalAudio } from "../three/three.module.js";
import { PositionalAudioHelper } from "./libs/PositionalAudioHelper.js";

/**
 * three.js PositionalAudio at the module position, with its directional cone helper ( shown in the
 * module +Z direction, hidden with the module local showHelper change ).
 */
export default class PositionalAudioView extends AudioView {
	static type = PositionalAudioModule.type;

	#helper;

	/**
	 * @param {PositionalAudioModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.#helper = new PositionalAudioHelper( this.audio );
		this.audio.add( this.#helper );

		this.#setRefDistance( module.refDistance );
		this.#setMaxDistance( module.maxDistance );
		this.#setRolloffFactor( module.rolloffFactor );
		this.#setDistanceModel( module.distanceModel );
		this.#setDirectionalCone( module.cone );
		this.#showHelper( module.helperVisible );
	}

	/**
	 * @param {import( "../three/three.module.js" ).AudioListener} listener
	 * @returns {PositionalAudio}
	 */
	_createAudio ( listener ) {
		return new PositionalAudio( listener );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setRefDistance,
			( { refDistance } ) => this.#setRefDistance( refDistance )
		);

		this.listen( this.module.commands.setMaxDistance,
			( { maxDistance } ) => this.#setMaxDistance( maxDistance )
		);

		this.listen( this.module.commands.setRolloffFactor,
			( { rolloffFactor } ) => this.#setRolloffFactor( rolloffFactor )
		);

		this.listen( this.module.commands.setDistanceModel,
			( { distanceModel } ) => this.#setDistanceModel( distanceModel )
		);

		this.listen( this.module.commands.setDirectionalCone,
			( { cone } ) => this.#setDirectionalCone( cone )
		);

		this.listen( PositionalAudioModule.changes.showHelper,
			( { visible } ) => this.#showHelper( visible )
		);
	}

	/** @param {number} refDistance */
	#setRefDistance ( refDistance ) {
		this.audio.setRefDistance( refDistance );
	}

	/** @param {number} maxDistance */
	#setMaxDistance ( maxDistance ) {
		this.audio.setMaxDistance( maxDistance );
	}

	/** @param {number} rolloffFactor */
	#setRolloffFactor ( rolloffFactor ) {
		this.audio.setRolloffFactor( rolloffFactor );
	}

	/** @param {"linear"|"inverse"|"exponential"} distanceModel */
	#setDistanceModel ( distanceModel ) {
		this.audio.setDistanceModel( distanceModel );
	}

	/** @param {import( "../SyncModules/audio/PositionalAudioModule.js" ).DirectionalCone} cone */
	#setDirectionalCone ( { innerAngle, outerAngle, outerGain } ) {
		this.audio.setDirectionalCone( innerAngle, outerAngle, outerGain );

		/// the helper hides the outer part when both angles are equal, and never shows it again
		this.#helper.material[ 0 ].visible = true;
		this.#helper.update( );
	}

	/** @param {boolean} visible */
	#showHelper ( visible ) {
		this.#helper.visible = visible;
	}

	delete ( ) {
		super.delete( );

		this.audio.remove( this.#helper );
		this.#helper.dispose( );
	}
}

ViewTypes.register( PositionalAudioView );
