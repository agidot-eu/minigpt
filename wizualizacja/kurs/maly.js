// Mały model części 16-18: jedna głowa uwagi z obrotem, słowo to dwie liczby. W przód, gradient i Adam, bez rysowania.
const SLO=['.','kot','lubi','mleko','pies','kość','nie'];
const ZD=['kot lubi mleko .','pies lubi kość .','nie kot pies lubi kość .','nie pies kot lubi mleko .'].map(z=>[0,...z.split(' ').map(s=>SLO.indexOf(s))]);
const V=7;
function przod(m,t,TH){ const T=t.length,r={}; r.e=t.map(i=>m.E[i]); const mul=(W,x)=>[W[0][0]*x[0]+W[0][1]*x[1],W[1][0]*x[0]+W[1][1]*x[1]];
 r.q=r.e.map(x=>mul(m.Wq,x)); r.k=r.e.map(x=>mul(m.Wk,x)); r.v=r.e.map(x=>mul(m.Wv,x)); r.c=t.map((_,i)=>Math.cos(i*TH)); r.s=t.map((_,i)=>Math.sin(i*TH));
 const ob=(a,i)=>[a[0]*r.c[i]-a[1]*r.s[i],a[0]*r.s[i]+a[1]*r.c[i]]; r.Q=r.q.map(ob); r.K=r.k.map(ob);
 r.A=r.Q.map((q,i)=>{const o=[];for(let j=0;j<=i;j++)o.push((q[0]*r.K[j][0]+q[1]*r.K[j][1])/Math.SQRT2);const mx=Math.max(...o),e=o.map(v=>Math.exp(v-mx)),s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s);});
 r.X=r.A.map(a=>{let x=0,y=0;a.forEach((v,j)=>{x+=v*r.v[j][0];y+=v*r.v[j][1];});return[x,y];});
 r.p=r.X.map(x=>{const z=m.W.map((w,i)=>w[0]*x[0]+w[1]*x[1]+m.b[i]),mx=Math.max(...z),e=z.map(v=>Math.exp(v-mx)),s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s);}); return r;}
const zeraM=()=>({E:SLO.map(()=>[0,0]),Wq:[[0,0],[0,0]],Wk:[[0,0],[0,0]],Wv:[[0,0],[0,0]],W:SLO.map(()=>[0,0]),b:Array(7).fill(0)});
function wstecz(m,t,cel,r,g,skala=1){ const T=t.length,dv=t.map(()=>[0,0]),dK=t.map(()=>[0,0]); const de=t.map(()=>[0,0]);
 for(let i=0;i<T;i++){ const dx=[0,0]; for(let k=0;k<V;k++){const d=(r.p[i][k]-(k===cel[i]?1:0))*skala; g.b[k]+=d; g.W[k][0]+=d*r.X[i][0]; g.W[k][1]+=d*r.X[i][1]; dx[0]+=d*m.W[k][0]; dx[1]+=d*m.W[k][1];}
  const a=r.A[i],da=a.map((v,j)=>{dv[j][0]+=v*dx[0];dv[j][1]+=v*dx[1];return dx[0]*r.v[j][0]+dx[1]*r.v[j][1];}); let sr=0;a.forEach((v,j)=>sr+=v*da[j]); const dQ=[0,0];
  a.forEach((v,j)=>{const d=v*(da[j]-sr)/Math.SQRT2; dQ[0]+=d*r.K[j][0];dQ[1]+=d*r.K[j][1];dK[j][0]+=d*r.Q[i][0];dK[j][1]+=d*r.Q[i][1];});
  const dq=[dQ[0]*r.c[i]+dQ[1]*r.s[i],-dQ[0]*r.s[i]+dQ[1]*r.c[i]]; dod(g.Wq,m.Wq,dq,r.e[i],de[i]); }
 for(let j=0;j<T;j++){const d=dK[j],dk=[d[0]*r.c[j]+d[1]*r.s[j],-d[0]*r.s[j]+d[1]*r.c[j]]; dod(g.Wk,m.Wk,dk,r.e[j],de[j]); dod(g.Wv,m.Wv,dv[j],r.e[j],de[j]); g.E[t[j]][0]+=de[j][0]; g.E[t[j]][1]+=de[j][1];} }
