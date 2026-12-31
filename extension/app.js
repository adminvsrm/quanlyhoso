'use strict'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],shell=$('#shell'),modal=$('#modal')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const plain=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d')
const date=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10),today=()=>date(new Date),fmt=s=>s?esc(String(s).split('-').reverse().join('/')):'—',uid=()=>crypto.getRandomValues(new Uint32Array(4)).join('-')
const sectors=['Tổ chức','Cán bộ','Tuyên huấn','Bảo vệ an ninh','Dân vận','Chính sách','Kiểm tra giám sát','Quần chúng']
const kinds=['Công văn','Báo cáo','Kế hoạch','Nghị quyết','Biên bản','Thông báo','Quyết định','Chỉ thị','Hướng dẫn','Tờ trình','Giấy mời','Bài giảng','Khác']
const tags=['🔴 Khẩn','🟠 Ưu tiên','🟡 Rà soát','🟢 Đã duyệt','🔵 Tham khảo','🟣 Nội bộ','🟤 Lưu trữ','⚫ Chờ ý kiến','⚪ Chưa phân loại','🩷 Hội nghị','🩵 Đào tạo','🩶 Đối chiếu']
const stages=['Cần làm','Đang xử lý','Hoàn thành'],jobs=['Xử lý văn bản','Hội nghị','Nộp báo cáo','Trình ký','Đôn đốc','Quán triệt','Sinh hoạt chi bộ','Nghị quyết','Kiểm tra','Giám sát','Khắc phục','Ngày truyền thống','Ghi việc']
const nav=['Tổng quan','Nhận văn bản','Kho hồ sơ','Sổ văn bản','Soạn thảo','Bảng việc','Lịch tháng','Báo cáo','Nghiệp vụ','Thùng rác','Thiết đặt','Hướng dẫn']
const btn=(a,t,c='',id='')=>`<button type="button" class="${c}" data-a="${a}" data-id="${esc(id)}">${esc(t)}</button>`
const input=(n,t,v='',type='text',attrs='')=>`<label>${esc(t)}<input name="${n}" type="${type}" value="${esc(v)}" ${attrs}></label>`
const opts=(list,v)=>list.map(x=>`<option ${x===v?'selected':''} value="${esc(x)}">${esc(x||'Tất cả')}</option>`).join('')
const sel=(n,t,l,v)=>`<label>${t}<select name="${n}">${opts(l,v)}</select></label>`
const area=(n,t,v='')=>`<label class="span">${t}<textarea name="${n}">${esc(v)}</textarea></label>`
const val=n=>$('[name="'+n+'"]')?.value||'',form=()=>Object.fromEntries(new FormData($('dialog form')))
const empty=t=>'<div class="empty">'+esc(t)+'</div>',get=id=>db.docs.find(d=>d.id===id),live=()=>db.docs.filter(d=>!d.trash)
let db={docs:[],tasks:[],notes:[],folders:[...sectors],log:[],templates:[],hidden:[],order:[0,1,2],unit:'',rules:[]},page=0,q='',filters={},month=today().slice(0,7),pending=[],editing,selection=new Set(),before,visible=[],range={},draft='',fileURL,rev=0,key,salt,store,locked=true,busy=false
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),b64=a=>{let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)}
const enc=new TextEncoder(),dec=new TextDecoder()
function request(r){return new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function derive(pass,s){
 const k=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(s),iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function pack(data=db){
 if(!key)return {data,rev}
 const iv=crypto.getRandomValues(new Uint8Array(12))
 return {iv:b64(iv),salt,rev,data:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(data)))))}
}
async function unpack(p){
 if(!p.iv)return p.data
 const pass=await new Promise(resolve=>{
 box('Mở kho',input('unlockPass','Mật khẩu','','password'),btn('submitUnlock','Mở kho','primary'))
 const finish=()=>{modal.onclose=null;const v=val('unlockPass');closeBox();resolve(v)}
 $('dialog form').onsubmit=e=>{e.preventDefault();finish()}
 $('dialog [data-a=submitUnlock]').onclick=finish
 modal.onclose=()=>{if(modal.open)return;modal.onclose=null;resolve('')}
 });if(!pass)throw Error('Đã hủy mở kho')
 const k=await derive(pass,p.salt)
 const data=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(p.iv)},k,bytes(p.data))))
 return {data,k}
}
async function boot(){
 const r=indexedDB.open('CTD-local-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('vault')
 store=await request(r);const p=await request(store.transaction('vault').objectStore('vault').get('now'))
 if(p?.iv){shell.innerHTML='<section>Kho đang khóa · '+btn('unlock','Mở kho','primary')+'</section>';const o=await unpack(p);key=o.k;salt=p.salt;db=o.data}
 else if(p)db=p.data
 rev=p?.rev||0;locked=false;render();external(false,true).catch(e=>toast(e.message))
}
async function save(msg,change,reset=false){
 if(busy)return
 busy=true;const prev=JSON.parse(JSON.stringify(db))
 try{
 change();db.log.unshift({time:new Date().toLocaleString('vi-VN'),msg});db.log=db.log.slice(0,500)
 const p=await pack();p.rev=rev+1
 const tx=store.transaction('vault','readwrite'),s=tx.objectStore('vault'),old=await request(s.get('now'))
 if((old?.rev||0)!==rev){tx.abort();throw Error('Kho đã thay đổi ở cửa sổ khác. Tải lại trước khi sửa.')}
 if(reset)s.delete('previous');else if(old)s.put(old,'previous')
 s.put(p,'now');await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=()=>no(tx.error||Error('Không thể lưu. Kiểm tra dung lượng.'))})
 rev++;before=reset?null:prev;closeBox();render();toast(msg)
 }catch(e){db=prev;throw e}finally{busy=false}
}
function closeBox(){modal.close();modal.innerHTML='';if(fileURL)URL.revokeObjectURL(fileURL)}
function box(title,body,actions=''){
 closeBox();modal.innerHTML=`<div class="row"><h2 class="grow">${esc(title)}</h2>${btn('close','✕','noPrint')}</div><form><div class="fields">${body}</div><footer>${actions}</footer></form>`
 modal.showModal()
}
let timer
function toast(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',3800)}
function download(data,name,type='text/plain'){
 const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}))
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function blob(d){return new Blob([bytes(d.raw)],{type:d.mime})}
const flagged=s=>/(^|[\s:])(tuyệt mật|tối mật|mật|bí mật nhà nước)(?=$|[\s.,:])/iu.test(s)
async function office(a){
 const v=new DataView(a.buffer),u=i=>v.getUint16(i,true),l=i=>v.getUint32(i,true)
 let i=a.length-22;while(i>=0&&l(i)!==0x06054b50)i--
 if(i<0)throw Error('Tệp Office không đọc được')
 let pos=l(i+16),total=0,files={}
 for(let j=0;j<u(i+10);j++){
 const name=dec.decode(a.slice(pos+46,pos+46+u(pos+28))),start=l(pos+42),off=start+30+u(start+26)+u(start+28),size=l(pos+20),method=u(pos+10)
 pos+=46+u(pos+28)+u(pos+30)+u(pos+32)
 if(!/^(word\/(document|header\d+|footer\d+)|ppt\/slides\/slide\d+|xl\/(sharedStrings|worksheets\/sheet\d+))\.xml$/.test(name))continue
 let stream=new Blob([a.slice(off,off+size)]).stream()
 if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
 let xml='';const reader=stream.pipeThrough(new TextDecoderStream()).getReader()
 while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>12000000)throw Error('Nội dung giải nén quá lớn');xml+=value}
 if(/<!DOCTYPE/i.test(xml))throw Error('XML không hỗ trợ')
 files[name]=new DOMParser().parseFromString(xml,'application/xml')
 }
 const elements=(x,t)=>[...x.getElementsByTagNameNS('*',t)]
 const strings=elements(files['xl/sharedStrings.xml']||document,'si').map(x=>x.textContent)
 return Object.keys(files).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true})).map(n=>n.includes('sharedStrings')?'':n.startsWith('xl/')?elements(files[n],'row').map(r=>elements(r,'c').map(c=>c.getAttribute('t')==='s'?strings[+c.textContent]:c.textContent).join('\t')).join('\n'):elements(files[n],'p').map(p=>elements(p,'t').map(t=>t.textContent).join('')).join('\n')).join('\n').trim()
}
function parse(body,name){
 const m=r=>body.match(r)?.[1]?.trim()||'',num=m(/(?:^|\s)số\s*:?\s*(\d+[\wĐđ./-]*)/imu),dt=body.match(/(?:ngày\s*)?(\d{1,2})\s*(?:tháng|[./-])\s*(\d{1,2})\s*(?:năm|[./-])\s*(\d{4})/i)
 const kind=kinds.find(k=>plain(body.slice(0,500)+' '+name).includes(plain(k)))||'Khác'
 const folder=db.rules.find(r=>plain(name+' '+body).includes(plain(r.word)))?.folder||db.folders.find(f=>plain(body+' '+name).includes(plain(f)))||db.folders[0]
 return {num,kind,folder,date:dt?[dt[3],dt[2].padStart(2,'0'),dt[1].padStart(2,'0')].join('-'):today(),title:m(/(?:v\/v|về việc|trích yếu)\s*:?\s*([^\n]+)/i)||m(/(?:báo cáo|kế hoạch|nghị quyết|thông báo)[ \t]*\r?\n([^\n]+)/i)||name.replace(/\.[^.]+$/,''),sender:body.trim().split('\n')[0].slice(0,110),recipient:m(/(?:kính gửi|nơi nhận)\s*:?\s*([^\n]+)/i)}
}
async function receive(files){
 if(locked||busy||modal.open)return
 if(files.reduce((sum,f)=>sum+f.size,0)>50000000)return alert('Mỗi lượt nhận tối đa 50 MB. Hãy chia thành nhiều lượt.')
 page=1;render();let count=0
 const byPath=new Map(files.map(f=>[f.webkitRelativePath||f.name,f]))
 for(const f of files){
 const path=f.webkitRelativePath||f.name,sidecar=byPath.get(path+'.ocr.txt')
 if(path.endsWith('.ocr.txt')&&byPath.has(path.slice(0,-8)))continue
 if(f.size>25*1024*1024){alert('Vượt 25 MB: '+f.name);continue}
 const a=new Uint8Array(await f.arrayBuffer()),hash=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',a)))
 let body=sidecar&&sidecar.size<2000000?await sidecar.text():'',warning=body?'Có chữ OCR. Đối chiếu với ảnh.':''
 try{if(/\.(txt|csv|md)$/i.test(f.name))body=dec.decode(a);else if(/\.(docx|xlsx|pptx)$/i.test(f.name))body=await office(a)}
 catch(e){warning=e.message}
 pending.push({...parse(body,f.name),id:uid(),body,name:f.name,raw:b64(a),hash,mime:f.type,book:'Đến',warning});count++
 }
 render();if(count)edit(pending[0])
}

