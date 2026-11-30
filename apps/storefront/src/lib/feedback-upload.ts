import {artworkMime} from "../../../../packages/domain/design/image-type";

// S26 #6: stage 0-3 revision attachments through the same signed-upload flow as S24 references.
export async function stageImages(files:File[]):Promise<{attachment_ids:string[];upload_tickets:string[]}>{
  if(!files.length)return {attachment_ids:[],upload_tickets:[]};
  const descriptors=[];
  for(const f of files){const mime=artworkMime(new Uint8Array(await f.slice(0,12).arrayBuffer()));if(!mime||!f.size||f.size>10485760)throw new Error("Use PNG, JPEG or WebP images up to 10 MiB each.");descriptors.push({mime,size:f.size});}
  const r=await fetch("/api/designs/images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"start",files:descriptors}),cache:"no-store"}),b=await r.json();
  if(!r.ok)throw new Error(b.error?.message??"Upload could not start.");
  for(const [i,u] of (b.uploads as {url:string}[]).entries()){const put=await fetch(u.url,{method:"PUT",headers:{"Content-Type":descriptors[i].mime,"x-upsert":"false"},body:files[i]});if(!put.ok)throw new Error("Image upload failed. Try again; your text is kept.");}
  return {attachment_ids:b.uploads.map((u:{id:string})=>u.id),upload_tickets:b.uploads.map((u:{ticket:string})=>u.ticket)};
}
