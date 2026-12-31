from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chromium")
    page = browser.new_page(offline=True)
    page.goto(Path(__file__).with_name("HoSo.html").resolve().as_uri())
    page.wait_for_selector("h1")
    result = page.evaluate("""(async()=>{
 window.confirm=()=>true;window.alert=s=>{throw Error(s)};window.prompt=()=>"Abc123456789";
 setInterval(()=>{if(document.querySelector("[name=unlockPass]")){document.querySelector("[name=unlockPass]").value=prompt();document.querySelector("[data-a=submitUnlock]").click()}},50)
 if(new Set(outlines.flatMap((o,i)=>sectors.map((s,j)=>outline(i,j).title))).size!==184)throw Error("outlines")
 for(let i=0;i<12;i++)go(i)
 await receive([new File(["ĐƠN VỊ A\\nSố: 12/BC-CT\\nngày 20 tháng 12 năm 2026\\nBÁO CÁO\\nTình hình dân vận\\nKính gửi: Cơ quan B"],"file.txt")])
 const fields=form()
 if(fields.num!=="12/BC-CT"||fields.folder!=="Dân vận"||fields.date!=="2026-12-20")throw Error("parse")
 document.querySelector('[name=due]').value='2026-12-31'
 await commit()
 go(2,{},'dan van')
 const d=visible[0];detail(d);edit(d);document.querySelector('[name=note]').value='abc';await commit()
 go(5);task(db.tasks[0]);closeBox();go(4);await act('create');check();await commit()
 go(10);await act('password');document.querySelector('[name=pass]').value=document.querySelector('[name=confirm]').value=prompt();await act('setPass')
 const backup=await pack()
 await boot()
 await act('trash',d.id);go(9);if(!visible.length)throw Error('trash')
 await act('restore',d.id);await restore(backup)
 await receive([new File(["demo"],"scan.png"),new File(["Số: 24/CV"],"scan.png.ocr.txt")])
 if(val("num")!=="24/CV"||pending.length!==1)throw Error("OCR")
 closeBox();go(4);await act("outline")
 if(!val("body").includes("Việc đã hoàn thành"))throw Error("outline")
 closeBox()
 if(!backup.iv||db.docs.length!==2||db.tasks.length!==1||db.docs.find(x=>x.id===d.id).note!=='abc')throw Error('restore')
 if((await handover('2026').arrayBuffer()).byteLength<200)throw Error('zip')
 const next=yearData('2026',true)
 if(next.docs.length!==1||next.year!==2027||db.docs.length!==2)throw Error('year')
 if((await unpack(await pack(next))).data.docs.length!==1)throw Error('year encryption')
 const item={id:uid(),title:'Báo cáo tháng',date:'2027-01-31',cycle:cycles[2],stage:stages[2]}
 complete(item);complete(item)
 if(db.tasks.length!==2||db.tasks[1].date!=='2027-02-28')throw Error('February')
 db.tasks[1].stage=stages[2];complete(db.tasks[1])
 if(db.tasks[2].date!=='2027-03-31'||!calendarFile(db.tasks).includes('20270331'))throw Error('March')
 go(10);health();closeBox()
 return [fields,db.docs.length,db.tasks.length,db.docs.find(x=>x.id===d.id).note,!!backup.iv]
})()""")
    print(ascii(result))
    browser.close()
