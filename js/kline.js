	const markets={sys:null,o:null,h:null,l:null,c:null,v:null,ts:null};
	let data,avg;
	const periods=[5,10,20];
	const $=s=>document.querySelector(s),cv=$('#c'),g=cv.getContext('2d');
	const show={5:true,10:true,20:true};
	let stockId,STOCKID;
	const OFFSET_DAYS = 0;
	const ts2t= (ts)=> {
		var date = new Date(ts * 1000);
		var Y = date.getFullYear() + '-';
		var M = (date.getMonth()+1 < 10 ? '0'+(date.getMonth()+1) : date.getMonth()+1)+ '-' ;
		var D = (date.getDate()+1 < 10 ? '0'+(date.getDate()) : date.getDate()) ;
		return Y+M+D ;
   }
    const getDateYMD=(timeZone = undefined)=>{
		const options = {
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			...(timeZone ? { timeZone } : {})
		  };
		  return new Intl.DateTimeFormat("sv-SE", options).format(new Date());
	}
	const get3MonthAgoYMD=(timeZone = undefined)=>{
	  const [year, month, day] = getDateYMD(timeZone).split("-").map(Number);
	  const lastDayOfPrevMonth = new Date(Date.UTC(year,month-1,0)).getUTCDate();
	  const result = new Date(Date.UTC(year,month-6,Math.min(day,lastDayOfPrevMonth)));
	  return result.toISOString().slice(0, 10);
	};	 
	const fromDate=(dateStr)=>{
	  const [Y, M, D] = dateStr.split('-').map(Number);
	  return Date.UTC(Y, M - 1, D - OFFSET_DAYS) / 1000;
	}
    const toDate=(dateStr)=>{
	  const [Y, M, D] = dateStr.split('-').map(Number);
	  return Date.UTC(Y, M - 1, D - OFFSET_DAYS) / 1000;
	}
	let count,start=0,hover=null,drag=null,W,H;
	const L=4,R=52;
	const step=()=>(W-L-R)/count;
	const css=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim();
	const line=(x1,y1,x2,y2)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
	const text=(s,x,y,color,align='left')=>{g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y)};
	const tag=(s,x,y,w)=>{g.fillStyle=css('ink');g.fillRect(x,y-9,w,18);text(s,x+w/2,y,css('panel'),'center')};  
	window.addEventListener('load',function(){
		const url=window.location.search;
		stockId = url.substring(9);
		startShow(stockId);
	}); 

  function draw(){
	  const r=cv.getBoundingClientRect(),p=devicePixelRatio||1;
	  let view;
	  W=r.width;H=r.height;cv.width=W*p;cv.height=H*p;g.setTransform(p,0,0,p,0,0);
	  g.font='11px sans-serif';g.textBaseline='middle';
	  // console.log(888,data);
	  const isData = typeof data === "object" && data !== null;
	  if (isData) {view=data.slice(start,start+count)} else {return };
	  const s=step();
	  const vals=view.flatMap(d=>[d.h,d.l,...periods.filter(n=>show[n]).map(n=>d['m'+n]).filter(v=>v!==null)]);
	  let max=Math.max(...vals),min=Math.min(...vals);
	  const pad=(max-min)*.08||1;max+=pad;min-=pad;
	  const top=10,ph=H*.68,vt=top+ph+24,vb=H-22,vmax=Math.max(...view.map(d=>d.v))*1.05;
	  const X=i=>L+s*(i+.5),Y=v=>top+(max-v)/(max-min)*ph,VY=v=>vb-v/vmax*(vb-vt);
	  const grid=css('grid'),mute=css('mute'),ink=css('ink');
	  g.strokeStyle=grid;g.lineWidth=1;
	  for(let i=0;i<=5;i++){const v=max-(max-min)*i/5,y=Y(v);line(L,y,W-R,y);text(v.toFixed(2),W-R+6,y,mute)}
	  line(L,vb,W-R,vb);line(L,vt,W-R,vt);
	  text((vmax/1000).toFixed(1)+'K',W-R+6,vt,mute);text('成交量',L,vt-9,mute);
	  const every=Math.ceil(62/s);
	  view.forEach((d,i)=>{
		const x=X(i),up=d.c>=d.o,col=css(up?'up':'down'),w=Math.max(2,Math.min(s*.68,28));
		if((view.length-1-i)%every===0){g.strokeStyle=grid;line(x,top,x,vb);text(d.t.slice(5).replace('-','/'),Math.max(x,18),H-10,mute,'center')}
		g.strokeStyle=g.fillStyle=col;g.lineWidth=1.2;
		line(x,Y(d.h),x,Y(d.l));
		g.fillRect(x-w/2,Y(Math.max(d.o,d.c)),w,Math.max(1.5,Math.abs(Y(d.o)-Y(d.c))));
		g.globalAlpha=.65;g.fillRect(x-w/2,VY(d.v),w,vb-VY(d.v));g.globalAlpha=1;
	  });
	  periods.filter(n=>show[n]).forEach(n=>{
		g.strokeStyle=css('ma'+n);g.lineWidth=1.6;g.lineJoin='round';g.beginPath();
		let on=false;
		view.forEach((d,i)=>{const v=d['m'+n];if(v===null)return;g[on?'lineTo':'moveTo'](X(i),Y(v));on=true});
		g.stroke();
	  });
	  // 區間最高與最低
	  [['h',Math.max,-8,'高 '],['l',Math.min,9,'低 ']].forEach(([k,f,dy,label])=>{
		const v=f(...view.map(d=>d[k])),i=view.findIndex(d=>d[k]===v);
		text(label+v.toFixed(2),Math.min(Math.max(X(i),28),W-R-28),Y(v)+dy,ink,'center');
	  });
	  if(hover!==null){
		const i=hover-start,d=data[hover],x=X(i);
		g.strokeStyle=mute;g.lineWidth=1;g.setLineDash([4,4]);
		line(x,top,x,vb);line(L,Y(d.c),W-R,Y(d.c));g.setLineDash([]);
		tag(d.c.toFixed(2),W-R+2,Y(d.c),R-4);
		tag(d.t,Math.min(Math.max(x-38,0),W-76),H-10,76);
	  }
	  info(hover??start+count-1);
	}

  function delta(i){
	  if(!i)return{s:'—',c:'var(--mute)'};
	  const d=data[i].c-data[i-1].c,sign=d>0?'▲':d<0?'▼':'';
	  return{s:`${sign}${Math.abs(d).toFixed(2)} (${d>0?'+':''}${(d/data[i-1].c*100).toFixed(2)}%)`,c:d>0?'var(--up)':d<0?'var(--down)':'var(--mute)'};
	}
	
  function info(i){
	  const d=data[i],q=delta(i);
	  $('#info').innerHTML=[['日期',d.t],['開',d.o.toFixed(2)],['高',d.h.toFixed(2)],['低',d.l.toFixed(2)],['收',d.c.toFixed(2)],['量',d.v.toLocaleString()]]
		.map(([k,v])=>`<span>${k}<b>${v}</b></span>`).join('')+`<span style="color:${q.c}">${q.s}</span>`+
		periods.filter(n=>show[n]).map(n=>`<span style="color:var(--ma${n})">MA${n} ${d['m'+n]?.toFixed(2)??'—'}</span>`).join('');
	}

  async function getData(stockId) {
	  try {
	  	let fetchUrl_str="",fromDateNo=fromDate(getDateYMD());toDateNo=toDate(get3MonthAgoYMD());
		let fetchUrl_str1="https://ws.api.cnyes.com/ws/api/v1/charting/histories?symbols=TWS:",fetchUrl_str2=":STOCK,TWS:TSE01:INDEX,TWS:TSE36:INDEX&from=" ;
		let fetchUrl_str3="&to=",fetchUrl_str4="&resolution=D";		
		if (stockId == 9999) {
		    fetchUrl_str="https://ws.api.cnyes.com/ws/api/v1/charting/history?symbol=TWS:TSE01:INDEX&resolution=D&quote=1&from=NaN&to=NaN"
		} else if (stockId == 0) {
			fetchUrl_str="https://ws.api.cnyes.com/ws/api/v1/charting/history?resolution=1&symbol=TWS:TSE01:INDEX&quote=1"
		} else {
			fetchUrl_str=fetchUrl_str1 + stockId + fetchUrl_str2 + fromDateNo + fetchUrl_str3 + toDateNo + fetchUrl_str4
		}
		const response = await fetch(fetchUrl_str); 
	    if  (!response.ok) {
		   throw new Error(`HTTP error!!!! status: ${response.status}`);
		  }
	    else {
		  const result = await response.json();
		  return result; 
	    }
	  } catch (error) {
		console.error('Fetch error:', error);
		return null;
	  }
  }
  
 // ── RENDER ─────────────────────────────────────────────────────────────────
 async function renderMain(stockId) {
	  let itemName,incdecPrice,itemPrice,incdectxtPrice,highPrice,lowPrice,midPrice;
	  const post = await getData(stockId);
	  if (post) {
			const obj1=post.data[0];
			const obj2=Object.values(obj1)[0];
			markets.o=obj2.o;
			markets.h=obj2.h;
			markets.l=obj2.l;
			markets.c=obj2.c;
			markets.v=obj2.v;
			markets.ts=obj2.t;	
			const quote_obj = obj2.quote ;
			for ( var n in quote_obj) {
				if ( n == "200009" ) markets.sys=quote_obj[n];
			} 			
		}
		const wi_date = markets.ts.map((d) => ts2t(d));
		data=wi_date.map((t,i)=>({t:t,o:markets.o[i],h:markets.h[i],l:markets.l[i],c:markets.c[i],v:markets.v[i]})).reverse();
		avg=(k,n,i)=>i<n-1?null:data.slice(i-n+1,i+1).reduce((s,d)=>s+d[k],0)/n;
		data.forEach((d,i)=>periods.forEach(n=>d['m'+n]=avg('c',n,i)));
		count=data.length;
		last=data.length-1;
		q=delta(last);
		// step=()=>(W-L-R)/count;
		$('#caption').textContent=`${markets.sys}日 K 線圖`;	
		$('#price').textContent=data[last].c.toFixed(2);
		$('#price').style.color=$('#chg').style.color=q.c;
		$('#chg').textContent=q.s;		
 } 

	function zoom(n){const end=start+count;count=clamp(n,8,data.length);start=clamp(end-count,0,data.length-count);hover=null;draw()}
	const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
	const at=e=>start+clamp(Math.floor((e.clientX-cv.getBoundingClientRect().left-L)/step()),0,count-1);
	let last,q;
 async function startShow(stockId) {
	await renderMain(stockId);
	cv.onpointerdown=e=>{drag={x:e.clientX,start};cv.setPointerCapture(e.pointerId);hover=at(e);draw()};
	cv.onpointermove=e=>{
	  if(drag)start=clamp(drag.start-Math.round((e.clientX-drag.x)/step()),0,data.length-count);
	  hover=at(e);draw();
	};
	cv.onpointerup=cv.onpointercancel=()=>drag=null;
	cv.onpointerleave=e=>{if(e.pointerType==='mouse'){hover=null;draw()}};
	cv.addEventListener('wheel',e=>{e.preventDefault();zoom(count+(e.deltaY>0?2:-2))},{passive:false});
	cv.onkeydown=e=>{
	  const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(!k)return;e.preventDefault();
	  hover=clamp((hover??start+count-1)+k,0,data.length-1);
	  start=clamp(start,hover-count+1,hover);draw();
	};
	document.querySelectorAll('[data-ma]').forEach(b=>b.onclick=()=>{const n=b.dataset.ma;show[n]=!show[n];b.setAttribute('aria-pressed',show[n]);draw()});
	document.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{start=data.length-count;zoom(+b.dataset.n)});
	new ResizeObserver(draw).observe(cv);
	matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
	new MutationObserver(draw).observe(document.documentElement,{attributes:true});
 }  
