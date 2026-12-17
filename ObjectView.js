import ObjectModule from "../SyncModules/objects/ObjectModule.js";
import TransformView from "./TransformView.js";
import ViewTypes from "./ViewTypes.js";

/**
 * Scene graph node: the views of the module children are placed under this view.
 * A child whose view does not exist yet is placed by ViewsRegistry when its view is created.
 */
export default class ObjectView extends TransformView {
	static type = ObjectModule.type;

	/**
	 * @param {ObjectModule} module
	 * @param {import( "./ViewsRegistry.js" ).default} [registry]
	 */
	constructor ( module, registry ) {
		super( module, registry );

		this.#addChildren( module.children );
	}

	setCallbacks ( ) {
		super.setCallbacks( );

		this.listen( this.module.commands.addChildren,
			( { children } ) => this.#addChildren( children )
		);

		this.listen( this.module.commands.removeChildren,
			( { children } ) => this.#removeChildren( children )
		);
	}

	/**
	 * Gives the children views back to the registry: the module releases its children after
	 * the view is deleted, when the view does not listen anymore.
	 */
	delete ( ) {
		this.#removeChildren( this.module.children );

		super.delete( );
	}

	/** @param {string[]} children - module UUIDs */
	#addChildren ( children ) {
		for ( const child of children ) {
			const view = this._registry?.getView( child );
			if ( view !== undefined ) {
				this.add( view );
			}
		}
	}

	/** @param {string[]} children - module UUIDs */
	#removeChildren ( children ) {
		for ( const child of children ) {
			const view = this._registry?.getView( child );
			if ( view?.parent === this ) {
				this._registry.add( view );
			}
		}
	}
}

ViewTypes.register( ObjectView );
