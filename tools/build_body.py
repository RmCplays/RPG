# Builds male/female base bodies in the bind pose of Quaternius' Universal Animation Library skeleton.
import bpy,bmesh,numpy as np,json,glob,sys
from mathutils import Vector as V, Matrix as M, Quaternion as Q
SRC='/tmp/a/y/hb/Human Basemeshes.blend'
UAL=glob.glob('/tmp/a/y/universal_animation_library_2standard/*/Unreal-Godot/UAL2*.glb')[0]
b=open(UAL,'rb').read();l=int.from_bytes(b[12:16],'little');J=json.loads(b[20:20+l]);N=J['nodes']
par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
def loc(i):
    n=N[i];q=n.get('rotation',[0,0,0,1]);return M.LocRotScale(V(n.get('translation',[0,0,0])),Q((q[3],q[0],q[1],q[2])),V((1,1,1)))
def wm(i): return (wm(par[i]) if i in par else M())@loc(i)
T={N[i]['name']:wm(i).translation for i in J['skins'][0]['joints']}   # y-up, +z fwd
def conv(v): return V((v[0],v[2],-v[1]))
S2T={'hips':'pelvis','spine':'spine_01','chest':'spine_02','neck':'neck_01','head':'Head','shoulder':'clavicle','upper_arm':'upperarm','forearm':'lowerarm','hand':'hand','thigh':'thigh','shin':'calf','foot':'foot','toe':'ball','heel':'foot',
 'palm.01':'hand','palm.02':'hand','palm.03':'hand','palm.04':'hand'}
for f in('index','middle','ring','pinky'):
    for k in(1,2,3): S2T[f'f_{f}.0{k}']=f'{f}_0{k}'
for k in(1,2,3): S2T[f'thumb.0{k}']=f'thumb_0{k}'
def split(n):
    if n.endswith('.L'): return n[:-2],'_l'
    if n.endswith('.R'): return n[:-2],'_r'
    return n,''
def minrot(a,b): return a.normalized().rotation_difference(b.normalized()).to_matrix()
def basis(x,y):
    x=x.normalized();z=x.cross(y).normalized();y=z.cross(x);return M((x,y,z)).transposed()
