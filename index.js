/// SyncModulesViews entry point: importing this file registers every view type in ViewTypes.
/// A module type without a view uses the view of its closest parent type ( ViewCore at least ).
///
/// import ViewsRegistry from "./SyncModulesViews/index.js";
/// const viewsRegistry = new ViewsRegistry( modulesRegistry ); scene.add( viewsRegistry );

export { default as ViewCore } from "./ViewCore.js";
export { default as ViewTypes } from "./ViewTypes.js";
export { default as ViewsRegistry, default } from "./ViewsRegistry.js";

export { default as AmbientLightView } from "./AmbientLightView.js";
export { default as AudioView } from "./AudioView.js";
export { default as AvatarView } from "./AvatarView.js";
export { default as CameraView } from "./CameraView.js";
export { default as DirectionalLightView } from "./DirectionalLightView.js";
export { default as DisplaysView } from "./DisplaysView.js";
export { default as Image360View } from "./Image360View.js";
export { default as ImageView } from "./ImageView.js";
export { default as LightView } from "./LightView.js";
export { default as LineView } from "./LineView.js";
export { default as MeshView } from "./MeshView.js";
export { default as NoteView } from "./NoteView.js";
export { default as ObjectView } from "./ObjectView.js";
export { default as OCameraView } from "./OCameraView.js";
export { default as OPrimitiveView } from "./OPrimitiveView.js";
export { default as PointLightView } from "./PointLightView.js";
export { default as PositionalAudioView } from "./PositionalAudioView.js";
export { default as SpotLightView } from "./SpotLightView.js";
export { default as TextLogView } from "./TextLogView.js";
export { default as TransformView } from "./TransformView.js";
export { default as TriggerView } from "./TriggerView.js";

/// Legacy
export { default as BezierCurveView } from "./BezierCurveView.js";
export { default as BezierPatchView } from "./BezierPatchView.js";
export { default as GLTFView } from "./GLTFView.js";
export { default as PointsView } from "./PointsView.js";
export { default as PrimitiveView } from "./PrimitiveView.js";
export { default as SkeletonView } from "./SkeletonView.js";
