import bpy,bmesh,json,math,sys,glob,os,numpy as np
from mathutils import Matrix,Vector
# Usage: FIG_DIR=<work dir> python render.py girl|boy full|mask|clay   (needs bpy 5.x)
# Work dir holds: dl/ = base.obj, default.mhskel, default_weights.mhw from the MakeHuman repo; mh/ = the MakeHuman repo unpacked; w/ = output.
R0=__import__('os').environ['FIG_DIR'].rstrip('/')+'/'
SEX='m' if 'boy' in sys.argv else 'f';MODE=[a for a in sys.argv if a in('full','fast','face','mask','clay')][0];SX={'m':'male','f':'female'}[SEX]
rng=np.random.default_rng(4)
V=[];F=[];grp={};fg={};g=None
for l in open(D+'base.obj'):
    if l.startswith('v '):V.append([float(a) for a in l.split()[1:4]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f '):
        ix=[int(a.split('/')[0])-1 for a in l.split()[1:]];grp.setdefault(g,set()).update(ix);fg.setdefault(g,[]).append(ix)
V=np.array(V);F=fg['body']
def tgt(n,w):
    for l in open(M+'targets/'+n):
        if l[0]!='#' and l.strip():
            a=l.split();V[int(a[0])]+=w*np.array([float(x) for x in a[1:4]])
ma='macrodetails/'
for e,w in(('caucasian',.5),('african',.25),('asian',.25)):tgt(ma+f'{e}-{SX}-young.target',w)
if SEX=='f':
    tgt(ma+'universal-female-young-averagemuscle-averageweight.target',.55);tgt(ma+'universal-female-young-averagemuscle-minweight.target',.45)
    tgt(ma+'proportions/female-young-averagemuscle-averageweight-idealproportions.target',.8);tgt(ma+'height/female-young-averagemuscle-averageweight-maxheight.target',.35)
else:
    tgt(ma+'universal-male-young-averagemuscle-averageweight.target',.65);tgt(ma+'universal-male-young-averagemuscle-minweight.target',.35)
    tgt(ma+'proportions/male-young-averagemuscle-averageweight-idealproportions.target',.8);tgt(ma+'height/male-young-averagemuscle-averageweight-maxheight.target',.35)
ex_='expression/units/caucasian/'
tgt(ex_+'mouth-corner-puller.target',.42 if SEX=='f' else .34)
for q in('left','right'):
    tgt(ex_+f'eye-{q}-opened-up.target',.38 if SEX=='f' else .3)
REST=V.copy()
J={k[6:]:V[list(v)].mean(0) for k,v in grp.items() if k.startswith('joint-')}
W=json.load(open(D+'default_weights.mhw'))['weights'];sk=json.load(open(D+'default.mhskel'))['bones']
kids={}
for b,v in sk.items():kids.setdefault(v['parent'],[]).append(b)
def sub(b):
    r=[b]
    for c in kids.get(b,[]):r+=sub(c)
    return r
N=len(V);tot=np.zeros(N)
for b,l in W.items():
    for i,w in l:tot[int(i)]+=w
def wsum(b):
    a=np.zeros(N)
    for c in sub(b):
        for i,w in W.get(c,[]):a[int(i)]+=w
    return a/np.maximum(tot,1e-6)
def rot(ax,deg):return np.array(Matrix.Rotation(math.radians(deg),3,ax))
def bend(b,p,R,mv=()):
    w=wsum(b)[:,None];p=p.copy();V[:]=V*(1-w)+((V-p)@R.T+p)*w
    for n in mv:J[n]=(J[n]-p)@R.T+p
for s,sg,S_ in(('l',1,'L'),('r',-1,'R')):
    a=J[s+'-hand']-J[s+'-shoulder'];cur=math.degrees(math.atan2(abs(a[0]),-a[1]));d=cur-(9.5 if SEX=='f' else 9.5)
    fing=[k for k in J if k.startswith(s+'-finger') or k.startswith(s+'-hand-')]
    bend('shoulder01.'+S_,J[s+'-shoulder'],rot('Z',-sg*d*.10),[s+'-shoulder',s+'-elbow',s+'-hand']+fing)
    bend('upperarm01.'+S_,J[s+'-shoulder'],rot('Z',-sg*d*.90),[s+'-elbow',s+'-hand']+fing)
    a=J[s+'-elbow']-J[s+'-shoulder'];bend('upperarm01.'+S_,J[s+'-shoulder'],rot('X',math.degrees(math.atan2(a[2],-a[1]))+4),[s+'-elbow',s+'-hand']+fing)
    a=J[s+'-hand']-J[s+'-elbow'];bend('lowerarm01.'+S_,J[s+'-elbow'],rot('X',math.degrees(math.atan2(a[2],-a[1]))-9),[s+'-hand']+fing)
    a=J[s+'-hand']-J[s+'-elbow'];bend('lowerarm01.'+S_,J[s+'-elbow'],rot('Z',-sg*(math.degrees(math.atan2(abs(a[0]),-a[1])*(1 if a[0]*sg>0 else -1))-7)),[s+'-hand']+fing)
    a=J[s+'-finger-3-1']-J[s+'-hand'];bend('wrist.'+S_,J[s+'-hand'],rot('X',math.degrees(math.atan2(a[2],-a[1]))-10),fing)
    a=J[s+'-finger-3-1']-J[s+'-hand'];bend('wrist.'+S_,J[s+'-hand'],rot('Z',-sg*(math.degrees(math.atan2(a[0]*sg,-a[1]))-3)),fing)
    for f in range(2,6):
        for q in(1,2,3):
            k=f'{s}-finger-{f}-{q}';bn=f'finger{f}-{q}.{S_}'
            if bn in sk:bend(bn,J[k],rot('Z',-sg*(3+1.2*f)),[f'{s}-finger-{f}-{r}' for r in range(q+1,5)])
    bend('upperleg01.'+S_,J[s+'-upper-leg'],rot('Z',-sg*(5.6 if SEX=='f' else 5.2)),[s+'-knee',s+'-ankle'])
k_=.17 if SEX=='f' else .10
for s,sg,S_ in(('l',1,'L'),('r',-1,'R')):
    wa_=wsum('upperarm01.'+S_);w=(wa_*.75+wsum('shoulder01.'+S_)*.25);V[:,0]-=sg*w*k_
    for n in(s+'-shoulder',s+'-elbow',s+'-hand')+tuple(k for k in J if k.startswith(s+'-finger')):J[n]=J[n]-np.array([sg*k_,0,0])
    # slimmer arms around their own axis
    y=V[:,1];ys=[J[s+'-hand'][1],J[s+'-elbow'][1],J[s+'-shoulder'][1]];q=[0,2]
    ax_=np.stack([np.interp(y,ys,[J[s+n][c] for n in('-hand','-elbow','-shoulder')]) for c in q],1)
    f=(.13 if SEX=='f' else .05)*wa_*(1-wsum('wrist.'+S_))
    for j,c in enumerate(q):V[:,c]+=(ax_[:,j]-V[:,c])*f
B=np.array(sorted(grp['body']));isb=np.zeros(N,bool);isb[B]=1
# adjacency for smoothing
E=set()
for f in F:
    for i in range(len(f)):a,b=f[i],f[(i+1)%len(f)];E.add((min(a,b),max(a,b)))
E=np.array(list(E));deg=np.zeros(N);np.add.at(deg,E[:,0],1);np.add.at(deg,E[:,1],1);deg=np.maximum(deg,1)
def smooth(w,it,f=.5):
    for _ in range(it):
        s=np.zeros_like(V);np.add.at(s,E[:,0],V[E[:,1]]);np.add.at(s,E[:,1],V[E[:,0]]);s/=deg[:,None]
        V[:]=np.where(isb[:,None],V+(s-V)*(w[:,None]*f),V)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
hipY=REST[:,1];cro=J['pelvis'][1]
tors=1-np.clip(wsum('clavicle.L')*0+wsum('upperarm01.L')+wsum('upperarm01.R')+wsum('head'),0,1)
# modest, smooth base layer over chest and hips
chest=J['spine-2'][1];
torso=(ss(J['l-knee'][1]+1,J['l-knee'][1]+2.2,hipY))*(1-ss(J['neck'][1]-1.4,J['neck'][1]-.6,hipY))*tors
smooth(torso,8 if SEX=='f' else 6)
bust=torso*ss(J['spine-3'][1],J['spine-3'][1]+.6,hipY)
smooth(bust,34 if SEX=='f' else 14)
for s_ in(1,-1):
    m_=isb&(V[:,0]*s_>.35)&(hipY>J['spine-3'][1]+.2)&(hipY<J['spine-1'][1])&(tors>.9);k=np.where(m_)[0];ap=k[V[k,2].argmax()]
    near=1-ss(.18,.62,np.linalg.norm(V-V[ap],axis=1));smooth(near,260,.6)
# shoes: merge the toes
foot=(1-ss(J['l-ankle'][1]-.25,J['l-ankle'][1]+.05,V[:,1]))
footv=[np.where(isb&(V[:,1]<J['l-ankle'][1]+.12)&(V[:,0]*s_>0))[0] for s_ in(1,-1)]
P=np.stack([V[:,0],-V[:,2],V[:,1]],1)/10;PR=np.stack([REST[:,0],-REST[:,2],REST[:,1]],1)/10
z0=P[B][:,2].min();ztop=P[B][:,2].max();P[:,2]-=z0;PR[:,2]-=z0;ztop-=z0
Jb={k:np.array([v[0]/10,-v[2]/10,v[1]/10-z0]) for k,v in J.items()}
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def obj(n,vs,fs,mats=()):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(p) for p in vs],[],fs);o=bpy.data.objects.new(n,me);sc.collection.objects.link(o)
    for p in me.polygons:p.use_smooth=True
    for x in mats:me.materials.append(x)
    return o
