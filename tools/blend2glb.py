# python3 blend2glb.py cfg.json : turns a .blend/.fbx into a clean GLB. cfg: {src,out,keep:[mesh],mats:{material:{map,normal,rough,alpha,color}},anims:{new:old},rate}
import bpy,sys,json,os
C=json.load(open(sys.argv[1]));p=C['src'];bpy.ops.wm.read_factory_settings(use_empty=True)
if p.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=p,use_scripts=False)
elif p.lower().endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=p)
else: bpy.ops.import_scene.gltf(filepath=p)
arm=next((o for o in bpy.data.objects if o.type=='ARMATURE' and C.get('arm') in(None,o.name)),None);keep=C.get('keep')
for o in list(bpy.data.objects):
    if o!=arm and not(o.type=='MESH' and (not keep or o.name in keep)): bpy.data.objects.remove(o)
# objects in switched-off collections are not evaluated, so their clips would come out frozen
for o in bpy.data.objects:
    for c in list(o.users_collection): c.objects.unlink(o)
    bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.update()
for o in bpy.data.objects:
    o.hide_set(False);o.hide_viewport=False;o.hide_render=False
    if o.type!='MESH': continue
    for m in list(o.modifiers):
        if m.type!='ARMATURE': o.modifiers.remove(m)
    for pl in o.data.polygons: pl.use_smooth=True
    for i,m in enumerate(o.data.materials):
        d=(C.get('mats')or{}).get(m.name if m else '')
        if not d: continue
        key='M_'+m.name;n=bpy.data.materials.get(key)
        if not n:
            n=bpy.data.materials.new(key);n.use_nodes=True;nt=n.node_tree;b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Roughness'].default_value=d.get('rough',.8);b.inputs['Metallic'].default_value=d.get('metal',0)
            if 'color' in d: b.inputs['Base Color'].default_value=(*d['color'],1)
            if 'map' in d:
                t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(d['map'],check_existing=True);nt.links.new(b.inputs['Base Color'],t.outputs[0])
                if d.get('alpha'): 
                    r=nt.nodes.new('ShaderNodeMath');r.operation='ROUND';nt.links.new(r.inputs[0],t.outputs[1]);nt.links.new(b.inputs['Alpha'],r.outputs[0])
            if 'normal' in d:
                t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(d['normal'],check_existing=True);t.image.colorspace_settings.name='Non-Color';q=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(q.inputs['Color'],t.outputs[0]);nt.links.new(b.inputs['Normal'],q.outputs[0])
        o.data.materials[i]=n
A=C.get('anims')
if A is not None:
    k={v:n for n,v in A.items()}
    for a in list(bpy.data.actions):
        if a.name in k: a.name='@'+k[a.name]
        else: bpy.data.actions.remove(a)
    for a in bpy.data.actions: a.name=a.name.lstrip('@')
if arm:
    arm.data.pose_position='POSE'
    if arm.animation_data:
        for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
    for b in arm.pose.bones: b.custom_shape=None
bpy.ops.export_scene.gltf(filepath=C['out'],export_animation_mode='ACTIONS',export_cameras=False,export_lights=False,export_yup=True,export_image_format='AUTO',export_force_sampling=True,export_optimize_animation_size=True,export_def_bones=False)
print('OK',C['out'],os.path.getsize(C['out']),[a.name for a in bpy.data.actions])
