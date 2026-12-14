// Bake a directionally lit field for the full apartment. RGB holds openness, daylight and artificial light.
// clang++ -std=c++20 -O3 -ffast-math bake.cpp -o bake ; ./bake mesh.bin light.ppm
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <thread>
#include <vector>
#include <chrono>
using namespace std;
const int sizeX=3584;
struct V{
 float x,y,z;
 float operator[](int i)const{return (&x)[i];}
 V operator+(V a)const{return{x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return{x-a.x,y-a.y,z-a.z};}
 V operator*(float b)const{return{x*b,y*b,z*b};}
 V operator*(V a)const{return{x*a.x,y*a.y,z*a.z};}
 V inv()const{return{1/(x+1e-17f),1/(y+1e-17f),1/(z+1e-17f)};}
};
V mn(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V mx(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float len(V a){return sqrtf(dot(a,a));}
V norm(V a){return a*(1/max(1e-12f,len(a)));}
float sat(float a){return max(0.f,min(a,1.f));}
struct Vertex{V p,n;float u,v;};
struct RayTri{V a,e,f,c;};
struct Node{
 V lo,hi;int start,count,left,right;
 bool overlaps(V o,V inv,float d)const{
   V a=(lo-o)*inv,b=(hi-o)*inv,l=mn(a,b),h=mx(a,b);
   return max(max(l.x,l.y),max(l.z,0.f))<=min(min(h.x,h.y),min(h.z,d));
 }
};
vector<RayTri> tris;
vector<Node> tree;
int makeBVH(int a,int b){
 const int i=tree.size(); tree.push_back({});
 V l={1e7f,1e7f,1e7f},h=l*(-1),cl=l,ch=h;
 for(int j=a;j<b;j++){
  const auto&t=tris[j];l=mn(l,t.a+mn(mn(t.e,t.f),{}));h=mx(h,t.a+mx(mx(t.e,t.f),{}));
  cl=mn(cl,t.c);ch=mx(ch,t.c);
 }
 tree[i]={l,h,a,b-a,0,0};
 if(b-a>6){
  V s=ch-cl;int ax=s.x>s.y?0:1; if(s.z>s[ax])ax=2;
  float mid=(cl[ax]+ch[ax])*.5f;
  int split=partition(tris.begin()+a,tris.begin()+b,[&](auto&t){return t.c[ax]<mid;})-tris.begin();
  if(split==b||split==a)split=(a+b)/2;
  int left=makeBVH(a,split),right=makeBVH(split,b);
  tree[i].left=left;tree[i].right=right;
 }
 return i;
}
inline bool hit(V o,V dir,float d){
 int todo[96]={0},k=1;V inv=dir.inv();
 while(k){
  const auto&node=tree[todo[--k]];
  if(!node.overlaps(o,inv,d))continue;
  if(node.left){todo[k++]=node.left;todo[k++]=node.right;continue;}
  for(int i=node.start;i<node.start+node.count;i++){
   const auto&t=tris[i];V p=cross(dir,t.f);float det=dot(p,t.e);if(abs(det)<1e-11f)continue;
   V s=o-t.a;float u=dot(s,p)/det;if(u<0||u>1)continue;
   V q=cross(s,t.e);float v=dot(dir,q)/det;if(v<0||u+v>1)continue;
   float distance=dot(t.f,q)/det;if(distance>.0002f&&distance<d)return true;
  }
 }
 return false;
}
struct Px{V p,n;bool valid;};
constexpr int countPix=sizeX*sizeX;
vector<Px> pix(countPix);
vector<V> result(countPix);
void addTri(Vertex a,Vertex b,Vertex c){
 V e=b.p-a.p,f=c.p-a.p;
 if(len(cross(e,f))>1e-10f)tris.push_back({a.p,e,f,(a.p+b.p+c.p)*(1.f/3)});
 float dx=b.u-a.u,dy=b.v-a.v,sx=c.u-a.u,sy=c.v-a.v,det=dx*sy-dy*sx;
 if(abs(det)<1e-8f)return;
 int x0=ceil(min(a.u,min(b.u,c.u))-.001),x1=floor(max(a.u,max(b.u,c.u))+.001);
 int y0=ceil(min(a.v,min(b.v,c.v))-.001),y1=floor(max(a.v,max(b.v,c.v))+.001);
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
  float r=x-a.u,t=y-a.v,u=(r*sy-t*sx)/det,v=(t*dx-r*dy)/det,w=1-u-v;
  if(min(min(u,v),w)<-.0003f)continue;
  auto&px=pix[x+y*sizeX];px={a.p*w+b.p*u+c.p*v,norm(a.n*w+b.n*u+c.n*v),true};
 }
}
thread_local unsigned seed=1;
float rnd(){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return (seed>>8)*(1.f/16777216);}
float fr(float a){return a-floorf(a);}
float hsh(float x,float y){float z=sinf(x*14.71f+y*51.3f)*7283.f; return fr(z);}
float noise(float x,float y){
 float i=floorf(x),j=floorf(y);x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);
 return (hsh(i,j)*(1-x)+hsh(i+1,j)*x)*(1-y)+(hsh(i,j+1)*(1-x)+hsh(i+1,j+1)*x)*y;
}
int quality=1;
V shade(V p,V n){
 const bool bed=p.x<3.4f;
 if(p.y>2.685f&&n.y>.6f)return{.84f,.29f,.2f};
 if(p.y<-.001||p.y>2.71f||p.z<.008f||p.z>10.271f||p.x<.23f||p.x>6.879f)return{.75f,.16f,.15f};
 if(p.y<=0&&n.y<0)return{.76f,.1f,.15f};
 V o=p+n*.0016f, ax=norm(cross(n,abs(n.z)<.8f?V{0,0,1}:V{1,0,0})),ay=cross(n,ax);
 int ns=12*quality;float ao=0,phi=rnd()*6.283185f;
 for(int k=0;k<ns;k++){
   float f=(k+rnd())/ns;
   V d=(ax*cosf(phi)+ay*sinf(phi))*sqrtf(f)+n*sqrtf(1-f);
   float u=rnd();ao+=!hit(o,d,.022f+.69f*u*u);phi+=2.39996323f;
 }
 ao/=ns;
 float sky=0,lamp=0;
 auto light=[&](V src,V a,V b,float brightness,float blur,int samples,bool cone=false){
  V dir=src-o;if(dot(n,dir)<-.0001f-len(a)-len(b))return 0.f;
  if(cone&&dir.y<0)return 0.f;
  float q=0,start=rnd(),start2=rnd();
  for(int i=0;i<samples;i++){
    V d=dir+a*(2*fr(start+.75487766f*i)-1)+b*(2*fr(start2+.569840296f*i)-1);
    float dis=len(d),cosine=dot(n,d)/dis;
    if(cosine<=0)continue;
    if(!hit(o,d*(1/dis),dis-.012f))q+=cosine/(blur+dis*dis)*(cone?max(0.f,d.y/dis):1.f);
  }
  return brightness*q/samples;
 };
 if((p.z<5.06f&&p.x>3.39f)||p.z>7.79f){
   bool north=p.z<5.06f, bath=p.x<3.42f;
   V win=north?V{5.09f,1.64f,.16f}:bath?V{2.60f,1.875f,9.99f}:V{5.63f,1.626f,9.99f};
   float w=north?1.52f:bath?.285f:.392f,h=north?.745f:bath?.396f:.55f;
   sky=light(win,{w,0,0},{0,h,0},north?5.7f:bath?1.34f:2.40f,.71f,quality*9);
   if(north){
     lamp=light({5.08,2.55,3.06},{.3,0,0},{0,0,.3},1.47,.72,quality*5)
       +light({6.453,1.018,2.056},{.082,0,0},{0,0,.056},.32,.058,quality*5);
     if(p.z<2.98f)lamp+=light({5.13,2.54,.69},{.13,0,0},{0,0,.14},1.04,.49,quality*5);
   }else if(bath){
     lamp=light({2.75,2.56,8.85},{.14,0,0},{0,0,.32},1.14,.58,quality*6)
      +light({2.049,1.108,8.755},{0,0,.382},{0,.019,0},.157,.081,quality*6)
      +light({2.052,1.874,8.755},{0,0,.401},{0,.02,0},.155,.074,quality*4);
   }else{
     lamp=light({5.25,2.57,8.85},{.3,0,0},{0,0,.27},1.37,.75,quality*5)
       +light({3.976,2.57,8.59},{.16,0,0},{0,0,.31},.825,.69,quality*5)
       +light({6.307,1.42,9.26},{.05,0,0},{0,0,.47},.61,.219,quality*7,true);
   }
   V sun=north?V{-.535f,.48f,-1}:V{-.6f,.712f,1};
   float t=(win.z-p.z)/sun.z;
   V q=p+sun*t-win;
   float fade=sat((w-abs(q.x))*15)*sat((h-abs(q.y))*12);
   if(fade>0&&dot(n,sun)>0&&t>0){
      float leaf=sat(.74f*noise(q.x*9,q.y*8)+.60f*noise(q.x*32,q.y*24)-.22f);
      float a=0;int nsun=quality*4;
      for(int k=0;k<nsun;k++){
        V d=sun+V{rnd()-.5f,rnd()-.5f,0}*.055f;
        a+=!hit(o,norm(d),t*len(d)-.016f);
      }
      sky+=a/nsun*dot(n,norm(sun))*fade*(.46f+1.86f*leaf);
   }
   return {ao,sky,lamp};
 }
 if(bed){
   sky=light({1.65,1.67,3.37},{.695,0,0},{0,.716,0},3.18,.58,quality*10);
   lamp=light({.42,.805,4.247},{.094,0,0},{0,.079,.043},.275,.067,quality*6)
       +light({1.827,2.46,5.725},{.63,0,0},{0,0,.63},.386,.68,quality*4);
 }else{
   sky=light({4.415,1.735,7.44},{.39,0,0},{0,.78,0},2.53,.74,quality*8);
   lamp=light({5.274,1.983,6.634},{.12,0,0},{0,0,.12},1.60,.27,quality*7,true)
       +light({5.274,2.295,6.634},{.18,0,0},{0,0,.10},.245,.38,quality*3)
       +light({4.1,2.50,7.3},{.23,0,0},{0,0,.4},.41,.6,quality*3);
   if(p.z<5.64f&&p.x>4.5f&&p.y>.82f&&p.y<2.10f){
     int col=(p.x<5.32?0:(p.x<5.99?1:2));
     lamp+=light({4.995f+.663f*col,p.y<1.48?1.456f:2.056f,5.15f},{.293,0,0},{0,0,.012},.184,.072,quality*9,true);
   }
 }
 // Soft, partially screened daylight. Project leaves in the plane of the window.
 V sun=bed?V{.644f,.532f,-1}:V{-.87f,.612f,1};
 float t=bed?(p.z-3.36f):(7.57f-p.z);
 V aperture=p+sun*t;
 float u=aperture.x,v=aperture.y;
 float fade=bed?sat((.785f-abs(u-1.65f))*11)*sat((.80f-abs(v-1.645f))*9):
  sat((.606f-abs(u-6.19f))*7)*sat((1.03f-abs(v-1.65f))*7);
 if(fade>0&&dot(n,sun)>0&&t>0){
   float leaves= .50f*noise(u*10+v*3,v*14-u*1.5)+.36f*noise(u*28,v*29)+.14f*noise(u*61,v*56);
   float l=sat((leaves-.22f)*2.40f);
   float a=0;int samples=quality*3;
   for(int j=0;j<samples;j++){
     V d=sun+V{rnd()-.5f,rnd()-.5f,0}*.073f;
     a+=!hit(o,norm(d),t*len(d)-.015f);
   }
   sky+=a/samples*dot(n,norm(sun))*fade*(.117f+1.14f*l);
 }
 return {ao,sky,lamp};
}
int main(int argc,char**argv){
 if(argc<3)return 1;
 if(argc>3)quality=max(1,atoi(argv[3]));
 auto start=chrono::steady_clock::now();auto file=fopen(argv[1],"rb");
 if(!file)return 2;
 Vertex tri[3];while(fread(tri,sizeof(Vertex),3,file)==3)addTri(tri[0],tri[1],tri[2]);
 fclose(file);makeBVH(0,tris.size());fprintf(stderr,"%zu triangles, %zu nodes\n",tris.size(),tree.size());
 atomic<int> next(0);vector<thread> workers;
 for(int k=0;k<8;k++)workers.emplace_back([&](){
    for(;;){
      int row=next.fetch_add(1);if(row>=sizeX)break;
      if(row%256==0)fprintf(stderr,"%d of %d in %.2fs\n",row,sizeX,chrono::duration<double>(chrono::steady_clock::now()-start).count());
      for(int i=row*sizeX;i<(row+1)*sizeX;i++){
        const auto&a=pix[i];seed=(i+1022)*2654435761u;if(a.valid)result[i]=shade(a.p,a.n);
      }
    }
 });
 for(auto&t:workers)t.join();
 // Joint bilateral denoise with a normal cutoff and small bleed into padding.
 vector<V> filtered(countPix);
 for(int i=0;i<countPix;i++){
   const auto&a=pix[i];if(!a.valid)continue;
   V s={};float weight=0;
   for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
     int j=i+y*sizeX+x;const auto&b=pix[j];if(!b.valid)continue;
     float nd=dot(a.n,b.n),dist=dot(a.p-b.p,a.p-b.p);
     if(nd<.72f||dist>.004f)continue;
     float w=expf(-.25f*(x*x+y*y)-dist*420-14*(1-nd));
     s=s+result[j]*w;weight+=w;
   }
   filtered[i]=weight>0?s*(1.f/weight):result[i];
 }
 for(int round=0;round<3;round++){
   vector<int> changed;
   for(int i=sizeX;i<countPix-sizeX;i++){
     if(pix[i].valid)continue;
     V s={};int n=0;
     for(auto k:{-sizeX,1,sizeX,-1})if(pix[i+k].valid){s=s+filtered[i+k];n++;}
     if(n){filtered[i]=s*(1.f/n);changed.push_back(i);}
   }
   for(int i:changed)pix[i].valid=true;
 }
 FILE*dst=fopen(argv[2],"wb");fprintf(dst,"P6\n%d %d\n255\n",sizeX,sizeX);
 for(const V&v:filtered){
  fputc(int(255*sat(v.x)+.5f),dst);fputc(int(255*sqrtf(sat(v.y*.25f))+.5f),dst);fputc(int(255*sqrtf(sat(v.z*.25f))+.5f),dst);
 }
 fclose(dst);fprintf(stderr,"done %.2fs\n",chrono::duration<double>(chrono::steady_clock::now()-start).count());
}
