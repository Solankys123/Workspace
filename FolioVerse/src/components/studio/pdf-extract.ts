type TextItem={str:string;transform:number[];height:number;hasEOL?:boolean};
type Page={getTextContent:()=>Promise<{items:unknown[]}>;getViewport:(o:{scale:number})=>{width:number;height:number};render:(o:Record<string,unknown>)=>{promise:Promise<void>};cleanup:()=>void};
type PDF={numPages:number;getPage:(n:number)=>Promise<Page>;destroy:()=>Promise<void>};
type OCR={recognize:(canvas:HTMLCanvasElement)=>Promise<{data:{text:string}}>;terminate:()=>Promise<void>};
const root="/resume-tools/";
function script(src:string){return new Promise<void>((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.onload=()=>resolve();s.onerror=()=>reject(new Error("OCR assets unavailable. Run the résumé tools setup."));document.head.appendChild(s);});}
function lines(items:unknown[]){
 const rows:{y:number;items:TextItem[]}[]=[];
 for(const raw of items){const t=raw as TextItem;if(typeof t.str!=="string"||!t.str.trim()||!t.transform)continue;const y=t.transform[5];let row=rows.find(r=>Math.abs(r.y-y)<=Math.max(2,Math.min(4,t.height*.3)));if(!row){row={y,items:[]};rows.push(row);}row.items.push(t);}
 rows.sort((a,b)=>b.y-a.y);
 const gaps=rows.slice(1).map((r,i)=>rows[i].y-r.y).filter(n=>n>2).sort((a,b)=>a-b);const median=gaps[Math.floor(gaps.length/2)]||12;
 return rows.map((r,i)=>(i&&rows[i-1].y-r.y>median*1.6?"\n":"")+r.items.sort((a,b)=>a.transform[4]-b.transform[4]).map(t=>t.str).join(" ").trim()).join("\n");
}
export async function extractPDF(file:File,progress:(s:string)=>void,allowOCR:boolean){
 if(file.size>10*1024*1024)throw Error("Choose a PDF smaller than 10 MiB.");
 const data=new Uint8Array(await file.arrayBuffer());if(!new TextDecoder().decode(data.slice(0,5)).startsWith("%PDF-"))throw Error("Choose a valid PDF file.");
 type PDFLibrary={GlobalWorkerOptions:{workerSrc:string};getDocument:(o:Record<string,unknown>)=>{promise:Promise<PDF>;destroy:()=>Promise<void>}};
 const lib=await new Promise<PDFLibrary>((resolve,reject)=>{
   const tag=document.createElement("script");tag.type="module";
   const done=()=>{window.removeEventListener("fv-pdf-ready",ready);clearTimeout(timeout);tag.remove();};
   const ready=(e:Event)=>{done();resolve((e as CustomEvent<PDFLibrary>).detail);};
   const fail=()=>{done();reject(new Error("PDF tools unavailable. Run npm run resume:setup, then restart the server."));};
   const timeout=window.setTimeout(fail,15000);
   window.addEventListener("fv-pdf-ready",ready);
   tag.onerror=fail;tag.src=root+"pdf-loader.mjs?load="+Date.now();document.head.appendChild(tag);
 });
 lib.GlobalWorkerOptions.workerSrc=root+"pdf.worker.min.mjs";
 const task=lib.getDocument({data,isEvalSupported:false,cMapUrl:root+"cmaps/",cMapPacked:true,standardFontDataUrl:root+"standard_fonts/",wasmUrl:root+"wasm/",useSystemFonts:true});
 let worker:OCR|undefined;const output:string[]=[];const skipped:number[]=[];
 try{const pdf=await task.promise;if(pdf.numPages>10)throw Error("Import supports up to ten résumé pages.");
 for(let n=1;n<=pdf.numPages;n++){progress("Reading page "+n+" of "+pdf.numPages);const page=await pdf.getPage(n);try{let text=lines((await page.getTextContent()).items);
 if(text.replace(/\s/g,"").length<35){if(!allowOCR){skipped.push(n);continue;}progress("Recognizing scanned page "+n);
 if(!worker){const host=window as unknown as {Tesseract?:{createWorker:(lang:string,oem:number,opts:Record<string,unknown>)=>Promise<OCR>}};if(!host.Tesseract)await script(root+"tesseract.min.js");if(!host.Tesseract)throw Error("OCR initialization failed.");worker=await host.Tesseract.createWorker("eng",1,{workerPath:root+"worker.min.js",corePath:root,langPath:root,cacheMethod:"none",workerBlobURL:false});}
 const initial=page.getViewport({scale:1});const viewport=page.getViewport({scale:Math.min(2.5,Math.sqrt(5000000/(initial.width*initial.height)))});const canvas=document.createElement("canvas");canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable.");try{await page.render({canvas,canvasContext:ctx,viewport}).promise;text=(await worker.recognize(canvas)).data.text;}finally{canvas.width=0;canvas.height=0;}}
 output.push(text);}finally{page.cleanup();}}
 return {text:output.join("\n\n").slice(0,40000),skipped};
 }finally{try{await worker?.terminate();}finally{await task.destroy();}}
}
