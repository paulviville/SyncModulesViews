import AudioModule from "../SyncModules/audio/AudioModule.js";
import ObjectView from "./ObjectView.js";
import ViewTypes from "./ViewTypes.js";
import { Audio, AudioListener } from "../three/three.module.js";

/**
 * three.js Audio playing the module file ( `{ name, type, data: data URL }` ), placed in the scene graph.
 *
 * Every audio view uses the shared AudioView.listener: the client adds it to its camera ( or to the
 * object that hears ). Nothing resumes the audio context: browsers keep it suspended until a user
 * gesture, the client resumes it ( `AudioView.listener.context.resume( )` ).
 */
export default class AudioView extends ObjectView {
	static type = AudioModule.type;

	static #listener;

	#audio;
	#dataRequest = 0; /// latest decoding, older results are dropped

	/**
	 * @param {AudioModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.#audio = this._createAudio( AudioView.listener );
		this.add( this.#audio );

		this.#setVolume( module.volume );
		this.#setLoop( module.loop );
		this.#setData( module.data );
	}

	/**
	 * Listener of every audio view, created on first use.
	 * @returns {AudioListener}
	 */
	static get listener ( ) {
		AudioView.#listener ??= new AudioListener( );
		return AudioView.#listener;
	}

	/** @returns {Audio} */
	get audio ( ) {
		return this.#audio;
	}

	/**
	 * Overload in children for another kind of audio. Called by the constructor, before the
	 * children fields are initialized.
	 * @param {AudioListener} listener
	 * @returns {Audio}
	 */
	_createAudio ( listener ) {
		return new Audio( listener );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.setData,
			( { data } ) => this.#setData( data )
		);

		this.listen( this.module.commands.setLoop,
			( { loop } ) => this.#setLoop( loop )
		);

		this.listen( this.module.commands.setVolume,
			( { volume } ) => this.#setVolume( volume )
		);

		this.listen( this.module.commands.play,
			( ) => this.#applyPlayback( )
		);
	}

	/** @param {import( "../SyncModules/audio/AudioModule.js" ).AudioData} [file] */
	async #setData ( file ) {
		const request = ++this.#dataRequest;
		this.#stop( );
		this.#audio.buffer = null;

		if ( file?.data === undefined ) {
			return;
		}

		try {
			const buffer = await ( await fetch( file.data ) ).arrayBuffer( );
			const audioBuffer = await this.#audio.context.decodeAudioData( buffer );
			if ( request != this.#dataRequest ) {
				return;
			}

			this.#audio.setBuffer( audioBuffer );
			this.#applyPlayback( );
		} catch ( error ) {
			console.error( `AudioView - ${ this.module.UUID } - audio decoding failed`, error );
		}
	}

	/** @param {boolean} loop */
	#setLoop ( loop ) {
		this.#audio.setLoop( loop );

		/// a non looping track that ended can play again
		if ( !this.#audio.isPlaying ) {
			this.#applyPlayback( );
		}
	}

	/** @param {number} volume */
	#setVolume ( volume ) {
		this.#audio.setVolume( volume );
	}

	/**
	 * Restarts the audio at the module position, by this peer clock, or stops it.
	 */
	#applyPlayback ( ) {
		this.#stop( );

		const audio = this.#audio;
		if ( audio.buffer === null || !this.module.playing ) {
			return;
		}

		/// decoded duration: the file duration in the module data may be missing
		const duration = audio.buffer.duration;
		let time = this.module.currentTime;
		if ( audio.getLoop( ) ) {
			time %= duration;
		}
		else if ( time >= duration ) {
			return;
		}

		audio.offset = time;
		audio.play( );
	}

	#stop ( ) {
		if ( this.#audio?.isPlaying ) {
			this.#audio.stop( );
		}
	}

	delete ( ) {
		super.delete( );

		this.#dataRequest++;
		this.#stop( );
		this.#audio.disconnect( );
		this.#audio.gain.disconnect( );
		this.remove( this.#audio );
	}
}

ViewTypes.register( AudioView );
