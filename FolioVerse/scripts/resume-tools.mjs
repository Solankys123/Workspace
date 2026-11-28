import {execFileSync} from "node:child_process";
import {mkdirSync,cpSync,existsSync,rmSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const temp=join(root,".wrangler","resume-tools");
const dest=join(root,"public","resume-tools");
mkdirSync(temp,{recursive:true});
const npm=process.platform==="win32"?"npm.cmd":"npm";
execFileSync(npm,["install","--prefix",temp,"--no-save","--no-audit","--no-fund","--ignore-scripts","pdfjs-dist@6.5.438","tesseract.js@5.1.1","tesseract.js-core@5.1.1","@tesseract.js-data/eng@1.0.0"],{stdio:"inherit",shell:process.platform==="win32"});
const modules=join(temp,"node_modules");
const files=[["pdfjs-dist/build/pdf.min.mjs","pdf.min.mjs"],["pdfjs-dist/build/pdf.worker.min.mjs","pdf.worker.min.mjs"],["tesseract.js/dist/tesseract.min.js","tesseract.min.js"],["tesseract.js/dist/worker.min.js","worker.min.js"],["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz","eng.traineddata.gz"]];
for(const [src] of files)if(!existsSync(join(modules,src)))throw Error("Missing asset: "+src);
rmSync(dest,{recursive:true,force:true});mkdirSync(dest,{recursive:true});
for(const [src,to] of files)cpSync(join(modules,src),join(dest,to));
for(const name of ["tesseract-core","tesseract-core-simd","tesseract-core-lstm","tesseract-core-simd-lstm"])for(const suffix of [".wasm.js",".wasm"]){const source=join(modules,"tesseract.js-core",name+suffix);if(existsSync(source))cpSync(source,join(dest,name+suffix));}
for(const name of ["cmaps","standard_fonts","wasm","iccs"]){const source=join(modules,"pdfjs-dist",name);if(existsSync(source))cpSync(source,join(dest,name),{recursive:true});}
for(const [pkg,name] of [["pdfjs-dist","PDFJS"],["tesseract.js","TESSERACT"],["tesseract.js-core","TESSERACT-CORE"],["@tesseract.js-data/eng","ENG-DATA"]]){for(const file of ["LICENSE","LICENSE.md","LICENSE.txt","NOTICE"]){const src=join(modules,pkg,file);if(existsSync(src))cpSync(src,join(dest,name+"-"+file));}}
writeFileSync(join(dest,"pdf-loader.mjs"),`import * as pdf from "./pdf.min.mjs"; window.dispatchEvent(new CustomEvent("fv-pdf-ready",{detail:pdf}));`);
console.log("Local résumé tools ready.");
