import uuid from "../../SyncModules/Core/uuid.js";

/// Largest audio file accepted, in bytes. The file travels in one payload, as a base64 data URL
/// ( 4 / 3 of the file size ), to every peer and in the server state: raise with care.
export const MAX_AUDIO_FILE_SIZE = 10 * 1024 * 1024;

/// file input filter
const ACCEPT = ".mp3,.ogg,.oga,.wav,.m4a,.aac,.flac,.webm,audio/*";

/// mime type by extension, when the browser gives none
const MIME_TYPES = {
	mp3: "audio/mpeg",
	ogg: "audio/ogg",
	oga: "audio/ogg",
	wav: "audio/wav",
	m4a: "audio/mp4",
	aac: "audio/aac",
	flac: "audio/flac",
	webm: "audio/webm",
};

/**
 * @typedef {Object} AudioImportFile
 * @property {string} name
 * @property {string} type - mime type, from the extension if unknown
 * @property {ArrayBuffer} buffer - file content
 */

/**
 * Imports audio files into AudioModules or PositionalAudioModules ( synced ): the whole file in
 * the module data ( `{ name, type, data: data URL, duration }` ). Files over MAX_AUDIO_FILE_SIZE
 * and files the browser cannot decode are refused.
 */
export default class AudioImportController {
	#registry;

	/**
	 * @param {import( "../../SyncModules/Core/ModulesRegistry.js" ).default} registry
	 */
	constructor ( registry ) {
		this.#registry = registry;
	}

	/**
	 * Opens a file input.
	 * @returns {Promise<AudioImportFile|undefined>} undefined if cancelled
	 */
	pickFile ( ) {
		return new Promise( ( resolve ) => {
			const input = document.createElement( "input" );
			input.type = "file";
			input.accept = ACCEPT;

			input.onchange = async ( ) => {
				const file = input.files[ 0 ];
				resolve( file && {
					name: file.name,
					type: AudioImportController.#mimeType( file.name, file.type ),
					buffer: await file.arrayBuffer( ),
				} );
			};
			input.oncancel = ( ) => resolve( undefined );
			input.click( );
		} );
	}

	/**
	 * @param {string} url
	 * @param {string} [name] - last part of the url if omitted
	 * @returns {Promise<AudioImportFile>}
	 */
	async fetchFile ( url, name ) {
		const response = await fetch( url );
		if ( !response.ok ) {
			throw new Error( `AudioImportController - ${ url }: ${ response.status }` );
		}

		name ??= decodeURIComponent( new URL( url, location.href ).pathname.split( "/" ).pop( ) );
		return {
			name,
			type: AudioImportController.#mimeType( name, response.headers.get( "content-type" ) ),
			buffer: await response.arrayBuffer( ),
		};
	}

	/**
	 * File in an AudioModule ( synced ).
	 * @param {AudioImportFile} file
	 * @param {Object} [options]
	 * @param {import( "../../SyncModules/audio/AudioModule.js" ).default} [options.module] - any audio module, created if omitted
	 * @param {import( "../../SyncModules/objects/ObjectModule.js" ).default} [options.parent] - for a created module
	 * @param {string} [options.label] - for a created module, file name if omitted
	 * @returns {Promise<import( "../../SyncModules/audio/AudioModule.js" ).default>}
	 */
	importAsAudio ( file, options = { } ) {
		return this.#import( "AudioModule", file, options );
	}

	/**
	 * File in a PositionalAudioModule ( synced ).
	 * @param {AudioImportFile} file
	 * @param {Object} [options] - see importAsAudio
	 * @returns {Promise<import( "../../SyncModules/audio/PositionalAudioModule.js" ).default>}
	 */
	importAsPositionalAudio ( file, options = { } ) {
		return this.#import( "PositionalAudioModule", file, options );
	}

	/**
	 * Checks and decodes the file before creating anything.
	 * @param {string} type - module type, for a created module
	 * @param {AudioImportFile} file
	 * @param {Object} options - see importAsAudio
	 * @returns {Promise<import( "../../SyncModules/audio/AudioModule.js" ).default>}
	 */
	async #import ( type, file, { module, parent, label } = { } ) {
		if ( file.buffer.byteLength > MAX_AUDIO_FILE_SIZE ) {
			const size = ( bytes ) => `${ ( bytes / 1024 / 1024 ).toFixed( 1 ) } MB`;
			throw new Error( `AudioImportController - ${ file.name }: ${ size( file.buffer.byteLength ) }, more than ${ size( MAX_AUDIO_FILE_SIZE ) }` );
		}

		const duration = await AudioImportController.#duration( file );
		const data = await AudioImportController.#toDataURL( file.buffer, file.type );

		if ( module === undefined ) {
			module = this.#registry.addModule( type, uuid( ), true, label ?? file.name );
			parent?.addChildren( [ module.UUID ], true );
		}

		module.setData( { name: file.name, type: file.type, data, duration }, true );
		return module;
	}

	/**
	 * Decodes the file offline ( no audio output, no user gesture needed ).
	 * @param {AudioImportFile} file
	 * @returns {Promise<number>} seconds
	 */
	static async #duration ( file ) {
		const context = new OfflineAudioContext( 1, 1, 44100 );
		try {
			/// decodeAudioData detaches its buffer: decode a copy
			const audioBuffer = await context.decodeAudioData( file.buffer.slice( 0 ) );
			return audioBuffer.duration;
		} catch ( error ) {
			throw new Error( `AudioImportController - ${ file.name }: cannot decode the audio ( ${ error.message } )` );
		}
	}

	/**
	 * @param {string} name
	 * @param {string|null} [type] - given mime type
	 * @returns {string} given audio mime type, or from the extension
	 */
	static #mimeType ( name, type ) {
		if ( type?.startsWith( "audio/" ) ) {
			return type.split( ";" )[ 0 ];
		}

		const extension = name.split( "." ).pop( ).toLowerCase( );
		return MIME_TYPES[ extension ] ?? "application/octet-stream";
	}

	/**
	 * @param {ArrayBuffer} buffer
	 * @param {string} type - mime type
	 * @returns {Promise<string>} data URL
	 */
	static #toDataURL ( buffer, type ) {
		return new Promise( ( resolve, reject ) => {
			const reader = new FileReader( );
			reader.onload = ( ) => resolve( reader.result );
			reader.onerror = ( ) => reject( reader.error );
			reader.readAsDataURL( new Blob( [ buffer ], { type } ) );
		} );
	}
}
