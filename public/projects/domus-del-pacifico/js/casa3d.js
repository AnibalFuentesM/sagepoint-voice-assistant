/* Domus del Pacífico: modelo 3D a escala, en metros, con las mismas coordenadas del plano.
   x: de la calle (0) al huerto (35) · p: de oriente (0) a poniente (13) · h: altura sobre la calle.
   Necesita THREE (r160, UMD). Uso: var casa = Casa3D.crear(THREE, {movil:false}); casa.canvas va a la página. */
window.Casa3D=(function(){
'use strict';

/* ---------- utilidades ---------- */
var PISO=0.6, RAD=Math.PI/180;
function lim(v,a,b){return Math.max(a,Math.min(b,v));}
function suave(t){t=lim(t,0,1);return t*t*(3-2*t);}
function sale(t){t=lim(t,0,1);return 1-Math.pow(1-t,3);}
function mez(a,b,t){return a+(b-a)*t;}
function azar(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function rest(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function sum(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
function por(a,k){return [a[0]*k,a[1]*k,a[2]*k];}
function cruz(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function pto(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function uni(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}

/* ---------- sol: posición para la costa sur de Guatemala (14.05° N, 90.9° O, UTC−6) ---------- */
var LAT=14.05*RAD, LON=-90.9;
function sol(dia,hora){
  var g=2*Math.PI/365*(dia-1+(hora-12)/24);
  var eot=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  var d=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  var H=(hora*60+eot+4*(LON+90)-720)/4*RAD;
  var alt=Math.asin(Math.sin(LAT)*Math.sin(d)+Math.cos(LAT)*Math.cos(d)*Math.cos(H));
  var az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(LAT)-Math.tan(d)*Math.cos(LAT))+Math.PI;
  return {alt:alt/RAD,az:(az/RAD+360)%360,decl:d/RAD};
}
/* vector hacia el sol en ejes del modelo; frente = rumbo al que mira la calle (0 norte, 90 este, 180 sur, 270 oeste) */
function rumbo(az,alt,frente){var c=Math.cos(alt*RAD);
  return [c*Math.cos((az-frente-180)*RAD),Math.sin(alt*RAD),c*Math.cos((az-frente-270)*RAD)];}

/* ---------- acumulador de geometría: junta todo por material ---------- */
function Grupo(){
  var b={};
  function de(m){return b[m]||(b[m]={p:[],n:[],u:[],c:[],a:[],e:[]});}
  /* cuándo y cómo entra cada pieza: [inicio, duración, altura, modo] y el punto desde el que crece */
  var nac=[-1,1,0,0],cen=[0,0,0],conNac=false,EJE=null,OFF=[0,0],rv=azar(77);
  function v(q,a,n,u,w,c){q.p.push(a[0],a[1],a[2]);q.n.push(n[0],n[1],n[2]);q.u.push(u,w);q.c.push(c[0],c[1],c[2]);q.a.push(nac[0],nac[1],nac[2],nac[3]);q.e.push(cen[0],cen[1],cen[2]);}
  function uvm(a,n){var x=Math.abs(n[0]),y=Math.abs(n[1]),z=Math.abs(n[2]);
    return y>=x&&y>=z?[a[0],a[2]]:x>=z?[a[2],a[1]]:[a[0],a[1]];}
  var BL=[1,1,1];
  function uvE(a,n){return EJE?[pto(a,EJE[0])+OFF[0],pto(a,EJE[1])+OFF[1]]:uvm(a,n);}
  var g={
    b:b,
    /* modo 0: sube h metros desde abajo · 1: crece desde c · 2 a 3: baja a su lugar y se levanta con los techos (la fracción da el turno) · 3: baja a su lugar */
    nace:function(ini,dur,h,m,c){if(ini===undefined){nac=[-1,1,0,0];cen=[0,0,0];return;}conNac=true;nac=[ini,dur,h||0,m||0];cen=c||[0,0,0];},
    tri:function(m,a,c,d,n,col,na,nc,nd){var q=de(m);col=col||BL;
      var k=cruz(rest(c,a),rest(d,a));if(!n)n=uni(k);else if(pto(k,n)<0){var t=c;c=d;d=t;t=nc;nc=nd;nd=t;}
      var ua=uvE(a,n),uc=uvE(c,n),ud=uvE(d,n);
      v(q,a,na||n,ua[0],ua[1],col);v(q,c,nc||n,uc[0],uc[1],col);v(q,d,nd||n,ud[0],ud[1],col);},
    quad:function(m,a,c,d,e,n,col){if(!n)n=uni(cruz(rest(c,a),rest(d,a)));
      if(m==='madera'){var e1=rest(c,a),e2=rest(e,a),l=uni(pto(e1,e1)>=pto(e2,e2)?e1:e2);EJE=[l,uni(cruz(n,l))];}
      g.tri(m,a,c,d,n,col);g.tri(m,a,d,e,n,col);EJE=null;},
    /* cuadro con coordenadas de imagen propias */
    quadU:function(m,a,c,d,e,n,col,uv){var q=de(m),P=[a,c,d,e],o=pto(cruz(rest(c,a),rest(d,a)),n)<0?[0,2,1,0,3,2]:[0,1,2,0,2,3];o.forEach(function(i){v(q,P[i],n,uv[i][0],uv[i][1],col||BL);});},
    /* cojín o loza: caja de esquinas redondas; e va de .2 (canto apenas suave) a .6 (muy mullido) */
    blando:function(m,x0,x1,p0,p1,h0,h1,col,e){e=e===undefined?.3:e;var q=de(m),c=[(x0+x1)/2,(h0+h1)/2,(p0+p1)/2],s=[(x1-x0)/2,(h1-h0)/2,(p1-p0)/2],mi=Math.min(s[0],s[1],s[2]),k=mi<.03?2:3,ba=mi*Math.min(1,e*2);col=col||BL;
      var r=s.map(function(z){return Math.min(z,Math.max(ba,z*(e-.3)*2));}),A=[],i,j;
      function pt(la,sy,lo,sx,sz){var d=[Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo)];return {P:[c[0]+sx*(s[0]-r[0])+d[0]*r[0],c[1]+sy*(s[1]-r[1])+d[1]*r[1],c[2]+sz*(s[2]-r[2])+d[2]*r[2]],n:uni([d[0]/r[0],d[1]/r[1],d[2]/r[2]])};}
      var lat=[],lon=[],H=Math.PI/2;for(i=0;i<=k;i++)lat.push([-H+H*i/k,-1]);for(i=0;i<=k;i++)lat.push([H*i/k,1]);
      [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(function(o,z){for(i=0;i<=k;i++)lon.push([z*H+H*i/k,o[0],o[1]]);});lon.push(lon[0]);
      var E0=[[1,1],[-1,1],[-1,-1],[1,-1]];[1,-1].forEach(function(o){if(s[0]-r[0]<1e-4||s[2]-r[2]<1e-4)return;var K=E0.map(function(z){return [c[0]+z[0]*(s[0]-r[0]),c[1]+o*s[1],c[2]+z[1]*(s[2]-r[2])];});g.quad(m,K[0],K[1],K[2],K[3],[0,o,0],col);});
      for(i=0;i<lat.length;i++){A.push([]);for(j=0;j<lon.length;j++)A[i].push(pt(lat[i][0],lat[i][1],lon[j][0],lon[j][1],lon[j][2]));}
      for(i=0;i<lat.length-1;i++)for(j=0;j<lon.length-1;j++){var a=A[i][j],b1=A[i][j+1],c1=A[i+1][j+1],d1=A[i+1][j];
        [[a,c1,b1],[a,d1,c1]].forEach(function(t){var n=cruz(rest(t[1].P,t[0].P),rest(t[2].P,t[0].P));if(pto(n,n)<1e-14)return;if(pto(n,t[0].n)<0)t.reverse();t.forEach(function(w){var u=uvm(w.P,w.n);v(q,w.P,w.n,u[0],u[1],col);});});}},
    /* ocho vértices: cuatro abajo y cuatro arriba en el mismo orden */
    hexa:function(m,q,col,oc){var c=[0,0,0];if(m==='madera')OFF=[rv()*1.7,rv()*.42];q.forEach(function(a){c=sum(c,por(a,1/8));});
      [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]].forEach(function(f){
        var a=q[f[0]],d=q[f[1]],e=q[f[2]],h=q[f[3]];
        var n=uni(cruz(rest(e,a),rest(h,d))),mid=por(sum(sum(a,d),sum(e,h)),1/4);
        if(pto(n,rest(mid,c))<0)n=por(n,-1);
        g.quad(m,a,d,e,h,n,col);if(oc)oc.push([a,d,e],[a,e,h]);});},
    caja:function(m,x0,x1,p0,p1,h0,h1,col,oc){g.hexa(m,[[x0,h0,p0],[x1,h0,p0],[x1,h0,p1],[x0,h0,p1],[x0,h1,p0],[x1,h1,p0],[x1,h1,p1],[x0,h1,p1]],col,oc);},
    piso:function(m,x0,x1,p0,p1,h,col){g.quad(m,[x0,h,p0],[x1,h,p0],[x1,h,p1],[x0,h,p1],[0,1,0],col);},
    /* viga entre dos puntos, de ancho w y alto a */
    viga:function(m,A,B,w,a,col){var d=uni(rest(B,A)),l=uni(cruz(d,[0,1,0]));if(Math.abs(d[1])>.99)l=[1,0,0];var s=cruz(l,d);
      l=por(l,w/2);s=por(s,a/2);var q=[];
      [[A,-1],[B,-1],[B,1],[A,1]].forEach(function(e){q.push(sum(rest(e[0],s),por(l,e[1])));});
      [[A,-1],[B,-1],[B,1],[A,1]].forEach(function(e){q.push(sum(sum(e[0],s),por(l,e[1])));});
      g.hexa(m,q,col);},
    /* pieza torneada: perfil [[radio, altura]...] */
    torno:function(m,x,p,per,seg,col){for(var i=0;i<per.length-1;i++){var r0=per[i][0],h0=per[i][1],r1=per[i+1][0],h1=per[i+1][1];
      var dh=h1-h0,dr=r1-r0,L=Math.hypot(dh,dr)||1;
      for(var k=0;k<seg;k++){var a=k/seg*2*Math.PI,b2=(k+1)/seg*2*Math.PI,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b2),sb=Math.sin(b2);
        var na=[ca*dh/L,-dr/L,sa*dh/L],nb=[cb*dh/L,-dr/L,sb*dh/L],nm=uni(sum(na,nb));if(m==='madera')EJE=[[0,1,0],[-sa,0,ca]];
        var A=[x+r0*ca,h0,p+r0*sa],B=[x+r0*cb,h0,p+r0*sb],C=[x+r1*cb,h1,p+r1*sb],D=[x+r1*ca,h1,p+r1*sa];
        if(r0>1e-4)g.tri(m,A,B,C,nm,col,na,nb,nb);if(r1>1e-4)g.tri(m,A,C,D,nm,col,na,nb,na);}}EJE=null;},
    bola:function(m,x,h,p,r,col,ry){var per=[];for(var i=0;i<=8;i++){var a=-Math.PI/2+i/8*Math.PI;per.push([Math.cos(a)*r,h+Math.sin(a)*(ry||r)]);}g.torno(m,x,p,per,14,col);},
    /* hilera de tejas de barro: media caña de A a B; s = vector lateral */
    teja:function(A,B,s,r,fila){var q=de('teja'),d=rest(B,A),L=Math.hypot(d[0],d[1],d[2]),up=uni(cruz(s,uni(d)));if(up[1]<0)up=por(up,-1);
      var N=6,pr=null;for(var i=0;i<=N;i++){var a=Math.PI*i/N,n=sum(por(s,Math.cos(a)),por(up,Math.sin(a))),o=por(n,r),u=(fila*5%16+i/N)/16;
        var P0=sum(A,o),P1=sum(B,o);
        if(pr){var C=[1,1,1];var w0=(fila*7%16)/16,w1=w0+L/(0.42*16);
          var T1=[[pr.P0,pr.n,pr.u,w0],[P0,n,u,w0],[P1,n,u,w1]],T2=[[pr.P0,pr.n,pr.u,w0],[P1,n,u,w1],[pr.P1,pr.n,pr.u,w1]];
          [T1,T2].forEach(function(t){var k=cruz(rest(t[1][0],t[0][0]),rest(t[2][0],t[0][0]));if(pto(k,n)<0)t.reverse();
            t.forEach(function(e){v(q,e[0],e[1],e[2],e[3],C);});});}
        pr={P0:P0,P1:P1,n:n,u:u};}},
    /* follaje: nube de hojas sueltas con normales hacia afuera */
    hojas:function(x,h,p,rx,rh,rp,n,tam,cols,rnd){var q=de('hoja');for(var i=0;i<n;i++){
      var t=rnd()*2*Math.PI,z=rnd()*2-1,s=Math.sqrt(1-z*z),k=Math.pow(rnd(),.45),o=[s*Math.cos(t),z,s*Math.sin(t)];
      var c=[x+o[0]*rx*k,h+o[1]*rh*k,p+o[2]*rp*k],a=uni([rnd()-.5,rnd()-.5,rnd()-.5]),e=uni(cruz(a,[rnd()-.5,rnd()-.5,rnd()-.5]));
      var w=tam*(.6+rnd()*.8);a=por(a,w);e=por(e,w*.55);var nn=uni(sum(o,[0,.55,0]));
      var cc=cols[Math.floor(rnd()*cols.length)],lu=(.55+.45*k)*(.8+rnd()*.35);cc=por(cc,lu);
      var A=sum(c,a),B=sum(c,e),C=rest(c,a),D=rest(c,e);
      [A,B,C,A,C,D].forEach(function(P){v(q,P,nn,0,0,cc);});}},
    /* hoja larga arqueada (plátano, palma) */
    fronda:function(o,az,lar,sube,cae,ancho,seg,cols,rnd,rasgada){var q=de('hoja'),dx=Math.cos(az),dz=Math.sin(az),lx=-dz,lz=dx,ant=null;
      for(var i=0;i<=seg;i++){var t=i/seg,r=lar*t,P=[o[0]+dx*r*(1-.18*t),o[1]+sube*t*1.6-cae*t*t,o[2]+dz*r*(1-.18*t)];
        var w=ancho*Math.sin(Math.PI*Math.min(1,.12+t*.9));
        if(ant){var col=por(cols[Math.floor(rnd()*cols.length)],.8+rnd()*.3);
          if(rasgada){[-1,1].forEach(function(s){var pun=[P[0]+lx*w*s+dx*.22*lar/5,P[1]-w*.55,P[2]+lz*w*s+dz*.22*lar/5];
              var A=ant.P,B=[mez(ant.P[0],P[0],.72),mez(ant.P[1],P[1],.72),mez(ant.P[2],P[2],.72)];
              [A,B,pun].forEach(function(e){v(q,e,uni([dx*.2+lx*s*.3,1,dz*.2+lz*s*.3]),0,0,col);});});}
          else{[-1,1].forEach(function(s){var a1=[ant.P[0]+lx*ant.w*s,ant.P[1]-ant.w*.25,ant.P[2]+lz*ant.w*s],b1=[P[0]+lx*w*s,P[1]-w*.25,P[2]+lz*w*s],n=uni([lx*s*.4,1,lz*s*.4]);
              [ant.P,a1,b1,ant.P,b1,P].forEach(function(e){v(q,e,n,0,0,col);});});}}
        ant={P:P,w:w};}},
    listo:function(T,mats,sinSombra){var G=new T.Group();Object.keys(b).forEach(function(m){var q=b[m];if(!q.p.length)return;
      var ge=new T.BufferGeometry(),at=function(k,l,n){ge.setAttribute(k,new T.Float32BufferAttribute(l,n));};at('position',q.p,3);at('normal',q.n,3);at('uv',q.u,2);at('color',q.c,3);
      if(conNac){at('na',q.a,4);at('ce',q.e,3);}
      var me=new T.Mesh(ge,mats[m]);me.name=m;me.castShadow=!sinSombra&&m!=='vidrio'&&m!=='luz';me.receiveShadow=true;if(conNac){me.customDepthMaterial=mats._sombra;me.frustumCulled=false;}if(m==='vidrio')me.renderOrder=3;G.add(me);});b={};g.b=b;return G;}
  };
  return g;
}

/* ---------- colores (sRGB → lineal) ---------- */
function hx(s){var n=parseInt(s.slice(1),16);return [n>>16&255,n>>8&255,n&255].map(function(c){c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);});}
var C={madera:hx('#8f6240'),oscura:hx('#63422b'),gris:hx('#8d8a84'),pino:hx('#a98058'),lino:hx('#d9cfbd'),blanco:hx('#efe9de'),negro:hx('#17191a'),rojo:hx('#a3321f'),teal:hx('#2b8794'),
  plata:hx('#a9adaf'),luz:hx('#ffd9a0'),crema:hx('#e6dcc6'),indigo:hx('#2c4160'),terra:hx('#b0563a'),mostaza:hx('#c08a35'),paja:hx('#c2a06c'),
  verde:[hx('#4f7a33'),hx('#3f6a2c'),hx('#6a9440'),hx('#345a28')],palma:[hx('#3f6b2a'),hx('#527d31'),hx('#315623')],
  bugan:[hx('#c21f8a'),hx('#d63a9e'),hx('#a5157a'),hx('#e25bb0')],flor:[hx('#c21f8a'),hx('#4f7a33')]};
/* ---------- la casa, armada desde las medidas del plano ----------
   op.callejon: el ala de dormitorios se separa 0.90 m del muro poniente.
   op.terraza: losa mirador sobre cocina, despensa y lavandería. */
function casa(op){
  var s=op.callejon?0.9:0, pz=op.callejon?0.45:0; // corrimiento del ala y de la piscina
  var solidos=[],tapa=[],cubre=[],lam=[],esp=[],oc=[],g={},k,x;
  ['podio','muroP','frente','ala','fondo','cols','perg','tFrente','tAla','tFondo','mueb','puertas','lamp'].forEach(function(q){g[q]=Grupo();});
  var MED={}; // medidas para comprobar contra la tabla

  /* huella de lo que estorba al caminar; h: altura sobre el piso (9 = muro) */
  function bloquea(x0,x1,p0,p1,h){solidos.push([x0,x1,p0,p1,h===undefined?9:h]);}
  /* los muros salen del piso en ola, de la calle al huerto */
  ['muroP','frente','ala','fondo'].forEach(function(q){g[q].sube=1.01;});
  /* muro con vanos. eje 'x': corre en x y ocupa p∈[c,c+t]; eje 'p': corre en p y ocupa x∈[c,c+t].
     alto: función de la coordenada que corre. vanos: [desde, hasta, alféizar, dintel] */
  function muro(G,m,eje,c,t,a0,a1,hb,alto,vanos){
    vanos=vanos||[];var i,z;if(m==='cal'){var bajo=alto;alto=function(u){return bajo(u)+.1;};hb-=.03;}
    var P=eje==='x'?function(u,h,w){return [u,h,w];}:function(u,h,w){return [w,h,u];};
    function vano(u){return vanos.filter(function(q){return u>q[0]&&u<q[1];})[0];}
    function orden(l){return l.filter(function(q){return q>=a0-1e-6&&q<=a1+1e-6;}).sort(function(a,b){return a-b;}).filter(function(q,j,y){return !j||q-y[j-1]>1e-4;});}
    var cor=[a0,a1];vanos.forEach(function(q){cor.push(q[0],q[1]);});cor=orden(cor);
    for(i=0;i<cor.length-1;i++){var v=vano((cor[i]+cor[i+1])/2),r=eje==='x'?[cor[i],cor[i+1],c,c+t]:[c,c+t,cor[i],cor[i+1]];
      if(!v||v[2]>hb+.45){bloquea(r[0],r[1],r[2],r[3]);tapa.push(r.concat(v?(v[3]-v[2])/2.4:0));}}
    var fino=cor.slice();for(z=Math.ceil(a0/1.25)*1.25;z<a1;z+=1.25)if(!cor.some(function(q){return Math.abs(q-z)<.3;}))fino.push(z);
    fino=orden(fino);
    for(i=0;i<fino.length-1;i++){var u0=fino[i],u1=fino[i+1],um=(u0+u1)/2,w=vano(um);
      var tr=w?[[hb,w[2],hb,w[2]],[w[3],alto(u0),w[3],alto(u1)]]:[[hb,alto(u0),hb,alto(u1)]];
      if(G.sube)G.nace(G.sube+.55*lim((eje==='x'?um:c)/35,0,1),.4,Math.max(alto(u0),alto(u1))+.1);
      tr.forEach(function(r){if(r[1]-r[0]<.035&&r[3]-r[2]<.035)return;
        G.hexa(m,[P(u0,r[0],c),P(u1,r[2],c),P(u1,r[2],c+t),P(u0,r[0],c+t),P(u0,r[1],c),P(u1,r[3],c),P(u1,r[3],c+t),P(u0,r[1],c+t)],null,oc);});}
    if(G.sube)G.nace();}
  function cte(h){return function(){return h;};}
  var LOSA=0.16;
  /* alturas de la cara inferior de cada techo */
  var bF=function(x){return mez(4.62,3.75,(x-5.6)/5.8)-LOSA;}, bA=function(p){return mez(3.6,4.6,(p+s-6.3)/6.5)-LOSA;}, bS=function(x){return mez(4.4,5.6,(x-24)/8.1)-LOSA;};

  /* podio con el hueco de la piscina */
  var P={x0:12.8,x1:22.8,p0:2.6-pz,p1:5.6-pz,as:14.6}; MED.piscina=[P.x1-P.x0,P.p1-P.p0];
  g.podio.nace(.35,.64,1.5);
  var bx0=P.x0-.4,bx1=P.x1+.4,bp0=P.p0-.4,bp1=P.p1+.4;
  [[6,bx0,.2,12.8],[bx1,31.7,.2,12.8],[bx0,bx1,.2,bp0],[bx0,bx1,bp1,12.8]].forEach(function(q){
    g.podio.caja('cal',q[0],q[1],q[2],q[3],0,PISO-.02);g.podio.piso('baldosa',q[0],q[1],q[2],q[3],PISO);});
  g.podio.piso('pasto',11,24.5,.2,.95,PISO+.015);
  /* gradas al frente y al huerto */
  [[5.3,6,3.1,5.1,.3],[31.7,32.3,1.5,7,.3],[31.7,32.2,9.8,11.1,.3]].forEach(function(q){g.podio.caja('piedra',q[0],q[1],q[2],q[3],0,q[4]);});
  /* borde de piedra y vaso de la piscina: 1.30 m de fondo y asoleadero a 0.30 m */
  [[bx0,P.x0,bp0,bp1],[P.x1,bx1,bp0,bp1],[P.x0,P.x1,bp0,P.p0],[P.x0,P.x1,P.p1,bp1]].forEach(function(q){g.podio.caja('piedra',q[0],q[1],q[2],q[3],-.8,PISO+.02);});
  var fo=PISO-1.3,as=PISO-.3; MED.fondo=PISO-fo; MED.asoleadero=PISO-as;
  g.podio.piso('azulejo',P.as,P.x1,P.p0,P.p1,fo);g.podio.piso('azulejo',P.x0,P.as,P.p0,P.p1,as);
  g.podio.quad('azulejo',[P.as,fo,P.p0],[P.as,fo,P.p1],[P.as,as,P.p1],[P.as,as,P.p0],[1,0,0]);
  g.podio.quad('azulejo',[P.x1-.01,fo,P.p0],[P.x1-.01,fo,P.p1],[P.x1-.01,PISO-.02,P.p1],[P.x1-.01,PISO-.02,P.p0],[-1,0,0]);
  g.podio.quad('azulejo',[P.x0+.01,as,P.p0],[P.x0+.01,as,P.p1],[P.x0+.01,PISO-.02,P.p1],[P.x0+.01,PISO-.02,P.p0],[1,0,0]);
  g.podio.quad('azulejo',[P.x0,fo,P.p0+.01],[P.x1,fo,P.p0+.01],[P.x1,PISO-.02,P.p0+.01],[P.x0,PISO-.02,P.p0+.01],[0,0,1]);
  g.podio.quad('azulejo',[P.x0,fo,P.p1-.01],[P.x1,fo,P.p1-.01],[P.x1,PISO-.02,P.p1-.01],[P.x0,PISO-.02,P.p1-.01],[0,0,-1]);
  bloquea(P.x0,P.x1,P.p0,P.p1,0);

  /* muro del lote: 13 × 35 m, portón peatonal sobre el eje y portón de cochera */
  MED.lote=[35,13];
  muro(g.muroP,'calP','x',0,.2,0,35,0,cte(2.6));muro(g.muroP,'calP','x',12.8,.2,0,35,0,cte(2.6));
  muro(g.muroP,'calP','p',0,.2,.2,12.8,0,cte(2.6),[[3.3,4.9,0,2.3],[7.2,12.4,0,2.35]]);
  muro(g.muroP,'calP','p',34.8,.2,.2,12.8,0,cte(2.4));
  /* alerito de teja sobre el portón peatonal */
  g.muroP.nace(1.45,.3,-1.2,3,[0,2.6,4.1]);
  for(k=0;k<9;k++)g.muroP.teja([-.45,2.52,3.15+k*.24],[.3,2.86,3.15+k*.24],[0,0,1],.11,k);
  g.muroP.hexa('madera',[[-.4,2.42,3.05],[.3,2.72,3.05],[.3,2.72,5.17],[-.4,2.42,5.17],[-.4,2.5,3.05],[.3,2.8,3.05],[.3,2.8,5.17],[-.4,2.5,5.17]],C.oscura);

  /* bloque del frente */
  muro(g.frente,'cal','p',6,.2,.2,12.8,PISO,cte(bF(6.1)),[[3.3,4.9,PISO,3.1],[8.2,9.6,1.6,2.8]]);
  muro(g.frente,'cal','p',10.8,.2,.2,12.8,PISO,cte(bF(10.9)),[[3.1,5.1,PISO,3.1],[6.6-s,7.5-s,PISO,2.8],[.9,1.8,2.1,2.8]]);
  muro(g.frente,'cal','x',2.7,.2,6.1,10.9,PISO,bF,[[8,8.8,PISO,2.7]]);
  muro(g.frente,'cal','x',5.3,.2,6.1,10.9,PISO,bF,[[8,8.9,PISO,2.7]]);
  muro(g.frente,'cal','x',.02,.2,6.02,10.98,PISO,bF);muro(g.frente,'cal','x',12.78,.2,6.02,10.98,PISO,bF);
  muro(g.frente,'cal','p',8.5,.1,10.75,12.85,PISO,cte(bF(8.6)),[[11.2,12,PISO,2.7]]);
  muro(g.frente,'cal','x',10.7,.1,8.5,10.9,PISO,bF);
  MED.vestibulo=[5.3-2.9,10.8-6.2];MED.suite=[12.8-5.5,10.8-6.2];MED['baño de visitas']=[2.7-.2,10.8-6.2];

  /* ala de dormitorios al poniente */
  var pA=8.4-s,pB=12.8-s; // caras del ala
  muro(g.ala,'cal','x',pA,.2,11,24.5,PISO,cte(bA(8.5-s)),[[12.5,13.5,PISO,3.0],[15.8,16.6,PISO,3.0],[19,20.2,PISO,3.0]]);
  [[11,.2],[15,.2],[17.2,.2],[21.8,.2],[24.3,.2]].forEach(function(q,i){
    muro(g.ala,'cal','p',q[0],q[1],pA+.1,pB-(op.callejon?.1:-.05),PISO,bA,i===3?[[10-s,10.9-s,PISO,2.7]]:null);});
  if(op.callejon){muro(g.ala,'cal','x',pB-.2,.2,11,24.5,PISO,cte(bA(12.7-s)),[[12.2,13.8,1.5,2.8],[15.9,16.5,2.2,2.8],[18.6,20.6,1.5,2.8],[22.9,23.5,2.2,2.8]]);}
  else muro(g.ala,'cal','x',12.78,.2,11.02,24.48,PISO,cte(bA(12.78)));
  MED.corredor=[24.5-11,8.4-6.4];MED['dormitorio 2']=[15-11,12.8-8.6];MED['baño 2']=[17.2-15.2,12.8-8.6];MED['dormitorio principal']=[21.8-17.4,12.8-8.6];MED['baño y vestidor']=[24.5-22,12.8-8.6];

  /* bloque del fondo: sala-comedor y cocina */
  muro(g.fondo,'cal','p',24.5,.2,.2,12.8,PISO,cte(bS(24.6)),[[1.2,7.6-(s?.4:0),PISO,3.7]]);
  var hS=function(p){return op.terraza&&p>8.5?4.25:bS(31.6);};
  muro(g.fondo,'cal','p',31.5,.2,.2,8.5,PISO,hS,[[1.5,7,PISO,3.7]]);
  muro(g.fondo,'cal','p',31.5,.2,8.5,12.8,PISO,hS,[[10,10.9,PISO,2.8],[11.4,12.3,1.7,2.8]]);
  muro(g.fondo,'cal','x',8.4,.2,24.6,31.6,PISO,bS,[[26,30,PISO,3.1]]);
  muro(g.fondo,'cal','x',.02,.2,24.52,31.68,PISO,bS);
  muro(g.fondo,'cal','x',12.78,.2,24.52,31.68,PISO,op.terraza?cte(4.25):bS);
  MED.sala=[31.5-24.7,8.4-.2];MED.cocina=[31.5-24.7,12.8-8.6];

  /* columnas toscanas del corredor: seis, cada 2.55 m, más viga */
  var pc=6.4-s,nc=0;for(x=11.4;x<24.4;x+=2.55){g.cols.nace(2.02+nc*.09,.36,3.45);nc++;
    g.cols.caja('concreto',x-.23,x+.23,pc-.23,pc+.23,PISO,PISO+.12);
    g.cols.torno('concreto',x,pc,[[0,.72],[.22,.72],[.23,.76],[.22,.8],[.175,.83],[.172,1.5],[.165,2.2],[.148,2.95],[.165,2.97],[.165,3.0],[.148,3.02],[.15,3.08],[.21,3.14],[.21,3.16],[0,3.16]],24);
    g.cols.caja('concreto',x-.23,x+.23,pc-.23,pc+.23,3.16,3.24);bloquea(x-.22,x+.22,pc-.22,pc+.22);}
  MED.columnas=nc;g.cols.nace(2.66,.3,-1.3,3,[17.7,3.35,pc]);g.cols.caja('madera',11,24.4,pc-.11,pc+.11,3.24,3.45,C.oscura);

  /* pérgola al oriente */
  k=0;for(x=11.4;x<24.4;x+=2.55){g.perg.nace(2.34+k*.05,.3,3.4);k++;g.perg.caja('madera',x-.08,x+.08,1.62,1.78,PISO,3.3,C.gris);bloquea(x-.1,x+.1,1.6,1.8);}
  g.perg.nace(2.62,.26,-1.2,3,[17.7,3.4,1]);g.perg.caja('madera',11.1,24.4,1.63,1.77,3.3,3.46,C.gris);g.perg.caja('madera',11.1,24.4,.22,.32,3.3,3.46,C.gris);
  for(k=0;k<30;k++){g.perg.nace(2.7+k*.0065,.1,-.9,3,[11.33+k*.45,3.5,1.1]);g.perg.caja('madera',11.3+k*.45,11.37+k*.45,.2,2.1,3.46,3.57,C.gris);}
  MED.pergola=[24.5-11,1.8-.2];
  /* cochera */
  g.perg.nace(2.2,.4,2.7);
  [[.6,7.2],[5.5,7.2],[.6,12.5],[5.5,12.5]].forEach(function(q){g.perg.caja('madera',q[0]-.07,q[0]+.07,q[1]-.07,q[1]+.07,0,2.6,C.oscura);});
  g.perg.nace(2.55,.25,-1,3,[3,2.7,9.9]);[.6,5.5].forEach(function(q){g.perg.caja('madera',q-.06,q+.06,7,12.7,2.6,2.75,C.oscura);});
  for(k=0;k<16;k++){g.perg.nace(2.66+k*.013,.12,-.8,3,[3.05,2.8,7.08+k*.37]);g.perg.caja('madera',.3,5.8,7.05+k*.37,7.12+k*.37,2.75,2.85,C.oscura);}

  /* techos: vigas a la vista, losa por tramos y tejas de barro en media caña, puestas hilera por hilera */
  var area=0;
  function techo(G,A,B,E,F,of){ // A→B borde bajo; F→E borde alto, frente a A y B
    var n=uni(cruz(rest(B,A),rest(F,A)));if(n[1]<0)n=por(n,-1);var ab=[0,-LOSA,0];
    var L=rest(B,A),w=Math.hypot(L[0],L[1],L[2]),l=por(L,1/w),sub=rest(F,A),al=Math.hypot(sub[0],sub[1],sub[2]);area+=w*al;
    function en(u){return sum(sum(A,por(l,u)),por(sub,.5));}
    var j,q=Math.max(2,Math.round(w/.85));for(j=0;j<=q;j++){var u=lim(j/q*w,.06,w-.06),e=sum(A,sum(por(l,u),[0,-LOSA-.07,0]));G.nace(4+of+.16*j/q,.18,-1.1,2.6+.35*j/q,en(u));G.viga('madera',sum(e,por(sub,.01)),sum(e,por(sub,.99)),.09,.14,C.oscura);}
    var t=Math.max(1,Math.round(w/1.3));for(j=0;j<t;j++){var a0=sum(A,por(l,w*j/t)),b0=sum(A,por(l,w*(j+1)/t)),e0=sum(b0,sub),f0=sum(a0,sub);G.nace(4+of+.12+.24*j/t,.18,-1.1,2.3+.35*j/t,en(w*(j+.5)/t));
      G.hexa('techo',[sum(a0,ab),sum(b0,ab),sum(e0,ab),sum(f0,ab),a0,b0,e0,f0],null,oc);}
    for(var i=0,m=Math.floor(w/.235);i<m;i++){var o=sum(por(l,(i+.5)*w/m),por(n,.03)),a=sum(A,o);G.nace(4+of+.28+.38*i/m,.16,-1.2,2+.45*i/m,en((i+.5)*w/m));G.teja(sum(a,por(sub,-.012)),sum(a,sub),l,.112,i);}}
  var hF=function(x){return bF(x)+LOSA;};
  techo(g.tFrente,[11.4,hF(11.4),.2],[11.4,hF(11.4),6.3-s],[5.6,hF(5.6),6.3-s],[5.6,hF(5.6),.2],.01);
  techo(g.tFrente,[11,hF(11),6.3-s],[11,hF(11),12.8],[5.6,hF(5.6),12.8],[5.6,hF(5.6),6.3-s],.04);
  techo(g.tAla,[11,3.6,6.3-s],[24.45,3.6,6.3-s],[24.45,4.6,12.8-s],[11,4.6,12.8-s],.08);
  var hSa=function(x){return bS(x)+LOSA;},pf=op.terraza?8.5:12.8;
  techo(g.tFondo,[24,hSa(24),.2],[24,hSa(24),6.3-s],[32.1,hSa(32.1),6.3-s],[32.1,hSa(32.1),.2],.14);
  techo(g.tFondo,[24.5,hSa(24.5),6.3-s],[24.5,hSa(24.5),pf],[32.1,hSa(32.1),pf],[32.1,hSa(32.1),6.3-s],.17);
  cubre.push([5.6,11.4,.2,12.8],[11,24.45,6.3-s,12.8-s],[24,32.1,.2,12.8]);
  if(op.terraza){
    g.tFondo.nace(4.5,.3,-1.2,2.4,[28,4.5,10.6]);
    g.tFondo.caja('cal',24.5,31.7,8.4,12.8,4.25,4.43,null,oc);g.tFondo.piso('baldosa',24.6,31.6,8.5,12.7,4.44);
    [[24.5,31.7,12.65,12.8],[24.5,24.65,8.5,12.8],[31.55,31.7,8.5,11.3]].forEach(function(q){g.tFondo.caja('blanco',q[0],q[1],q[2],q[3],4.43,5.25,null,oc);});
    g.tFondo.caja('cal',24.7,31.6,8.38,8.5,4.4,hSa(24.7),null,oc);
    g.tFondo.hexa('cal',[[24.7,4.4,8.38],[31.7,4.4,8.38],[31.7,4.4,8.5],[24.7,4.4,8.5],[24.7,hSa(24.7),8.38],[31.7,hSa(31.7)-.1,8.38],[31.7,hSa(31.7)-.1,8.5],[24.7,hSa(24.7),8.5]]);
    /* escalera al huerto: 20 peldaños, llega por el hueco del pretil */
    for(k=0;k<20;k++)g.tFondo.caja('piedra',31.72,32.62,6.9+k*.25,7.17+k*.25,k*.2215,(k+1)*.2215);
    bloquea(31.72,32.62,7.4,11.9,4);
    g.tFondo.caja('madera',26.4,28.2,10.4,11.2,4.9,4.96,C.pino);[[26.5,10.5],[28.1,10.5],[26.5,11.1],[28.1,11.1]].forEach(function(q){g.tFondo.caja('madera',q[0]-.03,q[0]+.03,q[1]-.03,q[1]+.03,4.44,4.9,C.pino);});
    [[29.3,9.4],[29.3,11.2]].forEach(function(q){g.tFondo.blando('tela',q[0],q[0]+1.7,q[1],q[1]+.65,4.64,4.78,C.lino);g.tFondo.caja('madera',q[0]+.1,q[0]+1.6,q[1]+.08,q[1]+.57,4.44,4.66,C.pino);});
    MED.terraza=[31.6-24.6,12.7-8.5];}
  MED.techo=area;

  /* puertas */
  function hoja(G,x,p,ang,an,h0,al,col){G.nace(2.4+.4*lim(x/35,0,1),.3,0,1,[x,h0,p]);
    var c=Math.cos(ang*RAD),d=Math.sin(ang*RAD),q=function(a,h,o){return [x+c*a-d*o,h,p+d*a+c*o];};
    var bl=function(mt,a0,a1,h1,h2,o0,o1,k){G.hexa(mt,[q(a0,h1,o0),q(a1,h1,o0),q(a1,h1,o1),q(a0,h1,o1),q(a0,h2,o0),q(a1,h2,o0),q(a1,h2,o1),q(a0,h2,o1)],k);};
    /* duelas verticales, con junta entre una y otra */
    var N=Math.max(2,Math.round(an/.17)),b=an/N;for(var i=0;i<N;i++)bl('madera',i*b+.003,(i+1)*b-.003,h0+.03,h0+al,-.024,.024,por(col,.86+.28*((i*5+Math.round(x*7))%4)/3));
    bl('mate',.004,an-.004,h0+.04,h0+al-.01,-.012,.012,C.negro);
    [.35,al/2,al-.35].forEach(function(h){bl('mate',.02,an*.75,h0+h-.03,h0+h+.03,-.031,.031,C.negro);});
    bl('metal',an-.09,an-.06,h0+1.0,h0+1.16,-.05,.05,C.negro);}
  /* las del vestíbulo se abren hacia el patio, como en el video de la entrada */
  hoja(g.puertas,11,3.12,-12,.98,PISO,2.45,C.madera);hoja(g.puertas,11,5.08,12,.98,PISO,2.45,C.madera);
  hoja(g.puertas,.15,3.32,18,.78,0,2.25,C.madera);hoja(g.puertas,.1,4.88,-18,.78,0,2.25,C.madera);
  hoja(g.puertas,.1,7.22,90,2.58,0,2.3,C.madera);
  [[12.5,13.5],[15.8,16.6],[19,20.2]].forEach(function(d){var an=(d[1]-d[0])/2;
    hoja(g.puertas,d[0]+.02,pA+.2,100,an-.02,PISO,2.1,C.madera);hoja(g.puertas,d[1]-.02,pA+.2,80,an-.02,PISO,2.1,C.madera);
    g.puertas.caja('madera',d[0],d[1],pA+.04,pA+.16,PISO+2.1,PISO+2.18,C.oscura);
    for(var j=0;j<3;j++)g.puertas.caja('madera',d[0],d[1],pA+.08,pA+.12,PISO+2.22+j*.06,PISO+2.25+j*.06,C.madera);});
  /* puertas plegables de la sala, recogidas a los lados */
  [[24.55,1.2],[24.55,7.6-(s?.4:0)],[31.55,1.5],[31.55,7]].forEach(function(q,i){g.puertas.nace(2.4+.4*q[0]/35,.3,0,1,[q[0],PISO,q[1]]);for(var j=0;j<4;j++){var pp=q[1]+(i%2?-1:1)*(.05+j*.09),d=i<2?-.75:.75,a=Math.min(q[0],q[0]+d),b=Math.max(q[0],q[0]+d);
    [[a,b,PISO+.02,PISO+.12],[a,b,PISO+2.98,PISO+3.08],[a,a+.06,PISO+.02,PISO+3.08],[b-.06,b,PISO+.02,PISO+3.08]].forEach(function(r){g.puertas.caja('madera',r[0],r[1],pp-.02,pp+.02,r[2],r[3],C.madera);});
    g.puertas.caja('vidrio',a+.06,b-.06,pp-.004,pp+.004,PISO+.12,PISO+2.98);}});

  /* ---------- muebles, en los lugares del plano ---------- */
  var M=g.mueb,H=PISO;
  function pieza(cx,cp,h){M.nace(3.25+.45*cx/35,.3,0,1,[cx,h===undefined?H:h,cp]);}
  function patas(m,x0,x1,p0,p1,h0,h1,r,col){[[x0,p0],[x1-r,p0],[x0,p1-r],[x1-r,p1-r]].forEach(function(q){M.caja(m,q[0],q[0]+r,q[1],q[1]+r,h0,h1,col);});}
  /* luz: punto [x, altura, p, fuerza] y su pantalla */
  function luz(x,h,p,f,r,al,t0){lam.push([x,h,p,f]);g.lamp.nace(t0||3.5,.3,0,1,[x,h,p]);g.lamp.torno('luz',x,p,[[0,h-al/2],[r*.82,h-al/2],[r,h],[r*.7,h+al/2],[0,h+al/2]],14);}
  function colgante(x,p,h,techo,f){M.nace(4.5,.3,0,1,[x,techo,p]);M.torno('mate',x,p,[[.008,h],[.008,techo]],5,C.negro);M.torno('fibra',x,p,[[.2,h-.02],[.19,h+.08],[.11,h+.2],[.03,h+.24],[0,h+.24]],18,C.paja);luz(x,h+.02,p,f,.055,.1,4.6);}
  function mesita(x,p){pieza(x,p);bloquea(x-.2,x+.2,p-.18,p+.18,.55);M.caja('madera',x-.2,x+.2,p-.18,p+.18,H+.12,H+.5,C.madera);patas('madera',x-.18,x+.18,p-.16,p+.16,H,H+.12,.035,C.oscura);M.caja('madera',x-.17,x+.17,p-.19,p+.19,H+.24,H+.4,C.pino);
    M.torno('barro',x,p,[[0,H+.5],[.07,H+.5],[.09,H+.58],[.05,H+.7],[.015,H+.74],[.015,H+.78]],14);M.torno('tela',x,p,[[.13,H+.77],[.09,H+.95]],16,C.crema);luz(x,H+.86,p,.45,.05,.08);}
  /* tapete de franjas, como los tejidos de telar */
  var FR=[C.rojo,C.crema,C.indigo,C.mostaza,C.rojo,C.teal,C.crema,C.terra];
  function tapete(x0,x1,p0,p1,eje){pieza((x0+x1)/2,(p0+p1)/2);var L=eje==='p'?p1-p0:x1-x0,u=0,i=0;while(u<L-.001){var a=Math.min(L-u,[.26,.05,.12,.05,.2,.09,.05,.16][i%8]),c=FR[i%8];
      if(eje==='p')M.caja('tela',x0,x1,p0+u,p0+u+a,H,H+.014,c);else M.caja('tela',x0+u,x0+u+a,p0,p1,H,H+.014,c);u+=a;i++;}}
  /* cama con cabecera del lado c: +1 hacia el poniente, -1 hacia el oriente */
  function cama(x0,x1,p0,p1,c,col){var m=(x0+x1)/2,w=(x1-x0)/2;pieza(m,(p0+p1)/2);bloquea(x0,x1,p0,p1,.8);
    function r(a,b){return c>0?[p1-b,p1-a]:[p0+a,p0+b];}var L=p1-p0,q;
    M.caja('madera',x0,x1,p0,p1,H+.12,H+.3,C.madera);patas('madera',x0+.03,x1-.03,p0+.05,p1-.05,H,H+.12,.07,C.oscura);
    q=r(-.02,.05);M.caja('madera',x0-.06,x1+.06,q[0],q[1],H+.05,H+1.12,C.oscura);for(var i=0;i<7;i++){var z=r(.05,.065);M.caja('madera',x0-.02+i*(x1-x0+.04)/7+.01,x0-.02+(i+1)*(x1-x0+.04)/7-.01,z[0],z[1],H+.55,H+1.05,C.madera);}
    q=r(.06,L-.01);M.blando('tela',x0+.02,x1-.02,q[0],q[1],H+.26,H+.55,C.blanco,.22);
    q=r(L*.36,L+.03);M.blando('tela',x0-.03,x1+.03,q[0],q[1],H+.24,H+.6,C.crema,.2);
    q=r(L*.36-.05,L*.36+.2);M.blando('tela',x0-.035,x1+.035,q[0],q[1],H+.42,H+.62,C.blanco,.3);
    q=r(L-.62,L-.1);M.blando('tela',x0-.045,x1+.045,q[0],q[1],H+.22,H+.625,col,.2);
    [0,1].forEach(function(i){var a=r(.09,.5);M.blando('tela',x0+.08+i*w,x0+w-.05+i*w,a[0],a[1],H+.5,H+.72,C.blanco,.55);});
    q=r(.46,.62);M.blando('tela',m-.26,m+.26,q[0],q[1],H+.54,H+.84,col,.5);}
  function silla(x,p,a,col){pieza(x,p);var c=Math.cos(a*RAD),d=Math.sin(a*RAD),R=function(u,w){return [x+u*c-w*d,p+u*d+w*c];},bl=function(m,u0,u1,w0,w1,h0,h1,k,inc){var q=[R(u0,w0),R(u1,w0),R(u1,w1),R(u0,w1)],q2=inc?[R(u0,w0+inc),R(u1,w0+inc),R(u1,w1+inc),R(u0,w1+inc)]:q;M.hexa(m,q.map(function(e){return [e[0],H+h0,e[1]];}).concat(q2.map(function(e){return [e[0],H+h1,e[1]];})),k);};
    bl('madera',-.22,.22,-.21,.21,.41,.44,C.madera);bl('fibra',-.19,.19,-.18,.18,.435,.455,C.paja);[[-.21,-.2],[.17,-.2]].forEach(function(e){bl('madera',e[0],e[0]+.04,e[1],e[1]+.04,0,.42,C.madera);});
    [-.21,.17].forEach(function(e){bl('madera',e,e+.04,.17,.21,0,.44,C.madera);bl('madera',e,e+.04,.17,.21,.44,.96,C.madera,.07);});[.56,.7,.84].forEach(function(e){bl('madera',-.18,.18,.185+(e-.44)*.13,.205+(e-.44)*.13,e,e+.07,C.madera);});}
  function sillon(x,p,a,col){pieza(x,p);var c=Math.cos(a*RAD),d=Math.sin(a*RAD);bloquea(x-.38,x+.38,p-.38,p+.38,.8);
    /* gira en cuartos de vuelta: frente hacia a */
    var fx=Math.round(c),fp=Math.round(d);function b(m,f0,f1,l0,l1,h0,h1,k,e){var X=[fx*f0-fp*l0,fx*f1-fp*l1],Q=[fp*f0+fx*l0,fp*f1+fx*l1];M.blando(m,x+Math.min(X[0],X[1]),x+Math.max(X[0],X[1]),p+Math.min(Q[0],Q[1]),p+Math.max(Q[0],Q[1]),H+h0,H+h1,k,e);}
    b('tela',-.32,.36,-.3,.3,.2,.46,col,.35);b('tela',-.4,-.2,-.36,.36,.14,.88,col,.35);b('tela',-.36,.36,-.4,-.27,.14,.62,col,.4);b('tela',-.36,.36,.27,.4,.14,.62,col,.4);patas('madera',x-.33,x+.33,p-.33,p+.33,H,H+.16,.05,C.oscura);}
  /* cuadro al fresco sobre un muro. n: hacia dónde mira; uv: recorte de la pintura */
  function fresco(eje,c,a0,a1,h0,h1,n,uv){var ra=(a1-a0)/(h1-h0)*9/16,du=uv[2]-uv[0],dv=uv[3]-uv[1],so=du/dv>ra?[(du-dv*ra)/2,0]:[0,(dv-du/ra)/2];uv=[uv[0]+so[0],uv[1]+so[1],uv[2]-so[0],uv[3]-so[1]];
    var o=n*.03,P=eje==='x'?function(u,h,w){return [u,h,c+w];}:function(u,h,w){return [c+w,h,u];},N=eje==='x'?[0,0,n]:[n,0,0],m=(a0+a1)/2;
    pieza(eje==='x'?m:c,eje==='x'?c:m,(h0+h1)/2);var inv=(eje==='x')===(n>0)?0:1,u0=inv?uv[2]:uv[0],u1=inv?uv[0]:uv[2];
    M.quadU('fresco',P(a0,h0,o),P(a1,h0,o),P(a1,h1,o),P(a0,h1,o),N,null,[[u0,uv[1]],[u1,uv[1]],[u1,uv[3]],[u0,uv[3]]]);
    [[a0-.06,a1+.06,h0-.06,h0],[a0-.06,a1+.06,h1,h1+.06],[a0-.06,a0,h0,h1],[a1,a1+.06,h0,h1]].forEach(function(q){var A=P(q[0],q[2],0),B=P(q[1],q[3],n*.05);M.caja('madera',Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[2],B[2]),Math.max(A[2],B[2]),q[2],q[3],C.oscura);});}
  function planta(x,p,al){M.torno('barro',x,p,[[0,H],[.13,H],[.19,H+.34],[.17,H+.36],[0,H+.33]],16);bloquea(x-.17,x+.17,p-.17,p+.17,.9);var r=azar(Math.round(x*31+p*17));for(var i=0;i<18;i++)M.fronda([x,H+.34,p],i*2.4+r()*.5,(.35+r()*.35)*al,(.6+r()*.4)*al,(.35+r()*.35)*al,.055*al,7,C.palma,r);}

  /* baños. cara: hacia dónde mira el mueble [dx,dp] */
  function lavabo(x0,x1,p0,p1,cara){var m=(x0+x1)/2,q=(p0+p1)/2,lx=x1-x0,lp=p1-p0;pieza(m,q);bloquea(x0,x1,p0,p1,.9);
    M.caja('madera',x0,x1,p0,p1,H+.18,H+.78,C.madera);M.caja('piedra',x0-.01,x1+.01,p0-.01,p1+.01,H+.78,H+.83);
    var n=Math.max(1,Math.round(Math.max(lx,lp)/.8));for(var i=0;i<n;i++){var u=(i+.5)/n,cx=lx>lp?x0+lx*u:m+cara[0]*.02,cp=lx>lp?q+cara[1]*.02:p0+lp*u;
      M.torno('loza',cx,cp,[[.1,H+.83],[.19,H+.9],[.21,H+.96],[.19,H+.96],[.15,H+.89],[0,H+.87]],20);M.torno('metal',cx-cara[0]*.2,cp-cara[1]*.2,[[.018,H+.83],[.014,H+1.1],[0,H+1.1]],8,C.plata);M.viga('metal',[cx-cara[0]*.2,H+1.09,cp-cara[1]*.2],[cx-cara[0]*.06,H+1.07,cp-cara[1]*.06],.022,.022,C.plata);}
    /* espejo con marco, pegado al muro */
    if(lx>lp){var w=cara[1]>0?p0:p1;M.caja('madera',x0+.02,x1-.02,Math.min(w,w+cara[1]*.03),Math.max(w,w+cara[1]*.03),H+1.18,H+2.02,C.oscura);esp.push({n:[0,0,cara[1]],o:[m,H+1.6,w+cara[1]*.034],w:x1-x0-.14,h:.74});luz(m,H+2.12,w+cara[1]*.09,.5,.045,.09);}
    else{w=cara[0]>0?x0:x1;M.caja('madera',Math.min(w,w+cara[0]*.03),Math.max(w,w+cara[0]*.03),p0+.02,p1-.02,H+1.18,H+2.02,C.oscura);esp.push({n:[cara[0],0,0],o:[w+cara[0]*.034,H+1.6,q],w:p1-p0-.14,h:.74});luz(w+cara[0]*.09,H+2.12,q,.5,.045,.09);}}
  function inodoro(x,p,c){pieza(x,p);bloquea(x-.24-Math.abs(c[0])*.08,x+.24+Math.abs(c[0])*.08,p-.24-Math.abs(c[1])*.08,p+.24+Math.abs(c[1])*.08,.8);
    function b(f0,f1,l,h0,h1,e){var X=c[0]?[x+c[0]*f0,x+c[0]*f1]:[x-l,x+l],Q=c[1]?[p+c[1]*f0,p+c[1]*f1]:[p-l,p+l];M.blando('loza',Math.min(X[0],X[1]),Math.max(X[0],X[1]),Math.min(Q[0],Q[1]),Math.max(Q[0],Q[1]),H+h0,H+h1,null,e);}
    b(-.32,-.14,.19,.36,.8,.25);b(-.2,.32,.18,.3,.44,.6);b(-.2,.22,.12,0,.36,.45);b(-.19,.33,.185,.42,.465,.55);}
  /* ducha: piso de piedra y un vidrio fijo. v: [eje, c, desde, hasta] */
  function ducha(x0,x1,p0,p1,v,rx,rp){pieza((x0+x1)/2,(p0+p1)/2);M.caja('piedra',x0,x1,p0,p1,H,H+.025);
    if(v[0]==='x'){M.caja('vidrio',v[2],v[3],v[1]-.005,v[1]+.005,H+.03,H+2.05);M.caja('metal',v[2],v[3],v[1]-.012,v[1]+.012,H+2.05,H+2.08,C.plata);bloquea(v[2],v[3],v[1]-.03,v[1]+.03,2);}
    else{M.caja('vidrio',v[1]-.005,v[1]+.005,v[2],v[3],H+.03,H+2.05);M.caja('metal',v[1]-.012,v[1]+.012,v[2],v[3],H+2.05,H+2.08,C.plata);bloquea(v[1]-.03,v[1]+.03,v[2],v[3],2);}
    M.torno('metal',rx,rp,[[.012,H+1],[.012,H+2.2]],8,C.plata);M.torno('metal',rx,rp,[[0,H+2.16],[.11,H+2.16],[.11,H+2.18],[0,H+2.2]],16,C.plata);}
  function ropero(x0,x1,p0,p1){pieza((x0+x1)/2,p1);bloquea(x0,x1,p0,p1,2.3);M.caja('mate',x0,x1,p0+.03,p1,H+.04,H+2.3,C.oscura);var n=Math.round((x1-x0)/.63),b=(x1-x0)/n;for(var i=0;i<n;i++){M.caja('madera',x0+i*b+.006,x0+(i+1)*b-.006,p0,p0+.035,H+.08,H+2.26,C.pino);var t=x0+(i%2?i*b+.05:(i+1)*b-.05);M.caja('metal',t-.008,t+.008,p0-.025,p0,H+1,H+1.18,C.negro);
      for(var j=0;j<9;j++)M.caja('madera',x0+i*b+.08,x0+(i+1)*b-.08,p0-.008,p0+.002,H+1.35+j*.09,H+1.4+j*.09,C.madera);}}

  /* vestíbulo: banca, consola y fresco; el paso del eje queda libre */
  pieza(7.1,3.1);M.caja('madera',6.45,7.75,2.92,3.3,H+.4,H+.46,C.madera);patas('madera',6.5,7.7,2.94,3.28,H,H+.4,.07,C.oscura);bloquea(6.45,7.75,2.9,3.3,.5);M.blando('tela',6.5,6.92,2.96,3.12,H+.46,H+.84,C.indigo,.5);M.blando('tela',7.3,7.7,2.96,3.12,H+.46,H+.82,C.terra,.5);
  fresco('x',2.9,6.55,7.65,2.0,3.05,1,[.05,.12,.44,.88]);
  pieza(7.05,5.15);M.caja('madera',6.5,7.6,5.02,5.29,H+.76,H+.81,C.oscura);patas('madera',6.53,7.57,5.04,5.28,H,H+.76,.05,C.oscura);bloquea(6.5,7.6,5.0,5.3,.9);M.torno('barro',6.85,5.15,[[0,H+.81],[.06,H+.81],[.11,H+.95],[.09,H+1.08],[.045,H+1.16],[.06,H+1.2],[.05,H+1.2]],16);M.torno('loza',7.3,5.15,[[.05,H+.81],[.14,H+.88],[.13,H+.89],[0,H+.84]],18);
  colgante(8.6,4.1,H+2.35,bF(8.6),1);
  /* suite de huéspedes o estudio */
  cama(6.65,8.15,5.54,7.6,-1,C.teal);mesita(6.42,5.75);tapete(6.7,8.9,7.85,8.15,'x');
  pieza(6.55,8.9);M.caja('madera',6.25,6.85,8.2,9.6,H+.72,H+.76,C.pino);patas('madera',6.28,6.82,8.23,9.57,H,H+.72,.05,C.oscura);bloquea(6.25,6.85,8.2,9.6,.8);silla(7.12,8.9,-90);M.caja('madera',6.35,6.6,8.4,8.72,H+.76,H+.86,C.rojo);
  tapete(8.35,10.35,8.3,10.1,'p');sillon(10.2,9.9,-90,C.crema);planta(10.45,8.1,1);ropero(6.25,8.4,12.2,12.77);
  /* baño de la suite */
  lavabo(8.7,9.6,10.8,11.16,[0,1]);inodoro(8.98,12.42,[0,-1]);ducha(9.9,10.78,10.8,12.0,['p',9.9,10.82,11.75],10.6,11.0);
  /* baño de visitas y bodega */
  lavabo(7.7,8.7,.23,.68,[0,1]);inodoro(9.5,.58,[0,1]);
  pieza(6.42,1.5);bloquea(6.22,6.6,.5,2.4,2);[.3,.75,1.2,1.65].forEach(function(h,i){M.caja('madera',6.22,6.6,.5,2.4,H+h,H+h+.035,C.pino);for(var j=0;j<4;j++){var b=.72+j*.42;if((i+j)%3)M.torno(i%2?'barro':'loza',6.4,b,[[0,H+h+.035],[.09,H+h+.035],[.12,H+h+.14],[.07,H+h+.24],[.08,H+h+.26],[0,H+h+.26]],12);else M.caja('fibra',6.28,6.54,b-.15,b+.15,H+h+.035,H+h+.25,C.paja);}});[.5,2.36].forEach(function(q){M.caja('madera',6.22,6.6,q,q+.04,H,H+1.9,C.madera);});
  /* dormitorio 2 */
  var ca2=12.1-s;cama(12.2,13.8,ca2-1.95,ca2,1,C.terra);mesita(11.9,ca2-.25);mesita(14.1,ca2-.25);tapete(11.75,14.25,9.05-s,9.85-s,'x');ropero(11.22,14.98,pB-.6,pB-.03-(op.callejon?.19:0));
  fresco('p',11.2,9.3-s,10.75-s,1.95,2.95,1,[.4,.1,.9,.9]);planta(14.72,8.95-s,1.05);
  /* baño 2 */
  lavabo(16.76,17.19,9.05-s,9.95-s,[-1,0]);inodoro(16.86,10.7-s,[-1,0]);ducha(15.21,17.19,11.6-s,pB-(op.callejon?.21:.03),['x',11.6-s,15.22,16.35],15.5,12.4-s);
  /* dormitorio principal */
  cama(18.6,20.6,ca2-2,ca2,1,C.indigo);mesita(18.3,ca2-.25);mesita(20.9,ca2-.25);tapete(18.2,21,9.0-s,9.7-s,'x');ropero(17.5,21.7,pB-.6,pB-.03-(op.callejon?.19:0));
  fresco('p',17.4,9.35-s,11.0-s,1.95,3.05,1,[.02,.1,.55,.9]);sillon(17.95,9.15-s,90,C.mostaza);planta(21.5,8.95-s,1.1);
  /* baño y vestidor */
  lavabo(23.84,24.29,9.55-s,11.05-s,[-1,0]);inodoro(22.36,11.35-s,[1,0]);ducha(22.01,24.29,11.85-s,pB-(op.callejon?.21:.03),['x',11.85-s,22.9,24.28],23.7,12.45-s);
  pieza(23.1,8.85-s);bloquea(22.02,24.1,8.6-s,9.1-s,2);M.caja('madera',22.02,24.1,8.62-s,9.1-s,H+2.05,H+2.1,C.pino);M.caja('madera',22.02,24.1,8.62-s,9.1-s,H+.25,H+.29,C.pino);[22.02,23.05,24.06].forEach(function(q){M.caja('madera',q,q+.04,8.62-s,9.1-s,H,H+2.1,C.pino);});M.caja('metal',22.06,24.06,8.85-s,8.87-s,H+1.85,H+1.87,C.plata);
  for(k=0;k<17;k++){if(k===8)continue;var rx=22.14+k*.115,rc=[C.blanco,C.crema,C.indigo,C.terra,C.lino,C.teal,C.blanco,C.mostaza][k*5%8];M.blando('tela',rx-.022,rx+.026,8.68-s,9.04-s,H+(k%3?.85:.62),H+1.83,rc,.4);}
  /* sala-comedor */
  function sofa(x0,x1,p0,p1,lado,n,col){pieza((x0+x1)/2,(p0+p1)/2);bloquea(x0,x1,p0,p1,.8);M.caja('madera',x0+.03,x1-.03,p0+.03,p1-.03,H+.08,H+.2,C.madera);
    for(var i=0;i<n;i++){var a=i/n,b=(i+1)/n;if(lado==='p'){var u0=mez(x0,x1,a),u1=mez(x0,x1,b);M.blando('tela',u0+.01,u1-.01,p0+.2,p1,H+.18,H+.46,col,.25);M.blando('tela',u0+.01,u1-.01,p0,p0+.28,H+.2,H+.84,col,.35);}
      else{var w0=mez(p0,p1,a),w1=mez(p0,p1,b);M.blando('tela',x0+.2,x1,w0+.01,w1-.01,H+.18,H+.46,col,.25);M.blando('tela',x0,x0+.28,w0+.01,w1-.01,H+.2,H+.84,col,.35);}}}
  tapete(26.3,29.3,1.2,3.3,'x');sofa(25.6,28.4,.5,1.4,'p',3,C.lino);sofa(25.6,26.5,1.4,2.9,'x',2,C.lino);
  [[25.95,.72,C.terra],[26.9,.74,C.indigo],[28.05,.72,C.mostaza]].forEach(function(q){M.blando('tela',q[0]-.21,q[0]+.21,q[1],q[1]+.17,H+.42,H+.8,q[2],.5);});M.blando('tela',25.8,25.98,2.3,2.72,H+.42,H+.8,C.teal,.5);
  pieza(27.75,2.25);M.caja('madera',27.2,28.3,1.9,2.6,H+.32,H+.37,C.pino);patas('madera',27.24,28.26,1.94,2.56,H,H+.32,.06,C.oscura);bloquea(27.2,28.3,1.9,2.6,.4);M.torno('loza',27.6,2.2,[[.06,H+.37],[.16,H+.44],[.15,H+.45],[0,H+.39]],18);M.caja('mate',27.85,28.1,2.1,2.4,H+.37,H+.4,C.teal);
  sillon(29.1,2.25,180,C.crema);fresco('x',.22,26.0,28.75,1.85,3.4,1,[0,0,1,1]);planta(30.9,.75,1.5);planta(25.1,.65,1.2);
  pieza(28.1,6.5);bloquea(26.9,29.3,6,7,.8);M.caja('madera',26.9,29.3,6,7,H+.7,H+.755,C.pino);patas('madera',26.97,29.23,6.07,6.93,H,H+.7,.09,C.pino);M.torno('barro',28.1,6.5,[[.07,H+.755],[.2,H+.83],[.19,H+.85],[0,H+.78]],20);[[28.05,6.46,C.mostaza],[28.16,6.55,C.terra],[28.1,6.42,C.verde[2]]].forEach(function(q){M.bola('mate',q[0],H+.86,q[1],.05,q[2]);});
  [27.3,28.1,28.9].forEach(function(q){silla(q,5.72,180);silla(q,7.28,0);M.torno('loza',q,6.2,[[.05,H+.755],[.12,H+.77],[0,H+.762]],16);M.torno('loza',q,6.8,[[.05,H+.755],[.12,H+.77],[0,H+.762]],16);});bloquea(27.05,29.15,5.5,7.5,.8);
  var tS=function(x){return bS(x)-.1;};colgante(27.55,6.5,H+1.75,tS(27.55),1.1);colgante(28.65,6.5,H+1.75,tS(28.65),1.1);colgante(27.5,2.4,H+2.4,tS(27.5),.9);
  pieza(25.35,8.2);M.caja('madera',24.85,25.85,8.02,8.38,H+.12,H+.8,C.oscura);bloquea(24.85,25.85,8.02,8.4,.9);M.torno('barro',25.15,8.2,[[0,H+.8],[.07,H+.8],[.12,H+.98],[.05,H+1.14],[.065,H+1.18],[.05,H+1.18]],16);
  /* cocina: barra, mostrador con fregadero y estufa, refrigeradora y lavandería */
  /* la barra mide 3 m; entre su punta y la jamba queda un paso de 1 m del lado del patio */
  MED.barra=3;MED['paso a la cocina']=1;pieza(28.5,9);bloquea(27,30,8.5,9.2,1);M.caja('piedra',27,30,8.45,9.22,H+.94,H+1.0);M.caja('madera',27.1,29.9,8.72,9.15,H+.06,H+.94,C.madera);for(k=0;k<6;k++)M.caja('madera',27.12+k*.465,27.12+k*.465+.445,8.7,8.725,H+.1,H+.9,k%2?C.pino:C.madera);
  [27.55,28.5,29.45].forEach(function(q){pieza(q,8.12);M.torno('fibra',q,8.12,[[0,H+.68],[.17,H+.68],[.18,H+.71],[.16,H+.74],[0,H+.74]],16,C.paja);[[-.12,-.12],[.12,-.12],[-.12,.12],[.12,.12]].forEach(function(e){M.viga('madera',[q+e[0]*1.3,H,8.12+e[1]*1.3],[q+e[0]*.8,H+.68,8.12+e[1]*.8],.03,.03,C.oscura);});});bloquea(27.36,29.64,7.95,8.3,.8);
  pieza(28,12.5);bloquea(24.72,31.3,12.15,12.78,1);M.caja('madera',25.5,31.3,12.22,12.77,H+.1,H+.88,C.madera);for(k=0;k<9;k++){var kx=25.52+k*.643;M.caja('madera',kx,kx+.63,12.2,12.225,H+.12,H+.86,C.pino);M.caja('metal',kx+.2,kx+.43,12.175,12.19,H+.76,H+.775,C.negro);}
  M.caja('piedra',25.48,31.32,12.17,12.77,H+.88,H+.93);M.caja('loza',25.48,31.32,12.75,12.775,H+.93,H+1.42,C.teal);
  M.caja('metal',24.75,25.45,12.12,12.77,H+.02,H+1.85,C.plata);M.caja('mate',24.76,25.44,12.11,12.121,H+1.18,H+1.195,C.negro);M.caja('metal',25.34,25.37,12.07,12.1,H+.7,H+1.12,C.negro);M.caja('metal',25.34,25.37,12.07,12.1,H+1.25,H+1.6,C.negro);
  M.caja('mate',28.65,29.35,12.24,12.72,H+.93,H+.945,C.negro);[[28.83,12.36],[29.17,12.36],[28.83,12.6],[29.17,12.6]].forEach(function(q){M.torno('metal',q[0],q[1],[[.08,H+.945],[.08,H+.955],[.05,H+.957]],14,C.gris);});M.torno('metal',28.83,12.6,[[.11,H+.957],[.115,H+1.08],[.1,H+1.08],[.1,H+.97],[0,H+.97]],18,C.plata);
  M.hexa('cal',[[28.6,H+1.75,12.3],[29.4,H+1.75,12.3],[29.4,H+1.75,12.77],[28.6,H+1.75,12.77],[28.85,H+2.35,12.55],[29.15,H+2.35,12.55],[29.15,H+2.35,12.77],[28.85,H+2.35,12.77]]);M.caja('cal',28.85,29.15,12.55,12.77,H+2.35,(op.terraza?4.25:bS(29)));M.caja('madera',28.57,29.43,12.27,12.77,H+1.69,H+1.76,C.oscura);
  M.caja('metal',26.75,27.45,12.28,12.68,H+.925,H+.936,C.plata);M.torno('metal',27.1,12.7,[[.016,H+.93],[.016,H+1.22]],8,C.plata);M.viga('metal',[27.1,H+1.21,12.7],[27.1,H+1.19,12.5],.024,.024,C.plata);
  [[25.7,28.3],[29.7,31.1]].forEach(function(q){[1.62,1.98].forEach(function(h){M.caja('madera',q[0],q[1],12.5,12.77,H+h,H+h+.04,C.madera);for(var u=q[0]+.18,i=0;u<q[1]-.1;u+=.27,i++)M.torno(['barro','loza','loza'][i%3],u,12.63,[[0,H+h+.04],[.055,H+h+.04],[.075,H+h+.12],[.05,H+h+.2],[.055,H+h+.215],[0,H+h+.215]],12);});});
  pieza(31.1,9);bloquea(30.75,31.45,8.65,9.35,.9);M.caja('loza',30.8,31.42,8.68,9.3,H+.03,H+.88);M.torno('mate',30.79,8.99,[[0,H+.45]],4,C.negro);for(k=0;k<18;k++){var t0=k/18*6.2832,t1=(k+1)/18*6.2832;M.tri('mate',[30.795,H+.47,8.99],[30.795,H+.47+Math.sin(t0)*.19,8.99+Math.cos(t0)*.19],[30.795,H+.47+Math.sin(t1)*.19,8.99+Math.cos(t1)*.19],[-1,0,0],C.negro);}
  colgante(27.75,8.85,H+1.75,tS(27.75)-(op.terraza?1:0),.8);colgante(29.25,8.85,H+1.75,tS(29.25)-(op.terraza?1:0),.8);lam.push([28,3.2,11,.9]);
  /* asoleadoras junto a la piscina */
  [[23.3,2.2-pz*.4],[23.3,4.3-pz]].forEach(function(q){pieza(q[0]+.32,q[1]+.85);M.caja('madera',q[0]+.02,q[0]+.63,q[1],q[1]+1.7,H+.2,H+.26,C.pino);patas('madera',q[0]+.04,q[0]+.61,q[1]+.1,q[1]+1.6,H,H+.2,.06,C.madera);M.blando('tela',q[0]+.02,q[0]+.63,q[1]+.02,q[1]+1.68,H+.25,H+.36,C.blanco,.25);M.blando('tela',q[0]+.1,q[0]+.55,q[1]+1.32,q[1]+1.62,H+.34,H+.46,C.teal,.5);bloquea(q[0],q[0]+.65,q[1],q[1]+1.7,.4);});
  /* banca y hamaca del corredor */
  pieza(18,pA-.27);M.caja('madera',17.4,18.6,pA-.5,pA-.05,H+.4,H+.46,C.madera);patas('madera',17.45,18.55,pA-.47,pA-.08,H,H+.4,.06,C.oscura);bloquea(17.4,18.6,pA-.5,pA,.5);
  (function(){var x0=21.8,x1=23.95,N=26,W=8,i,j,S=[C.crema,C.rojo,C.crema,C.indigo,C.mostaza,C.indigo,C.crema,C.rojo];M.nace(3.6,.35,0,1,[22.9,H+1.6,pc]);bloquea(x0,x1,pc-.35,pc+.35,1);
    function pt(i,j){var t=i/N,k=Math.sin(Math.PI*lim((t-.13)/.74,0,1)),w=(j/W-.5)*2,an=.42*Math.pow(k,.55);return [mez(x0,x1,t),H+1.62-1.02*Math.pow(Math.sin(Math.PI*t),.9)+w*w*.16*k,pc+w*an];}
    for(i=0;i<N;i++)for(j=0;j<W;j++){var a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1),n=uni(cruz(rest(d,a),rest(b,a)));if(n[1]<0)n=por(n,-1);M.quad('manta',a,b,c,d,n,S[j]);}})();

  /* pozo y brocal en el huerto */
  M.nace(3.7,.3,0,1,[33.4,0,11.85]);M.torno('piedra',33.4,11.85,[[.55,0],[.6,.75],[.62,.8],[.4,.8],[.4,.1],[0,.1]],22);bloquea(32.8,34,11.25,12.45,1);
  M.torno('madera',34.3,8,[[.05,0],[.05,2.2]],8,C.oscura);M.viga('metal',[34.3,2.15,8],[33.9,2.15,8],.05,.05,C.plata);
  /* faroles del corredor y del patio */
  [14.2,17.95,21.6].forEach(function(q){g.lamp.nace(3.5,.3,0,1,[q,2.7,pA]);g.lamp.caja('luz',q-.07,q+.07,pA-.15,pA-.03,2.58,2.82);g.lamp.torno('mate',q,pA-.09,[[.15,2.82],[.02,2.92],[0,2.92]],4,C.negro);g.lamp.caja('mate',q-.09,q+.09,pA-.17,pA,2.55,2.58,C.negro);lam.push([q,2.7,pA-.3,1]);});
  [.75,7.95-s*.5].forEach(function(q){g.lamp.nace(3.5,.3,0,1,[24.42,3.1,q]);g.lamp.caja('luz',24.36,24.48,q-.07,q+.07,2.98,3.22);lam.push([24.2,3.1,q,.8]);});

  return {g:g,solidos:solidos,tapa:tapa,cubre:cubre,lam:lam,esp:esp,oc:oc,med:MED,pisc:P,s:s,pc:pc,pA:pA};
}

/* ---------- jardín, contexto y vehículos ---------- */
/* cada planta brota por su cuenta, de la calle al huerto, entre las fases 5 y 6 */
function verde(movil){
  var r=azar(7),V=Grupo(),d=movil?.5:1,i;
  function brota(x,h,p,t){V.nace(5+.03+.5*lim(x/35,0,1)+(t||0),.34,0,1,[x,h,p]);}
  function plata(x,p,h){brota(x,h,p,.05);for(var i=0;i<9;i++)V.fronda([x,h+1.75+r()*.4,p],i*.7+r()*.5,1.5+r()*.8,1.0+r()*.6,1.3+r()*.5,.24,10,C.palma,r);V.torno('mate',x,p,[[.13,h],[.1,h+1.2],[.07,h+2]],9,C.verde[2]);}
  /* buganvilia: trepa por los postes y se extiende sobre la pérgola */
  for(i=0;i<9;i++){var bx=12.4+i*1.35;brota(bx,PISO,1.75,-.02);V.hojas(bx,2.7+r()*.4,1.75,.28,.75,.2,Math.round(190*d),.05,C.flor,r);}
  for(i=0;i<16;i++){var x=12.6+i*.72,xz=.9+r()*.8;brota(x,3.55,xz,.12);V.hojas(x,3.62+r()*.18,xz,.7,.32,.75,Math.round(420*d),.052,i%4===3?C.flor:C.bugan,r);}
  for(i=0;i<13;i++){brota(11.7+i*1.02,PISO,.55);V.hojas(11.7+i*1.02,PISO+.35+r()*.15,.55,.5,.45,.3,Math.round(120*d),.1,C.verde,r);}
  for(i=0;i<5;i++){brota(12+i*2.7,PISO,.6,.04);for(var j=0;j<7;j++)V.fronda([12+i*2.7,PISO+.12,.6],j*.9+r()*.5,.75+r()*.3,.95,.65,.11,6,C.palma,r);}
  /* macetas del patio */
  [[12.05,2.05],[23.7,1.95],[24.1,8.0]].forEach(function(q){brota(q[0],PISO,q[1]);V.torno('barro',q[0],q[1],[[.0,PISO],[.16,PISO],[.24,PISO+.42],[.2,PISO+.44],[0,PISO+.4]],14);for(var i=0;i<12;i++)V.fronda([q[0],PISO+.42,q[1]],r()*6.28,.6+r()*.3,.85,.6,.09,6,C.palma,r);});
  /* jardín de acceso */
  brota(2.6,0,1.7);V.torno('mate',2.6,1.7,[[.13,0],[.09,1.9]],8,C.oscura);V.hojas(2.6,2.5,1.7,1.25,1.0,1.15,Math.round(1100*d),.13,C.verde,r);
  for(i=0;i<8;i++){brota(.6+i*.65,0,.6);V.hojas(.6+i*.65,.3,.55+r()*.2,.4,.35,.3,Math.round(90*d),.1,i%3?C.verde:C.bugan,r);}
  for(i=0;i<4;i++){brota(4.9,0,5.6+i*.4);V.hojas(4.9,.32,5.6+i*.4,.35,.35,.3,Math.round(80*d),.1,C.verde,r);}
  /* huerto */
  [[33.3,1.4],[33.4,3.9],[33.3,9.3]].forEach(function(q,i){brota(q[0],0,q[1],i*.03);V.torno('mate',q[0],q[1],[[.1,0],[.07,2.3]],8,C.oscura);V.hojas(q[0],2.95,q[1],1.0,.9,1.05,Math.round(900*d),.13,C.verde,r);
    for(var k=0;k<11;k++){var a=r()*6.28,b=r()*2-1,s=Math.sqrt(1-b*b);V.bola('mate',q[0]+Math.cos(a)*s*.95,2.9+b*.78,q[1]+Math.sin(a)*s*1.0,.045,[C.mostaza,C.terra,C.mostaza][i]);}});
  plata(34.2,2.6,0);plata(33.9,5.6,0);plata(34.3,6.6,0);
  return V;
}
function paisaje(movil){
  var Z=Grupo(),r=azar(21),V,palmas=[];
  function palma(x,p,H){V=Grupo();palmas.push({g:V,x:x,p:p});var tx=(r()-.5)*1.6,tp=(r()-.5)*1.6,ant=[x,0,p],n=7;
    for(var i=1;i<=n;i++){var t=i/n,q=[x+tx*t*t,H*t,p+tp*t*t];V.viga('mate',ant,q,.3-.11*t,.3-.11*t,C.gris);ant=q;}
    for(i=0;i<(movil?13:20);i++)V.fronda(ant,i*2.4+r(),2.9+r()*.8,.8+r()*1.3,2.3+r()*1.3,.72,movil?12:18,C.palma,r,true);}
  [[8,-5.5,7.5],[13.5,-7.5,9],[20,-6,8],[27,-8,9.5],[38,-2,8],[39.5,4,9.5],[38,9,8.5],[41,13,9],[31,17.5,8.5],[24,19.5,9.5],[15,17,8],[8,20,9],[-10,17,8.5],[-11,-6,8],[46,-8,9],[47,8,10],[44,20,9],[33,-14,9],[1,-13,9],[2,24,8.5]].forEach(function(q){palma(q[0],q[1],q[2]);});
  for(var i=0;i<(movil?46:80);i++){var a=r()*6.283,R=27+r()*34,x=17.5+Math.cos(a)*R*1.15,p=6.5+Math.sin(a)*R;if(x<-1&&x>-9)continue;if(x>-9&&x<37&&p>-3&&p<16)continue;
    var k=1.4+r()*2.2;Z.hojas(x,k*.8,p,k*1.2,k,k*1.2,movil?120:240,.34,C.verde,r);}
  /* casas vecinas de una planta: solo dan contexto */
  [[3,17.5,9,7,2.7,'#cfc6b4','#8f4f3a'],[17,18.5,8,6.5,2.6,'#b9c4c0','#9aa0a0'],[27,16.5,7,8,2.8,'#d6c39c','#8a4a36'],[-20,2,9,8,2.7,'#cdbfa8','#8a4a36'],[-19,-14,8,7,2.6,'#bfc7c4','#9aa0a0'],[-20,17,8,8,2.8,'#d2c7b2','#8f4f3a']].forEach(function(q){
    var x=q[0],p=q[1],w=q[2],d=q[3],h=q[4],c=hx(q[5]),t=hx(q[6]),m=x+w/2;Z.caja('mate',x,x+w,p,p+d,0,h,c);
    [[x-.4,m],[x+w+.4,m]].forEach(function(e){Z.quad('mate',[e[0],h-.1,p-.4],[e[0],h-.1,p+d+.4],[e[1],h+1.3,p+d+.4],[e[1],h+1.3,p-.4],[e[0]<m?-.4:.4,1,0],t);});
    [p,p+d].forEach(function(z,i){Z.tri('mate',[x,h,z],[x+w,h,z],[m,h+1.25,z],[0,0,i?1:-1],c);Z.caja('mate',x+w*.2,x+w*.2+1,z-.03,z+.03,1,2.1,C.oscura);Z.caja('mate',x+w*.6,x+w*.6+.9,z-.03,z+.03,0,2.1,C.madera);});});
  return {resto:Z,palmas:palmas};
}
function bus(G,x,p,col,col2){ // camioneta: 11 × 2.5 × 3 m, trompa hacia la calle
  var L=11;G.caja('mate',x+1.6,x+L,p,p+2.5,.55,3.0,col);G.caja('mate',x+.1,x+1.6,p+.25,p+2.25,.55,1.75,col);
  G.caja('mate',x+1.58,x+L+.01,p-.01,p+2.51,1.2,1.42,col2);G.caja('mate',x+1.7,x+L-.2,p-.012,p+2.512,1.85,2.55,C.negro);
  for(var i=0;i<9;i++)G.caja('mate',x+2.55+i*1.0,x+2.65+i*1.0,p-.02,p+2.52,1.8,2.6,col);
  G.caja('mate',x+1.57,x+1.6,p+.2,p+2.3,1.85,2.6,C.negro);G.caja('mate',x+2.2,x+L-.4,p+.3,p+2.2,3.0,3.18,C.plata);G.caja('mate',x,x+.12,p+.2,p+2.3,.45,.75,C.plata);
  [[.12,.4],[.12,1.9]].forEach(function(q){G.caja('mate',x+.08,x+.12,p+q[1],p+q[1]+.25,1.05,1.3,C.luz);});
  [1.1,8.7].forEach(function(q){[0,2.2].forEach(function(z){rueda(G,x+q,p+z,.5,.3);});});
}
function rueda(G,x,p,r,a){for(var i=0;i<16;i++){var t=i/16*6.2832,u=(i+1)/16*6.2832,q=function(k,g,z){return [x+Math.cos(g)*k,r+Math.sin(g)*k,z];};
  G.quad('mate',q(r,t,p),q(r,u,p),q(r,u,p+a),q(r,t,p+a),[Math.cos((t+u)/2),Math.sin((t+u)/2),0],C.negro);
  [[p,-1],[p+a,1]].forEach(function(e){G.tri('mate',[x,r,e[0]],q(r,t,e[0]),q(r,u,e[0]),[0,0,e[1]],C.negro);G.tri('mate',[x,r,e[0]+e[1]*.01],q(r*.45,t,e[0]+e[1]*.01),q(r*.45,u,e[0]+e[1]*.01),[0,0,e[1]],C.plata);});}}
function carro(G,x,p,col){var A=1.75;
  var per=[[0,.35],[0,.8],[1.05,.95],[1.7,1.42],[3.2,1.42],[4.0,1.0],[4.3,.95],[4.3,.35]];
  for(var i=0;i<per.length;i++){var a=per[i],b=per[(i+1)%per.length],n=uni([b[1]-a[1],-(b[0]-a[0]),0]);var c=(i===2||i===4)?C.negro:col;n=por(n,-1);
    G.quad('auto',[x+a[0],a[1],p],[x+b[0],b[1],p],[x+b[0],b[1],p+A],[x+a[0],a[1],p+A],n[1]<-.5&&i<7?por(n,-1):n,c);}
  [p,p+A].forEach(function(z,i){var n=[0,0,i?1:-1];for(var j=1;j<per.length-1;j++)G.tri('auto',[x+per[0][0],per[0][1],z],[x+per[j][0],per[j][1],z],[x+per[j+1][0],per[j+1][1],z],n,col);
    G.quad('auto',[x+1.25,.98,z+(i?.01:-.01)],[x+3.7,1.0,z+(i?.01:-.01)],[x+3.15,1.36,z+(i?.01:-.01)],[x+1.75,1.36,z+(i?.01:-.01)],n,C.negro);});
  [.8,3.45].forEach(function(q){rueda(G,x+q,p-.03,.32,.2);rueda(G,x+q,p+A-.17,.32,.2);});}

/* ---------- escena ---------- */
function crear(T,op){
  op=op||{};var movil=!!op.movil,quieto=!!op.quieto;
  var ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
  ren.toneMapping=T.ACESFilmicToneMapping;ren.outputColorSpace=T.SRGBColorSpace;
  var pr=Math.min(window.devicePixelRatio||1,movil?1.75:2);ren.setPixelRatio(pr);
  var esc=new T.Scene(),raiz=new T.Group();raiz.position.set(-17.5,0,-6.5);esc.add(raiz);
  esc.fog=new T.Fog(0xcfe0e8,55,190);
  var cam=new T.PerspectiveCamera(38,1.5,.08,400);

  /* mapa del lote visto desde arriba, una celda cada 10 cm. R: luz del día que llega; G: cercanía de muros; B: luz de lámparas; A: cercanía de muebles */
  var MX=370,MP=150,mapa=new Uint8Array(MX*MP*4),texM=new T.DataTexture(mapa,MX,MP,T.RGBAFormat);texM.minFilter=texM.magFilter=T.LinearFilter;
  var U={uT:{value:0},uF:{value:7},uTe:{value:0},uTecho:{value:1},uTer:{value:0},uS:{value:0},uMapa:{value:texM},uNoche:{value:0},uLluvia:{value:0},uAgua:{value:PISO-.08}};
  var RUIDO='float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float ru(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
  /* cada pieza entra en su momento: sube del piso, crece desde su base o baja y se asienta. Los techos además se levantan por hileras */
  var NACV='attribute vec4 na;attribute vec3 ce;uniform float uF,uTe;\n',
    NACE='if(na.y>0.){float t=clamp((uF-na.x)/na.y,0.,1.),e=1.-pow(1.-t,3.),m=na.w;'+
      'if(m<.5)transformed.y-=na.z*(1.-e);'+
      'else if(m<1.5){float b=e+.35*sin(t*3.14159)*(1.-t);transformed=ce+(transformed-ce)*b;}'+
      'else{float l=m<3.?clamp((uTe*1.5-(m-2.)*.9)/.5,0.,1.):0.,b=smoothstep(0.,.5,t)*(1.-l*l*l);transformed=ce+(transformed-ce)*b;transformed.y+=l*l*2.6-na.z*(1.-e);}'+
      'if(t<=0.)transformed=vec3(0.,-60.,0.);}\n';
  /* luz ambiente bajo techo, leída del mapa */
  var BAJO='uniform sampler2D uMapa;uniform float uTecho,uTer;vec4 mp(vec2 q){return texture2D(uMapa,(q+1.)/vec2(37.,15.));}\n';
  var LUZ=('{vec3 N=normalize(vNo);float pared=1.-step(.6,abs(N.y));vec4 a=mp(vP.xz+N.xz*.25),b=mp(vP.xz+N.xz*.14);float L=a.r;'+
      'if(vP.y<.56||(uTer>.5&&vP.z>8.46&&vP.x>24.4&&vP.x<31.75&&vP.y>4.3))L=1.;float d=mix(1.,L,uTecho);'+
      'float ao=mix(1.-.9*smoothstep(.03,.8,b.g),1.-1.5*max(0.,b.g-.235),pared);'+
      'ao*=1.-MUEB*.62*b.a*(1.-smoothstep(PISO+.05,PISO+.95,vP.y));'+
      'if(vP.x>6.&&vP.x<31.7)ao*=1.-.26*pared*exp(-abs(vP.y-PISO)*7.);'+
      'vec3 k=mix(vec3(.43,.375,.318),vec3(1.),d)*ao;reflectedLight.indirectDiffuse*=k;reflectedLight.indirectSpecular*=k*mix(.35,1.,d);reflectedLight.directDiffuse*=mix(1.,ao,.4);}').replace(/PISO/g,PISO.toFixed(2));
  var LAMP='{float b=mp(vP.xz+normalize(vNo).xz*.25).b;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.29)*b*2.05*uNoche*(1.-smoothstep(3.4,5.2,vP.y)*.8);}\n';
  function mat(nom,par,frag,normal,emi,op){
    op=op||{};par.vertexColors=true;var m=new T.MeshStandardMaterial(par);m.name=nom;
    m.onBeforeCompile=function(s){Object.keys(U).forEach(function(k){s.uniforms[k]=U[k];});
      s.vertexShader=NACV+'varying vec3 vP;varying vec3 vNo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vNo=normal;\n'+NACE);
      s.fragmentShader='varying vec3 vP;varying vec3 vNo;uniform float uT,uNoche,uLluvia,uAgua;\n'+RUIDO+BAJO+s.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n'+(frag||''))
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(normal||''))
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(emi||'')+(op.sinLuz?'':LAMP))
        .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(op.sinLuz?'':LUZ.replace('MUEB',op.apoyo?'1.':'0.')));};
    m.customProgramCacheKey=function(){return 'domus2-'+nom;};return m;}

  /* texturas dibujadas aquí mismo */
  function tex(n,rep,fn,al){var c=document.createElement('canvas');c.width=n;c.height=al||n;fn(c.getContext('2d'),n,al||n);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(movil?4:8,ren.capabilities.getMaxAnisotropy());return t;}
  var rt=azar(3);
  /* baldosa de barro hecha a mano: tono, manchas de cocción y cantos gastados distintos en cada pieza */
  var tBal=tex(1024,1/2.1,function(c,n){var N=6,k=n/N;c.fillStyle='#8f7159';c.fillRect(0,0,n,n);for(var q=0;q<2600;q++){c.fillStyle='rgba('+(rt()>.5?'190,160,130':'70,50,36')+','+rt()*.18+')';c.fillRect(rt()*n,rt()*n,2+rt()*3,2+rt()*3);}
    for(var i=0;i<N;i++)for(var j=0;j<N;j++){var l=48+rt()*10,h=13+rt()*8,sa=42+rt()*14,x=i*k+4,y=j*k+4,w=k-8,r=9+rt()*7;c.save();c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+w,r);c.arcTo(x+w,y+w,x,y+w,r);c.arcTo(x,y+w,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.clip();
      c.fillStyle='hsl('+h+','+sa+'%,'+l+'%)';c.fillRect(x,y,w,w);
      for(q=0;q<7;q++){var gx=x+rt()*w,gy=y+rt()*w,gr=w*(.2+rt()*.5),g=c.createRadialGradient(gx,gy,0,gx,gy,gr),t=rt()>.45?'255,205,160':'96,34,16';g.addColorStop(0,'rgba('+t+','+(.08+rt()*.2)+')');g.addColorStop(1,'rgba('+t+',0)');c.fillStyle=g;c.fillRect(x,y,w,w);}
      for(q=0;q<130;q++){c.fillStyle='rgba('+(rt()>.55?'250,215,180':'60,24,12')+','+rt()*.2+')';c.fillRect(x+rt()*w,y+rt()*w,1+rt()*2.5,1+rt()*2.5);}
      c.strokeStyle='rgba(60,26,14,.4)';c.lineWidth=5;c.strokeRect(x,y,w,w);c.strokeStyle='rgba(255,215,175,.22)';c.lineWidth=2;c.beginPath();c.moveTo(x+5,y+w-5);c.lineTo(x+5,y+5);c.lineTo(x+w-5,y+5);c.stroke();c.restore();}});
  var tTej=tex(512,1,function(c,n){var k=n/16;for(var i=0;i<16;i++)for(var j=0;j<16;j++){var l=50+rt()*16,h=12+rt()*11;c.fillStyle='hsl('+h+','+(46+rt()*18)+'%,'+l+'%)';c.fillRect(i*k,j*k,k+1,k+1);if(rt()>.8){c.fillStyle='rgba(40,38,30,.22)';c.fillRect(i*k,j*k,k,k);}
    var g=c.createLinearGradient(0,j*k,0,j*k+k);g.addColorStop(0,'rgba(30,8,4,.0)');g.addColorStop(.82,'rgba(30,8,4,.05)');g.addColorStop(.95,'rgba(20,5,3,.62)');g.addColorStop(1,'rgba(20,5,3,.1)');c.fillStyle=g;c.fillRect(i*k,j*k,k+1,k+1);}});
  var tPie=tex(256,1/1.6,function(c,n){c.fillStyle='#8f8470';c.fillRect(0,0,n,n);for(var j=0;j<4;j++)for(var i=0;i<2;i++){var o=j%2?n/4:0,l=66+rt()*10;c.fillStyle='hsl(38,'+(16+rt()*10)+'%,'+l+'%)';[0,-n].forEach(function(w){c.fillRect(o+i*n/2+2+w,j*n/4+2,n/2-4,n/4-4);});}for(var q=0;q<500;q++){c.fillStyle='rgba(60,50,35,'+rt()*.16+')';c.fillRect(rt()*n,rt()*n,1+rt()*3,1+rt()*3);}});
  var tAzu=tex(256,1/1.2,function(c,n){c.fillStyle='#d9efec';c.fillRect(0,0,n,n);var k=n/8;for(var i=0;i<8;i++)for(var j=0;j<8;j++){c.fillStyle='hsl('+(178+rt()*12)+','+(42+rt()*18)+'%,'+(56+rt()*12)+'%)';c.fillRect(i*k+1.5,j*k+1.5,k-3,k-3);}});
  /* veta de madera a lo largo de u; el color lo pone cada pieza */
  var tMad=tex(1024,1,function(c,n,al){c.fillStyle='#d6d0c8';c.fillRect(0,0,n,al);var i,x;for(i=0;i<230;i++){var y=rt()*al,a=1+rt()*4,f=.004+rt()*.006,ph=rt()*7;c.strokeStyle='rgba('+(rt()>.36?'70,44,24':'255,246,230')+','+(.05+rt()*.2)+')';c.lineWidth=.6+rt()*2;c.beginPath();for(x=0;x<=n;x+=16)c.lineTo(x,y+Math.sin(x*f*Math.PI*2/ (f*n) * Math.round(f*n) +ph)*a);c.stroke();}
    for(i=0;i<5;i++){var kx=rt()*n,ky=rt()*al;for(var r=9;r>1;r-=2){c.strokeStyle='rgba(60,34,16,.3)';c.lineWidth=1.2;c.beginPath();c.ellipse(kx,ky,r*2.6,r*.8,0,0,7);c.stroke();}}},256);
  tMad.repeat.set(1/1.7,1/.42);
  /* pintura provisional del fresco; se cambia por la imagen cuando llega */
  var tFre=tex(256,1,function(c,n,al){var g=c.createLinearGradient(0,0,0,al);g.addColorStop(0,'#8fb3b0');g.addColorStop(.7,'#a9bd9d');g.addColorStop(1,'#7d8f63');c.fillStyle=g;c.fillRect(0,0,n,al);for(var i=0;i<420;i++){c.fillStyle='hsla('+(80+rt()*50)+','+(25+rt()*20)+'%,'+(26+rt()*22)+'%,.6)';var x=rt()*n,y=al*(.35+rt()*.6);c.beginPath();c.ellipse(x,y,2+rt()*5,1+rt()*3,rt()*3,0,7);c.fill();}},144);
  var CAL='{float n=ru(vP*1.3)*.5+ru(vP*5.1)*.3+ru(vP*vec3(23.,31.,23.))*.2;diffuseColor.rgb*=.945+.085*n;if(abs(vNo.y)<.6){float d=DADO,a=max(fwidth(vP.y),.002);'+
    'float z=1.-smoothstep(d-a,d+a,vP.y);float l=smoothstep(d+.06-a,d+.06+a,vP.y)*(1.-smoothstep(d+.09-a,d+.09+a,vP.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.037,.023)*(.84+.3*n),max(z,l));}}';
  var OND='{vec2 q=vP.xz;float a=uT;float am=.022+uLluvia*.07;vec2 g=vec2(cos(q.x*2.1+q.y*1.3+a*1.1)*2.1+cos(q.x*4.7-q.y*3.1-a*1.7)*2.2+cos(q.x*9.+q.y*6.+a*2.6)*1.6*(1.+uLluvia*3.),cos(q.x*2.1+q.y*1.3+a*1.1)*1.3-cos(q.x*4.7-q.y*3.1-a*1.7)*1.5+cos(q.y*8.3-q.x*2.+a*2.1)*1.7*(1.+uLluvia*3.));normal=normalize((viewMatrix*vec4(-g.x*am,1.,-g.y*am,0.)).xyz);}';
  var CORR='{vec2 q=vP.xz;float a=uT*.7;float am=.012+uLluvia*.02;vec2 g=vec2(ru(vec3(q*1.7+a*.6,a))-ru(vec3(q*1.7+vec2(.35,0.)+a*.6,a)),ru(vec3(q*1.7+a*.6,a))-ru(vec3(q*1.7+vec2(0.,.35)+a*.6,a)))*14.;normal=normalize((viewMatrix*vec4(g.x*am*4.,1.,g.y*am*4.,0.)).xyz);}';
  var CAUS='{vec2 q=vP.xz*1.7;float a=uT*.55,c=0.;for(int i=0;i<3;i++){float f=float(i)+1.;q+=vec2(sin(q.y*1.3*f+a*f),cos(q.x*1.2*f-a*f))*.55;c+=1./(1.+22.*abs(sin(q.x+q.y*.6)));}diffuseColor.rgb*=mix(.92,1.75,c/3.)*mix(vec3(1.),vec3(.16,.8,.78),step(vP.y,uAgua));}';
  var TELA='{float w=sin((vP.x+vP.y*.5)*620.)*sin((vP.z+vP.y*.5)*620.);float n=ru(vP*9.)*.6+ru(vP*31.)*.4;diffuseColor.rgb*=.88+.2*n+.05*w*(1.-smoothstep(.0008,.004,fwidth(vP.x)+fwidth(vP.z)));}';
  var mats={
    cal:mat('cal',{color:0xf4ecdd,roughness:.93},CAL.replace('DADO','1.5'),'','',{apoyo:1}),
    calP:mat('calP',{color:0xf1e9da,roughness:.95},CAL.replace('DADO','.9')),
    blanco:mat('blanco',{color:0xf4ecdd,roughness:.93}),
    baldosa:mat('baldosa',{map:tBal,roughness:.58},'{float n=ru(vec3(vP.xz*.55,2.))*.6+ru(vec3(vP.xz*2.3,5.))*.4;diffuseColor.rgb*=.86+.26*n;}','','',{apoyo:1}),
    teja:mat('teja',{map:tTej,roughness:.86},'','','',{sinLuz:1}),
    techo:mat('techo',{color:0x8a6242,roughness:.9},'{float z=fract(vP.x*3.6);diffuseColor.rgb*=(.86+.2*ru(vP*vec3(3.6,1.,9.)))*mix(.72,1.,smoothstep(0.,.05,z)*smoothstep(1.,.95,z));}'),
    piedra:mat('piedra',{map:tPie,color:0xf6efe2,roughness:.88},'','','',{apoyo:1}),
    azulejo:mat('azulejo',{map:tAzu,roughness:.35},CAUS,'','totalEmissiveRadiance+=diffuseColor.rgb*vec3(.22,.8,.78)*uNoche*.62;',{sinLuz:1}),
    concreto:mat('concreto',{color:0xcdbfa6,roughness:.92},'{float n=ru(vP*vec3(5.,1.4,5.))*.5+ru(vP*17.)*.3+ru(vP*47.)*.2;diffuseColor.rgb*=mix(vec3(.66,.63,.58),vec3(1.06),n);}'),
    barro:mat('barro',{color:0xa5532f,roughness:.8},'{diffuseColor.rgb*=.84+.3*ru(vP*vec3(7.,19.,7.));}'),
    mate:mat('mate',{roughness:.78}),
    madera:mat('madera',{map:tMad,roughness:.62}),
    tela:mat('tela',{roughness:.96},TELA),
    manta:mat('manta',{roughness:.96,side:T.DoubleSide},TELA,'if(!gl_FrontFacing)normal=-normal;'),
    fibra:mat('fibra',{roughness:.9},'{float a=atan(vNo.z,vNo.x);diffuseColor.rgb*=.72+.36*step(.5,fract(vP.y*42.))*step(.5,fract(a*9.+floor(vP.y*42.)*.5))+.1*ru(vP*40.);}'),
    loza:mat('loza',{color:0xf6f3ec,roughness:.16}),
    metal:mat('metal',{roughness:.32,metalness:.85}),
    vidrio:mat('vidrio',{color:0xcfe6e2,roughness:.05,transparent:true,opacity:.16,depthWrite:false}),
    fresco:mat('fresco',{map:tFre,roughness:.95},'{diffuseColor.rgb*=.93+.1*ru(vP*11.);}'),
    luz:new T.MeshBasicMaterial({color:0xffc27a}),
    auto:mat('auto',{roughness:.25,metalness:.35}),
    hoja:mat('hoja',{roughness:.72,side:T.DoubleSide},'','if(!gl_FrontFacing)normal=-normal;','totalEmissiveRadiance+=diffuseColor.rgb*.05*(1.-uNoche);'),
    pasto:mat('pasto',{roughness:1},'{float n=ru(vP*vec3(.5,1.,.5))*.34+ru(vP*vec3(1.9,1.,1.9))*.33+ru(vP*vec3(9.,1.,9.))*.33;float z=ru(vP*vec3(.13,1.,.13)+4.)*.6+ru(vP*vec3(.9,1.,.9))*.4;diffuseColor.rgb*=mix(mix(vec3(.115,.165,.045),vec3(.235,.27,.085),n),vec3(.4,.325,.2)*(.8+.4*n),smoothstep(.42,.86,z)*.7);}'),
    tierra:mat('tierra',{roughness:1},'{float n=ru(vP*vec3(.7,1.,2.3))*.6+ru(vP*vec3(5.,1.,9.))*.4;diffuseColor.rgb*=mix(vec3(.27,.2,.125),vec3(.46,.36,.24),n);}')
  };
  mats.luz.toneMapped=false;
  if(op.fresco)new T.TextureLoader().load(op.fresco,function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;mats.fresco.map=t;sucio=true;});
  var mAgua=mat('agua',{color:0x0f8f92,roughness:.05,transparent:true,opacity:.5},'',OND,'totalEmissiveRadiance+=vec3(.01,.2,.2)*uNoche;',{sinLuz:1});
  var mRio=mat('rio',{color:0x5a4a2e,roughness:.14,transparent:true,opacity:.94},'{diffuseColor.rgb*=.8+.4*ru(vec3(vP.xz*.35+uT*.1,1.));}',CORR,'{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2),o=ru(vec3(vP.xz*vec2(.7,2.1)+uT*.4,uT*.3))*.65+ru(vec3(vP.xz*vec2(2.3,5.2)-uT*.5,uT*.4))*.35;totalEmissiveRadiance+=fogColor*vec3(.74,.9,1.)*(.05+.62*fr)*(.82+.36*o);}',{sinLuz:1});
  var listaM=Object.keys(mats).map(function(k){return mats[k];}).concat([mAgua,mRio]);
  /* la sombra acompaña a las piezas mientras se mueven */
  mats._sombra=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  mats._sombra.onBeforeCompile=function(s){s.uniforms.uF=U.uF;s.uniforms.uTe=U.uTe;s.vertexShader=NACV+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+NACE);};
  mats._sombra.customProgramCacheKey=function(){return 'domus2-sombra';};
  mats.techo.shadowSide=T.DoubleSide;/* la losa hace sombra por arriba y por abajo: sin hilos de luz donde toca el muro */

  /* terreno */
  var S=Grupo();
  [[-140,-7,-140,150],[-.2,0,-140,150],[0,35,-140,0],[0,35,13,150],[35,170,-140,150]].forEach(function(q){S.piso('pasto',q[0],q[1],q[2],q[3],0);});
  S.piso('tierra',-7,-.2,-140,150,.0);S.piso('pasto',0,6,0,13,.0);S.piso('pasto',31.7,35,0,13,.0);S.piso('piedra',.2,5.3,3.3,4.9,.02);S.piso('piedra',.2,5.8,7,12.7,.015);S.piso('pasto',6,31.7,0,.2,0);S.piso('pasto',6,31.7,12.8,13,0);
  var suelo=S.listo(T,mats,true);raiz.add(suelo);
  var tapaG=Grupo();tapaG.piso('pasto',6,31.7,.2,12.8,0);var tapa=tapaG.listo(T,mats,true);raiz.add(tapa);
  /* traza del lote vacío, con sus dos medidas escritas en el suelo */
  var traza=new T.Group();[[0,35,0,.12],[0,35,12.88,13],[0,.12,0,13],[34.88,35,0,13]].forEach(function(q){var me=new T.Mesh(new T.PlaneGeometry(q[1]-q[0],q[3]-q[2]),new T.MeshBasicMaterial({color:0xffffff,fog:false}));me.rotation.x=-Math.PI/2;me.position.set((q[0]+q[1])/2,.03,(q[2]+q[3])/2);traza.add(me);});raiz.add(traza);
  var medidas=new T.Group();[['35 m',17.5,-1.7,[-1,0],[0,1]],['13 m',-1.9,6.5,[0,1],[1,0]]].forEach(function(q){
    var c=document.createElement('canvas');c.width=512;c.height=192;var k=c.getContext('2d');k.font='700 150px "Source Sans 3", system-ui, sans-serif';k.textAlign='center';k.textBaseline='middle';k.shadowColor='rgba(20,24,14,.55)';k.shadowBlur=14;k.fillStyle='#fff';k.fillText(q[0],256,100);
    var A=3.1,B=1.16,u=q[3],w=q[4],P=[[-A,-B],[A,-B],[A,B],[-A,B]].map(function(e){return [q[1]+u[0]*e[0]+w[0]*e[1],.05,q[2]+u[1]*e[0]+w[1]*e[1]];}),ge=new T.BufferGeometry();
    ge.setAttribute('position',new T.Float32BufferAttribute([].concat(P[0],P[1],P[2],P[0],P[2],P[3]),3));ge.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
    var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;var me=new T.Mesh(ge,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide}));medidas.add(me);});raiz.add(medidas);

  var pai=paisaje(movil);raiz.add(pai.resto.listo(T,mats,true));pai.palmas.forEach(function(q){q.o=q.g.listo(T,mats,true);q.o.position.set(0,0,0);q.k=1;raiz.add(q.o);});
  var plantas=verde(movil).listo(T,mats);raiz.add(plantas);
  var bg=Grupo();bus(bg,.5,5.2,hx('#b3261e'),hx('#f2c230'));bus(bg,12.05,5.2,hx('#1f5fa8'),hx('#efe9de'));bus(bg,23.6,5.2,hx('#1f7a4d'),hx('#f2c230'));var buses=bg.listo(T,mats);raiz.add(buses);
  var cg=Grupo();carro(cg,.8,7.6,hx('#8a2f26'));carro(cg,.8,10.4,hx('#c9ccca'));var carros=cg.listo(T,mats);raiz.add(carros);

  /* agua de la piscina e inundación */
  var agua=new T.Mesh(new T.PlaneGeometry(1,1),mAgua);agua.geometry.rotateX(-Math.PI/2);agua.receiveShadow=true;
  function planoAgua(P){var ge=new T.PlaneGeometry(P.x1-P.x0,P.p1-P.p0,1,1);ge.rotateX(-Math.PI/2);ge.translate((P.x0+P.x1)/2,0,(P.p0+P.p1)/2);colorea(ge);agua.geometry.dispose();agua.geometry=ge;}
  function colorea(ge){var n=ge.attributes.position.count,a=new Float32Array(n*3).fill(1);ge.setAttribute('color',new T.BufferAttribute(a,3));}
  raiz.add(agua);
  var rio=new T.Group();[[-140,6,-140,150],[6,31.7,-140,.0],[6,31.7,13,150],[31.7,170,-140,150]].forEach(function(q){var ge=new T.PlaneGeometry(q[1]-q[0],q[3]-q[2]);ge.rotateX(-Math.PI/2);ge.translate((q[0]+q[1])/2,0,(q[2]+q[3])/2);colorea(ge);rio.add(new T.Mesh(ge,mRio));});
  var ge0=new T.PlaneGeometry(25.7,13);ge0.rotateX(-Math.PI/2);ge0.translate(18.85,0,6.5);colorea(ge0);var rioIn=new T.Mesh(ge0,mRio);rio.add(rioIn);rio.visible=false;raiz.add(rio);

  /* luces */
  var luz=new T.DirectionalLight(0xffffff,3);luz.castShadow=true;var sm=movil?2048:4096;luz.shadow.mapSize.set(sm,sm);var sc=luz.shadow.camera;sc.left=-22;sc.right=22;sc.top=22;sc.bottom=-22;sc.near=10;sc.far=130;luz.shadow.bias=-.0004;luz.shadow.normalBias=.03;esc.add(luz,luz.target);
  /* faroles de verdad, pocos: dan forma y brillo. El resto de la luz cálida va calculada en el mapa */
  var faroles=[],fPisc=null;
  function farol(x,h,p,I,d,col){var l=new T.PointLight(col||0xffb066,0,d||8,1.7);l.position.set(x,h,p);l.userData.I=I;raiz.add(l);faroles.push(l);return l;}
  if(movil)farol(17.9,2.7,7.6,11,9);else{farol(14.2,2.7,7.6,7,8);farol(21.6,2.7,7.6,7,8);fPisc=farol(17.8,.1,4.1,9,8,0x5fe0d8);}
  farol(28,3.4,4.4,9,9);

  /* mapa de luz: la claridad del día entra por puertas y ventanas y se reparte por los cuartos, celda por celda, con los muros como barrera.
     Es una aproximación por difusión, no un estudio de iluminación. */
  function calcMapa(k){
    var n=MX*MP,tr=new Float32Array(n).fill(1),cu=new Uint8Array(n),L=new Float32Array(n),mu=new Float32Array(n),me=new Float32Array(n),la=new Float32Array(n),i,j,q,it;
    function rec(r,fn){var a=Math.max(0,Math.ceil((r[0]+1)*10-.5)),b=Math.min(MX-1,Math.floor((r[1]+1)*10-.5)),c=Math.max(0,Math.ceil((r[2]+1)*10-.5)),d=Math.min(MP-1,Math.floor((r[3]+1)*10-.5));for(var y=c;y<=d;y++)for(var x=a;x<=b;x++)fn(y*MX+x,x,y);}
    k.tapa.forEach(function(r){rec(r,function(i){tr[i]=Math.min(tr[i],r[4]);});});
    k.cubre.forEach(function(r){rec(r,function(i){cu[i]=1;});});
    k.solidos.forEach(function(r){if(r[4]===9)rec(r,function(i){mu[i]=1;});else if(r[4]>.3)rec(r,function(i){me[i]=1;});});
    var ce=[];for(i=0;i<n;i++){L[i]=cu[i]?0:1;if(cu[i]&&tr[i]>.01)ce.push(i);}
    var kp=Math.pow(.1/2.4,2),w=1.93;
    for(it=0;it<140;it++)for(j=0;j<ce.length;j++){i=ce[j];q=tr[i];var a=Math.min(q,tr[i-1]),b=Math.min(q,tr[i+1]),c=Math.min(q,tr[i-MX]),d=Math.min(q,tr[i+MX]);L[i]+=w*((a*L[i-1]+b*L[i+1]+c*L[i-MX]+d*L[i+MX])/(a+b+c+d+kp)-L[i]);}
    /* los muros toman la claridad de su lado más oscuro, para que la de afuera no se cuele por las esquinas */
    var lleno=new Uint8Array(n);for(i=0;i<n;i++)lleno[i]=tr[i]>.01?1:0;
    for(it=0;it<2;it++){var nu=[];for(i=MX+1;i<n-MX-1;i++)if(!lleno[i]){var s=2;[i-1,i+1,i-MX,i+MX].forEach(function(z){if(lleno[z])s=Math.min(s,L[z]);});if(s<2)nu.push([i,s]);}nu.forEach(function(z){L[z[0]]=z[1];lleno[z[0]]=1;});}
    /* lámparas: alcance con los muros tapando */
    k.lam.forEach(function(z){var R=5,x0=z[0],p0=z[2];rec([x0-R,x0+R,p0-R,p0+R],function(i,x,y){if((x&1)||(y&1))return;var dx=x*.1-.95-x0,dp=y*.1-.95-p0,D=Math.hypot(dx,dp);if(D>R)return;var N=Math.ceil(D/.1);
        for(var u=1;u<N;u++){var e=u/N,o=Math.floor((p0+dp*e+1)*10)*MX+Math.floor((x0+dx*e+1)*10);if(tr[o]<.05&&u*.1>.25&&D-u*.1>.1)return;}
        var v=z[3]/(1+.9*D*D)*(1-D/R);[i,i+1,i+MX,i+MX+1].forEach(function(o){if(o<n)la[o]+=v;});});});
    function borra(A,r){var B=new Float32Array(n),x,y,s;for(y=0;y<MP;y++){s=0;for(x=-r;x<MX;x++){if(x+r<MX)s+=A[y*MX+x+r];if(x-r-1>=0)s-=A[y*MX+x-r-1];if(x>=0)B[y*MX+x]=s/(2*r+1);}}
      for(x=0;x<MX;x++){s=0;for(y=-r;y<MP;y++){if(y+r<MP)s+=B[(y+r)*MX+x];if(y-r-1>=0)s-=B[(y-r-1)*MX+x];if(y>=0)A[y*MX+x]=s/(2*r+1);}}}
    borra(mu,2);borra(mu,2);borra(me,2);borra(me,1);borra(la,1);
    for(i=0;i<n;i++){mapa[i*4]=lim(L[i],0,1)*255;mapa[i*4+1]=lim(mu[i],0,1)*255;mapa[i*4+2]=lim(la[i]*.6,0,1)*255;mapa[i*4+3]=lim(me[i],0,1)*255;}
    texM.needsUpdate=true;}
  function claridad(x,p){var i=Math.floor((x+1)*10),j=Math.floor((p+1)*10);return i<0||j<0||i>=MX||j>=MP?1:mapa[(j*MX+i)*4]/255;}

  /* cielo */
  var cu={uZ:{value:new T.Color()},uH:{value:new T.Color()},uSol:{value:new T.Vector3(0,1,0)},uCol:{value:new T.Color()},uN:{value:0},uNub:{value:.35},uT:U.uT};
  var mCielo=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:true,uniforms:cu,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;uniform vec3 uZ,uH,uSol,uCol;uniform float uN,uNub,uT;'+RUIDO+
      'void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uH,uZ,pow(y,.48));float s=max(dot(v,uSol),0.);c+=uCol*(pow(s,6.)*.16+pow(s,60.)*.35+smoothstep(.9994,.9998,s)*14.)*(1.-uNub*.7);'+
      'if(v.y>.02){vec2 q=v.xz/(v.y+.16)*1.5+uT*.004;float f=ru(vec3(q*1.2,1.))*.5+ru(vec3(q*2.7,4.))*.27+ru(vec3(q*6.,7.))*.15+ru(vec3(q*13.,2.))*.08;float n=smoothstep(.62-uNub*.35,.95-uNub*.3,f)*smoothstep(.02,.22,v.y);c=mix(c,mix(uH*1.04,uCol*.55+uH*.6,.35)*(1.-uNub*.35),n*.8);}'+
      'if(uN>.01&&v.y>0.){vec3 g=floor(v*190.);float e=step(.9968,hs(g))*smoothstep(0.,.25,v.y);c+=e*uN*(.35+.65*hs(g+3.));}'+
      'if(v.y<0.)c=mix(uH,uH*vec3(.42,.4,.3),smoothstep(0.,-.12,v.y));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  var domo=new T.Mesh(new T.SphereGeometry(300,32,20),mCielo);domo.frustumCulled=false;esc.add(domo);
  var mReb=mCielo.clone();mReb.uniforms=cu;mReb.fragmentShader=mCielo.fragmentShader.replace('gl_FragColor=vec4(c,1.)','float lu=dot(c,vec3(.3,.55,.15));c=mix(vec3(lu)*vec3(1.05,1.,.93),c,.5);if(v.y<0.)c=mix(c,uH*vec3(.8,.66,.48),.8);gl_FragColor=vec4(c,1.)');
  var esc2=new T.Scene(),domo2=new T.Mesh(new T.SphereGeometry(50,24,16),mReb);esc2.add(domo2);
  var pm=new T.PMREMGenerator(ren),amb=null;
  /* altura del sol → colores: [alt, cenit, horizonte, color del sol, fuerza del sol, ambiente, exposición, noche] */
  var K=[[-90,'#060b1c','#0e1830','#8fa8d8',1.15,1.7,1.25,1],[-9,'#0a1430','#1c2748','#8fa8d8',1.15,1.6,1.25,1],[-3,'#1d3160','#a8644e','#ff9a5c',.0,1.0,1.15,.75],[1.5,'#3a5f98','#ffae74','#ff9c55',1.1,1.0,1.05,.3],[8,'#5a8fc4','#ffd9a8','#ffc07c',3.6,.85,1.12,0],[22,'#559bd8','#eef0e8','#ffe3b8',5.2,.78,1.06,0],[90,'#4090dc','#dcebf0','#fff1da',5.6,.76,1.0,0]];
  var ca=new T.Color(),cb=new T.Color();
  var est={dia:355,hora:15,frente:0,lluvia:false,brisa:false,techos:true,nivel:0,op:{callejon:false,terraza:false},fase:7,modo:'orbita'},expo=1,ojo=1,lluv=0;
  var ultAmb=-99,ultLl=-1;
  function mezC(o,a,b,t){ca.set(a);cb.set(b);o.copy(ca).lerp(cb,t);}
  function ilumina(){
    var q=sol(est.dia,est.hora),v=rumbo(q.az,q.alt,est.frente),i=0;while(i<K.length-2&&q.alt>K[i+1][0])i++;var a=K[i],b=K[i+1],t=lim((q.alt-a[0])/(b[0]-a[0]),0,1);
    var ll=lluv;mezC(cu.uZ.value,a[1],b[1],t);mezC(cu.uH.value,a[2],b[2],t);mezC(cu.uCol.value,a[3],b[3],t);
    var n=mez(a[7],b[7],t);if(ll>0){ca.setRGB(.33,.37,.41).multiplyScalar(1-n*.86);cu.uZ.value.lerp(ca,.8*ll);ca.setRGB(.58,.62,.64).multiplyScalar(1-n*.86);cu.uH.value.lerp(ca,.8*ll);}
    cu.uSol.value.set(v[0],v[1],v[2]);cu.uN.value=n*(1-ll);cu.uNub.value=mez(.35,1,ll);U.uNoche.value=n;U.uLluvia.value=ll;
    var luna=q.alt<-3;var L=luna?uni([-.45,.75,-.5]):v;if(!luna&&L[1]<.03)L=uni([L[0],.03,L[2]]);
    luz.position.set(L[0]*60,L[1]*60,L[2]*60);luz.color.copy(cu.uCol.value);luz.intensity=mez(a[4],b[4],t)*mez(1,.12,ll);
    expo=mez(a[6],b[6],t);ren.toneMappingExposure=expo*ojo;esc.fog.color.copy(cu.uH.value);
    faroles.forEach(function(l){l.intensity=l.userData.I*n*1.6;});ca.set('#b5a78f');cb.set('#ffcf8f');mats.luz.color.copy(ca).lerp(cb,n);
    if(Math.abs(q.alt-ultAmb)>(est.corre?2.2:.8)||Math.abs(ll-ultLl)>.2||(ll!==ultLl&&(ll===0||ll===1))){ultAmb=q.alt;ultLl=ll;var viejo=amb;amb=pm.fromScene(esc2,0,.1,120);esc.environment=amb.texture;if(viejo)viejo.dispose();}
    var ei=mez(a[5],b[5],t);listaM.forEach(function(m){m.envMapIntensity=ei;});sombra();return q;}
  function sombra(){ren.shadowMap.needsUpdate=true;sucio=true;}

  /* armar la casa y sus piezas */
  var K3=null,pie={},alza=false,levanta=false,pend=null;
  function bota(o){o.traverse(function(e){if(e.geometry)e.geometry.dispose();});}
  /* espejos: se dibuja la escena vista desde el otro lado del vidrio, a media resolución, solo cuando hay uno cerca */
  var espejos=[],camE=new T.PerspectiveCamera(),texE=null,mTex=new T.Matrix4(),nE=new T.Vector3(),oE=new T.Vector3(),tE=new T.Vector3(),plE=new T.Plane(),c4=new T.Vector4(),q4=new T.Vector4();
  function hazEspejos(){espejos.forEach(function(e){raiz.remove(e.m);e.m.geometry.dispose();e.m.material.dispose();});espejos=K3.esp.map(function(e){var ge=new T.PlaneGeometry(e.w,e.h),m=new T.ShaderMaterial({uniforms:{t:{value:null},k:{value:mTex},on:{value:0},uF:U.uF,uC:{value:new T.Color()}},
      vertexShader:'uniform mat4 k;uniform float uF;varying vec4 q;varying vec2 u;void main(){u=uv;q=k*modelMatrix*vec4(position,1.);gl_Position=uF<3.6?vec4(0.,0.,2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D t;uniform float on;uniform vec3 uC;varying vec4 q;varying vec2 u;void main(){vec3 c=on>.5?texture2D(t,q.xy/q.w).rgb*vec3(.93,.96,.95):uC*(.8+.35*u.y);gl_FragColor=vec4(c,1.);}'});
      var me=new T.Mesh(ge,m);me.position.set(e.o[0],e.o[1],e.o[2]);me.rotation.y=Math.atan2(e.n[0],e.n[2]);raiz.add(me);return {m:me,e:e};});}
  function refleja(){var b=null,D=5.5;espejos.forEach(function(s){s.m.material.uniforms.on.value=0;var v=.34*(1-U.uNoche.value)+.12;s.m.material.uniforms.uC.value.setRGB(v,v*1.02,v);if(est.modo!=='paso'||vuelo)return;var e=s.e,dx=cam.position.x+17.5-e.o[0],dp=cam.position.z+6.5-e.o[2],d=Math.hypot(dx,dp),f=dx*e.n[0]+dp*e.n[2];
      if(d<D&&f>.05){vT.set(-dx,0,-dp).normalize();cam.getWorldDirection(vB);if(vT.x*vB.x+vT.z*vB.z>.1&&alcanza(e.o[0]+e.n[0]*.3,e.o[2]+e.n[2]*.3)){D=d;b=s;}}});
    if(!b)return;var e=b.e;nE.set(e.n[0],e.n[1],e.n[2]);oE.set(e.o[0]-17.5,e.o[1],e.o[2]-6.5);
    camE.position.subVectors(oE,cam.position).reflect(nE).negate().add(oE);vT.set(0,0,-1).applyQuaternion(cam.quaternion).add(cam.position);tE.subVectors(oE,vT).reflect(nE).negate().add(oE);
    camE.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(nE);camE.lookAt(tE);camE.updateMatrixWorld();camE.projectionMatrix.copy(cam.projectionMatrix);
    mTex.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(camE.projectionMatrix).multiply(camE.matrixWorldInverse);
    /* recorta lo que queda detrás del vidrio */
    plE.setFromNormalAndCoplanarPoint(nE,oE).applyMatrix4(camE.matrixWorldInverse);c4.set(plE.normal.x,plE.normal.y,plE.normal.z,plE.constant);var P=camE.projectionMatrix.elements;
    q4.set((Math.sign(c4.x)+P[8])/P[0],(Math.sign(c4.y)+P[9])/P[5],-1,(1+P[10])/P[14]);c4.multiplyScalar(2/c4.dot(q4));P[2]=c4.x;P[6]=c4.y;P[10]=c4.z+1;P[14]=c4.w;camE.projectionMatrixInverse.copy(camE.projectionMatrix).invert();
    var w=Math.max(2,Math.floor(W/2)),h=Math.max(2,Math.floor(H/2)),tw=Math.floor(w*pr),th=Math.floor(h*pr);if(!texE||texE.image.width!==tw||texE.image.height!==th){if(texE)texE.dispose();texE=new T.FramebufferTexture(tw,th);texE.minFilter=texE.magFilter=T.LinearFilter;}
    b.m.visible=false;domo.position.copy(camE.position);ren.setViewport(0,0,w,h);ren.render(esc,camE);ren.copyFramebufferToTexture(vZ,texE);ren.setViewport(0,0,W,H);b.m.visible=true;b.m.material.uniforms.t.value=texE;b.m.material.uniforms.on.value=1;}
  var vZ=new T.Vector2(0,0);
  function construye(){
    Object.keys(pie).forEach(function(k){raiz.remove(pie[k]);bota(pie[k]);});pie={};
    K3=casa(est.op);Object.keys(K3.g).forEach(function(k){pie[k]=K3.g[k].listo(T,mats);raiz.add(pie[k]);});
    hazEspejos();U.uS.value=K3.s;U.uTer.value=est.op.terraza?1:0;calcMapa(K3);planoAgua(K3.pisc);if(fPisc)fPisc.position.z=(K3.pisc.p0+K3.pisc.p1)/2;malla=null;fase(est.fase);}
  /* fase 0: lote vacío · 1: podio · 2: muros · 3: columnas · 4: agua · 5: techos · 6: vida. Cada pieza sabe cuándo entra (ver Grupo.nace) */
  function fase(t){est.fase=t;U.uF.value=t;var f=function(a,b){return lim((t-a)/(b-a),0,1);};
    /* la tierra del hueco baja como en una excavación */
    tapa.visible=t<1;tapa.position.y=-.9*suave(f(.74,.99));traza.visible=t<1.6;
    var m=1-suave(f(.2,.7));medidas.visible=m>.01;medidas.children.forEach(function(q){q.material.opacity=m;});
    var bx=suave(f(0,.6));buses.visible=bx<1;buses.position.x=-75*bx*bx;
    var w=suave(f(3,3.95));agua.visible=w>.001;U.uAgua.value=mez(-.72,PISO-.08,w);agua.position.y=U.uAgua.value;
    pie.podio.visible=t>.35;['muroP','frente','ala','fondo'].forEach(function(k){pie[k].visible=t>1;});pie.cols.visible=pie.perg.visible=t>2;pie.puertas.visible=t>2.35;pie.mueb.visible=t>3.2;
    ['tFrente','tAla','tFondo'].forEach(function(k){pie[k].visible=t>4;});plantas.visible=t>5;pie.lamp.visible=t>3.75;
    carros.visible=t>5.1;carros.position.x=-16*(1-sale(f(5.1,5.9)));techoLuz();sombra();}
  function techoLuz(){U.uTecho.value=(1-suave(U.uTe.value))*suave((est.fase-4.5)/.45);}
  /* los techos se levantan hilera por hilera y se vuelven a asentar */
  function mueveTechos(dt){var m=est.techos&&!alza&&!levanta?0:1,v=U.uTe.value;if(v===m)return;v=quieto?m:v<m?Math.min(m,v+dt/.95):Math.max(m,v-dt/1.05);U.uTe.value=v;techoLuz();sombra();}

  /* sol sobre la piscina: se mira la casa desde el sol y se cuenta cuánta agua queda a la vista.
     Cuenta todo lo que da sombra en el modelo: muros, techos, columnas, pérgola y plantas. */
  var camS=new T.OrthographicCamera(-1,1,1,-1,1,120),negro=new T.MeshBasicMaterial({color:0,side:T.DoubleSide,fog:false}),blanca=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false,toneMapped:false})),esc3=new T.Scene();
  camS.layers.set(3);blanca.layers.set(3);blanca.frustumCulled=false;esc3.add(blanca);
  function solTabla(L){var N=96,co=Math.min(6,L.length),fi=Math.ceil(L.length/co),P=K3.pisc,y=PISO-.08,res=[],e=[[P.x0,P.p0],[P.x1,P.p0],[P.x1,P.p1],[P.x0,P.p1]].map(function(q){return new T.Vector3(q[0]-17.5,y,q[1]-6.5);});
    var fa=est.fase,sm=ren.shadowMap.needsUpdate,cambia=fa<7,rt=new T.WebGLRenderTarget(N*co,N*fi),col=ren.getClearColor(new T.Color()),al=ren.getClearAlpha(),fo=esc.background,ac=ren.autoClear;
    if(cambia)fase(7);ren.shadowMap.needsUpdate=false;
    blanca.geometry.setFromPoints([e[0],e[1],e[2],e[0],e[2],e[3]]);raiz.traverse(function(m){if(m.isMesh&&m.castShadow)m.layers.enable(3);});
    ren.setRenderTarget(rt);ren.setClearColor(0,1);ren.clear();ren.autoClear=false;esc.background=null;esc.overrideMaterial=negro;
    var c=new T.Vector3().addVectors(e[0],e[2]).multiplyScalar(.5),dir=new T.Vector3(),v=new T.Vector3();
    L.forEach(function(q,n){var o=sol(q[0],q[1]);if(o.alt<=0)return;var d=rumbo(o.az,o.alt,q[2]);dir.set(d[0],d[1],d[2]).normalize();
      camS.position.copy(c).addScaledVector(dir,60);camS.up.set(Math.abs(dir.x)>.9?0:1,Math.abs(dir.x)>.9?1:0,0);camS.lookAt(c);camS.updateMatrixWorld();
      var m=e.map(function(k){v.copy(k).applyMatrix4(camS.matrixWorldInverse);return [v.x,v.y];}),xs=m.map(function(k){return k[0];}),ys=m.map(function(k){return k[1];});
      camS.left=Math.min.apply(0,xs);camS.right=Math.max.apply(0,xs);camS.bottom=Math.min.apply(0,ys);camS.top=Math.max.apply(0,ys);camS.updateProjectionMatrix();
      var a=0;m.forEach(function(k,i){var w=m[(i+1)%4];a+=k[0]*w[1]-w[0]*k[1];});
      rt.viewport.set(n%co*N,Math.floor(n/co)*N,N,N);ren.setRenderTarget(rt);ren.render(esc,camS);ren.render(esc3,camS);
      res[n]=Math.abs(a/2)/((camS.right-camS.left)*(camS.top-camS.bottom))*N*N;});
    var px=new Uint8Array(N*co*N*fi*4);ren.readRenderTargetPixels(rt,0,0,N*co,N*fi,px);
    esc.overrideMaterial=null;esc.background=fo;ren.autoClear=ac;ren.setClearColor(col,al);ren.setRenderTarget(null);rt.dispose();
    if(cambia)fase(fa);ren.shadowMap.needsUpdate=sm||cambia;sucio=true;
    return L.map(function(q,n){if(!res[n])return 0;var k=0,x0=n%co*N,y0=Math.floor(n/co)*N;for(var y=0;y<N;y++)for(var x=0;x<N;x++)if(px[((y0+y)*N*co+x0+x)*4+1]>128)k++;var f=k/res[n];return f<.005?0:f>.985?1:f;});}
  function solPiscina(dia,hora,frente){return solTabla([[dia,hora,frente]])[0];}

  /* brisa: cintas que recorren la casa; ilustran el patrón esperado, no son una simulación */
  var NH=movil?44:78,NP=30,hilos=[],nv=NH*NP*2,bp=new Float32Array(nv*3),bt=new Float32Array(nv*3),bs=new Float32Array(nv),bl=new Float32Array(nv),bi=[];
  (function(){for(var i=0;i<NH;i++)for(var j=0;j<NP;j++){var k=(i*NP+j)*2;bl[k]=-1;bl[k+1]=1;if(j<NP-1)bi.push(k,k+1,k+2,k+1,k+3,k+2);}})();
  var gB=new T.BufferGeometry();gB.setAttribute('position',new T.BufferAttribute(bp,3));gB.setAttribute('tg',new T.BufferAttribute(bt,3));gB.setAttribute('f',new T.BufferAttribute(bs,1));gB.setAttribute('la',new T.BufferAttribute(bl,1));gB.setIndex(bi);
  var mB=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uC:{value:new T.Color(.86,.98,1)},uA:{value:0}},
    vertexShader:'attribute vec3 tg;attribute float f,la;varying float a,l;void main(){a=f;l=la;vec4 m=modelViewMatrix*vec4(position,1.);vec3 t=(modelViewMatrix*vec4(tg,0.)).xyz,n=cross(t,normalize(m.xyz));float L=length(n);n=L>1e-5?n/L:vec3(0.,1.,0.);m.xyz+=n*la*max(.012+.05*f,-m.z*.0011)*step(.0001,f);gl_Position=projectionMatrix*m;}',
    fragmentShader:'varying float a,l;uniform vec3 uC;uniform float uA;void main(){float k=a*(.35+.65*a)*(1.-l*l)*uA;if(k<.004)discard;gl_FragColor=vec4(uC,k*.9);}'});
  var brisa=new T.Mesh(gB,mB);brisa.frustumCulled=false;brisa.visible=false;brisa.renderOrder=5;raiz.add(brisa);
  function hazBrisa(){var r=azar(11);hilos=[];var f=est.frente,s=K3.s;for(var i=0;i<NH;i++){var a=r(),b=r(),c=r(),q;
      if(f===0||f===180){var ps=mez(1.6,6.9-s,a),pv=mez(3.4,4.8,a),hs=mez(1.1,3.2,b);
        q=c<.72?[[40,mez(2.6,4.2,b),mez(-1,12,a)],[35.2,mez(2.7,3.6,b),mez(1,8,a)],[31.6,hs,ps],[28,hs,ps],[24.4,hs,ps],[20,mez(1.1,2.6,b),mez(2.2,7.6-s,a)],[14,mez(1,2.4,b),mez(2.6,6.4-s,a)],[11,mez(.9,2.6,b),pv],[8,mez(.9,2.6,b),pv],[5.5,mez(.8,2.4,b),pv],[1,mez(1.2,3.2,b),pv],[-4,3.2,mez(2,7,a)]]
          :[[40,4,mez(0,10,a)],[35,3.4,ps],[31.6,hs,ps],[26,hs,ps],[21,2,ps],[17,2.6,mez(2.4,6,a)],[15,4.6,mez(2.4,6,a)],[14,7,mez(2.4,6,a)],[12,9.5,mez(2,6,a)]];
        if(f===180)q=q.slice().reverse();}
      else{var x=mez(1,34,a);q=[[x+2,mez(2.8,6.5,b),18],[x+1,mez(3.6,6.5,b),13.4],[x,mez(5.1,7,b),10],[x,mez(4.9,6.6,b),6.5]];if(c<.35&&x>11&&x<24)q.push([x-.5,2.6,3.4],[x+.4,1.6,4.2],[x+1.2,3.4,3]);q.push([x-1,mez(4.4,6,b),1],[x-2,mez(3.6,6,b),-6]);if(f===90)q=q.map(function(e){return [e[0],e[1],13-e[2]];});}
      var cu3=new T.CatmullRomCurve3(q.map(function(e){return new T.Vector3(e[0],e[1],e[2]);}));hilos.push({q:cu3.getSpacedPoints(70),o:r(),v:(.09+r()*.05)*(f===180?.7:1)});}}
  function mueveBrisa(t){for(var i=0;i<hilos.length;i++){var h=hilos[i],u=(t*h.v+h.o)%1.3;for(var j=0;j<NP;j++){var w=u-j*.0078,k=(i*NP+j)*2,z;if(w<0||w>1){w=lim(w,0,1);z=0;}else z=(1-j/(NP-1))*Math.min(1,j*.5+.2)*Math.min(1,w*10,(1-w)*10);
      var e=w*70,a=Math.min(69,Math.floor(e)),A=h.q[a],B=h.q[a+1],r=e-a;
      for(var c=0;c<2;c++){var o=(k+c)*3;bp[o]=mez(A.x,B.x,r);bp[o+1]=mez(A.y,B.y,r);bp[o+2]=mez(A.z,B.z,r);bt[o]=B.x-A.x;bt[o+1]=B.y-A.y;bt[o+2]=B.z-A.z;bs[k+c]=z;}}}
    ['position','tg','f'].forEach(function(n){gB.attributes[n].needsUpdate=true;});}

  /* lluvia: no cae bajo techo; chorros en los aleros que miran al patio */
  var lluvia=null;
  function hazLluvia(){if(lluvia){raiz.remove(lluvia);lluvia.geometry.dispose();}var r=azar(5),n=movil?1500:3200,p=[],k=[],s=K3.s;
    for(var i=0;i<n;i++){var x=mez(-12,46,r()),z=mez(-12,25,r()),y=r()*14,v=.8+r()*.4;p.push(x,y,z,x,y+.42,z);k.push(0,v,0,v);}
    var ch=function(x0,p0,x1,p1,h,m){for(var i=0;i<m;i++){var t=r(),y=r();for(var j=0;j<2;j++){p.push(mez(x0,x1,t),y*h+j*.3,mez(p0,p1,t));k.push(h,1);}}};
    ch(11.42,.3,11.42,6.3-s,3.6,movil?160:320);ch(11.4,6.28-s,24,6.28-s,3.5,movil?300:620);ch(23.98,.3,23.98,6.3-s,4.2,movil?160:320);
    var ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('k',new T.Float32BufferAttribute(k,2));
    lluvia=new T.LineSegments(ge,mLl);lluvia.frustumCulled=false;lluvia.visible=lluv>.01;raiz.add(lluvia);}
  var mLl=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uT,uS:U.uS,uTe:U.uTecho,uN:U.uNoche,uA:U.uLluvia},vertexShader:'attribute vec2 k;uniform float uT,uS,uTe;varying float a;float en(float a,float b,float v){return step(a,v)*step(v,b);}void main(){vec3 p=position;a=.42;if(k.x>.5){p.y=mod(p.y-uT*5.,k.x)+.6;a=.6;}else{p.y=mod(p.y-uT*11.*k.y,14.);if(uTe>.5){float h=0.;if(en(5.6,11.4,p.x)*en(.2,12.8,p.z)>.5)h=4.7;if(en(11.,24.4,p.x)*en(6.3-uS,12.8-uS,p.z)>.5)h=4.7;if(en(24.,32.1,p.x)*en(.2,12.8,p.z)>.5)h=5.7;if(p.y<h)a=0.;}}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;uniform float uN,uA;void main(){if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.9,.95,1.),vec3(.45,.52,.62),uN),a*.75*uA);}'});

  /* ---------- cámara ---------- */
  var orb={x:17.5,h:1,p:6.5,r:44,az:225,pol:50},pas={x:9.4,p:4.1,a:0,inc:-3},vuelo=null,W=1,H=1,desp=[0,0],sucio=true,tec={};
  var vA=new T.Vector3(),vB=new T.Vector3(),vT=new T.Vector3(),qA=new T.Quaternion(),mM=new T.Matrix4(),UP=new T.Vector3(0,1,0);
  /* via: camino que se está recorriendo · vel: paso actual en m/s · giro: velocidad de giro con teclas · debe: arrastre que falta aplicar · huella: metros andados */
  var via=null,vel=0,giro=0,debe=[0,0,0],huella=0,malla=null,ALTO=1.62;
  function piso(x){return lim(x<18?(x-5.2)/.8:(32.4-x)/.7,0,1)*PISO;}
  function norma(a){return ((a+180)%360+360)%360-180;}
  function poseO(o,v,q){var s=Math.sin(o.pol*RAD);v.set(o.x-17.5+o.r*s*Math.cos(o.az*RAD),o.h+o.r*Math.cos(o.pol*RAD),o.p-6.5+o.r*s*Math.sin(o.az*RAD));mM.lookAt(v,vT.set(o.x-17.5,o.h,o.p-6.5),UP);q.setFromRotationMatrix(mM);}
  function poseP(o,v,q){var bal=quieto?0:Math.sin(huella*4.4)*.011*lim(Math.abs(vel)/1.2,0,1);v.set(o.x-17.5,piso(o.x)+ALTO+bal,o.p-6.5);var c=Math.cos(o.inc*RAD);mM.lookAt(v,vT.set(v.x+c*Math.cos(o.a*RAD),v.y+Math.sin(o.inc*RAD),v.z+c*Math.sin(o.a*RAD)),UP);q.setFromRotationMatrix(mM);}
  var CUERPO=.24;
  function libre(x,p){if(x<-6.5||x>34.5||p<.45||p>12.55)return x<-.3&&x>-6.5&&p>-8&&p<22;for(var i=0;i<K3.solidos.length;i++){var s=K3.solidos[i];if(x>s[0]-CUERPO&&x<s[1]+CUERPO&&p>s[2]-CUERPO&&p<s[3]+CUERPO)return false;}return true;}
  function cerca(x,p){if(libre(x,p))return [x,p];for(var r=.1;r<5;r+=.1)for(var i=0;i<24;i++){var a=i/24*6.283,X=x+Math.cos(a)*r,P=p+Math.sin(a)*r;if(libre(X,P))return [X,P];}return [9.4,4.1];}
  /* distancia libre a la altura de los ojos, para no quedar de cara a un muro */
  function despeje(x,p,a){var c=Math.cos(a*RAD)*.12,d=Math.sin(a*RAD)*.12;for(var i=1;i<110;i++){x+=c;p+=d;for(var j=0;j<K3.solidos.length;j++){var s=K3.solidos[j];if(s[4]>1.5&&x>s[0]&&x<s[1]&&p>s[2]&&p<s[3])return i*.12;}}return 13;}
  function mejorVista(x,p){var m=0,b=0;for(var a=-180;a<180;a+=15){var s=despeje(x,p,a)+.7*(despeje(x,p,a-20)+despeje(x,p,a+20))+.35*(despeje(x,p,a-38)+despeje(x,p,a+38));if(s>m){m=s;b=a;}}return b;}

  /* ---------- caminos ---------- */
  var RX=-6.5,RP=-8,NX=411,NP2=301;
  function hazMalla(){var n=NX*NP2,b=new Uint8Array(n).fill(1),d=new Float32Array(n),i,x,y;
    function rec(x0,x1,p0,p1,v){var a=Math.max(0,Math.ceil((x0-RX)*10)),c=Math.min(NX-1,Math.floor((x1-RX)*10)),e=Math.max(0,Math.ceil((p0-RP)*10)),f=Math.min(NP2-1,Math.floor((p1-RP)*10));for(y=e;y<=f;y++)for(x=a;x<=c;x++)b[y*NX+x]=v;}
    rec(-6.4,-.35,-7.9,21.9,0);rec(-.35,34.5,.45,12.55,0);K3.solidos.forEach(function(s){rec(s[0]-CUERPO,s[1]+CUERPO,s[2]-CUERPO,s[3]+CUERPO,1);});
    for(i=0;i<n;i++)d[i]=b[i]?0:9;
    for(y=1;y<NP2-1;y++)for(x=1;x<NX-1;x++){i=y*NX+x;d[i]=Math.min(d[i],d[i-1]+.1,d[i-NX]+.1,d[i-NX-1]+.141,d[i-NX+1]+.141);}
    for(y=NP2-2;y>0;y--)for(x=NX-2;x>0;x--){i=y*NX+x;d[i]=Math.min(d[i],d[i+1]+.1,d[i+NX]+.1,d[i+NX+1]+.141,d[i+NX-1]+.141);}
    malla={b:b,d:d};}
  function celda(x,p){return Math.round((p-RP)*10)*NX+Math.round((x-RX)*10);}
  function recto(a,b,hol){var L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.06);for(var i=0;i<=n;i++){var c=celda(mez(a[0],b[0],i/n),mez(a[1],b[1],i/n));if(malla.b[c]||malla.d[c]<hol)return false;}return true;}
  /* A*: el camino más corto que además se separa de muros y muebles */
  function ruta(x0,p0,x1,p1){if(!malla)hazMalla();var s=celda(x0,p0),t=celda(x1,p1),b=malla.b,d=malla.d;
    /* un punto pegado a un muro o a un mueble cae en celda ocupada: se toma la libre de al lado */
    if(b[t]){var ve0=[1,-1,NX,-NX,NX+1,NX-1,-NX+1,-NX-1].filter(function(o){return b[t+o]===0;});if(!ve0.length)return null;t+=ve0[0];}
    var g=new Float32Array(b.length).fill(1e9),de=new Int32Array(b.length).fill(-1),hc=[],hf=[],tx=t%NX,ty=(t/NX)|0,D=[1,-1,NX,-NX,NX+1,NX-1,-NX+1,-NX-1];
    function mete(c,f){var i=hc.length;hc.push(c);hf.push(f);while(i){var p=(i-1)>>1;if(hf[p]<=f)break;hc[i]=hc[p];hf[i]=hf[p];i=p;}hc[i]=c;hf[i]=f;}
    function saca(){var r=hc[0],c=hc.pop(),f=hf.pop(),n=hc.length;if(n){var i=0;for(;;){var k=2*i+1;if(k>=n)break;if(k+1<n&&hf[k+1]<hf[k])k++;if(hf[k]>=f)break;hc[i]=hc[k];hf[i]=hf[k];i=k;}hc[i]=c;hf[i]=f;}return r;}
    g[s]=0;mete(s,0);var ce=new Uint8Array(b.length),ok=false;
    while(hc.length){var c=saca();if(ce[c])continue;ce[c]=1;if(c===t){ok=true;break;}var cx=c%NX,cy=(c/NX)|0;if(cx<1||cy<1||cx>NX-2||cy>NP2-2)continue;
      for(var k=0;k<8;k++){var o=c+D[k];if(b[o]||ce[o])continue;var w=(k<4?.1:.1414)*(1+2.4*Math.max(0,1-d[o]/.5)),v=g[c]+w;if(v<g[o]){g[o]=v;de[o]=c;mete(o,v+Math.hypot(o%NX-tx,((o/NX)|0)-ty)*.1);}}}
    if(!ok)return null;
    var L=[];for(c=t;c!==-1;c=de[c])L.push([RX+c%NX*.1,RP+((c/NX)|0)*.1]);L.reverse();L[0]=[x0,p0];L[L.length-1]=[x1,p1];
    /* endereza y redondea las esquinas donde cabe */
    var R=[L[0]],i=0;while(i<L.length-1){var j=Math.min(L.length-1,i+90);while(j>i+1&&!recto(L[i],L[j],Math.min(.22,malla.d[celda(L[i][0],L[i][1])]*.8,malla.d[celda(L[j][0],L[j][1])]*.8)))j--;R.push(L[j]);i=j;}
    for(var z=0;z<3;z++){var Q=[R[0]];for(i=1;i<R.length-1;i++){var A=R[i-1],B=R[i],E=R[i+1],la=Math.hypot(B[0]-A[0],B[1]-A[1]),le=Math.hypot(E[0]-B[0],E[1]-B[1]),ka=Math.min(.3*la,.7)/(la||1),ke=Math.min(.3*le,.7)/(le||1),q1=[mez(B[0],A[0],ka),mez(B[1],A[1],ka)],q2=[mez(B[0],E[0],ke),mez(B[1],E[1],ke)];if(recto(q1,q2,0))Q.push(q1,q2);else Q.push(B);}Q.push(R[R.length-1]);R=Q;}
    return R;}
  function largo(L){var c=[0];for(var i=1;i<L.length;i++)c.push(c[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return c;}
  function enVia(s){var c=via.c,L=via.L,i=via.i||0;s=lim(s,0,c[c.length-1]);while(i<c.length-2&&c[i+1]<s)i++;var t=c[i+1]>c[i]?(s-c[i])/(c[i+1]-c[i]):1;return [mez(L[i][0],L[i+1][0],t),mez(L[i][1],L[i+1][1],t)];}
  function para(){if(via){via=null;}marcaA=null;}
  /* o: {a: rumbo final, v: velocidad, al: aviso al llegar, por: punto por el que debe pasar} */
  function ve(x,p,o){o=o||{};var q=cerca(x,p),w=o.por,L=ruta(w?w[0]:pas.x,w?w[1]:pas.p,q[0],q[1]);if(L&&w){var L0=ruta(pas.x,pas.p,w[0],w[1]);L=L0&&L0.concat(L.slice(1));}if(!L)return false;var c=largo(L);
    if(quieto){pas.x=q[0];pas.p=q[1];pas.a=o.a===undefined?mejorVista(q[0],q[1]):o.a;sucio=true;if(o.al)setTimeout(o.al,0);return true;}
    via={L:L,c:c,s:0,a:o.a,v:o.v||1.75,al:o.al};marcaA=o.callado?null:[q[0],q[1]];sucio=true;return c[c.length-1];}
  function sigue(dt){var T0=via.c[via.c.length-1],falta=T0-via.s,q=enVia(via.s+Math.min(1.25,.55+Math.abs(vel)*.5)),want=pas.a;
    if(falta>.35)want=Math.atan2(q[1]-pas.p,q[0]-pas.x)/RAD;if(via.a!==undefined&&falta<1.1)want=via.a;
    var df=norma(want-pas.a);if(!via.mira){var paso=df*(1-Math.exp(-dt*3));pas.a+=lim(paso,-150*dt,150*dt);pas.inc+=(-3-pas.inc)*(1-Math.exp(-dt*1.6));}
    var freno=via.mira?1:lim(1.3-Math.abs(falta<1.1&&via.a!==undefined?0:df)/65,.1,1),vt=via.v*freno*lim(falta/.9,.14,1);
    vel+=(vt-vel)*(1-Math.exp(-dt*4));var av=Math.min(falta,vel*dt);via.s+=av;huella+=av;var e=enVia(via.s);pas.x=e[0];pas.p=e[1];
    if(T0-via.s<.02&&(via.mira||via.a===undefined||Math.abs(norma(via.a-pas.a))<1.2)){var al=via.al;via=null;vel=0;marcaA=null;if(al)al();}}
  function camina(dt){
    var ad=(tec.ad?1:0)-(tec.at?1:0),gi=(tec.de?1:0)-(tec.iz?1:0),r=1-Math.exp(-dt*(quieto?60:7));
    if((ad||gi)&&via)para();
    if(via)return sigue(dt);
    giro+=(gi*82-giro)*r;vel+=(ad*(ad<0?1.4:2.1)-vel)*r;if(!gi&&Math.abs(giro)<.2)giro=0;if(!ad&&Math.abs(vel)<.01)vel=0;
    pas.a+=giro*dt;if(vel){var d=vel*dt,x=pas.x+Math.cos(pas.a*RAD)*d,p=pas.p+Math.sin(pas.a*RAD)*d;huella+=Math.abs(d);if(libre(x,p)){pas.x=x;pas.p=p;}else if(libre(x,pas.p))pas.x=x;else if(libre(pas.x,p))pas.p=p;else vel*=.6;}}
  function arrastra(dt){var f=quieto?1:1-Math.exp(-dt*16),a=debe[0]*f,b=debe[1]*f,z=debe[2]*f;debe[0]-=a;debe[1]-=b;debe[2]-=z;if(Math.abs(debe[0])+Math.abs(debe[1])+Math.abs(debe[2])<.004)debe=[0,0,0];
    if(est.modo==='paso'){pas.a+=a;pas.inc=lim(pas.inc+b,-60,62);}else{orb.az+=a;orb.pol=lim(orb.pol+b,.6,86);orb.r=lim(orb.r*Math.exp(z),9,80);}}

  /* ---------- a qué se apunta en la pantalla ---------- */
  function apunta(px,py){vA.set(px/W*2-1,1-py/H*2,.5).unproject(cam).sub(cam.position).normalize();var x=cam.position.x+17.5,h=cam.position.y,p=cam.position.z+6.5,ux=x,up=p;
    for(var t=.1;t<34;t+=.05){var X=x+vA.x*t,Y=h+vA.y*t,P=p+vA.z*t;if(Y<=piso(X))return {x:X,p:P,suelo:libre(X,P)};
      for(var i=0;i<K3.solidos.length;i++){var s=K3.solidos[i];if(X>s[0]&&X<s[1]&&P>s[2]&&P<s[3]&&(s[4]===9?Y<4.4:Y<piso(X)+s[4]))return {x:ux,p:up,suelo:false};}
      if(X<-6.6||X>35||P<-8||P>22||Y>9)return null;ux=X;up=P;}return null;}
  function alcanza(x,p){var c=cam.position,X=c.x+17.5,P=c.z+6.5,L=Math.hypot(x-X,p-P),n=Math.ceil(L/.08);for(var i=1;i<n-2;i++){var u=X+(x-X)*i/n,w=P+(p-P)*i/n;for(var j=0;j<K3.solidos.length;j++){var s=K3.solidos[j];if(s[4]===9&&u>s[0]&&u<s[1]&&w>s[2]&&w<s[3])return false;}}return true;}
  /* aro en el piso: a dónde se puede ir y a dónde se va */
  var mAro=new T.MeshBasicMaterial({color:0xfff6e2,transparent:true,opacity:0,depthWrite:false,fog:false,side:T.DoubleSide});mAro.toneMapped=false;
  var aro=new T.Group();[[.2,.245,48],[0,.045,20]].forEach(function(q){var ge=new T.RingGeometry(q[0],q[1],q[2]);ge.rotateX(-Math.PI/2);aro.add(new T.Mesh(ge,mAro));});aro.renderOrder=4;aro.visible=false;raiz.add(aro);
  var marcaA=null,marcaB=null,aroV=0;
  function mueveAro(dt){var q=est.modo==='paso'&&!vuelo?marcaA||marcaB:null,m=q?(marcaA?.95:.6):0;aroV+=(m-aroV)*(1-Math.exp(-dt*12));aro.visible=aroV>.02;mAro.opacity=aroV;if(q){aro.position.set(q[0],piso(q[0])+.025,q[1]);}
    var k=marcaA?1+.16*Math.sin(U.uT.value*5):1;aro.scale.set(k,1,k);}

  function fov(modo){return modo==='paso'?(W/H<1?74:64):(W/H<.8?46:38);}
  function vuela(modo,dest,seg){var a=cam.position.clone(),b=cam.quaternion.clone(),f0=cam.fov,antes=est.modo;est.modo=modo;via=null;vel=giro=0;debe=[0,0,0];marcaA=marcaB=null;if(modo==='paso')Object.assign(pas,dest);else Object.assign(orb,dest);
    levanta=false;if(!seg||quieto){vuelo=null;ojo=0;sucio=true;if(dest&&dest.al)setTimeout(dest.al,0);return;}
    /* al entrar o salir la cámara pasa por donde estaba el techo: se levanta y se cierra detrás */
    vuelo={t:0,d:seg,a:a,b:b,f:f0,entra:modo==='paso',sale:antes==='paso'&&modo!=='paso',al:dest&&dest.al};if(modo==='paso'||antes==='paso')levanta=est.techos;sucio=true;}
  function ponCam(dt){
    var q=est.modo==='paso';(q?poseP:poseO)(q?pas:orb,vA,qA);var f=fov(est.modo);
    if(vuelo){vuelo.t+=dt/vuelo.d;var t=lim(vuelo.t,0,1),e=suave(t),A=vuelo.a;
      if(vuelo.entra||vuelo.sale){/* arco con un punto alto sobre el cuarto: se baja y se sube en vertical */
        var alto=Math.max(8,Math.max(A.y,vA.y)*.45),w=vuelo.entra?vA:A;vB.set(w.x,alto,w.z);var k=1-e;cam.position.set(k*k*A.x+2*k*e*vB.x+e*e*vA.x,k*k*A.y+2*k*e*vB.y+e*e*vA.y,k*k*A.z+2*k*e*vB.z+e*e*vA.z);
        cam.quaternion.slerpQuaternions(vuelo.b,qA,vuelo.entra?suave(lim((t-.18)/.82,0,1)):suave(lim(t/.86,0,1)));if(vuelo.entra?t>.74:t>.6)levanta=false;}
      else{cam.position.lerpVectors(A,vA,e);cam.quaternion.slerpQuaternions(vuelo.b,qA,e);}
      cam.fov=mez(vuelo.f,f,e);if(vuelo.t>=1){var al=vuelo.al;vuelo=null;levanta=false;if(al)setTimeout(al,0);}sucio=true;}
    else{cam.position.copy(vA);cam.quaternion.copy(qA);cam.fov=f;}
    cam.aspect=W/H;if(desp[0]||desp[1])cam.setViewOffset(W,H,desp[0]*W,desp[1]*H,W,H);else cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();}
  /* como el ojo: en un cuarto oscuro la imagen se aclara, y al salir al patio vuelve a su punto */
  function adapta(dt){var m=1;if(est.modo==='paso'){var x=cam.position.x+17.5,p=cam.position.z+6.5,c=Math.cos(pas.a*RAD),d=Math.sin(pas.a*RAD),L=Math.min(2.4,despeje(x,p,pas.a)-.2),l=claridad(x,p)*.55+claridad(x+c*L,p+d*L)*.45;if(cam.position.y>4.4)l=1;m=mez(mez(2.05,1,suave(l*1.1)),1.2,U.uNoche.value);m=mez(1,m,U.uTecho.value);}
    ojo=ojo&&!quieto?ojo+(m-ojo)*(1-Math.exp(-dt*2.6)):m;ren.toneMappingExposure=expo*ojo;}

  /* desde el aire, las palmeras que quedan entre la cámara y la casa se agachan */
  function apartaPalmas(){var cx=cam.position.x+17.5,cp=cam.position.z+6.5,aire=est.modo==='orbita'&&cam.position.y>5;
    pai.palmas.forEach(function(q){var t=1;if(aire){var dx=orb.x-cx,dp=orb.p-cp,L=dx*dx+dp*dp,u=lim(((q.x-cx)*dx+(q.p-cp)*dp)/L,0,1),d=Math.hypot(cx+dx*u-q.x,cp+dp*u-q.p);if(d<13&&u<.97)t=0;}
      if(q.k!==t){q.k=quieto||Math.abs(t-q.k)<.03?t:mez(q.k,t,.16);q.o.visible=q.k>.01;q.o.scale.set(1,Math.max(.01,q.k),1);}});}
  var ult=0,nivV=0;
  /* cambio de plano: suben los techos, se rehace la casa y vuelven a bajar */
  function cambiaCasa(){var o=pend;pend=null;construye();hazBrisa();hazLluvia();if(est.modo==='paso'){via=null;var q=cerca(pas.x,pas.p);pas.x=q[0];pas.p=q[1];}ilumina();alza=false;if(o.al)o.al();}
  function pinta(ahora){var dt=ult?Math.min(.1,Math.max(0,(ahora-ult)/1000)):.016;ult=ahora;U.uT.value+=dt;
    if(est.modo==='paso'&&!vuelo)camina(dt);if(debe[0]||debe[1]||debe[2])arrastra(dt);
    mueveTechos(dt);if(pend&&(quieto||U.uTe.value>=1||est.fase<4))cambiaCasa();
    var ll=est.lluvia?1:0;if(lluv!==ll){lluv=quieto?ll:ll>lluv?Math.min(1,lluv+dt/1.3):Math.max(0,lluv-dt/1.1);if(lluvia)lluvia.visible=lluv>.01;ilumina();}
    if(nivV!==est.nivel){nivV=quieto||Math.abs(nivV-est.nivel)<.002?est.nivel:nivV+(est.nivel-nivV)*(1-Math.exp(-dt*5));rio.visible=nivV>.004;rio.position.y=nivV;rioIn.visible=nivV>PISO+.005;}
    var bA=est.brisa?1:0,uA=mB.uniforms.uA;uA.value=quieto?bA:uA.value+(bA-uA.value)*(1-Math.exp(-dt*4));brisa.visible=uA.value>.01;if(brisa.visible)mueveBrisa(U.uT.value);
    ponCam(dt);adapta(dt);mueveAro(dt);apartaPalmas();refleja();domo.position.copy(cam.position);ren.render(esc,cam);sucio=false;}
  var vp=new T.Vector3();
  construye();hazBrisa();hazLluvia();ilumina();

  return {
    canvas:ren.domElement,est:est,orb:orb,pas:pas,tec:tec,cam:cam,ren:ren,uni:U,
    tam:function(w,h){if(w===W&&h===H)return;W=Math.max(1,w);H=Math.max(1,h);ren.setSize(W,H,false);sucio=true;},
    calidad:function(k){pr=Math.max(1,k);ren.setPixelRatio(pr);ren.setSize(W,H,false);},pr:function(){return pr;},
    desplaza:function(x,y){desp=[x,y];},pinta:pinta,
    fase:function(t){if(Math.abs(t-est.fase)>1e-4)fase(t);},
    luz:function(o){Object.assign(est,o);if('frente' in o)hazBrisa();return ilumina();},
    sol:sol,solPiscina:solPiscina,solTabla:solTabla,
    /* directo: sin animación, para cuando el lienzo cambia de sitio */
    techos:function(v,directo){est.techos=v;if(directo){U.uTe.value=v?0:1;techoLuz();sombra();}},
    nivel:function(m,directo){est.nivel=m;if(directo){nivV=-1;}},
    lluvia:function(v,directo){est.lluvia=v;if(directo){lluv=v?1:0;lluvia.visible=v;ilumina();}},
    brisa:function(v){est.brisa=v;},
    opcion:function(o,al,directo){Object.assign(est.op,o);pend={al:al};if(directo)cambiaCasa();else alza=true;},
    orbita:function(o,seg){vuela('orbita',o,seg);},
    parate:function(x,p,a,seg,al){var q=cerca(x,p);vuela('paso',{x:q[0],p:q[1],a:a===undefined||a===null?mejorVista(q[0],q[1]):a,inc:-3,al:al},seg);},
    ve:ve,para:para,enVia:function(){return via?via.c[via.c.length-1]-via.s:0;},mirando:function(){if(via)via.mira=true;},
    gira:function(da,di){debe[0]+=da;debe[1]+=di;},acerca:function(k){debe[2]+=Math.log(k);},
    apunta:apunta,alcanza:alcanza,senala:function(q){marcaB=q&&q.suelo?[q.x,q.p]:null;},
    volando:function(){return !!vuelo;},cambiando:function(){return !!pend;},activo:function(){return !!(vuelo||via||vel||giro||debe[0]||debe[1]||debe[2]||pend||U.uTe.value!==(est.techos&&!levanta?0:1)||lluv!==(est.lluvia?1:0)||nivV!==est.nivel);},
    proyecta:function(x,h,p){vp.set(x-17.5,h,p-6.5).project(cam);return {x:(vp.x+1)/2*W,y:(1-vp.y)/2*H,ve:vp.z<1&&Math.abs(vp.x)<1&&Math.abs(vp.y)<1};},
    medidas:function(){return K3.med;},solidos:function(){return K3.solidos;},libre:libre,cerca:cerca,ruta:ruta,claridad:claridad,frenteAgua:function(){return K3.pisc;},corrido:function(){return K3.s;}
  };
}
return {crear:crear,sol:sol,rumbo:rumbo};
})();
