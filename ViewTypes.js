const types = new Map( ); /// module type -> view class

/**
 * Registry of view classes by module type, used by ViewsRegistry to create views.
 * Each view file registers its class when imported: import SyncModulesViews/index.js to get all of them.
 */
const ViewTypes = {
	/**
	 * Registers a view class under its static type ( the type of the module it shows ).
	 * Registering the same class again is a no-op ( a file imported twice ).
	 * @param {typeof import( "./ViewCore.js" ).default} View
	 * @returns {typeof import( "./ViewCore.js" ).default} View
	 * @throws {Error} if another class already uses the type
	 */
	register ( View ) {
		const type = View.type;
		const registered = types.get( type );

		if ( registered === View ) {
			return View;
		}

		if ( registered !== undefined ) {
			throw new Error( `ViewTypes.register: ${ type } is already registered by another class` );
		}

		types.set( type, View );
		return View;
	},

	/**
	 * @param {string} type - module type
	 * @returns {typeof import( "./ViewCore.js" ).default|undefined}
	 */
	get ( type ) {
		return types.get( type );
	},

	/**
	 * @param {string} type - module type
	 * @returns {boolean}
	 */
	has ( type ) {
		return types.has( type );
	},

	/**
	 * View class of a module: the one of its type, or of its closest parent type with a view.
	 * @param {import( "../SyncModules/Core/ModuleCore.js" ).default} module
	 * @returns {typeof import( "./ViewCore.js" ).default|undefined}
	 */
	getForModule ( module ) {
		for ( let Module = module.constructor; Module?.type !== undefined; Module = Object.getPrototypeOf( Module ) ) {
			const View = types.get( Module.type );
			if ( View !== undefined ) {
				return View;
			}
		}
	},

	/** @returns {string[]} module types with a view */
	get list ( ) {
		return [ ...types.keys( ) ];
	}
}

export default ViewTypes;
