# SyncModulesViews

three.js views of SyncModules: one `Object3D` per module, updated when the module changes.

## Usage
Add this repository as a submodule named `SyncModulesViews` at the root of a client, next to:
- `SyncModules` ( modules ),
- `three` ( `three/three.module.js`, `three/loaders/`, `three/controls/`, `three/loaders/DracoUtils/` ).

```js
import ViewsRegistry from "./SyncModulesViews/index.js";

const viewsRegistry = new ViewsRegistry( modulesRegistry );
scene.add( viewsRegistry );
viewsRegistry.getView( moduleUUID ); /// view of a module
```

Import `index.js`: it registers every view in `ViewTypes`. A module type without a view of its own uses the view of its closest parent type ( `ViewCore`, an empty `Object3D`, at least ). Views of `ObjectModule`s are placed under the view of their parent module.

`ViewCore.debug` ( true by default ) adds helpers: a grid on the registry and axes on every transform. Set it before creating the registry.

## Writing a view
1. extend `ViewCore` or a child, set `static type` to the module type;
2. in `setCallbacks`, call `super.setCallbacks( )` and listen with `this.listen( change, callback )`: the callback gets the same data as the command ( `{ transform }`, `{ color }`, ... ), and `delete( )` unsubscribes;
3. in the constructor `( module, registry )`, apply the current module state ( existing modules and late joiners );
4. extend `delete( )` to dispose geometries, materials and textures ( `ViewCore.dispose( object )` ), calling `super.delete( )`;
5. call `ViewTypes.register( Class )` and add the file to `index.js`.

## Controllers
`Controllers/` holds tools that edit modules from the scene ( transform gizmo, camera orbit, glTF and image import ). They are not views and are imported directly.