const suggest=d=>[d.date,d.num,d.title].filter(Boolean).join('_').replace(/[\\/:*?"<>|]/g,'-').slice(0,145)+(d.raw?d.name.match(/\.[^.]+$/)?.[0]||'':'.rtf')
const duplicate=d=>db.docs.some(x=>d.id!==x.id&&(d.hash?x.hash===d.hash:d.body&&d.body===x.body))
function edit(d={}){
 editing={id:uid(),date:today(),book:'Đi',folder:db.folders[0],...d}
 const x=editing,w=[x.warning,duplicate(x)?'Trùng nội dung tệp đã lưu':'',flagged(x.name+' '+x.body)?'Có dấu hiệu mật. Dừng và kiểm tra.':'',x.raw&&!x.body?'Chưa đọc được chữ. Nhập nội dung hoặc dán kết quả OCR Windows.':''].filter(Boolean)
 box(x.name||'Soạn văn bản',`<div class="span warn">${esc(w.join(' · '))}</div>`+
 input('title','Trích yếu *',x.title)+input('num','Số, ký hiệu',x.num,'text','list="numbers"')+input('date','Ngày ban hành',x.date,'date')+sel('book','Sổ',['Đến','Đi','Dự thảo'],x.book)+sel('kind','Loại',kinds,x.kind)+sel('folder','Nơi lưu',db.folders,x.folder)+input('sender','Nơi gửi',x.sender,'text','list="units"')+input('recipient','Nơi nhận',x.recipient,'text','list="units"')+
 input('group','Hồ sơ đợt',x.group,'text','list="groups"')+sel('tag','Nhãn',['Chưa gắn',...tags],x.tag)+input('person','Người xử lý',x.person)+input('due','Hạn xử lý',x.due,'date')+input('note','Ghi chú',x.note)+
 '<label>Liên kết<select name="related"><option value="">Không liên kết</option>'+live().filter(y=>y.id!==x.id).map(y=>`<option value="${esc(y.id)}" ${x.related===y.id?'selected':''}>${esc(y.title)}</option>`).join('')+'</select></label>'+
 area('body',x.raw?'Nội dung tra cứu · Bản gốc giữ nguyên':'Nội dung',x.body)+
 '<div class="row span">'+btn('detect','Nhận dạng lại')+btn('check','Soát nội dung')+btn('undoText','Hoàn tác chữ')+btn('template','Lưu mẫu riêng')+btn('rtf','Xuất Word')+btn('legacy','TCVN3 → Unicode')+btn('slides','Trình chiếu')+btn('bulk','Trộn từ Excel')+'</div><div class="span" id="errors"></div>'+
 input('name','Tên tệp',x.name)+btn('suggest','Gợi ý tên')+
 [['units',live().flatMap(y=>[y.sender,y.recipient])],['groups',live().map(y=>y.group)],['numbers',live().map(y=>y.num)]].map(([n,l])=>'<datalist id="'+n+'">'+[...new Set(l)].filter(Boolean).map(t=>'<option value="'+esc(t)+'"></option>').join('')+'</datalist>').join(''),
 (pending.includes(d)?btn('discard','Bỏ qua'):'')+btn('save','Lưu hồ sơ','primary'))
 draft=x.body||''
}
async function commit(){
 const d={...editing,...form(),modified:Date.now()}
 if(!d.title.trim()||!d.date)return alert('Cần trích yếu và ngày hợp lệ.')
 if(!d.name)d.name=suggest(d)
 if(!d.body)d.body=''
 if(d.raw&&d.name.split('.').pop().toLowerCase()!==editing.name.split('.').pop().toLowerCase())return alert('Giữ nguyên phần mở rộng của tệp gốc.')
 if(flagged([d.name,d.title,d.body,d.note].join(' '))&&!confirm('Phát hiện dấu hiệu mật. Không dùng kho này cho tài liệu mật. Anh/chị đã kiểm tra và xác nhận đây là tài liệu không mật?'))return
 if(duplicate(d)&&!confirm('Trùng nội dung. Vẫn lưu bản riêng?'))return
 const orig=get(d.id)
 await save((orig?'Sửa ':'Lưu ')+d.title,()=>{
 if(orig)Object.assign(orig,d);else db.docs.unshift(d)
 if(d.due&&!db.tasks.some(t=>t.doc===d.id))db.tasks.push({id:uid(),doc:d.id,title:d.title,person:d.person,date:d.due,stage:stages[0],kind:jobs[0],folder:d.folder})
 })
 const i=pending.findIndex(y=>y.id===d.id);if(i>=0){pending.splice(i,1);render();if(pending.length)edit(pending[0])}
}
function detail(d){
 d.recent=Date.now()
 const pdf=/\.pdf$/i.test(d.name),pic=/\.(png|jpe?g|webp|gif|bmp)$/i.test(d.name)
 box(d.title,`<div class="span"><p>${esc([d.num,fmt(d.date),d.book,d.kind,d.folder,d.tag].filter(Boolean).join(' · '))}</p><p>${esc(d.sender)} → ${esc(d.recipient)}　${esc(d.note)}</p>
 ${d.related&&get(d.related)&&!get(d.related).trash?btn('view','↗ '+get(d.related).title,'',d.related):''}
 ${d.raw&&(pdf||pic)?'<div id="preview"></div>':''}<pre class="paper">${esc(d.body)}</pre>
 <details><summary>Dòng thời gian</summary>${db.tasks.filter(t=>t.doc===d.id).map(t=>btn('task',fmt(t.date)+' · '+t.title+' · '+t.stage,'list',t.id)).join('')}${db.log.filter(l=>l.msg.includes(d.title)).map(l=>'<p>'+esc(l.time+' '+l.msg)+'</p>').join('')}</details></div>`,
 ['edit','extract','original','cite','print','pin','prior','trash'].map((a,i)=>btn(a,['Sửa','Giao việc',d.raw?'Tải gốc':'Word','Trích dẫn','In / PDF',d.pin?'Bỏ ghim':'Ghim','Cùng kỳ','Xóa'][i],i===0?'primary':'',d.id)).join(''))
 if($('#preview')){fileURL=URL.createObjectURL(blob(d).slice(0,d.raw.length,pdf?'application/pdf':'image/'+d.name.split('.').pop()));$('#preview').innerHTML=pdf?'<iframe title="PDF" src="'+fileURL+'"></iframe>':'<img alt="Bản scan" src="'+fileURL+'">'}
}
const sorts=['Mới lưu','Cũ nhất','Ngày giảm','Ngày tăng','Tên A–Z','Tên Z–A','Số tăng','Số giảm','Loại','Nơi gửi','Người xử lý','Hạn gần','Dung lượng','Gần mở']
function match(s,t){
 if(s.includes(t))return true
 if(t.length<4)return false
 return s.split(/\s+/).some(w=>{
 if(Math.abs(w.length-t.length)>1)return false
 let i=0,j=0,k=0
 while(i<w.length&&j<t.length){if(w[i]===t[j]){i++;j++}else{if(k++)return false;if(w.length>=t.length)i++;if(w.length<=t.length)j++}}
 return k+w.length-i+t.length-j<=1})
}
function results(){
 const f=filters,words=plain(q).replace(/\b(tim|van ban|co chua|cho toi|ve viec|nam|tu khoa)\b/g,' ').trim().split(/\s+/)
 const list=db.docs.filter(d=>{
 if(!!d.trash!==(page===9))return false
 if(['book','tag','kind','group','person'].some(k=>f[k]&&d[k]!==f[k])||f.folder&&d.folder!==f.folder&&!d.folder.startsWith(f.folder+'/')||f.from&&d.date<f.from||f.to&&d.date>f.to||f.due&&d.due!==f.due)return false
 if(f.smart&&!({'Ghim':d.pin,'Có ghi chú':d.note,'Trùng':duplicate(d),'Có hạn':d.due,'Gần đây':d.recent,'Có liên kết':d.related}[f.smart]))return false
 const s=plain([d.name,d.title,d.num,d.sender,d.recipient,d.folder,d.body,d.note,d.person,d.kind,d.group,d.book,d.date].join(' '))
 return words.every(w=>match(s,w))
 })
 const i=Math.max(0,sorts.indexOf(f.sort)),k=['modified','modified','date','date','title','title','num','num','kind','sender','person','due','raw','recent'][i]
 return list.sort((a,b)=>(!i?(+!!b.pin)-(+!!a.pin):0)||([0,2,5,7,12,13].includes(i)?-1:1)*(k==='raw'?(a.raw||'').length-(b.raw||'').length:String(a[k]||'').localeCompare(String(b[k]||''),'vi',{numeric:true})))
}
function table(list,compact=false){
 if(!list.length)return empty('Chưa có văn bản phù hợp.')
 return '<table><thead><tr><th>Số, ký hiệu</th><th>Trích yếu</th><th>Ngày ban hành</th><th>Sổ</th>'+(compact?'':'<th>Nơi gửi / nhận</th><th>Hạn xử lý</th>')+'</tr></thead><tbody>'+list.map(d=>`<tr><td>${compact?'':'<input class="noPrint" type="checkbox" data-pick="'+esc(d.id)+'" '+(selection.has(d.id)?'checked':'')+'> '}${esc(d.num||'—')}</td><td>${btn(d.trash?'restore':'view',(d.trash?'↶ Khôi phục · ':d.pin?'★ ':'')+d.title,'link',d.id)}<br><small>${esc([d.folder,d.group,d.tag].filter(Boolean).join(' · '))}</small></td><td>${fmt(d.date)}</td><td><span class="chip">${esc(d.book)}</span></td>${compact?'':'<td>'+esc(d.book==='Đi'?d.recipient:d.sender)+'</td><td>'+fmt(d.due)+'</td>'}</tr>`).join('')+'</tbody></table>'
}
function audit(){
 const seen=new Set(),issues=[]
 for(const d of visible){
 const k=[d.book,d.date.slice(0,4),plain(d.num).trim()].join('/')
 const errors=[!d.num&&'Thiếu số',d.num&&seen.has(k)&&'Trùng số trong năm',d.book==='Đến'&&!d.sender&&'Thiếu nơi gửi',d.book==='Đi'&&!d.recipient&&'Thiếu nơi nhận',d.due&&d.due<d.date&&'Hạn trước ngày ban hành'].filter(Boolean)
 if(errors.length)issues.push(btn('edit',d.title+' · '+errors.join(', '),'list',d.id))
 seen.add(k)
 }
 box('Soát các dòng đang lọc','<div class="span">'+(issues.join('')||'Không thấy lỗi số, nơi gửi/nhận hoặc hạn theo các quy tắc cơ bản.')+'</div>')
}
function archive(){
 visible=results()
 const f=filters,tree=page===2?'<details><summary>Thư mục · Số lượng</summary>'+db.folders.slice().sort().map(n=>btn('folderFilter',n+'　'+live().filter(x=>x.folder===n||x.folder.startsWith(n+'/')).length,'list',n)).join('')+btn('newFolder','＋ Thư mục')+btn('rename','Đổi tên thư mục đang lọc')+'</details>':''
 return `<section><div class="row noPrint">${page===3?btn('incoming','＋ Đến')+btn('outgoing','＋ Đi')+btn('audit','Soát sổ'):''}${btn('filter','Bộ lọc')+btn('clear','Đặt lại')}${sel('sort','',sorts,f.sort)}<span class="grow"></span>${btn('excel','Excel')+btn('word','Word')+btn('print','In')}</div>${tree}
 <p class="dim">${esc(Object.entries(f).filter(([k,v])=>v&&k!=='sort').map(x=>x[1]).join(' · '))}</p><div class="row"><b class="grow">Số lượng · ${visible.length}</b>${page===9?'Chọn tên để phục hồi':btn('move','Chuyển')+btn('copy','Chép')+btn('compare','So sánh 2 bản')+btn('deleteMany','Bỏ vào thùng')}</div>${table(visible)}</section>`
}
function filterBox(){
 const dist=k=>['',...new Set(live().map(d=>d[k]).filter(Boolean))]
 box('Lọc văn bản',Object.entries({folder:['Thư mục',['',...db.folders]],book:['Sổ',['','Đến','Đi','Dự thảo']],kind:['Loại',['',...kinds]],tag:['Nhãn',['',...tags]],person:['Người xử lý',dist('person')],group:['Hồ sơ đợt',dist('group')],smart:['Thư mục thông minh',['','Ghim','Có ghi chú','Trùng','Có hạn','Gần đây','Có liên kết']]}).map(([k,[t,l]])=>sel(k,t,l,filters[k])).join('')+['from','to','due'].map((n,i)=>input(n,['Từ ngày','Đến ngày','Hạn xử lý'][i],filters[n],'date')).join(''),btn('apply','Áp dụng','primary'))
}
const cycles=['Không lặp','Hằng tuần','Hằng tháng','Hằng quý','Hằng năm']
function complete(t){
 const i=cycles.indexOf(t.cycle)
 if(t.stage!==stages[2]||i<1||t.next)return
 const d=new Date(t.date+'T12:00:00'),anchor=t.anchor||d.getDate()
 if(i===1)d.setDate(d.getDate()+7)
 else{
 d.setMonth(d.getMonth()+[0,0,1,3,12][i],1)
 d.setDate(Math.min(anchor,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
 }
 t.next=uid()
 db.tasks.push({...t,anchor,id:t.next,next:null,date:date(d),stage:stages[0],note:'',snooze:0,muted:false})
}
function calendarFile(tasks){
 const clean=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&')
 const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HoSo//CTD//VI']
 for(const t of tasks){
 const day=t.date.replace(/-/g,'')
 lines.push('BEGIN:VEVENT','UID:'+clean(t.id)+'@hoso.local','DTSTAMP:'+stamp,t.time?'DTSTART:'+day+'T'+clean(t.time).replace(':','')+'00':'DTSTART;VALUE=DATE:'+day,'SUMMARY:'+clean(t.title),'DESCRIPTION:'+clean(t.person),'END:VEVENT')
 }
 lines.push('END:VCALENDAR')
 return lines.map(l=>{let row='',len=0;for(const c of l){const n=enc.encode(c).length;if(len+n>74){row+='\r\n ';len=1}row+=c;len+=n}return row}).join('\r\n')+'\r\n'
}
function yearData(y,next){
 const tasks=db.tasks.filter(t=>next?t.stage!==stages[2]:t.date.startsWith(y+'-'))
 const ids=new Set(tasks.map(t=>t.doc).filter(Boolean))
 const docs=live().filter(d=>ids.has(d.id)||(!next&&d.date.startsWith(y+'-')))
 return {...db,docs,tasks,notes:next?[]:db.notes.filter(n=>n.date.startsWith(y+'-')),log:[],year:+y+Number(next)}
}
function health(){
 const rows=live(),bad=rows.map(d=>{
 const path=d.folder+'/'+d.name
 const w=[path.length>220&&'Đường dẫn dài',/[<>:"/\\|?*]/.test(d.name)&&'Ký tự lạ',d.folder.split('/').length>6&&'Nhiều tầng',!d.body&&'Chưa có chữ',duplicate(d)&&'Trùng',d.name!==suggest(d)&&'Tên khác gợi ý'].filter(Boolean)
 return w.length?btn('edit',d.title+' · '+w.join(', '),'list',d.id):''
 }).join('')
 box('Kiểm tra kho','<div class="span">'+rows.length+' hồ sơ · '+(rows.reduce((s,d)=>s+(d.raw||'').length*0.75,0)/1048576).toFixed(2)+' MiB tệp đính kèm'+(bad||empty('Chưa phát hiện bất thường.'))+'</div>')
}
function zipFiles(entries){
 const blocks=[],central=[],table=new Uint32Array(256)
 for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[i]=c}
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
 let offset=0,length=0
 if(entries.length>65534)throw Error('Quá nhiều tệp. Hãy chia theo hồ sơ.')
 for(const [name,raw] of entries){
 const n=enc.encode(name),data=typeof raw==='string'?enc.encode(raw):raw
 let crc=-1
 for(const x of data)crc=table[(crc^x)&255]^(crc>>>8)
 const common=[20,0,0,8,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(n.length),0,0]
 const h=Uint8Array.from([80,75,3,4,...common,...n]),c=Uint8Array.from([80,75,1,2,20,0,...common,0,0,0,0,0,0,0,0,0,0,...u32(offset),...n])
 blocks.push(h,data);central.push(c);offset+=h.length+data.length;length+=c.length
 if(offset+length>0xffffffff)throw Error('Gói quá lớn.')
 }
 return new Blob([...blocks,...central,Uint8Array.from([80,75,5,6,0,0,0,0,...u16(entries.length),...u16(entries.length),...u32(length),...u32(offset),0,0])],{type:'application/zip'})
}
function handover(y){
 const docs=live().filter(d=>d.date.startsWith(y+'-')),groups=new Map(),files=[]
 if(!docs.length)throw Error('Không có hồ sơ trong năm.')
 const clean=s=>String(s).replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,70).replace(/[. ]+$/,'')
 for(const d of docs){
 const group=d.group||d.folder
 if(!groups.has(group))groups.set(group,{dir:(groups.size+1)+'-'+clean(group)+'/',rows:[]})
 const {dir,rows}=groups.get(group)
 const name=(rows.length+1)+'-'+(d.raw?clean(d.name.replace(/\.[^.]+$/,''))+(d.name.match(/\.[a-z0-9]{1,10}$/i)?.[0]||'.bin'):clean(d.title)+'.txt')
 files.push([dir+name,d.raw?bytes(d.raw):'\ufeff'+d.body])
 rows.push([name,d.num,fmt(d.date),d.title,d.sender,d.recipient,d.book].map(v=>String(v||'').replace(/[\t\r\n]+/g,' ').replace(/^\s*[=+@-]/,"'$&")).join('\t'))
 }
 const summary=[]
 for(const [group,{dir,rows}] of groups){
 files.push([dir+'Muc-luc.tsv','\ufeffTệp\tSố\tNgày\tTrích yếu\tNơi gửi\tNơi nhận\tSổ\r\n'+rows.join('\r\n')])
 summary.push(group+' — '+rows.length+' văn bản')
 }
 files.push(['Bien-ban.txt','\ufeffBIÊN BẢN GIAO NỘP HỒ SƠ NĂM '+y+'\r\nĐơn vị: '+db.unit+'\r\nThời gian, địa điểm: …\r\nBên giao: …\r\nBên nhận: …\r\n'+summary.join('\r\n')+'\r\nTổng cộng: '+groups.size+' hồ sơ, '+docs.length+' văn bản.\r\nTình trạng, ý kiến: …\r\nĐại diện bên giao                 Đại diện bên nhận'])
 return zipFiles(files)
}
function toolsPanel(){
 return '<section><h2>Lưu trữ cuối năm</h2><div class="row">'+input('year','Năm hồ sơ',db.year||today().slice(0,4),'number')+btn('annual','Xuất kho năm')+btn('handover','Nộp lưu ZIP')+btn('roll','Tạo kho năm sau')+btn('health','Kiểm tra kho')+'</div><p>Xuất bản sao .qlhs, giữ nguyên kho hiện tại. Mở kho mới bằng Phục hồi trong hồ sơ trình duyệt riêng.</p></section><section><h2>Sao lưu ngoài trình duyệt</h2><div class="row">'+sel('frequency','Khi ứng dụng đang mở',['Tắt','Mỗi lần mở','Hằng ngày','Hằng tuần'],db.frequency||'Tắt')+btn('schedule','Áp dụng lịch')+btn('now','Sao lưu ngay')+'</div><small>Cần quyền ghi thư mục và mật khẩu kho.</small></section>'
}
let backing=false
async function external(force=false,opening=false){
 if(locked||busy||backing||!key||!db.frequency||db.frequency==='Tắt')return
 backing=true
 try{
 const s=store.transaction('vault').objectStore('vault')
 const [dir,last]=await Promise.all([request(s.get('dir')),request(s.get('last'))])
 if(!dir)return
 if(!force&&(db.frequency==='Mỗi lần mở'?!opening:last&&Date.now()-last<(db.frequency==='Hằng tuần'?7:1)*86400000))return
 if(await dir.queryPermission({mode:'readwrite'})!=='granted'&&(!force||await dir.requestPermission({mode:'readwrite'})!=='granted'))throw Error('Cấp lại quyền sao lưu trong Thiết đặt.')
 const p=await pack()
 if(!p.iv)throw Error('Cần đặt mật khẩu.')
 const f=await dir.getFileHandle('HoSo-'+today()+'-'+uid()+'.qlhs',{create:true})
 const w=await f.createWritable();await w.write(JSON.stringify(p));await w.close()
 store.transaction('vault','readwrite').objectStore('vault').put(Date.now(),'last')
 toast('Đã sao lưu ra thư mục đã chọn')
 }finally{backing=false}
}
setInterval(()=>external().catch(e=>toast(e.message)),60000)
function reminders(){
 const el=$('#alerts')
 if(!el||locked)return
 const list=db.tasks.filter(t=>!t.muted&&t.stage!==stages[2]&&!(t.snooze>Date.now())&&new Date(t.date+'T'+(t.time||'08:00')).getTime()<=Date.now())
 el.innerHTML=list.slice(0,5).map(t=>'<div class="row" style="padding:8px;background:var(--pale)">'+btn('task','Đến hạn · '+t.title,'link grow',t.id)+btn('later','Nhắc sau 10 phút','',t.id)+btn('mute','Tắt','',t.id)+'</div>').join('')
}
setInterval(reminders,20000)

function task(t={},doc,dateValue){
 editing={id:uid(),date:dateValue||today(),stage:stages[0],folder:doc?.folder,doc:doc?.id,person:doc?.person,title:doc?.body?.split('\n').find(l=>/giao |yêu cầu |hoàn thành/i.test(l))||doc?.title,...t}
 const x=editing
 box('Công việc',input('title','Nội dung *',x.title)+sel('kind','Nghiệp vụ',jobs,x.kind)+input('date','Hạn',doc?.due||x.date,'date')+input('time','Giờ nhắc',x.time,'time')+input('person','Giao cho',x.person)+sel('stage','Tiến độ',stages,x.stage)+sel('folder','Ngành',db.folders,x.folder)+sel('cycle','Lặp sau khi hoàn thành',cycles,x.cycle)+input('times','Số lần nhắc · cách nhau 5 phút',x.times||1,'number','min="1" max="10"')+area('note','Kết quả / ghi chú',x.note), (get(x.doc)?btn('view','Văn bản gốc','',x.doc):'')+(t.id?btn('removeTask','Xóa','',t.id):'')+btn('saveTask','Lưu việc','primary'))
}
const card=t=>`<div draggable="true" data-task="${esc(t.id)}"><button class="list" data-a="task" data-id="${esc(t.id)}"><small class="${t.date<today()&&t.stage!==stages[2]?'warn':''}">${fmt(t.date)} ${esc(t.time)} · ${esc(t.kind)}</small><br>${esc(t.title)}<br><small>${esc(t.person||t.folder)}</small></button></div>`
function calendar(){
 const start=new Date(month+'-01T12:00:00'),days=new Date(start.getFullYear(),start.getMonth()+1,0).getDate()
 return '<section><div class="row">'+input('month','Tháng',month,'month')+btn('ics','Xuất lịch .ics')+btn('task','＋ Việc')+'</div><br><div class="cal">'+['T2','T3','T4','T5','T6','T7','CN'].map(t=>'<b>'+t+'</b>').join('')+'<span></span>'.repeat((start.getDay()+6)%7)+Array.from({length:days},(_,i)=>{
 const day=month+'-'+String(i+1).padStart(2,'0')
 return '<div class="'+(day===today()?'today':'')+'">'+btn('day',i+1,'link',day)+db.tasks.filter(t=>t.date===day).map(t=>btn('task',(t.time||'')+' '+t.title,'list',t.id)).join('')+'</div>'
 }).join('')+'</div></section>'
}

const periods=['Ngày','Tuần','Tháng','Quý','6 tháng đầu năm','9 tháng đầu năm','Năm']
function period(i){
 let d=new Date(),a=new Date(),b=new Date(),y=d.getFullYear(),m=d.getMonth()
 if(i===1){a.setDate(d.getDate()-(d.getDay()+6)%7);b=new Date(a);b.setDate(a.getDate()+6)}
 if(i>=2){let start=i===2?m:i===3?3*Math.floor(m/3):0;a=new Date(y,start,1);b=new Date(y,start+[0,0,1,3,6,9,12][i],0)}
 return {from:date(a),to:date(b),period:periods[i],folder:range.folder||''}
}
function report(){
 if(!range.from)range=period(2)
 const {from,to,folder}=range,ok=x=>x.date>=from&&x.date<=to&&(!folder||x.folder===folder||x.folder.startsWith(folder+'/'))
 const docs=live().filter(ok),tasks=db.tasks.filter(ok),notes=db.notes.filter(ok)
 const sums=new Map()
 notes.forEach(n=>{if(n.amount!=='')sums.set(n.title,(sums.get(n.title)||0)+Number(n.amount))})
 return '<section><div class="row noPrint">'+sel('period','Kỳ',['Tùy chọn',...periods],range.period)+input('from','Từ',from,'date')+input('to','Đến',to,'date')+sel('sector','Ngành',['',...sectors],folder)+btn('run','Tổng hợp','primary')+btn('print','In / PDF')+btn('reportWord','Word')+'</div><div id="report"><br><h2>BÁO CÁO · '+esc(folder||'CTĐ, CTCT')+'</h2><p>'+esc(db.unit)+'　'+fmt(from)+' – '+fmt(to)+'</p><p>'+docs.length+' văn bản theo ngày ban hành · '+tasks.length+' việc theo hạn · '+tasks.filter(t=>t.stage===stages[2]).length+' hoàn thành</p>'+
 '<h3>I. Văn bản</h3>'+table(docs,true)+'<h3>II. Công việc</h3>'+tasks.map(t=>'<p>'+esc([fmt(t.date),t.title,t.person,t.stage,t.note].filter(Boolean).join(' · '))+'</p>').join('')+'<h3>III. Ghi chép và số liệu</h3>'+notes.map(t=>'<p>'+esc([fmt(t.date),t.unit,t.title,t.amount,t.body].filter(Boolean).join(' · '))+'</p>').join('')+[...sums].map(([k,v])=>'<p><b>'+esc(k)+' · Tổng cộng '+v+'</b></p>').join('')+'</div></section>'
}
const noteTypes=['Nhật ký','Biên bản chi bộ','Nghị quyết','Ngày lễ','Bài giảng','Câu hỏi','Số liệu','Kế hoạch kiểm tra','Khắc phục']
function note(n={}){
 editing={id:uid(),...n}
 box('Ghi sổ nghiệp vụ',sel('kind','Sổ',noteTypes,n.kind)+input('date','Ngày',n.date||today(),'date')+sel('folder','Ngành',sectors,n.folder)+input('unit','Đơn vị',n.unit||db.unit)+input('title','Tiêu đề / chỉ tiêu kèm đơn vị tính',n.title)+input('amount','Giá trị cộng theo tên chỉ tiêu',n.amount,'number','step="any"')+area('body','Chi tiết / đáp án',n.body),(n.id?btn('removeNote','Xóa','',n.id):'')+btn('saveNote','Lưu','primary'))
}
function dashboard(){
 const docs=live(),tasks=db.tasks.filter(x=>x.stage!==stages[2]).sort((a,b)=>a.date.localeCompare(b.date)),late=tasks.filter(t=>t.date<today())
 const panels=['<div class="grid"><section><h2>Việc cần xử lý</h2>'+(tasks.slice(0,4).map(card).join('')||empty('Không có việc đang chờ.'))+btn('task','＋ Thêm việc')+'</section><section><h2>Văn bản theo ngành</h2>'+sectors.map(s=>{let n=docs.filter(d=>d.folder.split('/')[0]===s).length;return '<div class="row"><small style="width:42%">'+s+'</small><progress class="grow" value="'+n+'" max="'+(docs.length||1)+'"></progress><b>'+n+'</b></div>'}).join('')+'</section></div>',
 '<section><div class="row"><h2 class="grow">Mới vào kho</h2>'+btn('go','Xem kho ›','link',2)+'</div>'+table(docs.slice(0,5),true)+'</section>',drop()]
 return '<div class="grid stats">'+['Tổng văn bản','Văn bản đến','Việc đang mở','Quá hạn'].map((t,i)=>`<button data-a="stat" data-id="${i}">${t}<strong class="${['','ok','','warn'][i]}">${[docs.length,docs.filter(d=>d.book==='Đến').length,tasks.length,late.length][i]}</strong></button>`).join('')+'</div>'+db.order.map(i=>'<div draggable="true" data-panel="'+i+'">'+panels[i]+'</div>').join('')
}
function drop(){return '<div class="drop"><h2>Thả tệp hoặc thư mục vào đây</h2><p class="dim">Tệp gốc lưu trong trình duyệt · Tối đa 25 MB mỗi tệp</p><div class="row">'+btn('files','＋ Chọn tệp','primary')+btn('folder','Chọn thư mục')+'</div></div>'}
const party='ĐẢNG CỘNG SẢN VIỆT NAM',army='CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',motto='Độc lập - Tự do - Hạnh phúc'
const outlines=[
 ['Báo cáo ngày','Việc đã hoàn thành|Vướng mắc cần xử lý ngay|Nhiệm vụ ngày tiếp theo'],
 ['Báo cáo tuần','Chỉ tiêu tuần|Kết quả so với kế hoạch|Công việc chuyển tiếp và người phụ trách'],
 ['Báo cáo tháng','Tình hình chung|Kết quả theo chỉ tiêu|Nguyên nhân hạn chế|Trọng tâm tháng tới'],
 ['Báo cáo quý','Mục tiêu quý|Kết quả từng tháng|So sánh cùng kỳ|Đề xuất điều chỉnh'],
 ['Báo cáo sơ kết 6 tháng','Đặc điểm tình hình|Kết quả nửa đầu năm|Bài học kinh nghiệm|Nhiệm vụ 6 tháng cuối năm'],
 ['Báo cáo 9 tháng','Tiến độ đến 30/9|Chỉ tiêu còn thiếu|Giải pháp quý IV'],
 ['Báo cáo tổng kết năm','Căn cứ và phạm vi|Kết quả nổi bật|Hạn chế và nguyên nhân|Phương hướng năm sau|Kiến nghị'],
 ['Báo cáo chuyên đề','Vấn đề cần làm rõ|Dữ liệu và phương pháp tổng hợp|Nhận xét|Đề xuất'],
 ['Báo cáo đột xuất','Thời điểm và diễn biến|Ảnh hưởng|Biện pháp đã thực hiện|Nội dung xin ý kiến'],
 ['Báo cáo khắc phục','Kết luận được giao|Việc đã khắc phục và minh chứng|Tồn đọng và thời hạn'],
 ['Kế hoạch năm','Căn cứ xây dựng|Mục tiêu và chỉ tiêu|Tiến độ theo quý|Nguồn lực|Tổ chức thực hiện'],
 ['Kế hoạch tháng','Nhiệm vụ trọng tâm|Mốc tuần|Phân công|Hạn báo cáo'],
 ['Kế hoạch hội nghị','Mục đích|Thời gian, địa điểm, thành phần|Chương trình|Công tác chuẩn bị'],
 ['Kế hoạch kiểm tra','Đối tượng và phạm vi|Nội dung đối chiếu|Đoàn kiểm tra|Lịch và hồ sơ cần chuẩn bị'],
 ['Kế hoạch tập huấn','Đối tượng|Kết quả học tập dự kiến|Chuyên đề, thời lượng và giảng viên|Đánh giá cuối khóa'],
 ['Biên bản họp','Thời gian, địa điểm|Chủ trì, thư ký, người tham dự|Ý kiến thảo luận|Kết luận, biểu quyết và xác nhận'],
 ['Biên bản bàn giao','Bên giao và bên nhận|Danh mục, số lượng, tình trạng|Việc cần tiếp tục|Chữ ký hai bên'],
 ['Biên bản kiểm tra','Căn cứ|Thành phần tham gia|Phát hiện và bằng chứng|Ý kiến đơn vị|Thống nhất thời hạn xử lý'],
 ['Thông báo kết luận','Buổi làm việc|Kết luận của chủ trì|Nhiệm vụ, đầu mối và hạn hoàn thành'],
 ['Công văn đề nghị','Kính gửi: …|Căn cứ và lý do|Nội dung đề nghị|Thời hạn phản hồi'],
 ['Công văn đôn đốc','Kính gửi: …|Văn bản đã triển khai|Nội dung chưa hoàn thành|Mốc phản hồi và đầu mối nhận'],
 ['Tờ trình xin ý kiến','Kính gửi: …|Sự cần thiết|Các phương án|Phương án kiến nghị|Hồ sơ kèm theo'],
 ['Giấy mời làm việc','Kính mời: …|Chủ trì và nội dung|Thời gian, địa điểm|Tài liệu cần chuẩn bị|Xác nhận tham dự']
]
const focusAreas=['sinh hoạt chi bộ và thực hiện nghị quyết','kế hoạch bồi dưỡng và bố trí cán bộ','giáo dục chính trị và tuyên truyền','phổ biến quy định bảo vệ an ninh','hoạt động phối hợp với địa phương','thực hiện chế độ và giải quyết kiến nghị','tiến độ kiểm tra và khắc phục tồn tại','hoạt động đoàn thể và phong trào thi đua']
function outline(i,j){
 const [name,parts]=outlines[i],title=name+' về '+focusAreas[j]
 return {title,kind:kinds.find(k=>name.startsWith(k)),folder:sectors[j],text:parts.split('|').map((p,k)=>(k+1)+'. '+p+'\n[Điền thông tin]').join('\n\n')}
}
function compose(){
 return '<section><h2>Tạo bản thảo</h2><p class="dim">Khung tham khảo. Kiểm tra bố cục, thẩm quyền và nội dung trước khi phát hành.</p><div class="row">'+sel('mode','Hệ văn bản',['Đảng','Hành chính quân sự'])+sel('type','Loại',kinds)+btn('create','Tạo bản thảo','primary')+btn('blank','Trang trắng')+'</div></section><section><h2>184 khung gợi ý</h2><p>23 dàn ý kết hợp 8 chủ đề ngành. Dùng hệ văn bản đã chọn ở trên. Đây là khung tự tạo để tham khảo.</p><div class="row">'+sel('topic','Ngành',sectors)+sel('outline','Dàn ý',outlines.map(x=>x[0]))+btn('outline','Dùng khung')+'</div></section><section><h2>Mẫu riêng</h2>'+(db.templates.map((t,i)=>btn('use',t.title,'list',i)).join('')||empty('Trong trình soạn thảo, chọn “Lưu mẫu riêng”.'))+'</section>'
}
function check(){
 const s=val('body'),mil=editing.mil||s.includes(army)||s.includes(motto)
 const rules=[[mil?army:party,mil?'Quốc hiệu · TT 68/2023/TT-BQP (tham khảo)':'Tiêu đề · HD 05-HD/VPTW, bảng thành phần thể thức'],...(mil?[[motto,'Tiêu ngữ · TT 68/2023/TT-BQP (tham khảo)']]:[])]
 let h=''
 rules.forEach(([line,t])=>{if(!s.includes(line))h+=btn('fix',t+' · Bổ sung','list',line)})
 if(/ {2,}/.test(s))h+=btn('fix','Xóa khoảng trắng thừa','list','spaces')
 $('#errors').innerHTML=(h?h+btn('fix','Khắc phục tất cả','','all'):'Đã qua kiểm tra chữ cơ bản.')+(/…|\[.*?\]/.test(s)?' Còn chỗ trống cần điền.':'')+' Chưa kiểm tra thể thức đầy đủ.'
}
function word(s,name){
 const unicode=s.replace(/[\\{}]/g,'\\$&').replace(/\r?\n/g,'\\par\n').replace(/[^\x00-\x7f]/g,c=>'\\u'+(c.charCodeAt(0)<<16>>16)+'?')
 download('{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Times New Roman;}}\\f0\\fs28 '+unicode+'}',name+'.rtf','application/rtf')
}
function settings(){
 return toolsPanel()+'<section><div class="row">'+input('unit','Đơn vị',db.unit)+btn('unit','Lưu')+btn('dark','Sáng / tối')+btn('big','Cỡ chữ')+btn('notify','Bật nhắc việc')+'</div><br><div class="row">'+btn('export','Sao lưu','primary')+btn('import','Phục hồi')+btn('previous','Quay về lần lưu trước')+btn('password',key?'Đổi mật khẩu':'Đặt mật khẩu')+(key?btn('lock','Khóa'):'')+'</div><p>Kho '+(key?'đã mã hóa':'chưa mã hóa')+'. Bản sao trước nằm cùng trình duyệt. Hãy xuất bản sao ra ổ riêng.</p></section><section><h2>Quy tắc gợi ý khi nhận</h2><div class="row">'+input('keyword','Từ khóa')+sel('target','Thư mục',db.folders)+btn('rule','Thêm')+'</div>'+db.rules.map((r,i)=>btn('unrule',r.word+' → '+r.folder+' ×','list',i)).join('')+'</section><section><h2>Ẩn hoặc hiện thẻ</h2>'+nav.slice(1,10).map((n,i)=>btn('toggle',(db.hidden.includes(i+1)?'○ ':'✓ ')+n,'',i+1)).join('')+'</section><section><h2>Nhật ký thao tác</h2>'+db.log.map(l=>'<p>'+esc(l.time+' · '+l.msg)+'</p>').join('')+'</section>'
}
function render(){
 document.body.className=(db.dark?'dark ':'')+(db.big?'big':'')
 shell.innerHTML=`<aside><div class="brand"><i>★</i><div>HỒ SƠ<br><small>CTĐ · CTCT</small></div></div>${nav.map((n,i)=>db.hidden.includes(i)?'':(i===0?'<small>KHÔNG GIAN LÀM VIỆC</small>':i===4?'<small>ĐIỀU HÀNH</small>':i===9?'<small>HỆ THỐNG</small>':'')+`<button data-a="go" data-id="${i}" class="${i===page?'active':''}"><b>${'⌂⇩▤▥✎☷□◫◇♲⚙?'.charAt(i)}</b>${n}</button>`).join('')}<div class="grow"></div><small>●　Cục bộ　0.2</small></aside>
 <main><header><input id="q" placeholder="Tìm trong văn bản · Nhấn Enter" value="${esc(q)}">${btn('palette','Ctrl + K')}<span class="grow"></span>${before?btn('undo','↶ Hoàn tác'):''}${key?btn('lock','Khóa'):''}${btn('files','＋ Nhận tệp','primary')}</header><div class="noPrint" id="alerts"></div><article><div class="row"><div class="grow"><small>${esc(db.unit||'Không gian cá nhân')}　/　${fmt(today())}</small><h1>${nav[page]}</h1></div>${page===0?btn('go','✎　Soạn văn bản','',4):''}</div>${[
 dashboard,()=>drop()+pending.map(d=>btn('pending',d.name,'list',d.id)).join('')+'<p>Chỉ tiếp nhận tài liệu không mật. Với ảnh, dùng OCR-Windows trong gói Windows rồi nhập đồng thời ảnh và tệp .ocr.txt cùng tên.</p>',archive,archive,compose,
 ()=>btn('task','＋ Thêm việc','primary')+'<br><br><div class="board">'+stages.map((s,i)=>'<section data-stage="'+i+'"><h2>'+s+'</h2>'+db.tasks.filter(t=>t.stage===s).map(card).join('')+'</section>').join('')+'</div>',
 calendar,report,()=>'<section>'+btn('note','＋ Ghi sổ','primary')+btn('quiz','Tạo đề')+db.notes.map(n=>btn('note',fmt(n.date)+' · '+n.kind+' · '+n.title+' '+n.amount,'list',n.id)).join('')+'</section>',archive,settings,
 ()=>'<section><h2>Bắt đầu với dữ liệu thử</h2><p>1. Trong Thiết đặt, ghi tên đơn vị và đặt mật khẩu. Quên mật khẩu sẽ không mở được kho đã mã hóa.</p><p>2. Thả tệp vào trang. Kiểm tra số, ngày và trích yếu. Chọn Đến hoặc Đi rồi lưu. Điền hạn để tạo việc lần đầu. Sau đó sửa việc riêng trên Bảng việc.</p><p>3. Gõ từ khóa rồi Enter. Trong Kho, chọn hai dòng để so sánh phần chữ. Thêm thư mục con bằng dấu /.</p><p>4. Kéo việc giữa các cột. Nhắc việc chỉ chạy khi trang mở. Kéo khối ở Tổng quan để đổi thứ tự.</p><p>5. Ghi số liệu cùng tên và đơn vị tính trong Nghiệp vụ. Mở Báo cáo, chọn kỳ, kiểm tra và in.</p><p>6. Xuất sao lưu trước khi đổi máy, đổi đường dẫn HTML, gỡ tiện ích hoặc xóa dữ liệu trình duyệt. Ba bản có kho riêng. Không dùng chế độ ẩn danh.</p><p>Không sử dụng cho tài liệu mật. Cảnh báo từ khóa có thể bỏ sót. Soát chữ chỉ để tham khảo.</p></section>'
 ][page]()}</article></main>`
 reminders()
}

function go(n,f={},search=''){closeBox();page=n;filters=f;q=search;selection.clear();render();scrollTo(0,0)}
function palette(){
 box('Mở chức năng',input('find','Gõ tên chức năng')+'<div class="span" id="commands"></div>')
 const fill=()=>$('#commands').innerHTML=nav.map((n,i)=>plain(n).includes(plain(val('find')))?btn('go',n,'list',i):'').join('')
 fill();$('[name=find]').oninput=fill
}
async function restore(p){
 if(!p)return alert('Chưa có bản lưu trước.')
 if(p.iv&&!key&&!confirm('Kho hiện tại chưa có mật khẩu. Phục hồi sẽ lưu dữ liệu không mã hóa. Tiếp tục?'))return
 const o=await unpack(p),x=p.iv?o.data:o
 if(!x||!['docs','tasks','notes','folders','log','templates','rules','hidden','order'].every(k=>Array.isArray(x[k]))||!x.docs.every(d=>typeof d.date==='string'&&typeof d.title==='string'&&typeof d.id==='string')||!x.tasks.every(t=>typeof t.date==='string')||!x.folders.every(f=>typeof f==='string'))throw Error('Bản sao không hợp lệ')
 if(!x.order.every(i=>[0,1,2].includes(i))||!x.notes.every(z=>typeof z.date==='string')||!x.docs.every(z=>typeof z.folder==='string'&&typeof z.body==='string')||!x.rules.every(z=>typeof z.word==='string'))throw Error('Cấu trúc sao lưu không hợp lệ')
 if(confirm('Thay kho hiện tại bằng '+x.docs.length+' hồ sơ? Kho sẽ sử dụng thiết lập mật khẩu hiện tại.')){await save('Phục hồi kho',()=>db={...x,frequency:'Tắt'});go(0)}
}
async function act(a,id){
 const d=get(id),n=Number(id),picked=visible.filter(x=>selection.has(x.id)),t=db.tasks.find(x=>x.id===id)
 switch(a){
 case 'later':case 'mute':return save('Điều chỉnh nhắc việc',()=>{t.muted=a==='mute';t.snooze=Date.now()+600000})
 case 'ics':return download(calendarFile(db.tasks.filter(t=>t.date.startsWith(month))),month+'.ics','text/calendar;charset=utf-8')
 case 'health':return health()
 case 'schedule':{
 const frequency=val('frequency')
 if(frequency!=='Tắt'){
 if(!key)return alert('Đặt mật khẩu trước để mã hóa bản sao.')
 if(!window.showDirectoryPicker)return alert('Trình duyệt thiếu quyền chọn thư mục. Dùng Sao lưu thủ công.')
 const dir=await window.showDirectoryPicker({mode:'readwrite'})
 await request(store.transaction('vault','readwrite').objectStore('vault').put(dir,'dir'))
 }
 await save('Cập nhật lịch sao lưu',()=>db.frequency=frequency)
 return external(true)}
 case 'now':if(!key||!db.frequency||db.frequency==='Tắt')return alert('Đặt mật khẩu và áp dụng lịch trước.');return external(true)
 case 'handover':{
 const y=val('year')
 if(!/^[1-9][0-9]{3}$/.test(y))return alert('Năm không hợp lệ.')
 if(live().some(d=>d.date.startsWith(y+'-')&&flagged([d.title,d.name,d.body,d.note].join(' '))))return alert('Có dấu hiệu mật. Dừng xuất và kiểm tra.')
 if(confirm('ZIP không mã hóa, gồm bản gốc, bản thảo TXT, mục lục và biên bản. Chỉ xuất dữ liệu đã kiểm tra không mật. Tiếp tục?'))download(handover(y),'Nop-luu-'+y+'.zip')
 return}
 case 'roll':case 'annual':{
 const y=val('year');if(!/^[1-9][0-9]{3}$/.test(y)||y==='9999')return alert('Năm không hợp lệ.')
 const data=yearData(y,a==='roll')
 if(confirm('Xuất '+data.docs.length+' văn bản và '+data.tasks.length+' công việc. '+(key?'Đã bật mã hóa.':'Bản sao không mã hóa.')))download(JSON.stringify(await pack(data)),'HoSo-'+data.year+'.qlhs')
 return}
 case 'go':return go(n)
 case 'stat':return go(n>1?5:2,n===1?{book:'Đến'}:{})
 case 'close':return closeBox()
 case 'unlock':case 'lock':return location.reload()
 case 'palette':return palette()
 case 'files':case 'folder':return $('#'+a).click()
 case 'pending':return edit(pending.find(x=>x.id===id))
 case 'discard':pending=pending.filter(x=>x.id!==editing.id);closeBox();return render()
 case 'view':return detail(d)
 case 'edit':return edit(d)
 case 'incoming':case 'outgoing':case 'blank':return edit({book:a==='incoming'?'Đến':a==='outgoing'?'Đi':'Dự thảo'})
 case 'save':return commit()
 case 'detect':for(const [k,v] of Object.entries(parse(val('body'),val('name'))))if(v)$('[name='+k+']').value=v;return
 case 'suggest':$('[name=name]').value=suggest({...editing,...form()});return
 case 'check':return check()
 case 'undoText':$('[name=body]').value=draft;return check()
 case 'fix':{
 draft=val('body');let s=draft
 for(const x of (id==='all'?all('#errors [data-id]').map(b=>b.dataset.id).reverse():[id])){
 if(x==='all')continue
 s=x==='spaces'?s.replace(/ {2,}/g,' '):x===motto&&s.includes(army)?s.replace(army,army+'\n'+motto):x+'\n'+s
 }
 $('[name=body]').value=s;return check()}
 case 'outline':case 'create':{
 const mil=val('mode')!=='Đảng',o=a==='outline'?outline($('[name=outline]').selectedIndex,$('[name=topic]').selectedIndex):null,kind=o?.kind||val('type'),dt=new Date()
 return edit({mil,folder:o?.folder||db.folders[0],book:'Dự thảo',kind,title:o?.title||kind,body:[mil?army+'\n'+motto:party,db.unit||'[Tên cơ quan]','Số …','[Địa danh], ngày '+dt.getDate()+' tháng '+(dt.getMonth()+1)+' năm '+dt.getFullYear(),'',kind.toUpperCase(),o?.title||'[Trích yếu]','',o?.text||'[Nội dung]','','Nơi nhận: …','[Chức vụ, chữ ký, họ tên]'].join('\n')})}
 case 'template':{const x={...form(),mil:editing.mil};if(flagged(x.title+' '+x.body))return alert('Có dấu hiệu mật. Không lưu mẫu này.');await save('Lưu mẫu riêng',()=>db.templates.push(x));return edit({...editing,...x})}
 case 'use':return edit({...db.templates[n],book:'Dự thảo',date:today()})
 case 'legacy':{
 draft=val('body')
 const old='µ¸¶·¹¨»¾¼½Æ©ÇÊÈÉË®ÌÐÎÏÑªÒÕÓÔÖ×ÝØÜÞßãáâä«åèæçé¬êíëìîïóñòô­õøö÷ùúýûüþ¡¢§£¤¥¦'
 const modern='àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵĂÂĐÊÔƠƯ'
 $('[name=body]').value=Array.from(draft,c=>modern[old.indexOf(c)]||c).join('')
 return}
 case 'slides':{
 const parts=val('body').trim().split(/\n\s*\n/).filter(Boolean)
 if(!parts.length)return
 const screen=document.createElement('dialog')
 screen.style.cssText='width:95vw;height:90vh;text-align:center;font-size:1.7em'
 let i=0
 function draw(){
 screen.innerHTML='<p></p><pre style="margin:10vh 0"></pre><button>←</button> <button>→</button> <button>Đóng</button>'
 screen.querySelector('p').textContent=(i+1)+' / '+parts.length
 screen.querySelector('pre').textContent=parts[i]
 const b=screen.querySelectorAll('button')
 b[0].onclick=()=>{i=Math.max(0,i-1);draw()}
 b[1].onclick=()=>{i=Math.min(parts.length-1,i+1);draw()}
 b[2].onclick=()=>screen.close()
 }
 document.body.append(screen);screen.onclose=()=>screen.remove();draw();screen.showModal();return}
 case 'bulk':{
 const body=val('body')
 if(!body.includes('{{'))return alert('Trong bản thảo, thêm các trường như {{Họ tên}} theo tiêu đề cột Excel.')
 const dialog=document.createElement('dialog')
 dialog.innerHTML='<h2>Dán bảng Excel gồm tiêu đề cột và dữ liệu</h2><textarea style="width:100%"></textarea><button>Tạo bản nháp</button> <button>Hủy</button>'
 const buttons=dialog.querySelectorAll('button')
 buttons[1].onclick=()=>dialog.close()
 buttons[0].onclick=async()=>{
 const [names,...rows]=dialog.querySelector('textarea').value.trimEnd().split(/\r?\n/).map(l=>l.split('\t'))
 if(!rows.length||rows.length>200||rows.some(r=>r.length!==names.length)||!names.some(n=>body.includes('{{'+n+'}}')))return alert('Kiểm tra tên trường và số cột. Giới hạn 200 dòng.')
 const items=rows.map((r,i)=>{
 const merge=s=>s.replace(/\{\{([^{}]+)\}\}/g,(m,k)=>r[names.indexOf(k)]??m)
 return {...form(),id:uid(),book:'Dự thảo',modified:Date.now(),title:merge(val('title')||'Dự thảo')+' '+(i+1),body:merge(body),name:'Ban-thao-'+(i+1)+'.rtf'}
 })
 if(items.some(d=>flagged(d.title+' '+d.body)||d.body.includes('{{')))return alert('Còn trường chưa điền hoặc có dấu hiệu mật. Kiểm tra trước khi lưu.')
 if(confirm('Lưu '+items.length+' bản nháp vào kho?')){dialog.close();await save('Trộn bản nháp',()=>db.docs.unshift(...items)).catch(fail)}
 }
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();return}
 case 'rtf':return word(val('body'),val('title')||'Ban-thao')
 case 'original':return d.raw?download(blob(d),d.name):word(d.body,d.title)
 case 'cite':return navigator.clipboard.writeText([d.kind,d.num,'ngày '+fmt(d.date),d.sender,d.title].join(' '))
 case 'print':return print()
 case 'pin':return save('Ghim / bỏ ghim '+d.title,()=>d.pin=!d.pin)
 case 'prior':{const y=Number(d.date.slice(0,4))-1,m=d.date.slice(4,7);return go(2,{from:y+m+'-01',to:y+m+'-31',kind:d.kind})}
 case 'restore':case 'trash':return save((a==='trash'?'Chuyển vào thùng rác ':'Khôi phục ')+d.title,()=>d.trash=a==='trash')
 case 'deleteMany':if(picked.length&&confirm('Chuyển '+picked.length+' tệp vào thùng rác?'))return save('Dọn kho',()=>picked.forEach(x=>x.trash=true));return
 case 'copy':case 'move':if(!picked.length)return alert('Chọn văn bản trước.');return box('Chọn nơi lưu',sel('dest','Thư mục',db.folders),btn('transfer','Xác nhận','primary',a))
 case 'transfer':return save('Chép / chuyển '+picked.length+' tệp',()=>picked.forEach(x=>{if(id==='move')x.folder=val('dest');else db.docs.unshift({...x,id:uid(),folder:val('dest'),modified:Date.now()})}))
 case 'compare':{
 if(picked.length!==2)return alert('Chọn đúng hai văn bản.')
 const [x,y]=picked.map(z=>z.body.split('\n'))
 return box('So sánh theo dòng','<div class="span">'+[...Array(Math.max(x.length,y.length))].map((_,i)=>x[i]===y[i]?'<p>'+esc(x[i])+'</p>':'<p><del>'+esc(x[i])+'</del><br><ins>'+esc(y[i])+'</ins></p>').join('')+'</div>')}
 case 'filter':return filterBox()
 case 'audit':return audit()
 case 'apply':return go(page,{...filters,...form()},q)
 case 'folderFilter':return go(2,{...filters,folder:id},q)
 case 'clear':return go(page)
 case 'newFolder':case 'rename':{
 const old=a==='rename'?filters.folder:''
 if(a==='rename'&&!old)return alert('Chọn thư mục trước.')
 const name=prompt('Đường dẫn thư mục',old||'')?.trim();if(!name||db.folders.includes(name))return
 if(!old)return save('Tạo '+name,()=>db.folders.push(name))
 const rename=s=>s===old||s?.startsWith(old+'/')?name+s.slice(old.length):s
 return save('Đổi tên '+old,()=>{db.folders=db.folders.map(rename);[...db.docs,...db.tasks,...db.rules,...db.notes].forEach(x=>x.folder=rename(x.folder));filters.folder=name})}
 case 'excel':case 'word':{
 const rows=[['STT','Số, ký hiệu','Ngày','Trích yếu','Sổ','Nơi gửi','Nơi nhận','Ngành','Đợt','Hạn','Người xử lý','Ghi chú'],...visible.map((x,i)=>[i+1,x.num,fmt(x.date),x.title,x.book,x.sender,x.recipient,x.folder,x.group,fmt(x.due),x.person,x.note])]
 if(a==='word')return word(rows.map(r=>r.join(' · ')).join('\n'),'Danh-muc')
 return download('<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Danh muc"><Table>'+rows.map(r=>'<Row>'+r.map(v=>'<Cell><Data ss:Type="String">'+esc(v)+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>','Danh-muc.xml','application/vnd.ms-excel')}
 case 'task':return task(t)
 case 'extract':return task({},d)
 case 'day':return task({},null,id)
 case 'saveTask':case 'saveNote':{
 const x={...editing,...form()},list=a==='saveTask'?db.tasks:db.notes
 if(!x.title.trim()||!x.date||!$('dialog form').reportValidity())return alert('Kiểm tra tiêu đề và ngày.')
 if(a==='saveNote'&&x.amount!==''&&list.some(y=>y.id!==x.id&&y.title===x.title&&y.unit===x.unit&&y.date===x.date)&&!confirm('Trùng chỉ tiêu, ngày và đơn vị. Vẫn cộng?'))return
 return save('Ghi '+x.title,()=>{const old=list.find(y=>y.id===x.id);if(a==='saveTask'){x.muted=false;x.snooze=0;if(old?.date!==x.date)x.anchor=null;complete(x)}if(old)Object.assign(old,x);else list.unshift(x)})}
 case 'removeTask':case 'removeNote':if(confirm('Xóa mục này?'))return save('Xóa mục',()=>{const k=a==='removeTask'?'tasks':'notes';db[k]=db[k].filter(z=>z.id!==id)});return
 case 'run':if(!val('from')||!val('to')||val('from')>val('to'))return alert('Kiểm tra kỳ báo cáo');range={from:val('from'),to:val('to'),folder:val('sector'),period:val('period')};return render()
 case 'reportWord':return word($('#report').innerText,'Bao-cao')
 case 'note':return note(db.notes.find(z=>z.id===id))
 case 'quiz':{
 const l=db.notes.filter(z=>z.kind==='Câu hỏi').sort(()=>Math.random()-.5)
 return box('Đề kiểm tra','<div class="span">'+(l.map((z,i)=>'<p>'+esc(i+1+'. '+z.title)+'</p>').join('')||'Thêm mục Câu hỏi trong Ghi sổ.')+'</div>',btn('print','In đề'))}
 case 'dark':case 'big':return save('Đổi giao diện',()=>db[a]=!db[a])
 case 'unit':return save('Đổi đơn vị',()=>db.unit=val('unit'))
 case 'rule':if(val('keyword'))return save('Thêm quy tắc',()=>db.rules.push({word:val('keyword'),folder:val('target')}));return
 case 'unrule':return save('Xóa quy tắc',()=>db.rules.splice(n,1))
 case 'toggle':return save('Cập nhật thẻ',()=>db.hidden=db.hidden.includes(n)?db.hidden.filter(i=>i!==n):db.hidden.concat(n))
 case 'undo':if(before)return save('Hoàn tác',()=>db=before);return
 case 'notify':if(!window.Notification||await Notification.requestPermission()!=='granted')return alert('Trình duyệt chưa cấp quyền.');return save('Bật nhắc việc',()=>db.notify=true)
 case 'password':return box('Mật khẩu mới',input('pass','Ít nhất 10 ký tự','','password')+input('confirm','Nhập lại','','password'),btn('setPass','Mã hóa kho','primary'))
 case 'setPass':{
 if(val('pass').length<10||val('pass')!==val('confirm'))return alert('Mật khẩu chưa hợp lệ.')
 const s=b64(crypto.getRandomValues(new Uint8Array(16))),k=await derive(val('pass'),s)
 if(busy)return
 const old=key,os=salt;key=k;salt=s
 try{await save('Đặt mật khẩu',()=>{},true)}catch(e){key=old;salt=os;throw e}return}
 case 'export':return download(JSON.stringify(await pack()),'HoSo-'+today()+'.qlhs','application/octet-stream')
 case 'import':return $('#backup').click()
 case 'previous':return restore(await request(store.transaction('vault').objectStore('vault').get('previous')))
 }
}
function fail(e){alert(e.message||String(e))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!busy)act(b.dataset.a,b.dataset.id).catch(fail)})
document.addEventListener('submit',e=>e.preventDefault())
document.onkeydown=e=>{
 if(locked)return
 if(e.ctrlKey&&e.key.toLowerCase()==='k'&&!modal.open){e.preventDefault();palette()}
 if(e.key==='Enter'&&e.target.id==='q')go(2,{},e.target.value)
 if(e.key==='Enter'&&e.target.name==='find')$('#commands button')?.click()
}
document.onchange=e=>{
 const x=e.target
 if(x.dataset.pick){if(x.checked)selection.add(x.dataset.pick);else selection.delete(x.dataset.pick)}
 if(x.name==='month'&&x.value){month=x.value;render()}
 if(x.name==='sort'){filters.sort=x.value;render()}
 if(x.name==='period'&&x.value!=='Tùy chọn'){range=period(periods.indexOf(x.value));range.folder=val('sector');render()}
 if(x.name==='from'||x.name==='to'){if(page===7&&!modal.open)$('[name=period]').value='Tùy chọn'}
 if(x.files?.length){if(x.id==='backup')x.files[0].text().then(JSON.parse).then(restore).catch(fail);else receive([...x.files]).catch(fail);x.value=''}
}
async function walk(entry){
 if(entry.isFile)return [await new Promise((a,b)=>entry.file(a,b))]
 const r=entry.createReader(),list=[]
 while(true){const batch=await new Promise((a,b)=>r.readEntries(a,b));if(!batch.length)return list;for(const item of batch)list.push(...await walk(item))}
}
let dragging
document.ondragstart=e=>{dragging=e.target.closest('[data-task],[data-panel]')?.dataset}
document.ondragover=e=>e.preventDefault()
document.ondragend=()=>dragging=null
document.ondrop=async e=>{
 e.preventDefault();if(locked||modal.open)return
 try{
 if(e.dataTransfer.files.length){const items=[...e.dataTransfer.items].map(i=>i.webkitGetAsEntry?.()).filter(Boolean);return await receive(items.length?(await Promise.all(items.map(walk))).flat():[...e.dataTransfer.files])}
 const stage=e.target.closest('[data-stage]')?.dataset.stage,panel=e.target.closest('[data-panel]')?.dataset.panel
 if(dragging?.task&&stage!=null)await save('Chuyển tiến độ',()=>{const item=db.tasks.find(t=>t.id===dragging.task);item.stage=stages[stage];complete(item)})
 else if(dragging?.panel!=null&&panel!=null)await save('Sắp xếp tổng quan',()=>{const i=db.order.indexOf(+panel);db.order.splice(db.order.indexOf(+dragging.panel),1);db.order.splice(i,0,+dragging.panel)})
 }catch(err){fail(err)}
}
const sent=new Map()
setInterval(()=>{
 if(locked||!db.notify||!window.Notification||Notification.permission!=='granted')return
 for(const t of db.tasks){
 const delta=Date.now()-new Date(t.date+'T'+(t.time||'08:00')).getTime(),i=Math.floor(delta/300000)
 if(t.muted||t.snooze>Date.now()||t.stage===stages[2]||i<0||i>=Number(t.times||1)||sent.get(t.id)===i)continue
 sent.set(t.id,i);const n=new Notification('Đến hạn xử lý',{body:key?'Mở kho để xem':t.title})
 n.onclick=()=>{window.focus();if(!modal.open)task(t)}
 }
},20000)
document.addEventListener('wheel',e=>{
 if(!e.ctrlKey||![2,3,9].includes(page)||modal.open)return
 e.preventDefault();const el=$('article');el.style.fontSize=Math.min(26,Math.max(11,parseFloat(getComputedStyle(el).fontSize)+(e.deltaY<0?1:-1)))+'px'
},{passive:false})
boot().catch(fail)
