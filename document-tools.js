(function () {
  "use strict";
  const MAX_FILE = 25 * 1024 * 1024, MAX_PAGES = 30;
  const LIBS = {
    pdf: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
    docx: "https://unpkg.com/docx@8.5.0/build/index.umd.js",
    mammoth: "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js",
    xlsx: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
    jspdf: "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js",
    html2canvas: "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"
  };
  const loaded = {};
  function load(name) {
    const globals = {pdf:()=>window.pdfjsLib,docx:()=>window.docx,mammoth:()=>window.mammoth,xlsx:()=>window.XLSX,jspdf:()=>window.jspdf,html2canvas:()=>window.html2canvas};
    if (globals[name]()) return Promise.resolve(globals[name]());
    if (loaded[name]) return loaded[name];
    loaded[name] = new Promise((resolve,reject)=>{
      const script=document.createElement("script"); script.src=LIBS[name]; script.async=true;
      script.onload=()=>globals[name]()?resolve(globals[name]()):reject(new Error("The "+name+" library did not initialise. Refresh and try again."));
      script.onerror=()=>reject(new Error("Could not load the document conversion library. Check your internet connection and try again."));
      document.head.append(script);
    });
    return loaded[name];
  }
  function field(labelText,id,type,accept) {
    const wrap=document.createElement("div");wrap.className="field";
    const label=document.createElement("label");label.htmlFor=id;label.textContent=labelText;
    const input=document.createElement("input");input.type=type||"file";input.id=id;if(accept)input.accept=accept;
    wrap.append(label,input);return {wrap,input};
  }
  function button(text){const b=document.createElement("button");b.type="button";b.className="action";b.textContent=text;return b;}
  function message(parent,text,error){parent.textContent=text;parent.classList.toggle("error",!!error);}
  function download(blob,name,result){
    if(result._url)URL.revokeObjectURL(result._url);
    const url=URL.createObjectURL(blob);result._url=url;
    const a=document.createElement("a");a.className="download-link";a.href=url;a.download=name;a.textContent="Download "+name;
    result.append(document.createElement("br"),a);
  }
  function validFile(file,extensions){
    if(!file)throw new Error("Choose a file first.");
    if(file.size>MAX_FILE)throw new Error("This file is larger than 25 MB. Choose a smaller file.");
    const ext=file.name.split(".").pop().toLowerCase();
    if(!extensions.includes(ext))throw new Error("Unsupported file type. Choose: "+extensions.join(", ")+".");
    return file;
  }
  async function pdfDocument(file,password){
    const pdfjs=await load("pdf");pdfjs.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    return pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),password:password||undefined}).promise;
  }
  async function pdfText(file,password){
    const pdf=await pdfDocument(file,password);
    if(pdf.numPages>MAX_PAGES)throw new Error("This tool supports PDFs up to "+MAX_PAGES+" pages per conversion.");
    const pages=[];
    for(let n=1;n<=pdf.numPages;n++){
      const page=await pdf.getPage(n),content=await page.getTextContent(),items=content.items.filter(x=>typeof x.str==="string"&&x.str.trim()),lines=[];
      for(const item of items){const y=Math.round(item.transform[5]);let line=lines.find(x=>Math.abs(x.y-y)<=3);if(!line){line={y,items:[]};lines.push(line);}line.items.push({x:item.transform[4],text:item.str});}
      lines.sort((a,b)=>b.y-a.y);pages.push(lines.map(line=>line.items.sort((a,b)=>a.x-b.x).map(x=>x.text).join(" ")));
    }
    return {pdf,pages};
  }
  async function pdfToWord(file,result,status){
    const {pages}=await pdfText(file),docx=await load("docx"),paragraphs=[];
    pages.forEach((lines,i)=>{if(i)paragraphs.push(new docx.Paragraph({children:[]}));lines.forEach(line=>paragraphs.push(new docx.Paragraph({children:[new docx.TextRun(line)]})));});
    if(!paragraphs.length)throw new Error("No selectable text was found. This PDF may contain scanned images; OCR is not included.");
    const doc=new docx.Document({sections:[{children:paragraphs}]});
    download(await docx.Packer.toBlob(doc),file.name.replace(/\.pdf$/i,"")+".docx",result);
    message(status,"Converted "+pages.length+" page(s). Text is editable; original layout, images and complex formatting may not be preserved.");
  }
  async function pdfTableRows(file){
    const pdf=await pdfDocument(file);if(pdf.numPages>MAX_PAGES)throw new Error("This tool supports PDFs up to "+MAX_PAGES+" pages per conversion.");
    const rows=[];
    for(let p=1;p<=pdf.numPages;p++){
      const page=await pdf.getPage(p),content=await page.getTextContent(),lines=[];
      for(const item of content.items.filter(x=>typeof x.str==="string"&&x.str.trim())){
        const y=Math.round(item.transform[5]);let line=lines.find(x=>Math.abs(x.y-y)<=3);
        if(!line){line={y,items:[]};lines.push(line);}line.items.push({x:item.transform[4],width:item.width||0,text:item.str});
      }
      lines.sort((a,b)=>b.y-a.y);
      for(const line of lines){
        const items=line.items.sort((a,b)=>a.x-b.x);let cells=[],cell="",endX=null;
        for(const item of items){
          const gap=endX===null?0:item.x-endX;
          if(cell&&gap>18){cells.push(cell.trim());cell=item.text;}else cell+=(cell?" ":"")+item.text;
          endX=item.x+item.width;
        }
        if(cell.trim())cells.push(cell.trim());
        if(cells.length)rows.push(["Page "+p,...cells]);
      }
    }
    return rows;
  }
  async function pdfToExcel(file,result,status){
    const rows=await pdfTableRows(file),XLSX=await load("xlsx");
    if(!rows.length)throw new Error("No selectable text was found. Scanned documents need OCR, which this version does not provide.");
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),"Extracted data");
    download(new Blob([XLSX.write(wb,{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),file.name.replace(/\.pdf$/i,"")+".xlsx",result);
    message(status,"Extracted "+rows.length+" text row(s). Table columns are detected heuristically; review the result before use.");
  }
  async function wordToPdf(file,result,status){
    await load("mammoth");await load("html2canvas");const {jsPDF}=await load("jspdf");
    const converted=await window.mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});
    if(!converted.value.trim())throw new Error("No readable document text was found.");
    const host=document.createElement("div");host.style.cssText="position:fixed;left:-10000px;top:0;width:760px;padding:40px;background:white;color:#111;font:14px Arial;line-height:1.5;";
    host.innerHTML=converted.value;document.body.append(host);
    try{
      const canvas=await window.html2canvas(host,{scale:1.5,backgroundColor:"#ffffff",useCORS:false});
      const pdf=new jsPDF("p","mm","a4"),margin=10,usableW=190,usableH=277,pxPerPage=Math.floor(canvas.width*usableH/usableW);
      let offset=0,page=0;
      while(offset<canvas.height){
        const slice=document.createElement("canvas");slice.width=canvas.width;slice.height=Math.min(pxPerPage,canvas.height-offset);
        slice.getContext("2d").drawImage(canvas,0,offset,canvas.width,slice.height,0,0,canvas.width,slice.height);
        if(page)pdf.addPage();pdf.addImage(slice.toDataURL("image/jpeg",0.92),"JPEG",margin,margin,usableW,Math.min(slice.height*usableW/slice.width,usableH));
        offset+=slice.height;page++;slice.width=0;slice.height=0;
      }
      download(pdf.output("blob"),file.name.replace(/\.docx?$/i,"")+".pdf",result);
      message(status,"Converted to PDF. Pages are image-based; text selection and exact Word layout may differ. "+(converted.messages.length?"Some document features may not render.":""));
    }finally{host.remove();}
  }
  async function excelToPdf(file,result,status){
    const XLSX=await load("xlsx"),{jsPDF}=await load("jspdf"),wb=XLSX.read(await file.arrayBuffer(),{type:"array"});
    if(!wb.SheetNames.length)throw new Error("No worksheets were found.");
    const pdf=new jsPDF("l","mm","a4");let hasPage=false;
    wb.SheetNames.forEach(name=>{
      const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:""});if(!rows.length)return;
      if(hasPage)pdf.addPage();hasPage=true;pdf.setFontSize(10);pdf.text("Worksheet: "+name,10,7);
      const cols=Math.max(1,...rows.map(r=>r.length)),cellW=Math.min(65,277/cols),rowH=7;let y=12;
      rows.forEach((row,ri)=>{
        if(y+rowH>200){pdf.addPage();y=10;}
        let x=10;
        for(let c=0;c<cols;c++){const value=String(row[c]===undefined?"":row[c]).replace(/\s+/g," ").slice(0,48);pdf.setDrawColor(210);pdf.rect(x,y,cellW,rowH);pdf.setFont("helvetica",ri===0?"bold":"normal");pdf.setFontSize(7);pdf.text(value,x+1,y+4.5,{maxWidth:cellW-2});x+=cellW;}
        y+=rowH;
      });
    });
    if(!hasPage)throw new Error("The workbook contains no printable rows.");
    download(pdf.output("blob"),file.name.replace(/\.xlsx?$/i,"")+".pdf",result);
    message(status,"Exported "+wb.SheetNames.length+" worksheet(s). Wide sheets may be split across pages; review before sharing.");
  }
  async function unlockPdf(file,password,result,status,preview){
    const pdf=await pdfDocument(file,password);
    if(pdf.numPages>MAX_PAGES)throw new Error("For safe browser processing, this tool supports up to "+MAX_PAGES+" pages.");
    const {jsPDF}=await load("jspdf"),out=new jsPDF("p","mm","a4");
    preview.replaceChildren();const note=document.createElement("p");note.textContent="PDF opened successfully. The preview and exported copy use page images; selectable text, links, forms and accessibility structure are not preserved.";preview.append(note);
    for(let n=1;n<=pdf.numPages;n++){
      const page=await pdf.getPage(n),viewport=page.getViewport({scale:1.5}),canvas=document.createElement("canvas");
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;
      if(n>1)out.addPage();
      const data=canvas.toDataURL("image/jpeg",0.88),scale=Math.min(198/canvas.width,285/canvas.height),w=canvas.width*scale,h=canvas.height*scale;
      out.addImage(data,"JPEG",(210-w)/2,(297-h)/2,w,h);
      const image=document.createElement("img");image.className="pdf-preview-page";image.alt="PDF page "+n;image.src=data;preview.append(image);
      canvas.width=0;canvas.height=0;
      message(status,"Password accepted. Preparing page "+n+" of "+pdf.numPages+"…");
    }
    download(out.output("blob"),file.name.replace(/\.pdf$/i,"")+"-unlocked.pdf",result);
    message(status,"Created an unprotected, image-based copy of "+pdf.numPages+" page(s). The correct password was required; the original was not changed.");
  }
  function render(tool){
    const isUnlock=tool.special==="pdf-unlock",accept=tool.special==="word-pdf"?".docx":tool.special==="excel-pdf"?".xlsx,.xls":".pdf";
    const f=field(isUnlock?"Choose password-protected PDF (max 25 MB)":"Choose file (max 25 MB)","document-file","file",accept);body.append(f.wrap);
    let passwordInput=null;
    if(isUnlock){const p=field("Enter the PDF's password","pdf-password","password");passwordInput=p.input;passwordInput.autocomplete="off";body.append(p.wrap);}
    const run=button(isUnlock?"Open PDF and create unlocked copy":"Convert file"),status=document.createElement("div"),result=document.createElement("div"),preview=document.createElement("div");
    status.className="result";status.textContent=isUnlock?"This works only when you know the PDF password. Files are processed in your browser.":"Files are processed in your browser. Text-based PDFs and simple documents work best.";
    result.className="result";result.id="document-result";preview.className="result";preview.hidden=true;body.append(run,status,preview,result);
    run.addEventListener("click",async()=>{
      result.replaceChildren();preview.hidden=true;run.disabled=true;run.textContent="Working…";
      try{
        const file=validFile(f.input.files&&f.input.files[0],tool.special==="word-pdf"?["docx"]:tool.special==="excel-pdf"?["xlsx","xls"]:["pdf"]);
        if(tool.special==="pdf-word")await pdfToWord(file,result,status);
        else if(tool.special==="word-pdf")await wordToPdf(file,result,status);
        else if(tool.special==="pdf-excel")await pdfToExcel(file,result,status);
        else if(tool.special==="excel-pdf")await excelToPdf(file,result,status);
        else if(isUnlock){preview.hidden=false;await unlockPdf(file,passwordInput.value,result,status,preview);}
      }catch(e){
        const msg=e&&e.name==="PasswordException"?(e.code===1?"This PDF requires a password. Enter the correct password to continue.":"The password is incorrect. Check it and try again."):e.message||"Conversion failed. Check the file and try again.";
        message(status,msg,true);
      }finally{run.disabled=false;run.textContent=isUnlock?"Open PDF and create unlocked copy":"Convert file";}
    });
  }
  window.documentTools=[
    {id:"pdf-word",name:"PDF to Word",cat:"Documents",icon:"PDF",desc:"Extract selectable PDF text into an editable Word document.",special:"pdf-word"},
    {id:"word-pdf",name:"Word to PDF",cat:"Documents",icon:"DOC",desc:"Convert a DOCX or DOC document into a shareable PDF.",special:"word-pdf"},
    {id:"pdf-excel",name:"PDF to Excel",cat:"Documents",icon:"XLS",desc:"Extract PDF text and organise it into an Excel worksheet.",special:"pdf-excel"},
    {id:"excel-pdf",name:"Excel to PDF",cat:"Documents",icon:"XLS",desc:"Export Excel worksheets as a printable PDF.",special:"excel-pdf"},
    {id:"pdf-unlock",name:"PDF Unlock (Password Required)",cat:"Documents",icon:"🔓",desc:"Open a protected PDF with its correct password and export a readable copy.",special:"pdf-unlock"}
  ];
  window.renderDocumentTool=render;
})();