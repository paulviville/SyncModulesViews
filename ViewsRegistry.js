import ModulesRegistry from "../SyncModules/Core/ModulesRegistry.js";
import ViewCore from "./ViewCore.js";
import ViewTypes from "./ViewTypes.js";
import { PolarGridHelper } from '../three/three.module.js';

/**
 * Root of the views: one view per module of a ModulesRegistry, created and removed with the modules.
 * The view class comes from ViewTypes ( the module type or its closest parent type, ViewCore otherwise ):
 * import SyncModulesViews/index.js to register every view.
 * Views of ObjectModules are placed under the view of their parent.
 */
export default class ViewsRegistry extends ViewCore {
	static type = ModulesRegistry.type;

	#views = new Map( ); /// ModuleUUID -> ModuleView
	#grid;

	/**
	 * @param {ModulesRegistry} module
	 */
	constructor ( module ) {
		super( module );

		if ( ViewCore.debug ) {
			this.#grid = new PolarGridHelper( 1, 16, 8 );
			this.add( this.#grid );
		}

		for ( const UUID of module.modules.keys( ) ) {
			if ( UUID != module.UUID ) {
				this.#addModuleView( { UUID } );
			}
		}
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.addModule,
			( moduleData ) => this.#addModuleView( moduleData )
		);
		this.listen( this.module.commands.removeModule,
			( moduleData ) => this.#removeModuleView( moduleData )
		);
	}

	/**
	 * @param {string} moduleUUID
	 * @returns {ViewCore|undefined}
	 */
	getView ( moduleUUID ) {
		return this.#views.get( moduleUUID );
	}

	/**
	 * Removes every view and stops listening to the registry.
	 */
	delete ( ) {
		for ( const UUID of [ ...this.#views.keys( ) ] ) {
			this.#removeModuleView( { UUID } );
		}
		this.#grid?.dispose( );

		super.delete( );
	}

	/**
	 * @param {{ UUID: string }} moduleData
	 * @returns {ViewCore|undefined}
	 */
	#addModuleView ( moduleData ) {
		const { UUID } = moduleData;
		const module = this.module.getModule( UUID );
		if ( module === undefined || this.#views.has( UUID ) ) {
			return this.#views.get( UUID );
		}

		const View = ViewTypes.getForModule( module ) ?? ViewCore;
		const view = new View( module, this );
		this.#views.set( UUID, view );

		/// under its parent view if it already exists, ObjectView attaches it otherwise
		const parentView = this.#views.get( module.parent );
		( parentView ?? this ).add( view );

		return view;
	}

	/**
	 * @param {{ UUID: string }} moduleData
	 */
	#removeModuleView ( moduleData ) {
		const view = this.getView( moduleData.UUID );
		if ( view === undefined ) {
			return;
		}

		view.delete( );
		view.removeFromParent( );
		this.#views.delete( moduleData.UUID );
	}
}
