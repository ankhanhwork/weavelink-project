# Builds one collar mask per turntable photo (polo-spin-v1): the collar traced on the front photo and found by watershed
# on the back and side photos is lifted onto the carved body (section.json), turned to each photo's angle, then snapped
# to the photo's own edges by watershed. Usage: python build_collar.py <set folder> <front_poly.json> <out folder> [preview frames]
import json,sys,math,base64,os,numpy as np,cv2
from PIL import Image
SET,POLY,OUT=sys.argv[1],sys.argv[2],sys.argv[3]
fr=json.load(open(f'{SET}/white/frames.json'));sec=json.load(open(f'{SET}/section.json'))
R=np.frombuffer(base64.b64decode(sec['rows']),dtype=np.uint16).reshape(-1,sec['angles'])/4;AX=sec['axis'];M=sec['angles']
F=-np.pi+2*np.pi*np.arange(M+1)/M
def surf(row,ang):
  r=R[max(0,min(R.shape[0]-1,int(round(row))))];r=np.append(r,r[0]);X=r*np.sin(F);Z=r*np.cos(F);t=math.radians(ang);c,s=math.cos(t),math.sin(t)
  return X*c+Z*s,-X*s+Z*c
def depth(row,ang,sx):
  P,W=surf(row,ang);best=-1e9
  a,b=P[:-1],P[1:];idx=np.where(((a-sx)*(b-sx)<=0)&(a!=b))[0]
  for i in idx: best=max(best,W[i]+(W[i+1]-W[i])*(sx-a[i])/(b[i]-a[i]))
  return best
def img(i):return np.array(Image.open(f'{SET}/white/{i:02d}.webp').convert('RGB'))
def matte(i):return np.array(Image.open(f'{SET}/white/m{i:02d}.png').convert('L'))>128
def ang(i):return fr['frames'][i].get('angle',i*5)
def dyf(i):return fr['frames'][i]['top']-fr['frames'][0]['top']
def snap(i,guide,inner=3,outer=4):
  m=matte(i);g=guide.astype(np.uint8)&m
  mk=np.zeros(m.shape,np.int32);mk[~m]=1
  mk[m&(cv2.dilate(g,np.ones((2*outer+1,2*outer+1),np.uint8))==0)]=2
  mk[cv2.erode(g,np.ones((2*inner+1,2*inner+1),np.uint8))>0]=3
  gray=cv2.cvtColor(img(i),cv2.COLOR_RGB2GRAY);cl=cv2.createCLAHE(4.0,(8,8)).apply(gray);sh=cv2.addWeighted(cl,2.0,cv2.GaussianBlur(cl,(0,0),3),-1.0,0)
  ws=cv2.watershed(cv2.cvtColor(sh,cv2.COLOR_GRAY2BGR),mk);c=((ws==3)&m).astype(np.uint8)
  c=cv2.morphologyEx(c,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));c=cv2.morphologyEx(c,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
  n,lab,st,_=cv2.connectedComponentsWithStats(c)
  return (lab==1+np.argmax(st[1:,cv2.CC_STAT_AREA])).astype(np.uint8) if n>1 else c
# Source views: the traced front, and back/side masks from watershed around the old ring model.
src={}
traced=json.load(open(POLY))
# 315° and 285° mirror the traced 45° and 75° views (the polo is symmetric about its placket)
for k,v in list(traced.items()):
  if k!='0':traced[str(72-int(k))]=[[2*AX-x,y] for x,y in v]
for k,v in traced.items():
  poly=np.zeros((720,720),np.uint8);cv2.fillPoly(poly,[np.array(v,np.int32)],1);src[int(k)]=snap(int(k),poly&matte(int(k)),inner=4,outer=3) if k!='0' else poly&matte(0)
old={int(k):v for k,v in json.load(open(os.path.join(os.path.dirname(__file__),'collar-seed.json'))).items()}  # the first ring model's collar on the side and back photos
for i in (18,36,54):
  band=np.zeros((720,720),np.uint8)
  for q in old[i]: cv2.fillPoly(band,[np.array(q,np.int32)],1)
  src[i]=snap(i,band&matte(i),inner=2,outer=18)
pts=[];srcang=[]
for i,mk in src.items():
  ys,xs=np.where(mk[::2,::2]);ys=ys*2;xs=xs*2;a=math.radians(ang(i));c,s=math.cos(a),math.sin(a)
  for y,x in zip(ys,xs):
    sx=x-AX;w=depth(y-dyf(i),ang(i),sx)
    if w<-1e8:continue
    pts.append((sx*c-w*s,y-dyf(i),sx*s+w*c));srcang.append(ang(i))
P=np.array(pts);SA=np.array(srcang);print(len(P),'points')
os.makedirs(OUT,exist_ok=True)
prev=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else []
tiles=[]
for i in range(len(fr['frames'])):
  # each photo takes its collar from the nearest traced or found view (within 50°), so a side view's collar is not pushed onto the front shoulders
  dist={v:abs((v-ang(i)+540)%360-180) for v in set(SA.tolist())};best=min(dist.values());pick=[v for v,d in dist.items() if d<=best+1]
  # a tie (e.g. 45°) takes the hand-traced front, else the back: the side views were found automatically and are less exact
  hand=[ang(int(k)) for k in traced];pick=[v for v in pick if v in hand] or ([180] if 180 in pick else pick)
  near=np.isin(SA,pick)
  a=math.radians(ang(i));c,s=math.cos(a),math.sin(a);sx=P[:,0]*c+P[:,2]*s;w=-P[:,0]*s+P[:,2]*c;y=P[:,1]+dyf(i)
  g=np.zeros((720,720),np.uint8)
  for X,Y,W in zip(sx[near],y[near],w[near]):
    # collar points are not hidden by the body: the far half of the collar stands above the neck opening
    if True:cv2.rectangle(g,(int(X+AX)-1,int(Y)-1),(int(X+AX)+1,int(Y)+1),1,-1)
  g=cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
  # the top of the silhouette around the neck is always collar (the back of the collar rises above the neck opening)
  top=fr['frames'][i]['top'];g[:top+16,int(AX)-110:int(AX)+110]=1;g&=matte(i).astype(np.uint8)
  c2=snap(i,g)
  # smooth the watershed's pixel steps: fill small notches, round the outline, keep a soft (anti-aliased) edge inside the shirt
  c2=cv2.morphologyEx(c2,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
  c2=(cv2.GaussianBlur(c2.astype(np.float32),(0,0),2.0)>.5).astype(np.float32)
  soft=(cv2.GaussianBlur(c2,(0,0),.8)*255*matte(i)).astype(np.uint8)
  Image.fromarray(soft).save(f'{OUT}/c{i:02d}.png',optimize=True);c2=(soft>127).astype(np.uint8)
  if i in prev:
    o=img(i).copy();o[c2>0]=(o[c2>0]*0.3+np.array([20,40,120])*0.7).astype(np.uint8);tiles.append(Image.fromarray(o).crop((160,20,560,280)).resize((600,390)))
if tiles:
  s2=Image.new('RGB',(1800,390*((len(tiles)+2)//3)),'white')
  for k,t in enumerate(tiles): s2.paste(t,((k%3)*600,(k//3)*390))
  s2.save('collar_build.png')
