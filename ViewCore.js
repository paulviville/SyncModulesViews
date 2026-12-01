import { Object3D } from '../three/three.module.js';
import ModuleCore from '../SyncModules/Core/ModuleCore.js';
import ViewTypes from './ViewTypes.js';

/**
 * Base class of the three.js views: an Object3D showing one module.
 *
 * Subclasses:
 * - set `static type` to the type of the module they show,
 * - listen to the module changes in setCallbacks with this.listen, calling super.setCallbacks( ),
 * - apply the current module state in the constructor ( existing modules, late joiners ),
 * - extend delete to dispose their three.js resources, calling super.delete( ),
 * - call ViewTypes.register( Class ) after the class and add the file to index.js.
 */
export default class ViewCore extends Object3D {
	static type = ModuleCore.type;

	/// shows debug helpers ( axes, grid ), read when a view is created
	static debug = true;

	#module;
	#registry;
	#unsubscribes = [ ];

	/**
	 * @param {ModuleCore} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry] - views registry holding the view
	 */
	constructor ( module, registry ) {
		super( );

		this.#module = module;
		this.#registry = registry;

		this.setCallbacks( );
	}

	/** @returns {ModuleCore} */
	get module ( ) {
		return this.#module;
	}

	/** @param {import( "./ViewsRegistry.js" ).default} registry */
	setRegistry ( registry ) {
		this.#registry = registry;
	}

	/** @returns {import( "./ViewsRegistry.js" ).default|undefined} */
	get _registry ( ) {
		return this.#registry;
	}

	/**
	 * Listens to a module change until the view is deleted.
	 * @param {string} change - module commands value
	 * @param {import( "../SyncModules/Core/ModuleCore.js" ).ChangeCallback} callback
	 */
	listen ( change, callback ) {
		this.#unsubscribes.push( this.#module.setOnChange( change, callback ) );
	}

	/// overload in children, calling super.setCallbacks( )
	setCallbacks ( ) {
		return;
	}

	/**
	 * Stops listening to the module. Extend in children to dispose resources, calling super.delete( ).
	 */
	delete ( ) {
		this.#unsubscribes.forEach( unsubscribe => unsubscribe( ) );
		this.#unsubscribes.length = 0;
	}

	/**
	 * Disposes the geometries, materials and textures of an object and its descendants.
	 * @param {Object3D} object
	 */
	static dispose ( object ) {
		object?.traverse( child => {
			child.geometry?.dispose( );
			for ( const material of [ child.material ].flat( ) ) {
				material?.map?.dispose( );
				material?.dispose( );
			}
		} );
	}
}

ViewTypes.register( ViewCore );
