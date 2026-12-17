import NoteModule from "../SyncModules/values/NoteModule.js";
import ObjectView from "./ObjectView.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "../three/three.module.js";

/// canvas pixels
const FONT = "64px sans-serif";
const LINE_HEIGHT = 80;
const PADDING = 40;
const MAX_LINE_WIDTH = 1200; /// longer lines are wrapped
const MAX_CANVAS_HEIGHT = 4096; /// longer notes are drawn at a lower resolution

const PIXEL_SIZE = 0.1 / LINE_HEIGHT; /// scene units, a line is 0.1 high

const TEXT_COLOR = "#202020";
const BACKGROUND_COLOR = "#fff3b0";

/**
 * Text on a quad centered on the module position, facing +Z and readable from both sides. The quad
 * fits the text: line breaks are kept and long lines wrapped. An empty note is a blank square.
 */
export default class NoteView extends ObjectView {
	static type = NoteModule.type;

	#quadMesh = new Mesh(
		new PlaneGeometry( 1, 1 ),
		new MeshBasicMaterial( { map: null } ),
	);

	/**
	 * @param {NoteModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		/// same quad turned around: a double sided material would mirror the text
		const backMesh = new Mesh( this.#quadMesh.geometry, this.#quadMesh.material );
		backMesh.rotation.y = Math.PI;
		this.#quadMesh.add( backMesh );
		this.add( this.#quadMesh );

		this.#updateText( module.text );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.updateText,
			( { text } ) => this.#updateText( text )
		);
	}

	/**
	 * Draws the text in a new texture ( the size of a texture cannot change ).
	 * @param {string} text
	 */
	#updateText ( text ) {
		const canvas = document.createElement( "canvas" );
		const context = canvas.getContext( "2d" );

		context.font = FONT;
		const lines = NoteView.#wrapText( context, text );
		const textWidth = Math.max( LINE_HEIGHT, ...lines.map( line => context.measureText( line ).width ) );
		const width = Math.ceil( textWidth ) + 2 * PADDING;
		const height = lines.length * LINE_HEIGHT + 2 * PADDING;

		/// resizing the canvas resets its context
		const resolution = Math.min( 1, MAX_CANVAS_HEIGHT / height );
		canvas.width = Math.max( 1, Math.round( width * resolution ) );
		canvas.height = Math.round( height * resolution );
		context.scale( canvas.width / width, canvas.height / height );

		context.fillStyle = BACKGROUND_COLOR;
		context.fillRect( 0, 0, width, height );

		context.font = FONT;
		context.textBaseline = "middle";
		context.fillStyle = TEXT_COLOR;
		lines.forEach( ( line, i ) => context.fillText( line, PADDING, PADDING + ( i + 0.5 ) * LINE_HEIGHT ) );

		const texture = new CanvasTexture( canvas );
		texture.colorSpace = SRGBColorSpace;

		const material = this.#quadMesh.material;
		material.map?.dispose( );
		material.map = texture;
		material.needsUpdate = true;

		this.#quadMesh.scale.set( width * PIXEL_SIZE, height * PIXEL_SIZE, 1 );
	}

	/**
	 * Splits the text at its line breaks, then at spaces ( or inside words longer than a line ).
	 * @param {CanvasRenderingContext2D} context - with the font set
	 * @param {string} text
	 * @returns {string[]} lines, at least one
	 */
	static #wrapText ( context, text ) {
		const fits = ( line ) => context.measureText( line ).width <= MAX_LINE_WIDTH;
		const lines = [ ];

		for ( const paragraph of text.split( /\r?\n/ ) ) {
			let line = "";
			/// words with the spaces before them
			for ( const word of paragraph.match( /\s*\S+|\s+$/g ) ?? [ ] ) {
				if ( fits( line + word ) ) {
					line += word;
					continue;
				}

				if ( line != "" ) {
					lines.push( line );
				}

				line = "";
				for ( const character of word.trimStart( ) ) {
					if ( !fits( line + character ) ) {
						lines.push( line );
						line = "";
					}
					line += character;
				}
			}
			lines.push( line );
		}

		return lines;
	}

	delete ( ) {
		super.delete( );

		ViewCore.dispose( this.#quadMesh );
	}
}

ViewTypes.register( NoteView );
