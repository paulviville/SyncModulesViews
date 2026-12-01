import { Texture } from "../three/three.module.js";

/**
 * Decodes a data URL image ( `data:image/png;base64,...` , as sent by ImageModule ) to a texture.
 * @param {string} dataURL
 * @returns {Promise<{ texture: Texture, width: number, height: number }>}
 */
export default async function decodeImage ( dataURL ) {
	const [ header, base64 ] = dataURL.split( "," );
	const mime = header.match( /:(.*?);/ )[ 1 ];
	const binary = atob( base64 );
	const bytes = Uint8Array.from( binary, char => char.charCodeAt( 0 ) );

	const bitmap = await createImageBitmap( new Blob( [ bytes ], { type: mime } ), { imageOrientation: "flipY" } );

	const texture = new Texture( bitmap );
	texture.needsUpdate = true;

	return { texture, width: bitmap.width, height: bitmap.height };
}
