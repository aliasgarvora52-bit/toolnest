(function () {
  "use strict";
  const MAX_FILE = 100 * 1024 * 1024;
  const AUDIO_EXT = ["mp3","wav","m4a","aac","flac","ogg","opus","wma","aiff","aif","amr","3gp","caf","mka"];
  const VIDEO_EXT = ["mp4","mov","mkv","avi","webm","mpeg","mpg","m4v","wmv","flv","ts","mts","m2ts","3gp","3g2"];
  const FFMPEG_SCRIPT = "https://unpkg.com/@ffmpeg/ffmpeg@0.11.6/dist/ffmpeg.min.js";
  const FFMPEG_CORE = "https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js";
  let ffmpegPromise = null;
  function loadScript() {
    if (window.FFmpeg) return Promise.resolve();
    if (window.__toolnestFFmpegScript) return window.__toolnestFFmpegScript;
    window.__toolnestFFmpegScript = new Promise((resolve,reject) => {
      const script=document.createElement("script");
      script.src=FFMPEG_SCRIPT;
      script.crossOrigin="anonymous";
      script.onload=()=>window.FFmpeg?resolve():reject(new Error("The media conversion library could not start. Refresh and try again."));
      script.onerror=()=>reject(new Error("Could not download the media conversion engine. Check your internet connection and try again."));
      document.head.append(script);
    });
    return window.__toolnestFFmpegScript;
  }
  async function getFFmpeg(status) {
    if (!ffmpegPromise) ffmpegPromise=(async()=>{
      status("Loading the conversion engine. The first download may take a little while...");
      await loadScript();
      const ffmpeg=window.FFmpeg.createFFmpeg({log:false,corePath:FFMPEG_CORE});
      await ffmpeg.load();
      return ffmpeg;
    })().catch(error=>{ffmpegPromise=null;throw error;});
    return ffmpegPromise;
  }
  function field(labelText,id,type,accept) {
    const wrap=document.createElement("div");wrap.className="field";
    const label=document.createElement("label");label.htmlFor=id;label.textContent=labelText;
    const input=document.createElement("input");input.type=type||"file";input.id=id;if(accept)input.accept=accept;
    wrap.append(label,input);return {wrap,input};
  }
  function selectField(labelText,id,options) {
    const wrap=document.createElement("div");wrap.className="field";
    const label=document.createElement("label");label.htmlFor=id;label.textContent=labelText;
    const input=document.createElement("select");input.id=id;
    options.forEach(item=>{const o=document.createElement("option");o.value=item[0];o.textContent=item[1];input.append(o);});
    wrap.append(label,input);return {wrap,input};
  }
  function button(text){const b=document.createElement("button");b.type="button";b.className="action";b.textContent=text;return b;}
  function safeExtension(file){const ext=file.name.split(".").pop().toLowerCase();return /^[a-z0-9]{1,8}$/.test(ext)?ext:"bin";}
  function validFile(file,allowed) {
    if(!file)throw new Error("Choose a file first.");
    if(file.size>MAX_FILE)throw new Error("This file is larger than 100 MB. Choose a smaller file.");
    const ext=safeExtension(file);
    if(!allowed.includes(ext))throw new Error("Unsupported file type. Supported extensions: "+allowed.join(", ")+".");
    return ext;
  }
  function formatBytes(bytes){if(bytes<1024)return bytes+" B";if(bytes<1048576)return (bytes/1024).toFixed(1)+" KB";return (bytes/1048576).toFixed(2)+" MB";}
  function addDownload(result,blob,name,summary) {
    const url=URL.createObjectURL(blob);
    const p=document.createElement("p");p.textContent=summary;
    const link=document.createElement("a");link.className="download-link";link.href=url;link.download=name;link.textContent="Download "+name;
    result.replaceChildren(p,link);
    link.addEventListener("click",()=>setTimeout(()=>URL.revokeObjectURL(url),30000),{once:true});
  }
  function renderAudioVideoTool(tool) {
    const isAudioToVideo=tool.special==="audio-video";
    const fileLabel=isAudioToVideo?"Choose audio file (MP3, WAV, M4A, AAC, FLAC, OGG and more; max 100 MB)":"Choose video file (MP4, MOV, MKV, AVI, WebM and more; max 100 MB)";
    const file=field(fileLabel,"media-input","file",isAudioToVideo?AUDIO_EXT.map(x=>"."+x).join(","):VIDEO_EXT.map(x=>"."+x).join(","));
    body.append(file.wrap);
    let background=null,backgroundColor=null,resolution=null,output=null,quality=null;
    if(isAudioToVideo) {
      const bg=field("Optional background image (JPG, PNG or WebP)","media-background","file",".jpg,.jpeg,.png,.webp");
      body.append(bg.wrap);background=bg.input;
      const color=field("Background colour when no image is uploaded","media-color","color");
      color.input.value="#17243a";body.append(color.wrap);backgroundColor=color.input;
      const res=selectField("Video resolution","media-resolution",[["1280x720","720p (1280 × 720)"],["1920x1080","1080p (1920 × 1080)"]]);
      body.append(res.wrap);resolution=res.input;
      const out=selectField("Video format","media-output",[["mp4","MP4 (H.264 + AAC)"]]);
      body.append(out.wrap);output=out.input;
    } else {
      const out=selectField("Audio output format","media-output",[
        ["mp3","MP3"],["wav","WAV"],["m4a","M4A (AAC)"],["aac","AAC"],["ogg","OGG (Vorbis)"],["flac","FLAC"]
      ]);
      body.append(out.wrap);output=out.input;
      const q=selectField("Audio quality","media-quality",[["128k","Standard (128 kbps)"],["192k","High (192 kbps)"],["320k","Very high (320 kbps)"]]);
      body.append(q.wrap);quality=q.input;
    }
    const hint=document.createElement("p");hint.className="field-hint";
    hint.textContent="Conversion runs in your browser. Your media is not uploaded to ToolNest. Large files may be slow and require available device memory.";
    body.append(hint);
    const process=button(isAudioToVideo?"Convert audio to video":"Extract audio from video");
    const result=document.createElement("div");result.id="media-result";result.className="result";result.textContent="Choose a file to begin.";
    body.append(process,result);
    process.addEventListener("click",async()=>{
      let ext;
      try {
        ext=validFile(file.input.files&&file.input.files[0],isAudioToVideo?AUDIO_EXT:VIDEO_EXT);
        if(background&&background.files&&background.files[0]) {
          const bg=background.files[0];
          if(bg.size>20*1024*1024)throw new Error("The background image must be 20 MB or smaller.");
          if(!["image/jpeg","image/png","image/webp"].includes(bg.type))throw new Error("Choose a JPG, PNG or WebP background image.");
        }
      } catch(error){result.textContent=error.message;result.classList.add("error");return;}
      const source=file.input.files[0],bgFile=background&&background.files&&background.files[0];
      process.disabled=true;process.textContent="Converting...";
      result.classList.remove("error");result.textContent="Preparing conversion...";
      let ffmpeg;
      try {
        ffmpeg=await getFFmpeg(message=>{result.textContent=message;});
        const inputName="toolnest-input."+ext;
        ffmpeg.FS("writeFile",inputName,new Uint8Array(await source.arrayBuffer()));
        let outputName,summary;
        if(isAudioToVideo) {
          outputName="toolnest-video.mp4";
          const [width,height]=resolution.value.split("x");
          const filter="scale="+width+":"+height+":force_original_aspect_ratio=decrease,pad="+width+":"+height+":(ow-iw)/2:(oh-ih)/2,format=yuv420p";
          if(bgFile) {
            const bgExt=safeExtension(bgFile),bgName="toolnest-background."+bgExt;
            ffmpeg.FS("writeFile",bgName,new Uint8Array(await bgFile.arrayBuffer()));
            await ffmpeg.run("-loop","1","-framerate","25","-i",bgName,"-i",inputName,"-map","0:v:0","-map","1:a:0","-vf",filter,"-c:v","libx264","-preset","ultrafast","-tune","stillimage","-c:a","aac","-b:a","192k","-shortest","-movflags","+faststart",outputName);
            try{ffmpeg.FS("unlink",bgName);}catch(_){}
          } else {
            await ffmpeg.run("-f","lavfi","-i","color=c="+backgroundColor.value+":s="+resolution.value+":r=25","-i",inputName,"-map","0:v:0","-map","1:a:0","-vf",filter,"-c:v","libx264","-preset","ultrafast","-c:a","aac","-b:a","192k","-shortest","-movflags","+faststart",outputName);
          }
          summary="Created "+resolution.options[resolution.selectedIndex].text+" MP4 video from "+source.name+".";
        } else {
          const format=output.value;
          outputName="toolnest-audio."+format;
          const codec={mp3:["-c:a","libmp3lame"],wav:["-c:a","pcm_s16le"],m4a:["-c:a","aac"],aac:["-c:a","aac"],ogg:["-c:a","libvorbis"],flac:["-c:a","flac"]}[format];
          const args=["-i",inputName,"-vn","-map","0:a:0",...codec];
          if(format!=="wav"&&format!=="flac")args.push("-b:a",quality.value);
          args.push(outputName);
          await ffmpeg.run(...args);
          summary="Extracted audio from "+source.name+" as "+format.toUpperCase()+".";
        }
        const data=ffmpeg.FS("readFile",outputName);
        if(!data||!data.length)throw new Error("The converter did not produce an output file. The input may not contain a supported audio or video stream.");
        const mime=isAudioToVideo?"video/mp4":({"mp3":"audio/mpeg","wav":"audio/wav","m4a":"audio/mp4","aac":"audio/aac","ogg":"audio/ogg","flac":"audio/flac"}[output.value]);
        const blob=new Blob([data.slice()],{type:mime});
        addDownload(result,blob,outputName,summary+" Output size: "+formatBytes(blob.size)+".");
        try{ffmpeg.FS("unlink",inputName);ffmpeg.FS("unlink",outputName);}catch(_){}
      } catch(error) {
        result.classList.add("error");
        const message=String(error&&error.message||error);
        result.textContent=/memory|allocation|out of bounds/i.test(message)?"This file is too large for the available browser memory. Try a smaller file or lower resolution.": "Conversion failed. The file may use an unsupported codec, be damaged, or contain no audio stream. "+message.slice(0,220);
      } finally {
        process.disabled=false;process.textContent=isAudioToVideo?"Convert audio to video":"Extract audio from video";
      }
    });
  }
  window.audioVideoTools=[
    {id:"audio-video",name:"Audio to Video Converter",cat:"Media",icon:"♫",desc:"Turn audio into an MP4 video with a solid colour or your own background image.",special:"audio-video"},
    {id:"video-audio",name:"Video to Audio Converter",cat:"Media",icon:"♪",desc:"Extract audio from video and save it as MP3, WAV, M4A, AAC, OGG or FLAC.",special:"video-audio"}
  ];
  window.renderAudioVideoTool=renderAudioVideoTool;
})();