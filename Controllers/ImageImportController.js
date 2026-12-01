/**
 * Imports an image file chosen by the user into an ImageModule ( synced ).
 */
export default class ImageImportController {
	#module;

	#loader;
	#parser;
	#exporter;

	#scene;

	#file;
	#nodesMap;
	#sceneGraph;

	constructor ( ) {
	}

	setModule ( module ) {
		this.#module = module;
	}

	inputFile ( ) {
		const input = document.createElement("input");
		input.type = "file";
		input.accept = ".png,.jpg";

		input.onchange = ( ) => {
			const file = input.files[ 0 ];
			if ( file === undefined )
				return;
			this.#readFile( file );
		};
		input.click();
	}

	#readFile ( file ) {
		// this.#file = {
		// 	name: file.name,
		// 	type: file.type,
		// 	data: 'data:model/png;base64,',
		// }

		const reader = new FileReader( );
		reader.onload = ( ) => {
			const { result } = reader;
			// const fileBuffer = this.#getFileBuffer( result );
			this.#setModuleImage( result );
		};
		reader.readAsDataURL( file );
		// reader.readAsArrayBuffer( file );
	}



	#setModuleImage ( image ) {
		this.#module.setImage( image, true );
	}
}