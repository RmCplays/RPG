# python3 deer_walk.py doe.blend out.blend : the doe comes without a walk, so key one on its foot controllers (lateral sequence, 22 frames)
import bpy,sys,math
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=sys.argv[1],use_scripts=False)
a=bpy.data.objects['Armature'];a.animation_data_create();P=a.pose.bones;N=22;ST=.62;A=.95;UP=.55
a.animation_data.action=bpy.data.actions['Stand'];bpy.context.scene.frame_set(0);base={b.name:(b.location.copy(),b.rotation_quaternion.copy()) for b in P}
w=bpy.data.actions.new('Walk');a.animation_data.action=w
def key(n,f,d):
    b=P[n];b.location=base[n][0]+b.bone.matrix_local.to_3x3().inverted()@Vector(d);b.keyframe_insert('location',frame=f)
for b in P:
    b.location,b.rotation_quaternion=base[b.name]
    for f in(0,N): b.keyframe_insert('location',frame=f);b.keyframe_insert('rotation_quaternion',frame=f)
for n,o in(('IK-Backleg_L',0),('IK-Frontleg_L',.25),('IK-Backleg_R',.5),('IK-Frontleg_R',.75)):
    for f in range(N+1):
        u=(f/N+o)%1
        if u<ST: y=-A+2*A*u/ST;z=0
        else: s=(u-ST)/(1-ST);y=A-2*A*(s*s*(3-2*s));z=UP*math.sin(s*math.pi)
        key(n,f,(0,y,z))
for f in range(N+1):
    t=f/N*math.tau
    key('IK-Hip',f,(.05*math.sin(t),0,.05*math.cos(2*t)));key('IK-Backbone',f,(-.04*math.sin(t),0,.05*math.cos(2*t+1)));key('IK-Head',f,(0,.10*math.sin(2*t),.12*math.cos(2*t+.6)))
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[2],copy=True);print('OK')
