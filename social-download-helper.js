(function () {
  "use strict";
  function renderSocialDownloadTool() {
    const toolBody=document.querySelector("#tool-body");
    const wrap=document.createElement("div");wrap.className="field";
    const label=document.createElement("label");label.htmlFor="social-url";label.textContent="Paste a YouTube or Instagram URL";
    const input=document.createElement("input");input.type="url";input.id="social-url";input.placeholder="https://youtu.be/... or https://www.instagram.com/reel/...";
    input.autocomplete="off";wrap.append(label,input);toolBody.append(wrap);
    const hint=document.createElement("p");hint.className="field-hint";hint.textContent="This assistant identifies the platform and points you to official download options. It does not bypass platform restrictions or fetch third-party streams.";toolBody.append(hint);
    const check=document.createElement("button");check.type="button";check.className="action";check.textContent="Check download options";
    const result=document.createElement("div");result.id="social-result";result.className="result";result.textContent="Paste a link to see the available official route.";toolBody.append(check,result);
    check.addEventListener("click",()=>{
      let parsed;
      try{parsed=new URL(input.value.trim());}catch(_){result.textContent="Enter a valid YouTube or Instagram URL.";return;}
      const host=parsed.hostname.toLowerCase().replace(/^www\./,"");
      if(host==="youtube.com"||host==="m.youtube.com"||host==="youtu.be"){
        const valid=host==="youtu.be"?/^\/[A-Za-z0-9_-]{6,}$/.test(parsed.pathname):parsed.pathname==="/watch"&&parsed.searchParams.has("v")||/^\/shorts\/[A-Za-z0-9_-]+/.test(parsed.pathname);
        if(!valid){result.textContent="Enter a valid YouTube video or Shorts URL.";return;}
        result.replaceChildren();
        const p=document.createElement("p");p.textContent="YouTube link detected. For videos you uploaded, download the original file from YouTube Studio. Other videos may have platform or copyright restrictions; this tool cannot retrieve their streams.";
        const a=document.createElement("a");a.href="https://studio.youtube.com/";a.target="_blank";a.rel="noopener noreferrer";a.className="download-link";a.textContent="Open YouTube Studio";
        result.append(p,a);
      }else if(host==="instagram.com"){
        const valid=/^\/(reel|reels|p|tv)\/[A-Za-z0-9_-]+/.test(parsed.pathname);
        if(!valid){result.textContent="Enter a valid public Instagram post or Reel URL.";return;}
        result.replaceChildren();
        const p=document.createElement("p");p.textContent="Instagram link detected. Use Instagram's built-in download option when available, or request a copy of your own content through Accounts Center. Downloads can be restricted by account settings and content rights.";
        const a=document.createElement("a");a.href="https://accountscenter.instagram.com/";a.target="_blank";a.rel="noopener noreferrer";a.className="download-link";a.textContent="Open Instagram Accounts Center";
        result.append(p,a);
      }else{result.textContent="Enter a valid YouTube or Instagram URL.";}
    });
  }
  window.socialDownloadTools=[{id:"social-download",name:"YouTube & Instagram Download Assistant",cat:"Media",icon:"⇩",desc:"Check a YouTube or Instagram link and find official download options for content you are authorised to save.",special:"social-download"}];
  window.renderSocialDownloadTool=renderSocialDownloadTool;
})();
