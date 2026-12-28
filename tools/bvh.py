import sys,re,numpy as np
def load(p):
    L=open(p).read().split('\n'); J=[];st=[];i=0;end=False
    while not L[i].startswith('MOTION'):
        t=L[i].split()
        if t:
            if t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1,ch=[])); cur=len(J)-1; end=False
            elif t[0]=='End': end=True
            elif t[0]=='{': st.append(cur)
            elif t[0]=='}': st.pop(); end=False
            elif t[0]=='OFFSET' and not end: J[cur]['o']=np.array(list(map(float,t[1:4])))
            elif t[0]=='CHANNELS': J[cur]['ch']=t[2:]
        i+=1
    D=np.array([list(map(float,l.split())) for l in L[i+3:] if l.strip()])
    return J,D
def rot(ax,a):
    c,s=np.cos(a),np.sin(a);R=np.zeros((len(a),3,3));o,z=np.ones_like(a),np.zeros_like(a)
    R[:]=0
    if ax=='X': m=[[o,z,z],[z,c,-s],[z,s,c]]
    if ax=='Y': m=[[c,z,s],[z,o,z],[-s,z,c]]
    if ax=='Z': m=[[c,-s,z],[s,c,z],[z,z,o]]
    return np.moveaxis(np.array(m),2,0)
def fk(J,D):
    k=0;P={};R={};n=len(D)
    for j in J:
        pos=np.tile(j['o'],(n,1));r=np.tile(np.eye(3),(n,1,1))
        for c in j['ch']:
            v=D[:,k];k+=1
            if c.endswith('position'): pos[:,'XYZ'.index(c[0])]+=v
            else: r=r@rot(c[0],np.radians(v))
        if j['p']<0: P[j['n']]=pos;R[j['n']]=r
        else:
            q=J[j['p']]['n'];P[j['n']]=P[q]+np.einsum('nij,nj->ni',R[q],pos);R[j['n']]=R[q]@r
    return P,R
