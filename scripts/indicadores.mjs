// Funciones puras. Las velas tienen t=hora de CIERRE en ms UTC y o/h/l/c/v.
// No hay datos de mercado, red, órdenes ni almacenamiento en este módulo.
const finito = x => typeof x === 'number' && Number.isFinite(x);
export const signo = n => n > 0 ? 1 : n < 0 ? -1 : 0;
export function velasCerradas(velas, ahora) {
  if (!finito(ahora)) throw new Error('Falta hora de evaluación explícita.');
  return (velas || []).filter(b => b && finito(b.t) && b.t <= ahora && b.cerrada !== false && ['o','h','l','c'].every(k => finito(b[k])) && b.l <= Math.min(b.o,b.c) && b.h >= Math.max(b.o,b.c) && b.h >= b.l).sort((a,b) => a.t-b.t);
}
export function ema(valores, periodo = 20) {
  if (!Number.isInteger(periodo) || periodo < 1) throw new Error('Periodo inválido.');
  const r = valores.map(() => null); if (valores.length < periodo) return r;
  let m = valores.slice(0,periodo).reduce((a,b) => a+b,0)/periodo; r[periodo-1] = m;
  for (let i=periodo;i<valores.length;i++) r[i] = m += (valores[i]-m)*2/(periodo+1);
  return r;
}
export function rsiSerie(valores, periodo = 14) {
  if (!Number.isInteger(periodo) || periodo < 2) throw new Error('Periodo RSI inválido.');
  const r = valores.map(() => null); if (valores.length <= periodo) return r;
  let g=0,p=0; for(let i=1;i<=periodo;i++){const d=valores[i]-valores[i-1];g+=Math.max(0,d);p+=Math.max(0,-d);} g/=periodo;p/=periodo;
  const valor = () => g===0 && p===0 ? 50 : p===0 ? 100 : 100-100/(1+g/p);
  r[periodo]=valor();for(let i=periodo+1;i<valores.length;i++){const d=valores[i]-valores[i-1];g=(g*(periodo-1)+Math.max(0,d))/periodo;p=(p*(periodo-1)+Math.max(0,-d))/periodo;r[i]=valor();}return r;
}
export const rsi = (v,p=14) => rsiSerie(v,p).at(-1) ?? null;
export function bollinger(valores, periodo=20, multiplicador=2) {
  if(valores.length<periodo || periodo<2 || multiplicador<=0)return null;
  const bandas = i => {const a=valores.slice(i-periodo+1,i+1),media=a.reduce((s,x)=>s+x,0)/periodo,sd=Math.sqrt(a.reduce((s,x)=>s+(x-media)**2,0)/periodo);return {media,superior:media+multiplicador*sd,inferior:media-multiplicador*sd,ancho:media ? 2*multiplicador*sd/Math.abs(media):0};};
  const b=bandas(valores.length-1), prev=[];for(let i=Math.max(periodo-1,valores.length-periodo-1);i<valores.length-1;i++)prev.push(bandas(i).ancho);
  const referencia=prev.length ? prev.reduce((a,b)=>a+b,0)/prev.length : null;
  return {...b,porcentaje_b:b.superior===b.inferior ? .5 : (valores.at(-1)-b.inferior)/(b.superior-b.inferior),relacion_ancho:referencia>0 ? b.ancho/referencia : null,contraccion:referencia>0 && b.ancho<referencia*.8,expansion:referencia>0 && b.ancho>referencia*1.25};
}
export function adxDmi(velas, periodo=14) {
  if(velas.length<periodo*2 || periodo<2)return null;
  let tr=0,mas=0,menos=0,adx=null;const dx=[];let ultimo;
  for(let i=1;i<velas.length;i++){
    const a=velas[i-1],b=velas[i],up=b.h-a.h,down=a.l-b.l,t=Math.max(b.h-b.l,Math.abs(b.h-a.c),Math.abs(b.l-a.c)),p=up>down&&up>0?up:0,m=down>up&&down>0?down:0;
    if(i<=periodo){tr+=t;mas+=p;menos+=m;}else{tr=tr-tr/periodo+t;mas=mas-mas/periodo+p;menos=menos-menos/periodo+m;}
    if(i>=periodo){const dp=tr?100*mas/tr:0,dm=tr?100*menos/tr:0,x=dp+dm?100*Math.abs(dp-dm)/(dp+dm):0;dx.push(x);if(dx.length===periodo)adx=dx.reduce((a,b)=>a+b,0)/periodo;else if(dx.length>periodo)adx=(adx*(periodo-1)+x)/periodo;ultimo={adx,di_mas:dp,di_menos:dm,atr:tr/periodo};}
  }return ultimo;
}
export function stochRsi(valores, periodoRsi=14, periodoStoch=14, suavizado=3) {
  const r=rsiSerie(valores,periodoRsi),k=[];
  for(let i=0;i<r.length;i++){const a=r.slice(Math.max(0,i-periodoStoch+1),i+1);if(a.length!==periodoStoch||a.some(x=>x==null)){k.push(null);continue;}const lo=Math.min(...a),hi=Math.max(...a);k.push(hi===lo?50:100*(r[i]-lo)/(hi-lo));}
  const media=(a,n)=>a.length>=n&&a.slice(-n).every(x=>x!=null)?a.slice(-n).reduce((a,b)=>a+b,0)/n:null;
  const lentos=k.map((_,i)=>media(k.slice(Math.max(0,i-suavizado+1),i+1),suavizado)), d=media(lentos,suavizado), actual=lentos.at(-1);
  return actual==null||d==null?null:{k:actual,d,direccion:signo(actual-d)};
}
export function divergencia(velas, oscilador, radio=2) {
  if(velas.length!==oscilador.length || velas.length<radio*2+3)return null;
  const bajos=[],altos=[];
  for(let i=radio;i<velas.length-radio;i++){
    if(!finito(oscilador[i]))continue;
    if(velas.slice(i-radio,i+radio+1).every((b,j)=>j===radio||velas[i].l<b.l))bajos.push(i);
    if(velas.slice(i-radio,i+radio+1).every((b,j)=>j===radio||velas[i].h>b.h))altos.push(i);
  }
  const [l1,l2]=bajos.slice(-2),[h1,h2]=altos.slice(-2);
  if(l2!=null&&velas[l2].l<velas[l1].l&&oscilador[l2]>oscilador[l1])return {direccion:1,calidad:1,pivotes:[velas[l1].t,velas[l2].t],confirmado_en:velas[l2+radio].t};
  if(h2!=null&&velas[h2].h>velas[h1].h&&oscilador[h2]<oscilador[h1])return {direccion:-1,calidad:1,pivotes:[velas[h1].t,velas[h2].t],confirmado_en:velas[h2+radio].t};
  return {direccion:0,calidad:0,pivotes:[]};
}
export function tendencia(velas) {
  if(velas.length<21)return null;
  const e=ema(velas.map(b=>b.c),20),d=signo(velas.at(-1).c-e.at(-1)),pendiente=signo(e.at(-1)-e.at(-2));
  return {direccion:d===pendiente?d:0,calidad:d===pendiente?1:0};
}
