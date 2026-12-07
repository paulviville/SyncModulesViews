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

## Notes
`NoteView` draws the text of a `NoteModule` on a quad facing +Z, readable from both sides and sized to the text ( a line is 0.1 high, before the module scale ). Line breaks are kept and long lines wrapped.

## Controllers
`Controllers/` holds tools that edit modules from the scene ( transform gizmo, camera orbit, glb and image import ). They are not views and are imported directly.

### GLB import
`Controllers/GLBImportController.js` imports `.glb` files into modules ( synced ), with `libs/gltf-transform.js` ( gltf-transform 4.5.1 bundle, rebuild steps in its header ):

```js
const controller = new GLBImportController( modulesRegistry );
const file = await controller.pickFile( );                        /// file input, or await controller.fetchFile( url )
await controller.importAsMesh( file, { parent, label } );          /// whole file in one MeshModule ( or { module } to fill an existing one )
const root = await controller.importSplit( file, { parent } );     /// one module per visible node, under a root ObjectModule
controller.removeTree( root.UUID );                               /// removes a module and all its descendants
```

Split import:
- empty / group nodes -> `ObjectModule`, meshes -> `MeshModule`, `KHR_lights_punctual` -> point / spot / directional light modules ( a light on a node with a mesh or children becomes its child );
- each `MeshModule` holds its own glb with only its node's mesh, materials and textures: data shared by several meshes is repeated ( `bath_day.glb`, 792 KB, becomes about 10 MB of messages );
- Draco geometry is decoded ( three.js decoder from `three/loaders/DracoUtils` ) and written uncompressed;
- skinned meshes become static meshes in bind pose; bones, animations, cameras and nodes with nothing visible below them are left out.

### Audio
`AudioView` ( three.js `Audio` ) and `PositionalAudioView` ( `PositionalAudio`, cone helper from `libs/PositionalAudioHelper.js`, copied from three.js ) share `AudioView.listener`: the client adds it to its camera. Nothing resumes the audio context, which browsers keep suspended until a user gesture: the client calls `AudioView.listener.context.resume( )`.

`Controllers/AudioImportController.js` imports audio files ( mp3, ogg, wav, m4a, aac, flac, webm ) into modules ( synced ), as a data URL with the decoded duration. Files over `MAX_AUDIO_FILE_SIZE` ( 10 MB ) or that cannot be decoded are refused:

```js
const controller = new AudioImportController( modulesRegistry );
const file = await controller.pickFile( );                          /// file input, or await controller.fetchFile( url )
await controller.importAsAudio( file, { parent, label } );           /// new AudioModule ( or { module } to fill an existing one )
await controller.importAsPositionalAudio( file, { parent, label } ); /// new PositionalAudioModule
```

`GLTFImportController.js` is deprecated: it targets the legacy `GLTFModule` ( GLTFGUI, deployed XR client ).