def smooth(a,b,x): t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
def build(sex):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.wm.open_mainfile(filepath=SRC,use_scripts=False)
    except RuntimeError: pass
    o=bpy.data.objects['basemesh_'+sex];rig=bpy.data.objects['basemesh_'+sex+'_rig']
    H={};
    for bn in rig.data.bones: H[bn.name]=(conv(rig.matrix_world@bn.head_local),conv(rig.matrix_world@bn.tail_local))
    me=o.data;vg=[g.name for g in o.vertex_groups]
    P=[conv(o.matrix_world@v.co) for v in me.vertices];W=[]
    for v in me.vertices:
        w={vg[g.group]:g.weight for g in v.groups if g.weight>1e-4};s=sum(w.values()) or 1;W.append({k:x/s for k,x in w.items()})
    faces=[tuple(p.vertices) for p in me.polygons]
    # head
    HV=[];HF=[]
    for L in open(f'/tmp/a/z/human_head_basemesh_{sex}.obj'):
        if L.startswith('v '): HV.append(V(tuple(map(float,L.split()[1:]))))
        elif L.startswith('f '): HF.append(tuple(int(t.split('/')[0])-1 for t in L.split()[1:]))
    # per-bone transforms
    X={};twist={}
    for n,(h,t) in H.items():
        base,sd=split(n)
        if base not in S2T: continue
        tn=S2T[base]+sd
        if tn not in T: continue
        X[n]=(h,t,tn)
    def seg(tn,nxt): return T[tn],T[nxt]
    R={};
    for sd,SD in(('_l','.L'),('_r','.R')):
        hs=H['hand'+SD][0];hb=basis(H['f_middle.01'+SD][0]-hs,H['f_index.01'+SD][0]-H['f_pinky.01'+SD][0])
        ht=basis(T['middle_01'+sd]-T['hand'+sd],T['index_01'+sd]-T['pinky_01'+sd]);R['hand'+SD]=ht@hb.transposed()
    def xf(n,p):
        base,sd=split(n);SD='.L' if sd=='_l' else '.R'
        if n not in X: return None
        h,t,tn=X[n]
        if base in('hips','spine','chest','neck','head'):
            if base=='head': return T['Head']+(p-H['head'][0])*.985
            # vertical piecewise map through joint heights
            ys=[H['hips'][0].y,H['spine'][0].y,H['chest'][0].y,H['neck'][0].y,H['head'][0].y];yt=[.932,1.075,1.174,1.5,T['Head'].y]
            zs=[-0.03,-.02,-.02,-.02,0.0]
            y=p.y
            k=0
            while k<3 and y>ys[k+1]:k+=1
            r=(y-ys[k])/(ys[k+1]-ys[k]);ny=yt[k]+r*(yt[k+1]-yt[k])
            return V((p.x*.98,ny,p.z*.98+ (0.015)))
        nx={'shoulder':'upperarm','upper_arm':'lowerarm','forearm':'hand','thigh':'calf','shin':'foot'}
        if base in nx:
            a,b_=T[tn],T[nx[base]+sd];d=t-h;D=b_-a;rot=minrot(d,D);q=p-h;u=d.normalized();al=q.dot(u);pe=q-u*al
            out=rot@pe
            if base=='forearm':
                tt=min(1,max(0,al/d.length));full=R['hand'+SD]@pe;out=(rot@pe).lerp(full,tt*tt*(3-2*tt))
                if out.length>1e-6: out=out.normalized()*pe.length
            return a+D.normalized()*(al*D.length/d.length)+out
        if base in('foot','toe','heel'):
            a=T['foot'+sd];h=H['foot'+SD][0];tip=H['toe'+SD][1]-h;yaw=np.arctan2(tip.x,tip.z);q=p-h;c,s=np.cos(-yaw),np.sin(-yaw)
            y=(p.y+0.013)/(h.y+0.013)*a.y
            return V((a.x+(q.x*c+q.z*s),y,a.z+(-q.x*s+q.z*c)*.98))
        if base.startswith('palm') or base=='hand': return T['hand'+sd]+R['hand'+SD]@(p-H['hand'+SD][0])
        # fingers
        k=int(tn[-3] if False else tn.split('_')[1]);f=tn.split('_')[0]
        a=T[tn];nxn=f'{f}_0{k+1}{sd}' if k<3 else f'{f}_04_leaf{sd}';D=T[nxn]-a;d=t-h
        rot=minrot(R['hand'+SD]@d,D)@R['hand'+SD];q=p-h;u=d.normalized();al=q.dot(u);pe=q-u*al
        return a+D.normalized()*(al*D.length/d.length)+rot@pe
    OUT=[];TW=[]
    for p,w in zip(P,W):
        o_=V((0,0,0));s=0;tw={}
        for n,x in w.items():
            r=xf(n,p)
            if r is None: continue
            o_+=r*x;s+=x;tn=X[n][2]
            if n=='chest':
                k=smooth(1.22,1.36,r.y);tw['spine_02']=tw.get('spine_02',0)+x*(1-k);tw['spine_03']=tw.get('spine_03',0)+x*k
            else: tw[tn]=tw.get(tn,0)+x
        OUT.append(o_/max(s,1e-6));TW.append({k:v/max(s,1e-6) for k,v in tw.items()})
    # head verts
    HO=[xf('head',p) if p.y>H['head'][0].y+.0 else None for p in HV]
    HO=[]
    for p in HV:
        a=T['Head']+(p-H['head'][0])*.985;c=xf('chest',p);k=smooth(1.50,1.62,p.y);HO.append(c.lerp(a,k))
    bm=bmesh.new();lay=bm.verts.layers.deform.verify()
    names=[];
    def gi(n):
        if n not in names:names.append(n)
        return names.index(n)
    CUT=1.525
    bv=[bm.verts.new(p) for p in OUT]
    for v,w in zip(bv,TW):
        for n,x in w.items(): v[lay][gi(n)]=x
    bm.verts.ensure_lookup_table();nb=len(bv)
    for f in faces:
        try: bm.faces.new([bv[i] for i in f])
        except ValueError: pass
    hv=[bm.verts.new(p) for p in HO];
    for v in hv:
        k=smooth(1.50,1.60,v.co.y+ (0.35*max(0,v.co.z)));v[lay][gi('Head')]=k;v[lay][gi('neck_01')]=1-k
    hfs=[]
    for f in HF:
        try: hfs.append(bm.faces.new([hv[i] for i in f]))
        except ValueError: pass
    hs=set(hv)
    # clean plane cuts; body keeps below, head keeps above, small gap is bridged
    no=V((0,1,.45)).normalized()
    hset=set(hv);gb=[v for v in bm.verts if v not in hset];gh=hv
    def geom(vs):
        S=set(vs);return list(vs)+[e for e in bm.edges if e.verts[0] in S]+[f for f in bm.faces if f.verts[0] in S]
    bmesh.ops.bisect_plane(bm,geom=geom(gh),dist=1e-4,plane_co=(0,CUT+.012,0),plane_no=no,clear_inner=True)
    keep=set(v for v in bm.verts if v.co.dot(no)>=V((0,CUT+.011,0)).dot(no)-1e-4 and v in hset or (abs(v.co.dot(no)-V((0,CUT+.012,0)).dot(no))<1e-3 and v not in set(gb)))
    gb=[v for v in gb if v.is_valid]
    bmesh.ops.bisect_plane(bm,geom=geom(gb),dist=1e-4,plane_co=(0,CUT-.012,0),plane_no=no,clear_outer=True)
    # keep largest islands
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    be=[e for e in bm.edges if e.is_boundary]
    # group boundary into loops
    loops=[];left=set(be)
    while left:
        e=left.pop();lp={e};st=[e]
        while st:
            x=st.pop()
            for v in x.verts:
                for y in v.link_edges:
                    if y in left: left.remove(y);lp.add(y);st.append(y)
        loops.append(lp)
    info=[(len(l),round(sum((e.verts[0].co.y) for e in l)/len(l),3),round(sum((e.verts[0].co.x) for e in l)/len(l),3),round(sum((e.verts[0].co.z) for e in l)/len(l),3)) for l in loops];print(sex,'loops',info)
    big=sorted(loops,key=lambda l:-len(l))
    nk=[l for l in big if 1.42<sum(e.verts[0].co.y for e in l)/len(l)<1.6 and abs(sum(e.verts[0].co.x for e in l)/len(l))<.02 and len(l)>=8][:2]
    r=bmesh.ops.bridge_loops(bm,edges=list(nk[0]|nk[1]));print('bridged',len(r['faces']))
    bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=8)
    # smooth neck
    bm.normal_update()
    nv=[v for v in bm.verts if 1.44<v.co.y<1.57 and abs(v.co.x)<.12]
    nk2=[v for v in bm.verts if abs(v.co.dot(no)-CUT*no.y)<.035 and abs(v.co.x)<.12]
    for _ in range(6): bmesh.ops.smooth_vert(bm,verts=nk2,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    for _ in range(2): bmesh.ops.smooth_vert(bm,verts=nv,factor=.35,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    # seam weights near neck: blend
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    # to z-up for blender
    for v in bm.verts: v.co=V((v.co.x,-v.co.z,v.co.y))
    m2=bpy.data.meshes.new(sex);bm.to_mesh(m2);ob=bpy.data.objects.new(sex,m2);bpy.context.scene.collection.objects.link(ob)
    for n in names: ob.vertex_groups.new(name=n)
    ico=None
    out={}
    for lv in(0,1):
        for md in list(ob.modifiers): ob.modifiers.remove(md)
        if lv: 
            s=ob.modifiers.new('s','SUBSURF');s.levels=lv
        dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg);m=e.to_mesh();m.calc_loop_triangles()
        out[lv]=dict(p=[[round(c,5) for c in(v.co.x,v.co.z,-v.co.y)] for v in m.vertices],w=[{names[g.group]:round(g.weight,4) for g in v.groups if g.weight>.002} for v in m.vertices],f=[list(t.vertices) for t in m.loop_triangles])
        print(sex,lv,len(out[lv]['p']),len(out[lv]['f']))
    return out
R={s:build(s) for s in('male','female')}
json.dump(R,open('/tmp/w/body.json','w'))

# ---- binary export
BONES=['root','pelvis','spine_01','spine_02','spine_03','neck_01','Head']
for sd in('_l','_r'): BONES+=[x+sd for x in('clavicle','upperarm','lowerarm','hand','thumb_01','thumb_02','thumb_03','index_01','index_02','index_03','middle_01','middle_02','middle_03')]
for sd in('_l','_r'): BONES+=[x+sd for x in('thigh','calf','foot','ball')]
REST=[]
for bn in BONES:
    i=[k for k,n in enumerate(N) if n['name']==bn][0];p=N[par[i]]['name'] if i in par else None
    REST.append(dict(n=bn,p=BONES.index(p) if p in BONES else -1,t=N[i].get('translation',[0,0,0]),r=N[i].get('rotation',[0,0,0,1])))
import struct
blob=bytearray();meta={'bones':REST,'mesh':{}}
def put(a):
    while len(blob)%4: blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return [o,a.size]
for s in R:
    for lv in R[s]:
        d=R[s][lv];P=np.array(d['p']);SI=np.zeros((len(P),4),np.uint8);SW=np.zeros((len(P),4),np.uint8)
        for i,w in enumerate(d['w']):
            m={}
            for k,x in w.items():
                k=k.replace('ring','middle').replace('pinky','middle')
                if k not in BONES: continue
                m[k]=m.get(k,0)+x
            it=sorted(m.items(),key=lambda t:-t[1])[:4];t=sum(x for _,x in it) or 1
            q=[int(round(x/t*255)) for _,x in it]; 
            if not q: it=[('pelvis',1)];q=[255]
            q[0]+=255-sum(q)
            for j,(k,_) in enumerate(it): SI[i,j]=BONES.index(k);SW[i,j]=q[j]
        meta['mesh'][s+str(lv)]=dict(n=len(P),p=put((P*20000).round().clip(-32767,32767).astype(np.int16)) if False else put(P.astype(np.float32)),si=put(SI),sw=put(SW),i=put(np.array(d['f'],np.uint16)))
import os
os.makedirs('/home/user/rpg/assets',exist_ok=True)
h=json.dumps(meta).encode();h+=b' '*((4-len(h)%4)%4)
open('/home/user/rpg/assets/body.bin','wb').write(struct.pack('<I',len(h))+h+bytes(blob));print('body.bin',len(blob)+len(h))
