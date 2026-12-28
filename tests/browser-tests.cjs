const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const root = process.cwd();
const mime = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".txt":"text/plain; charset=utf-8"};
const server = http.createServer((req,res)=>{
  const pathname = decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  const file = path.resolve(root,"."+pathname);
  if(!file.startsWith(root+path.sep) && file!==path.join(root,"index.html")){res.writeHead(403);return res.end("Forbidden");}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end("Not found");}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});res.end(data);});
});
(async()=>{
  let browser;
  try{
    await new Promise(resolve=>server.listen(4173,"127.0.0.1",resolve));
    browser=await chromium.launch({headless:true});
    const page=await browser.newPage({viewport:{width:1365,height:900},acceptDownloads:true});
    const pageErrors=[];
    page.on("pageerror",e=>pageErrors.push(e.message));
    await page.goto("http://127.0.0.1:4173/",{waitUntil:"domcontentloaded"});
    await page.waitForSelector(".tool-card");
    assert.equal(await page.locator(".tool-card").count(),18,"homepage lists all 18 tools");
    assert.match(await page.locator("#tool-count").textContent(),/18 tools/);
    await page.locator("#search").fill("GST");
    assert.equal(await page.locator(".tool-card").count(),1,"search filters tools");
    assert.match(await page.locator(".tool-card").first().textContent(),/GST Calculator/);
    await page.locator("#search").fill("no-such-tool");
    assert.match(await page.locator(".empty").textContent(),/No tools found/);
    await page.locator("#search").fill("");
    await page.locator('[data-category="Developer"]').click();
    assert.equal(await page.locator(".tool-card").count(),5,"category filter shows developer tools");
    await page.locator('[data-category="all"]').click();
    const names=["GST Calculator","Percentage Calculator","Average Calculator","Profit Margin Calculator","Discount Calculator","EMI Calculator","Word & Character Counter","Text Case Converter","JSON Formatter","Base64 Encoder / Decoder","URL Encoder / Decoder","SQL Formatter","Text Compare","UUID Generator","Date Difference","CSV Preview"];
    for(const name of names){
      await page.locator(".tool-card").filter({hasText:name}).click();
      await page.getByRole("heading",{name}).waitFor();
      await page.locator("#tool-body .action").first().click();
      await page.locator("#result").waitFor({state:"visible"});
      assert.equal(await page.locator("#result").evaluate(el=>el.classList.contains("error")),false,name+" default input succeeds");
      assert.notEqual((await page.locator("#result").textContent()).trim(),"",name+" returns a result");
      await page.locator("#close-dialog").click();
      await page.locator("#tool-dialog").waitFor({state:"hidden"});
    }
    await page.setViewportSize({width:390,height:844});
    const mobileColumns=await page.locator("#tool-grid").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length);
    assert.equal(mobileColumns,2,"mobile layout uses two tool columns");
    const pngBase64=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=100;c.height=50;const x=c.getContext("2d");x.fillStyle="#336699";x.fillRect(0,0,100,50);return c.toDataURL("image/png").split(",")[1];});
    const pngBuffer=Buffer.from(pngBase64,"base64");
    const temp=await fs.promises.mkdtemp(path.join(os.tmpdir(),"toolnest-qa-"));
    await page.locator(".tool-card").filter({hasText:"Image Resizer"}).click();
    await page.locator("#img-file").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:pngBuffer});
    await page.locator("#img-width").fill("40");
    const resizeDownload=page.waitForEvent("download");
    await page.getByRole("button",{name:"Resize image"}).click();
    const resized=await resizeDownload;
    const resizedPath=path.join(temp,await resized.suggestedFilename());
    await resized.saveAs(resizedPath);
    const resizedBase64=(await fs.promises.readFile(resizedPath)).toString("base64");
    const resizedSize=await page.evaluate(async b64=>{const blob=await fetch("data:image/png;base64,"+b64).then(r=>r.blob());const bmp=await createImageBitmap(blob);const v={width:bmp.width,height:bmp.height};bmp.close();return v;},resizedBase64);
    assert.deepEqual(resizedSize,{width:40,height:20},"image resizer preserves aspect ratio and output width");
    await page.locator("#close-dialog").click();
    await page.locator(".tool-card").filter({hasText:"Image Compressor"}).click();
    await page.locator("#img-file").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:pngBuffer});
    await page.locator("#img-width").fill("100");
    await page.locator("#img-format").selectOption("image/jpeg");
    await page.locator("#img-quality").evaluate(el=>{el.value="0.65";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));});
    const compressDownload=page.waitForEvent("download");
    await page.getByRole("button",{name:"Compress image"}).click();
    const compressed=await compressDownload;
    assert.match(compressed.suggestedFilename(),/\.jpg$/,"compressor exports selected JPG format");
    assert.match(await page.locator("#img-result").textContent(),/Original:.*Output:/,"compressor reports file sizes");
    await page.locator("#close-dialog").click();
    await page.locator(".tool-card").filter({hasText:"Image Resizer"}).click();
    await page.locator("#img-width").fill("0");
    await page.locator("#img-file").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:pngBuffer});
    await page.getByRole("button",{name:"Resize image"}).click();
    assert.match(await page.locator("#img-result").textContent(),/Width must be a whole number/,"invalid width is rejected");
    await page.locator("#close-dialog").click();
    assert.deepEqual(pageErrors,[],"no uncaught browser JavaScript errors");
    console.log("PASS: homepage, search, categories, 16 tool dialogs and outputs, mobile grid, image resize/download, image compression/JPG export, invalid image width, and browser error checks.");
    await fs.promises.rm(temp,{recursive:true,force:true});
  }finally{
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
