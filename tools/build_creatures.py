import bpy,sys,glob,os,mathutils
Y='/tmp/a/y/';Z='/tmp/a/z/';OUT='/home/user/rpg/assets/creatures/';os.makedirs(OUT,exist_ok=True)
def one(p): return sorted(glob.glob(p))[0]
F=Y+'Farm_Animals_by_Quaternius/*/Blends/';A=Y+'Animal_Pack*/*/Blends/';M=Y+'Animated_Monster*/*/Blend/'
SRC={'horse':(F+'Horse.blend',1),'cow':(F+'Cow.blend',1),'pig':(F+'Pig.blend',1),'sheep':(F+'Sheep.blend',1),'cat':(A+'Cat.blend',1),'dog':(A+'Dog.blend',1),'eagle':(A+'Eagle.blend',0),'wolf':(A+'Wolf.blend',1),
'skeleton':(M+'Skeleton.blend',0),'bat':(M+'Bat.blend',1),'slime':(M+'Slime.blend',0),'wyvern':(M+'Dragon.blend',1),'dragon':(Y+'dragon_oga/dragon-2_80.blend',0),'spider':(Z+'spider_1.blend',1)}
def kd(path):
    r={};n=None
    for m in glob.glob(path):
        for l in open(m,errors='ignore'):
            if l.startswith('newmtl'): n=l.split(None,1)[1].strip()
            elif l.startswith('Kd') and n: r[n]=tuple(map(float,l.split()[1:4]))
    return r
only=sys.argv[1:]
for name,(pat,sub) in SRC.items():
    if only and name not in only: continue
    p=one(pat);bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.wm.open_mainfile(filepath=p,use_scripts=False)
    except RuntimeError as e: print(e)
    K=kd(os.path.dirname(os.path.dirname(p)).replace('[','[[]')+'/OBJ/'+os.path.basename(p)[:-6]+'.mtl')
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    ms=[o for o in bpy.data.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)]
    for o in list(bpy.data.objects):
        if o not in ms and o!=arm: bpy.data.objects.remove(o)
    tex=None
    for i in bpy.data.images:
        if name=='dragon' and i.name=='dragon.png': tex=i;i.filepath=Y+'dragon_oga/dragon.png';i.reload()
    for o in ms:
        bpy.context.view_layer.objects.active=o
        am=[m for m in o.modifiers if m.type=='ARMATURE'][0]
        for m in list(o.modifiers):
            if m!=am: o.modifiers.remove(m)
        me=o.data
        if name not in('dragon','spider'):
            if 'Col' in me.color_attributes: me.color_attributes.remove(me.color_attributes['Col'])
            ca=me.color_attributes.new('Col','BYTE_COLOR','CORNER')
            for pl in me.polygons:
                m=me.materials[pl.material_index];c=K.get(m.name,tuple(m.diffuse_color[:3]))
                for li in pl.loop_indices: ca.data[li].color=(*c,1)
            me.color_attributes.active_color=ca
        if sub:
            s=o.modifiers.new('s','SUBSURF');s.levels=1;o.modifiers.move(len(o.modifiers)-1,0);bpy.ops.object.modifier_apply(modifier='s')
        for pl in o.data.polygons: pl.use_smooth=True;pl.material_index=0
        mat=bpy.data.materials.new('body_'+name);mat.use_nodes=True;nt=mat.node_tree;bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0];bs.inputs['Roughness'].default_value=.8
        if tex:
            t=nt.nodes.new('ShaderNodeTexImage');t.image=tex;nt.links.new(bs.inputs['Base Color'],t.outputs[0])
        elif name!='spider':
            t=nt.nodes.new('ShaderNodeVertexColor');t.layer_name='Col';nt.links.new(bs.inputs['Base Color'],t.outputs[0])
        else: bs.inputs['Base Color'].default_value=(.05,.03,.025,1)
        o.data.materials.clear();o.data.materials.append(mat)
    for b in arm.pose.bones: b.custom_shape=None
    bpy.ops.export_scene.gltf(filepath=OUT+name+'.glb',export_animation_mode='ACTIONS',export_cameras=False,export_lights=False,export_yup=True,export_image_format='WEBP' if tex else 'AUTO',export_optimize_animation_size=True,export_force_sampling=True)
    print(name,[a.name for a in bpy.data.actions],os.path.getsize(OUT+name+'.glb'))
