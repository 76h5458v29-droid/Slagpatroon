const fs=require('fs');
const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,BorderStyle,HeightRule,AlignmentType,VerticalAlign,LineRuleType,TabStopType,PageOrientation,ShadingType,ImageRun}=require('docx');
const F="Tahoma",ML=567;
const b=sz=>({style:BorderStyle.SINGLE,size:sz,color:"000000"});
const none={style:BorderStyle.NONE,size:0,color:"FFFFFF"};
const NB={left:none,right:none,top:none,bottom:none};
const run=(t,o={})=>new TextRun({text:t,font:F,size:o.size??20,bold:o.bold});
const line=(children,o={})=>new Paragraph({indent:o.indent?{left:o.indent}:undefined,spacing:{before:o.before??0,after:o.after??0,line:o.line??320,lineRule:LineRuleType.EXACT},tabStops:o.tabs,children});
function make({tsOnce=false,noFeel=false,tempo=null,seq=null,title=null,wide=false,ml=ML,split=false,patterns=false,meter='4/4',AF=0.6,NF=0.9,tall=false,sq8=false,eighths,maten=1,firstOnly=false,partLabels=null,form=null,landscape=false,extras,grids=4,gap=900,file}){
  const PW=landscape?16838:11906, TWfull=PW-2*ML; // basismaat altijd met standaardmarge
  const LAB={'4/4':{e8:["1","&","2","&","3","&","4","&"],e16:[..."1234"].flatMap(t=>[t,"e","&","e"])},
             '3/4':{e8:["1","&","2","&","3","&"],e16:[..."123"].flatMap(t=>[t,"e","&","e"])},
             '6/8':{e8:["1","&","a","2","&","a"],e16:[..."12"].flatMap(t=>[t,"e","&","e","a","e"])}};
  const baseM=maten;
  const G=(maten,OPT={rep:true,x:'... x'})=>{
  const one=LAB[meter][eighths?'e8':'e16'];
  const cnt=Array.from({length:maten},()=>one).flat();
  const N=cnt.length, perTel=meter==='6/8'?(eighths?3:6):(eighths?2:4), perMaat=one.length;
  let L=landscape?640:880, Rw=landscape?260:360;
  let sq=Math.floor((TWfull-L-Rw)/(maten*16)); // base square
  { sq=Math.floor(TWfull/((wide?4:baseM)*16+2*1.96)); L=Math.round(2*sq*1.4); Rw=Math.round(2*sq*0.56); }
  const L0=L; if(partLabels){ L=680; Rw=380; } // maat per orientatie, 4/4 vult de breedte
  const w=(eighths||wide)?2*sq:sq, TW=L+w*N+Rw, S=tall?2*sq:(sq8?w:sq);
  const base=Math.min(S,2*w); const fz=Math.max(12,Math.round(base/673*24)), az=Math.max(14,Math.round(base/673*30));
  const down=i=>i%perTel==0, mstart=i=>i%perMaat==0;
  const edge=(i)=> i<=0||i>=N ? (maten>1?24:16) : mstart(i)&&maten>1?24 : (down(i)||down(i-1))?16:8;
  const bd=i=>({left:b(mstart(i)?8:2),right:b(i<N-1&&mstart(i+1)?8:2),top:b(2),bottom:b(2)});
  const C=(t,borders,sz,bold,grey)=>new TableCell({width:{size:w,type:WidthType.DXA},shading:grey?{type:ShadingType.CLEAR,color:"auto",fill:"E6E6E6"}:undefined,verticalAlign:VerticalAlign.CENTER,margins:{top:0,bottom:0,left:0,right:0},borders,children:[new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:0,after:0},children:[new TextRun({text:t,font:F,size:sz,bold})]})]});
  const blank=(wd)=>new TableCell({width:{size:wd,type:WidthType.DXA},borders:NB,margins:{top:0,bottom:0,left:0,right:0},children:[new Paragraph({spacing:{before:0,after:0},children:[]})]});
  const wrap=cells=>[blank(L),...cells,blank(Rw)];
  const R=cells=>new TableRow({height:{value:S,rule:HeightRule.EXACT},children:wrap(cells)});
  const lblCell=(t)=>new TableCell({width:{size:L,type:WidthType.DXA},verticalAlign:VerticalAlign.BOTTOM,margins:{top:0,bottom:10,left:0,right:0},borders:{left:none,top:b(4),right:none,bottom:none},children:[new Paragraph({spacing:{before:0,after:0},children:[new TextRun({text:t,font:F,size:16})]})]}); // lijntje op de bovenkant van de akkoordrij (de app zet de naam erboven)
  const xCell=()=>new TableCell({width:{size:Rw,type:WidthType.DXA},verticalAlign:VerticalAlign.BOTTOM,margins:{top:0,bottom:10,left:0,right:0},borders:NB,children:[new Paragraph({alignment:AlignmentType.RIGHT,spacing:{before:0,after:0},children:[new TextRun({text:OPT.rep?OPT.x:"",font:F,size:16})]})]});
  const tsCell=(data)=>new TableCell({width:{size:L,type:WidthType.DXA},rowSpan:2,verticalAlign:VerticalAlign.CENTER,margins:{top:0,bottom:0,left:0,right:0},borders:NB,children:[new Paragraph({alignment:AlignmentType.RIGHT,spacing:{before:0,after:0},children:[new ImageRun({type:"png",data,transformation:{width:Math.round(L0/15),height:Math.round(2*S/15)}})]})]});
  const chordRowL=(num)=>new TableRow({height:{value:S,rule:HeightRule.EXACT},children:[lblCell(partLabels[num-1]||""),...cnt.map((c,i)=>C("",bd(i),Math.round(20*w/462),true,false)),xCell()]});
  const chordRow=(ch={})=>R(cnt.map((c,i)=>C(ch[i]||"",bd(i),Math.round(20*w/462),true,false)));
  const chord=chordRow();
  const grpCells={'4/4':4,'3/4':eighths?2:4,'6/8':eighths?3:6}[meter], telW=grpCells*w, NH=Math.round(NF*S), BM=eighths?1:2;
  const png=`/home/claude/build/notes/n${grpCells}b${BM}_${telW}x${NH}.png`;
  if(!fs.existsSync(png)) require('child_process').execSync(`python3 /home/claude/build/notes.py ${grpCells}:${telW}:${NH}:${BM}`);
  const pngData=fs.readFileSync(png);
  const mk=(kind,wd,ht)=>{const f=`/home/claude/build/notes/${kind}_${wd}x${ht}.png`; if(!fs.existsSync(f)) require('child_process').execSync(`python3 /home/claude/build/marks.py ${kind} ${wd} ${ht} "${f}"`); return fs.readFileSync(f);};
  const imgCell=(data,wd,al,ht=NH,rs=1)=>new TableCell({width:{size:wd,type:WidthType.DXA},rowSpan:rs,verticalAlign:VerticalAlign.CENTER,margins:{top:0,bottom:0,left:0,right:0},borders:NB,children:[new Paragraph({alignment:al,spacing:{before:0,after:0},children:[new ImageRun({type:"png",data,transformation:{width:Math.round(wd/15),height:Math.round(ht/15)}})]})]});
  const notesRow=()=>new TableRow({height:{value:NH,rule:HeightRule.EXACT},children:[blank(L),...Array.from({length:N/grpCells},(_,g)=>new TableCell({width:{size:telW,type:WidthType.DXA},columnSpan:grpCells,verticalAlign:VerticalAlign.CENTER,margins:{top:0,bottom:0,left:0,right:0},borders:NB,
     children:[new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:0,after:0},children:(firstOnly&&g*grpCells>=perMaat)?[]:[new ImageRun({type:"png",data:pngData,transformation:{width:Math.round(telW/15),height:Math.round(NH/15)}})]})]})),blank(Rw)]});
  const headRow=(txt,bold,showX)=>{const k=Math.max(2,Math.round(N/4)); const cell=(span,wd,t,al,b)=>new TableCell({width:{size:wd,type:WidthType.DXA},columnSpan:span,borders:NB,verticalAlign:VerticalAlign.BOTTOM,margins:{top:0,bottom:20,left:0,right:0},children:[new Paragraph({alignment:al,spacing:{before:0,after:0},children:[new TextRun({text:t,font:F,size:20,bold:b})]})]});
    return new TableRow({height:{value:300,rule:HeightRule.EXACT},children:[blank(L),cell(N-k,w*(N-k),txt,AlignmentType.LEFT,bold),cell(k+1,w*k+Rw,showX?"... x":"",AlignmentType.RIGHT,false)]});};
  const grid=(num,part='all',ch=null,head=null)=>new Table({alignment:AlignmentType.LEFT,width:{size:TW,type:WidthType.DXA},columnWidths:[L,...Array(N).fill(w),Rw],rows:[...(head?[headRow(head.t,head.b,part!=='first')]:[]),...(firstOnly?(num===1?[new TableRow({height:{value:Math.round(AF*S),rule:HeightRule.EXACT},children:[(patterns&&part!=='second')?new TableCell({width:{size:L,type:WidthType.DXA},borders:NB,verticalAlign:VerticalAlign.BOTTOM,margins:{top:0,bottom:0,left:0,right:0},children:[new Paragraph({spacing:{before:0,after:0},children:[new TextRun({text:"#"+num,font:F,size:18,bold:true})]})]}):blank(L),...cnt.map((c,i)=>C((firstOnly&&i>=perMaat)?"":(i%2==0?"↓":"↑"),NB,az,false)),blank(Rw)]}),notesRow()]:[]):[]),...(patterns?[]:[partLabels?chordRowL(num):(ch?chordRow(ch):chord)]),...(firstOnly?[]:[new TableRow({height:{value:Math.round(AF*S),rule:HeightRule.EXACT},children:[(patterns&&part!=='second')?new TableCell({width:{size:L,type:WidthType.DXA},borders:NB,verticalAlign:VerticalAlign.BOTTOM,margins:{top:0,bottom:0,left:0,right:0},children:[new Paragraph({spacing:{before:0,after:0},children:[new TextRun({text:"#"+num,font:F,size:18,bold:true})]})]}):blank(L),...cnt.map((c,i)=>C((firstOnly&&i>=perMaat)?"":(i%2==0?"↓":"↑"),NB,az,false)),blank(Rw)]}),notesRow()]),

    new TableRow({height:{value:S,rule:HeightRule.EXACT},children:[part!=='second'?(partLabels?tsCell(mk(tsOnce?(num>1?(OPT.rep?"tsnone":"tsnr__"):"tsnr_"+meter.replace("/","_")):"ts_"+meter.replace("/","_"),L0,2*S)):imgCell(mk(tsOnce?(num>1?(OPT.rep?"tsnone":"tsnr__"):"tsnr_"+meter.replace("/","_")):"ts_"+meter.replace("/","_"),L,2*S),L,AlignmentType.LEFT,2*S,2)):blank(L),...cnt.map((c,i)=>C(c,bd(i),fz,down(i),down(i))),(part!=='first'&&OPT.rep)?imgCell(mk("rep",Rw,2*S),Rw,AlignmentType.RIGHT,2*S,2):blank(Rw)]}),
    new TableRow({height:{value:S,rule:HeightRule.EXACT},children:[...(part==='second'?[blank(L)]:[]),...cnt.map((c,i)=>C("",bd(i),fz,false,down(i))),...((part==='first'||!OPT.rep)?[blank(Rw)]:[])]})]});
  const labelOnly=(t)=>new Table({alignment:AlignmentType.LEFT,width:{size:TW,type:WidthType.DXA},columnWidths:[L,TW-L],rows:[new TableRow({height:{value:S,rule:HeightRule.EXACT},children:[lblCell(t),blank(TW-L)]})]});
  return {grid,labelOnly,TW};
  };
  const {grid,labelOnly,TW}=G(maten);
  const kids=[];
  const t1=landscape?8000:5600,t2=landscape?12500:8700;
  if(extras){
    const RT=[{type:TabStopType.RIGHT,position:TWfull}]; const LT=[{type:TabStopType.LEFT,position:TWfull-1300},{type:TabStopType.LEFT,position:TWfull-520}];
    kids.push(line([run(title||"....................................................",{bold:!!title}),run("\t"),run("BPM:",{bold:true}),run("\t"+(tempo||"........"))],{tabs:LT,line:360,after:noFeel?120:0}));
    if(!noFeel) kids.push(line([run("□ straight     □ shuffle / swing"),run("\t"),run("Capo:",{bold:true}),run("\t...")],{tabs:LT,line:360,after:120}));
  }
  if(form){ let k=0; form.forEach((it,n)=>{
    kids.push(line([],{line:n?Math.max(gap/3,60):120}));
    if(it.ref) kids.push(G(maten).labelOnly(it.label));
    else { k++; kids.push(G(it.maten||maten,{rep:!!it.rep,x:it.x||'... x'}).grid(k,'all')); }
  }); grids=0; }
  if(seq){ seq.forEach((it,n)=>{
    if(n>0) kids.push(line([],{line:it.label!==undefined?Math.max(gap/3,60):120}));
    else kids.push(line([],{line:120}));
    kids.push(grid(n+1,it.part||'all',it.chords||null,(it.label!==undefined||it.part==='second')?{t:it.label===undefined?'':it.label||'.........................',b:!!it.label}:null));
  }); grids=0; }
  for(let n=0;n<grids;n++){
    if(extras){ if(n) kids.push(line([],{line:Math.max(gap/3,60)})); }
    else if(n) kids.push(line([],{line:gap}));
    if(split){ kids.push(grid(n+1,'first')); kids.push(line([],{line:120})); kids.push(grid(n+1,'second')); }
    else kids.push(grid(n+1,'all',null,(extras&&!partLabels)?{t:'.........................',b:false}:null));
  }
  kids.push(line([],{line:20}));
  const doc=new Document({styles:{default:{document:{run:{font:F,size:20}}}},sections:[{properties:{page:{size:{width:11906,height:16838,orientation:landscape?PageOrientation.LANDSCAPE:undefined},margin:{top:landscape?300:567,bottom:landscape?250:400,left:partLabels?Math.floor((11906-TW)/2):ml,right:partLabels?Math.floor((11906-TW)/2):ml}}},children:kids}]});
  return Packer.toBuffer(doc).then(x=>fs.writeFileSync("/home/claude/out/"+file+".docx",x));
}
(async()=>{
  for(const [m,tag] of [['4/4','4-4'],['3/4','3-4'],['6/8','6-8']]){
    for(const e of [false,true]){const k=e?'8e':'16e';
      await make({meter:m,patterns:true,tall:true,maten:4,eighths:e,extras:false,split:false,grids:11,gap:300,AF:0.55,NF:0.8,file:`Patronen ${tag} ${k}`});
      await make({tsOnce:true,firstOnly:true,partLabels:['Intro','Verse','Chorus','Bridge'],meter:m,tall:true,eighths:e,extras:true,maten:4,landscape:false,grids:8,gap:600,AF:0.55,NF:0.8,file:`Slagpatroon ${tag} ${k}`});
    }}
  for(const e of [false,true]){const k=e?'8e':'16e';
    await make({tsOnce:true,firstOnly:true,partLabels:['Intro','Verse','Chorus','Bridge'],form:[{label:'Intro',maten:2},{label:'Verse',rep:true,x:'2 x'},{label:'Chorus'},{label:'Verse',ref:true},{label:'Chorus',ref:true},{label:'Bridge'},{label:'Chorus',ref:true},{label:'Chorus',ref:true}],meter:'4/4',tall:true,eighths:e,extras:true,maten:4,landscape:false,grids:0,gap:600,AF:0.55,NF:0.8,file:`Slagpatroon 4-4 ${k} voorbeeld`});
  }
  await make({tsOnce:true,wide:true,ml:500,meter:'4/4',tall:true,eighths:false,extras:true,maten:2,landscape:true,grids:4,gap:150,AF:0.55,NF:0.8,file:'Songvorm 4-4 16e 2 maten'});
  if(process.env.BP) await make({tsOnce:true,seq:[{label:'Intro',part:'first',chords:{0:'X'}},{label:'Couplet',part:'all',chords:{0:'Dm',8:'F',16:'C',22:'Dm'}},{label:'Refrein',part:'first',chords:{0:'C',12:'G',16:'C'}},{part:'second',chords:{0:'A'}}],title:'Bad Penny',noFeel:true,tempo:'100',wide:true,ml:500,meter:'4/4',tall:true,eighths:false,extras:true,maten:2,landscape:true,grids:3,gap:150,AF:0.55,NF:0.8,file:'Bad Penny songvorm'});
})();