function dod(gW,W,d,e,de){ for(let a=0;a<2;a++){gW[a][0]+=d[a]*e[0];gW[a][1]+=d[a]*e[1];de[0]+=d[a]*W[a][0];de[1]+=d[a]*W[a][1];} }
const NAZWY=['E','Wq','Wk','Wv','W','b'];
function popraw(m,g,lr){ for(const k of NAZWY) m[k].forEach((r,i)=>{ if(k==='b') m.b[i]-=lr*g.b[i]; else {r[0]-=lr*g[k][i][0];r[1]-=lr*g[k][i][1];} }); }
const szansaM=(m,TH)=>ZD.reduce((s,z)=>{const r=przod(m,z.slice(0,-1),TH);return s+r.p.reduce((a,p,i)=>a*p[z[i+1]],1);},0);
const LOS1176 = [[[-0.30418765124122416,-0.6081663402574106],[-1.4299907497794457,0.422139104676795],[1.8545091254082204,-0.521329083980533],[0.3880358066590157,0.4968960635270034],[0.702740531289536,0.3433895751319629],[-0.172592040915618,1.0006374859781717],[0.36309470583155184,-0.2358094665619856]],[[-0.3519688864429521,1.0158949330743203],[-0.6671839402944362,0.13376570972330354]],[[-0.10166975376532227,1.2004052233069005],[1.2302715005453984,-0.10134866555889059]],[[-0.9422582997979198,-1.9053431310569198],[0.9609238536857583,-0.4881507723434038]]];      // torch.manual_seed(1176): E, Wq, Wk, Wv
const LOS27 = [[[0.5664487299278513,-0.549267381770685],[1.2395411391776918,0.8271634958174167],[1.1796385679442372,1.9616155650284564],[-0.0884392194567039,1.1684052127516575],[-0.0408685692184805,0.4983570775827616],[0.33307141531751766,0.6005015725279702],[-0.3399030434810398,0.023485198450426792]],[[-1.6717958995295992,0.2543795826546061],[0.19732059442834074,-1.2028683692250777]],[[-0.2040129187739598,0.21336286840379057],[0.36922236368783073,3.7306994653035095]],[[0.6218150113378768,1.2696008914718582],[-0.8227856428890019,-1.5749111588253546]]];      // torch.manual_seed(27): E, Wq, Wk, Wv
const zLosu = l => { const [E, Wq, Wk, Wv] = structuredClone(l); return { E, Wq, Wk, Wv, W: SLO.map(() => [0, 0]), b: Array(7).fill(0) }; };
const liczbyM = m => NAZWY.flatMap(k => m[k].flat()), zaokrM = m => Object.fromEntries(NAZWY.map(k => [k, k === 'b' ? m.b.map(v => zao(v, 1)) : m[k].map(r => r.map(v => zao(v, 1)))]));
const bladM = (m, x, y, TH) => przod(m, x, TH).p.reduce((s, p, i) => s - Math.log(Math.max(p[y[i]], 1e-300)), 0);
function adamM(m) {                                              // zwraca funkcję, która robi jeden krok Adama
  const pl = NAZWY.flatMap(k => (k === 'b' ? m.b.map((_, i) => [m.b, i, k, i]) : m[k].flatMap((r, i) => r.map((_, j) => [r, j, k, i])))), a = new Float64Array(pl.length), v = new Float64Array(pl.length); let t = 0;
  return (g, lr) => { t++; const c1 = 1 - .9 ** t, c2 = 1 - .999 ** t; pl.forEach(([w_, j, k, i], q) => { const G = k === 'b' ? g.b[i] : g[k][i][j]; a[q] = .9 * a[q] + .1 * G; v[q] = .999 * v[q] + .001 * G * G; w_[j] -= lr * (a[q] / c1) / (Math.sqrt(v[q] / c2) + 1e-8); }); };
}