def sel(n,ix):
    m=np.zeros(N,bool);m[ix]=1;return m
o=obj('body',P,F);me=o.data
at=me.attributes.new('rest','FLOAT_VECTOR','POINT');at.data.foreach_set('vector',PR.astype(np.float32).ravel())
aw=me.attributes.new('arm','FLOAT','POINT');aw.data.foreach_set('value',(wsum('upperarm01.L')+wsum('upperarm01.R')).astype(np.float32))
bm=bmesh.new();bm.from_mesh(me);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(me);bm.free()
sb=o.modifiers.new('s','SUBSURF');sb.levels=sb.render_levels=2
# --- materials
MASK=MODE=='mask'
def mat(n,c,r=.5,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    if MASK:
        nt=m.node_tree;e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(0,1,0,1);nt.links.new(e.outputs[0],nt.nodes['Material Output'].inputs[0])
    return m
skin=mat('skin',(.80,.555,.44),.47,Subsurface_Weight=.12,Subsurface_Scale=.012);nt=skin.node_tree;L=nt.links;bs=nt.nodes['Principled BSDF']
bs.inputs['Subsurface Radius'].default_value=(1,.35,.2)
def nd(t,**k):
    n=nt.nodes.new(t)
    for a,v in k.items():setattr(n,a,v)
    return n
def math_(op,a,b=None,c=None):
    n=nd('ShaderNodeMath',operation=op)
    for i,x in enumerate((a,b,c)):
        if x is None:continue
        if isinstance(x,(int,float)):n.inputs[i].default_value=x
        else:L.new(x,n.inputs[i])
    return n.outputs[0]
def sstep(x,a,b):
    n=nd('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP');L.new(x,n.inputs[0]);n.inputs[1].default_value=a;n.inputs[2].default_value=b;return n.outputs[0]
def mixc(f,a,b):
    n=nd('ShaderNodeMix',data_type='RGBA');L.new(f,n.inputs[0])
    for i,x in((6,a),(7,b)):
        if isinstance(x,tuple):n.inputs[i].default_value=(*x,1)
        else:L.new(x,n.inputs[i])
    return n.outputs[2]
ra=nd('ShaderNodeAttribute',attribute_name='rest');sp=nd('ShaderNodeSeparateXYZ');L.new(ra.outputs['Vector'],sp.inputs[0]);x,y,z=sp.outputs;ax=math_('ABSOLUTE',x)
geo=nd('ShaderNodeNewGeometry');gp=nd('ShaderNodeSeparateXYZ');L.new(geo.outputs['Position'],gp.inputs[0])
# lips and blush anchored on mouth joint
mo=np.array([0,-J['mouth'][2]/10,J['mouth'][1]/10-z0]) if 'mouth' in J else None
lipix=[i for i in B if False]
def ell(cx,cz,rx,rz,soft):
    a=math_('POWER',math_('DIVIDE',math_('SUBTRACT',ax,cx),rx),2);b=math_('POWER',math_('DIVIDE',math_('SUBTRACT',z,cz),rz),2)
    return sstep(math_('ADD',a,b),1,1-soft)
FA=json.load(open(OUT+f'face_{SEX}.json')) if os.path.exists(OUT+f'face_{SEX}.json') else (dict(lz=J['l-eye'][1]/10-z0-.0675,lw=.0235,lh=.0098) if SEX=='f' else dict(lz=J['l-eye'][1]/10-z0-.0795,lw=.0255,lh=.0095))
nz=nd('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=9;L.new(ra.outputs['Vector'],nz.inputs['Vector'])
col=mixc(sstep(nz.outputs[0],.35,.7),(.83,.565,.43),(.80,.52,.385))
front=sstep(y,-.02,-.06)
lip=math_('MULTIPLY',ell(0,FA['lz'],FA['lw'],FA['lh'],.55),front)
ex=abs(J['l-eye'][0]/10);ez=J['l-eye'][1]/10-z0
bl=math_('MULTIPLY',math_('MULTIPLY',ell(ex+.012,ez-.035,.03,.022,1),front),.35 if SEX=='f' else .15)
col=mixc(bl,col,(.80,.36,.29))
col=mixc(math_('MULTIPLY',lip,.8 if SEX=='f' else .45),col,(.60,.20,.18) if SEX=='f' else (.62,.30,.25))
# base layer: soft camisole crop + fitted shorts
nk=Jb['neck'][2];arh=Jb['l-shoulder'][2];kn=Jb['l-knee'][2];wa=(J['spine-3'][1])/10-z0;cr=Jb['l-upper-leg'][2]
info=dict(nk=nk,sh=arh,kn=kn,wa=wa,cr=cr,top=float(ztop),shx=float(Jb['l-shoulder'][0]))
arm=nd('ShaderNodeAttribute',attribute_name='arm').outputs['Fac']
sho=math_('MULTIPLY',sstep(gp.outputs[2],cr+.095,cr+.093),sstep(gp.outputs[2],cr-.165,cr-.163))
sho=math_('MULTIPLY',sho,math_('LESS_THAN',arm,.02))
bt=arh-.085
topm=math_('MULTIPLY',math_('MULTIPLY',sstep(gp.outputs[2],bt+.001,bt-.001),sstep(gp.outputs[2],bt-(.19 if SEX=='f' else .5),bt-(.188 if SEX=='f' else .498))),math_('LESS_THAN',arm,.25))
base=math_('MAXIMUM',sho,topm)
shoe=math_('LESS_THAN',gp.outputs[2],-1)
sole=math_('LESS_THAN',gp.outputs[2],-1)
col=mixc(base,col,(.50,.485,.475));col=mixc(shoe,col,(.80,.79,.78));col=mixc(sole,col,(.55,.53,.52))
L.new(col,bs.inputs['Base Color'])
L.new(math_('ADD',math_('MULTIPLY',math_('MAXIMUM',base,shoe),.35),math_('SUBTRACT',.47,math_('MULTIPLY',lip,.12))),bs.inputs['Roughness'])
if MASK:
    e=nd('ShaderNodeEmission');sk_=math_('SUBTRACT',1,math_('MAXIMUM',base,shoe));cb=nd('ShaderNodeCombineColor');L.new(sk_,cb.inputs[0]);L.new(math_('SUBTRACT',1,sk_),cb.inputs[1]);L.new(sstep(arm,.45,.6),cb.inputs[2]);L.new(cb.outputs[0],e.inputs[0]);L.new(e.outputs[0],nt.nodes['Material Output'].inputs[0])
o.data.materials.append(skin)
# --- eyes
eyeC=[]
def load_eye():
    vs=[];fs=[];uv=[];fuv=[]
    for l in open(M+'eyes/high-poly/high-poly.obj'):
        if l.startswith('v '):vs.append([float(a) for a in l.split()[1:4]])
        elif l.startswith('vt '):uv.append([float(a) for a in l.split()[1:3]])
        elif l.startswith('f '):
            q=[a.split('/') for a in l.split()[1:]];fs.append([int(a[0])-1 for a in q]);fuv.append([int(a[1])-1 for a in q])
    # fit through mhclo
    fit=[];rd=False
    for l in open(M+'eyes/high-poly/high-poly.mhclo'):
        if l.startswith('verts'):rd=True;continue
        a=l.split()
        if rd and a and a[0].lstrip('-').isdigit():fit.append(a)
        elif rd and a and not a[0].lstrip('-').isdigit():break
    out=[]
    for a in fit:
        if len(a)==1:out.append(V[int(a[0])])
        else:
            i=[int(q) for q in a[:3]];w=[float(q) for q in a[3:6]];d=np.array([float(q) for q in a[6:9]]) if len(a)>=9 else 0
            out.append(V[i[0]]*w[0]+V[i[1]]*w[1]+V[i[2]]*w[2]+d)
    out=np.array(out);q=np.stack([out[:,0],-out[:,2],out[:,1]],1)/10;q[:,2]-=z0
    return q,fs,uv,fuv
q,fs,uv,fuv=load_eye()
em=mat('eye',(.8,.8,.8),.08)
if not MASK:
    n2=em.node_tree;ti=n2.nodes.new('ShaderNodeTexImage');ti.image=bpy.data.images.load(M+'eyes/materials/brown_eye.png');n2.links.new(ti.outputs[0],n2.nodes['Principled BSDF'].inputs['Base Color']);n2.links.new(ti.outputs[1],n2.nodes['Principled BSDF'].inputs['Alpha'])
eo=obj('eye',q,fs,[em]);ul=eo.data.uv_layers.new(name='u')
k=0
for f in fuv:
    for t in f:ul.data[k].uv=uv[t];k+=1
# lashes helper geometry
lm=mat('lash',(.02,.015,.012),.6)
if SEX=='f':
    ks=[k for k in fg if 'eyelashes-2' in k];lf=[f for k in ks for f in fg[k]]
    lo=obj('lash',P,lf,[lm]);lm.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.45
# --- hair (strands)
from mathutils.bvhtree import BVHTree
bv=BVHTree.FromPolygons([tuple(p) for p in P],F)
hw=wsum('head');hv=B[hw[B]>.5]
hc=np.array([0,(P[hv,1].max()+P[hv,1].min())/2+.004,ez+.028]);
brow=ez+.024
def strands(name,cs,rad,m,tip=.25):
    cu=bpy.data.hair_curves.new(name);n=cs.shape[1];cu.add_curves([n]*len(cs));cu.position_data.foreach_set('vector',cs.astype(np.float32).ravel())
    r=np.linspace(1,tip,n)[None]*np.ones((len(cs),1))*rad;ra_=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT');ra_.data.foreach_set('value',r.astype(np.float32).ravel())
    ho=bpy.data.objects.new(name,cu);sc.collection.objects.link(ho);cu.materials.append(m);return ho
hm=mat('hair',(.1,.05,.03),.35)
if not MASK:
    n3=hm.node_tree;ph=n3.nodes.new('ShaderNodeBsdfHairPrincipled');ph.parametrization='COLOR';ph.inputs['Color'].default_value=(.062,.027,.013,1) if SEX=='f' else (.03,.015,.009,1);ph.inputs['Roughness'].default_value=.38;ph.inputs['Radial Roughness'].default_value=.42;ph.inputs['Random Color' if 'Random Color' in ph.inputs else 'Random Hue' if 'Random Hue' in ph.inputs else 'Random Roughness'].default_value=.35;ph.inputs['Random Roughness'].default_value=.2
    n3.links.new(ph.outputs[0],n3.nodes['Material Output'].inputs[0])
def cast(p):  # nearest surface point/normal/signed distance
    c,n,i,d=bv.find_nearest(Vector(p));n=np.array(n);c=np.array(c);s=np.dot(p-c,n);return c,n,(d if s>=0 else -d)
# sample scalp roots by ray casting from the head centre
EARX=.0775 if SEX=='m' else .2
def scalp(n,front_h,side):
    out=[]
    while len(out)<n:
        v=rng.normal(size=3);v/=np.linalg.norm(v)
        if v[2]<-.55:continue
        hit=bv.ray_cast(Vector(hc+v*.4),Vector(-v))
        if hit[0] is None:continue
        p=np.array(hit[0]);nn=np.array(hit[1])
        # hairline: height needed as a function of azimuth (0=front)
        az=abs(math.atan2(p[0],-(p[1]-hc[1])))  # 0 front, pi back
        lim=np.interp(az,[0,.55,.85,1.15,1.45,1.9,3.2],front_h)
        lim+=.004*math.sin(p[0]*170)*.3
        if p[2]<ez+lim:continue
        if abs(p[0])>EARX and p[2]<ez+.045:continue
        out.append((p,nn,az))
    return out
C=[]
if SEX=='f':
    roots=scalp(9000 if MODE!='fast' else 5000,[.078,.076,.062,.03,.0,-.04,-.07],0)
    partx=.012
    for p,nn,az in roots:
        side=1 if p[0]>partx else -1
        off=.0025+.0135*rng.random()**.8;frontness=max(0,1-az/1.5)
        off*=.45+.55*float(ss(0,.045,np.array(abs(p[0]-partx))))
        lock=round(math.atan2(p[1]-hc[1],p[0])*7+rng.normal()*.22);ph1=lock*2.1;ph2=lock*1.3
        cut=nk+.014+rng.normal()*.004+.006*math.sin(ph1);st=.011;q=p.copy();pts=[q.copy()]
        dirv=nn*.35+np.array([side*.9,.18,.12])
        for i in range(60):
            t=i*st
            g_=np.array([side*.45*max(0,1-t*11),.10+.55*frontness*max(0,1-t*7),-1.0])
            low=float(ss(ez-.02,nk+.02,np.array(q[2])))
            wv=.13*(1-ss(ez-.09,ez+.02,np.array(q[2])));g_[0]+=wv*math.sin(t*34+ph1);g_[1]+=wv*.6*math.cos(t*30+ph2)
            if q[2]<nk+.06:g_[0]-=side*.42*(nk+.06-q[2])/.05   # ends turn under
            if q[2]<ez-.02:g_[1]+=(hc[1]+.0-q[1])*3.0
            dirv=dirv/np.linalg.norm(dirv)*.55+g_/np.linalg.norm(g_)*.45
            q=q+dirv/np.linalg.norm(dirv)*st
            c,n,dd=cast(q);m=off*min(1,(i+1)/4)
            if dd<m:q=c+n*m
            pts.append(q.copy())
            if q[2]<cut:break
        pts=np.array(pts);u=np.linspace(0,len(pts)-1,28);k_=np.arange(len(pts));C.append(np.stack([np.interp(u,k_,pts[:,j]) for j in range(3)],1))
    C=np.array(C);strands('h',C,.00042 if MODE!='fast' else .0006,hm)
else:
    roots=scalp(15000 if MODE!='fast' else 8000,[.074,.074,.060,.028,.004,-.03,-.055],0)
    for p,nn,az in roots:
        up=float(ss(ez+.035,ez+.095,np.array(p[2])));ln=.011+.021*up+rng.normal()*.002
        seg=9;lock=round(p[0]*70+rng.normal()*.3)+round(p[1]*50)*3
        fr=float(ss(hc[1]-.03,hc[1]-.08,np.array(p[1])))
        ctop=np.array([.42+.18*math.sin(lock*1.7),.45-.25*fr,.25+.25*fr]);cs_=np.array([0,.55,-.75]);comb=ctop*up+cs_*(1-up)
        q=p.copy();pts=[q.copy()];st=ln/seg;d=nn*(.55+.35*up)+comb*.7
        for i in range(seg):
            d=d/np.linalg.norm(d)*.76+comb/np.linalg.norm(comb)*.24+rng.normal(size=3)*.02
            q=q+d/np.linalg.norm(d)*st;c,n,dd=cast(q)
            if dd<.0015:q=c+n*.0015
            pts.append(q.copy())
        C.append(pts)
    C=np.array(C);strands('h',C,.00042 if MODE!='fast' else .0006,hm)
# sneakers: hull of the foot, rounded, with a sole
um=mat('upper',(.78,.77,.755),.55);sm_=mat('sole',(.62,.60,.585),.7);lc=mat('lace',(.93,.92,.91),.6)
for ix in footv:
    pv=P[ix].copy()
    def hull(vs,name,ms,vox,it,infl):
        me2=bpy.data.meshes.new(name);bm=bmesh.new()
        for v in vs:bm.verts.new(v)
        rz=bmesh.ops.convex_hull(bm,input=bm.verts[:]);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(me2);bm.free()
        ob=bpy.data.objects.new(name,me2);sc.collection.objects.link(ob);me2.materials.append(ms)
        d=ob.modifiers.new('d','DISPLACE');d.strength=infl;d.mid_level=0
        q=ob.modifiers.new('r','REMESH');q.mode='VOXEL';q.voxel_size=vox;q.use_smooth_shade=True
        q=ob.modifiers.new('s','SMOOTH');q.factor=.5;q.iterations=it
        return ob
    low=pv[pv[:,2]<Jb['l-ankle'][2]+.004]
    low=low.copy();low[:,2]=np.maximum(low[:,2],.018);uo=hull(low,'upper',um,.0022,16,.0035)
    fl=pv[pv[:,2]<.035][:,:2];hull(np.concatenate([np.c_[fl,np.full(len(fl),.0)],np.c_[fl,np.full(len(fl),.015)]]),'sole',sm_,.002,4,.0045)
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();ue=uo.evaluated_get(dg);LC=[]
    cx=pv[pv[:,2]>Jb['l-ankle'][2]-.01][:,0].mean()
    for j,zz in enumerate((.044,.053,.062,.071)):
        hw_=.0155-.0012*j;pts=[]
        for a in np.linspace(-1,1,14):
            ok,loc,nn,_=ue.ray_cast(Vector((cx+a*hw_,-1,zz+.0018*(a*(1 if j%2 else -1)))),Vector((0,1,0)))
            if ok:pts.append(np.array(loc)+np.array(nn)*.0012)
        if len(pts)==14:LC.append(pts)
    if LC:strands('lace',np.array(LC),.0021,lc,1)
# brows
BR=[]
bh=ez+(.0215 if SEX=='f' else .0185);nb=520
for s in(1,-1):
    for _ in range(nb):
        t=rng.random();xx=ex-.017+t*.047;arch=(.0045 if SEX=='f' else .002)*math.sin(min(1,t*1.15)*math.pi*.72)*1.4-.004*max(0,t-.72)*3
        th=(.0034 if SEX=='f' else .0046)*(1-.7*t)*(.55+.45*min(1,t*6))
        zz=bh+arch+(rng.random()-.5)*2*th
        h=bv.ray_cast(Vector((s*xx,-.5,zz)),Vector((0,1,0)))
        if h[0] is None:continue
        p=np.array(h[0]);d=np.array([s*(.45+.55*t),0,.75*(1-t)-.15]);d/=np.linalg.norm(d);ln=.0062
        pts=[]
        for i in range(5):
            q=p+d*ln*i/4;c,n,dd=cast(q);pts.append(c+n*(.0004+.0006*i/4))
        BR.append(pts)
bmth=mat('brow',(.095,.052,.032) if SEX=='f' else (.03,.018,.012),.7)
strands('brow',np.array(BR),.00022,bmth)
# --- camera, frame 400x700
upp=(672-24)/ztop if SEX=='f' else (676-20)/ztop
top_y=24 if SEX=='f' else 20
PX=lambda v:[round(200+v[0]*upp,1),round(top_y+(ztop-v[2])*upp,1)]
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.type='ORTHO'
cam.ortho_scale=700/upp;cy=ztop+(top_y-350)/upp;co.location=(0,-6,cy);co.rotation_euler=(math.pi/2,0,0)
r=sc.render;r.resolution_x,r.resolution_y={'full':(1120,1960),'fast':(480,840),'face':(700,700),'mask':(560,980),'clay':(280,490)}[MODE]
if MODE=='face':cam.ortho_scale=.42;co.location=(0,-6,ez-.02)
json.dump(dict(upp=upp,info=info,ex=ex,ez=ez,mouth=None if mo is None else mo.tolist(),J={k:PX(v) for k,v in Jb.items() if k in('neck','pelvis') or k.startswith('spine') or (k[:2]=='l-' and any(a in k for a in('shoulder','elbow','l-hand','knee','ankle','upper-leg','clav','scap')))}),open(OUT+f'j_{SEX}.json','w'))
def area(loc,size,e,t,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.shape='RECTANGLE';l.size,l.size_y=size;l.color=c;q=bpy.data.objects.new('a',l);sc.collection.objects.link(q);q.location=loc;q.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
if not MASK:
    area((-2.2,-3.2,2.7),(1.8,2.4),90,(0,0,1.1),(1,.98,.95));area((2.8,-2.2,1.5),(1.4,2.6),20,(0,0,1),(.95,.97,1));area((1.6,2.2,2.4),(.8,1.6),30,(0,0,1.3));area((-1.8,2.2,2.2),(.8,1.6),18,(0,0,1.3))
wo=bpy.data.worlds.new('w');sc.world=wo;wo.use_nodes=True;bg=wo.node_tree.nodes['Background'];bg.inputs[0].default_value=(1,1,1,1);bg.inputs[1].default_value=0 if MASK else .36
r.engine='CYCLES';sc.cycles.samples={'full':220,'fast':32,'face':80,'mask':32,'clay':64}[MODE];sc.cycles.use_denoising=not MASK
if MODE=='clay':
    gm=mat('clay',(.6,.6,.6),.8)
    for ob in list(sc.collection.objects):
        if ob.name.split('.')[0] in('h','brow','lash','eye','lace'):bpy.data.objects.remove(ob)
        elif ob.type=='MESH':
            for i in range(len(ob.data.materials)):ob.data.materials[i]=gm
r.film_transparent=True;sc.view_settings.view_transform='Raw' if MASK else 'Standard'
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=OUT+f'{MODE}_{SEX}.png'
bpy.ops.render.render(write_still=True)
