'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=value=>'₪'+value.toLocaleString('en-US');
const amount=value=>'<bdi class="num">'+money(value)+'</bdi>';
const movie=$('movie'),player=$('player'),play=$('play');
player.classList.add('cover');movie.controls=false;
function showVideo(){$('after').hidden=true;player.classList.remove('cover');play.hidden=true;play.style.display='none';movie.controls=true}
play.onclick=async()=>{showVideo();try{await movie.play()}catch{movie.focus()}};
movie.addEventListener('play',showVideo);
let version='short';
function selectFilm(next){
 if(version===next)return;
 version=next;const long=next==='long';movie.pause();movie.querySelector('source').src=long?'collections.mp4?v=thursday4':'collections-cut.mp4?v=thursday4';movie.querySelector('track').src=long?'captions.vtt?v=thursday4':'captions-cut.vtt?v=thursday4';movie.load();movie.controls=false;
 player.classList.add('cover');play.hidden=false;play.style.display='';$('after').hidden=true;$('runtime').textContent=long?'3:42':'1:37';
 $('shortFilm').setAttribute('aria-pressed',String(!long));$('longFilm').setAttribute('aria-pressed',String(long));
}
$('shortFilm').onclick=()=>selectFilm('short');$('longFilm').onclick=()=>selectFilm('long');
movie.addEventListener('ended',()=>{$('after').hidden=false});
$('again').onclick=()=>{showVideo();movie.currentTime=0;movie.play().catch(()=>movie.focus())};
movie.addEventListener('loadedmetadata',()=>{let sec=Math.round(movie.duration);$('runtime').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')});
const D='2026-12-14',msDay=86400000;
function shift(date,days){return new Date(Date.parse(date+'T12:00Z')+days*msDay).toISOString().slice(0,10)}
function weekday(date){return new Date(date+'T12:00Z').getUTCDay()}
function nextOpen(date,gap){let d=shift(date,gap);while(weekday(d)>4)d=shift(d,1);return d}
function day(d){return d.slice(8)+'.'+d.slice(5,7)}
function dateLabel(date){return ['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'][weekday(date)]+' '+day(date)}
function invoiceList(amounts,kinds){return amounts.map((n,i)=>({ref:'D-'+String(101+i),kind:kinds?.[i]||'דמי שירות',due:kinds?['2026-05-31','2026-10-31'][i]:['2026-05-31','2026-06-30','2026-07-31','2026-08-31','2026-09-30','2026-10-31'][i],total:n,balance:n}))}
function initial(name,inv,state,ledger){return {name,inv,state,ledger,attempts:0,date:D,slot:'16:00',history:[],paused:false,choice:false,lastCall:null,override:null,review:state==='conflict'}}
function fresh(){return {
 garden:initial('ועד הגנים',invoiceList(Array(6).fill(780)),'ready',4680),
 cedar:initial('בית האורן',invoiceList([720,720]),'ready',1440),
 hadar:initial('בית הדר',invoiceList([11700,780],['עבודות','דמי שירות']),'conflict',0)
}}
let accounts=fresh(),active='garden',tab='flow',policy={max:6,gap:3,paused:false};
const statuses={ready:'מוכן לשיחה',conflict:'בדיקת התאמה',promise:'הבטחה לתשלום',reply:'התקבלה תשובה',claimed:'טענת תשלום',dispute:'מחלוקת',form:'מעקב הרשאה',callback:'שיחה שתואמה',retry:'ניסיון חוזר',limit:'מוצו הניסיונות',stop:'בקשת הפסקה',closed:'החשבוניות הוסדרו',partial:'יתרה השתנתה',wrong:'איש קשר לבדיקה',office:'בטיפול המשרד'};
const choices=[['promise','״אעביר ביום חמישי״'],['claimed','״כבר שילמתי״'],['dispute','״החיוב הזה שגוי״'],['form','״שלחו לי טופס הרשאה״'],['callback','״תחזרו אליי״'],['wrong','״אני כבר לא בוועד״'],['stop','״תפסיקו להתקשר״'],['retry','אין מענה']];
const titles={flow:'טיפול',journal:'שיחות ויומן',next:'פעולות עתידיות',invoices:'חשבוניות'};
const cur=()=>accounts[active],bal=a=>a.inv.reduce((n,r)=>n+r.balance,0);
function log(a,title,body=''){a.history.unshift({date:a.date,title,body})}
function notify(text){$('notice').textContent=text}
function canCall(a){return ['ready','retry','callback'].includes(a.state)&&!a.paused&&!policy.paused}
function schedule(a){
 if(a.state==='ready')return {date:a.date,time:a.slot,kind:'call',text:'שיחת היכרות ובירור חשבוניות שירות'};
 if(a.state==='retry'||a.state==='callback')return {date:a.override?.date||nextOpen(a.date,policy.gap),time:a.override?.time||'16:00',kind:'call',text:a.state==='retry'?'ניסיון '+(a.attempts+1)+' מתוך '+policy.max:'שיחה לבקשת הלקוח'};
 if(a.state==='promise')return {date:shift(a.due,1),time:'',kind:'check',text:'בדיקת החשבוניות בפריוריטי לאחר המועד שהובטח'};
 return null;
}
function summary(a){
 const d=schedule(a);
 if(d?.kind==='call'&&(a.paused||policy.paused))return 'החיוג מושהה. המועד נשמר בכרטיס.';
 if(d)return d.text+' · '+dateLabel(d.date)+(d.time?' · '+d.time:'');
 if(a.formResponse)return 'טופס חתום נקלט. המשרד מוודא שההרשאה אושרה לפני הפעלתה.';
 return ({conflict:'בדיקת משרד לפני כל פנייה. חשבונית עבודות ויתרת כרטסת אפס.',reply:'אחראית הגבייה בודקת את האסמכתה מול החשבוניות.',claimed:'ממתינים לאסמכתה ולהתאמה. רצף החיוג הושהה.',dispute:'משימת משרד עם סיכום המחלוקת. רצף החיוג נעצר.',form:'המשרד עוקב אחרי קליטת הרשאה לחיובים השוטפים. חוב קודם מטופל בנפרד.',wrong:'המשרד מאמת איש קשר חדש לפני מסירת מידע כספי.',limit:'התיק עבר למשרד לאחר שמוצתה מכסת הניסיונות.',stop:'בקשת ההפסקה מתועדת. אין פנייה אוטומטית נוספת.',closed:'יתרת החשבוניות שנבחרו היא אפס. המעקב הושלם.',partial:'יתרה חלקית נותרה פתוחה. המשרד בודק אותה לפני המשך טיפול.',office:'המשרד בודק ומחליט על הצעד הבא.'})[a.state];
}
function button(action,label,cls='btn'){return '<button class="'+cls+'" data-act="'+action+'">'+esc(label)+'</button>'}
function renderReport(){
 const items=Object.entries(accounts);
 const open=items.reduce((n,[,a])=>n+bal(a),0);
 const promised=items.filter(([,a])=>a.state==='promise'&&a.due<='2026-12-17').reduce((n,[,a])=>n+bal(a),0);
 const rows=items.map(([id,a])=>{
  const note=a.state==='promise'?'התחייבות ליום '+dateLabel(a.due):statuses[a.state];
  const next=schedule(a);
  const action=a.state==='conflict'?'הנהלת חשבונות בודקת פער בכרטסת':a.state==='promise'?'כספים יבדקו את החשבוניות לאחר המועד':next?.kind==='call'?'שיחה מתוכננת ליום '+dateLabel(next.date):summary(a);
  return '<button class="reportRow" data-case="'+id+'"><strong>'+a.name+'</strong><bdi>'+money(bal(a))+'</bdi><span>'+esc(note)+'</span><small>'+esc(action)+'</small><i aria-hidden="true">←</i></button>';
 }).join('');
 $('report').innerHTML='<div class="memohead"><div><small>הובטח עד חמישי · 17.12</small><strong>'+amount(promised)+'</strong></div><div><small>יתרה פתוחה בכל התיקים</small>'+amount(open)+'</div></div><div class="reportRows">'+rows+'</div>';
}
$('report').onclick=e=>{
 const b=e.target.closest('[data-case]');if(!b)return;
 active=b.dataset.case;tab='flow';render();$('card').setAttribute('tabindex','-1');$('card').focus({preventScroll:true});$('card').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
function render(){
 renderReport();
 const a=cur(),all=Object.values(accounts),total=all.reduce((n,x)=>n+bal(x),0),review=all.filter(x=>x.review).reduce((n,x)=>n+bal(x),0);
 $('kpis').innerHTML=[['יתרה פתוחה בחשבוניות',total],['הוסדר בחשבוניות',18600-total],['מתוך הפתוח, בבירור',review]].map(([k,v],i)=>'<button data-kpi="'+i+'"><small>'+k+'</small>'+amount(v)+'</button>').join('');
 $('accounts').innerHTML=Object.entries(accounts).map(([k,x])=>'<button class="acct" data-id="'+k+'" aria-pressed="'+(k===active)+'"><b>'+x.name+'</b><small>'+statuses[x.state]+' · <bdi>'+money(bal(x))+'</bdi></small></button>').join('');
 $('globalBtn').textContent=policy.paused?'חידוש החיוג הכללי':'השהיית כל החיוגים';
 const scope=active==='hadar'?'שירות ועבודות':'חוזה שירות';
 const facts=[['יתרת חשבוניות',amount(bal(a))],['יתרת כרטסת בדוגמה',amount(a.ledger)],['מסמכים',a.inv.length+' חשבוניות'],['גיל הפיגור הוותיק',bal(a)?Math.max(...a.inv.filter(r=>r.balance).map(r=>Math.floor((Date.parse(a.date)-Date.parse(r.due))/msDay)))+' ימים':'—']];
 let body='<div class="custtop"><div><span class="over">'+scope+'</span><h3>'+a.name+'</h3></div><span class="pill '+(a.review?'warn':'')+'">'+statuses[a.state]+'</span></div><div class="facts">'+facts.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>';
 body+='<div class="tabs" aria-label="תצוגת כרטיס">'+Object.entries(titles).map(([k,t])=>'<button class="tab" data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+t+'</button>').join('')+'</div>';
 if(tab==='flow'){
 body+='<div class="stage"><h4>'+(['ready','retry','callback'].includes(a.state)?'הפעולה הבאה':statuses[a.state])+'</h4><p>'+esc(summary(a))+'</p>';
 if(canCall(a))body+=a.choice?'<h4>מה קרה בשיחה?</h4><div class="options">'+choices.map(([k,t])=>button('answer-'+k,t,'option')).join('')+'</div>':button('call',a.state==='ready'?'הדמיית שיחה עם ירדן':'הדמיית השיחה במועד שנקבע','primary');
 if(['promise','claimed','form'].includes(a.state))body+=button('reply',a.state==='form'?'הדמיית תשובה במייל עם טופס':'הדמיית תשובה עם אסמכתה','primary');
 if(['promise','claimed','reply','partial'].includes(a.state)&&!a.formResponse)body+=' '+button('verify','בדיקת חשבוניות לדוגמה');
 if(a.state==='dispute'||a.state==='wrong'||a.state==='limit'||a.state==='conflict'||a.state==='office'||a.formResponse)body+=button('manual','פתיחת טיפול ידני','primary');
 body+='</div>';if(a.history.length)body+='<div class="active-info"><small class="muted">עדכון אחרון</small><p>'+esc(a.history[0].title)+'</p></div>';
 }else if(tab==='invoices'){body+='<div class="tablewrap"><table><thead><tr><th>חשבונית</th><th>סוג</th><th>פירעון</th><th>סכום</th><th>פתוח</th></tr></thead><tbody>'+a.inv.map(r=>'<tr><td><bdi>'+r.ref+'</bdi></td><td>'+r.kind+'</td><td><bdi>'+day(r.due)+'</bdi></td><td>'+amount(r.total)+'</td><td>'+amount(r.balance)+'</td></tr>').join('')+'</tbody></table></div>'}
 else if(tab==='journal'){body+='<h4>שיחות קודמות ותכתובות</h4>'+(a.lastCall?'<p class="small">תוצאת השיחה האחרונה: '+esc(a.lastCall)+'</p>':'<p class="small">טרם תועדה שיחה בתיק הזה.</p>')+(a.lastCall&&a.lastCall!=='אין מענה'?button('record','האזנה לקטע דוגמה ותמלול'):'')+a.history.map(e=>'<div class="event"><small>'+dateLabel(e.date)+'</small><div><strong>'+esc(e.title)+'</strong><p>'+esc(e.body)+'</p></div></div>').join('')}
 else {const sc=schedule(a);body+='<div class="stage"><h4>'+(sc?(sc.kind==='call'?'שיחה מתוכננת':'בדיקה מתוכננת'):'אין חיוג מתוכנן')+'</h4><p>'+esc(summary(a))+'</p>'+(sc?.kind==='call'?button('reschedule','שינוי מועד'):'')+'</div>'}
 body+='<div class="manual">'+button('manual','פנייה ידנית ותיעוד')+(['ready','retry','callback'].includes(a.state)?button('pause',a.paused?'חידוש חיוג לתיק':'השהיית חיוג לתיק'):'')+'</div>';
 $('card').innerHTML=body;
}
function answer(k){
 const a=cur();if(!a.choice||!canCall(a))return;const sc=schedule(a);a.date=sc.date;a.slot=sc.time||'16:00';a.choice=false;a.override=null;a.state=k;a.lastCall=k==='retry'?'אין מענה':choices.find(x=>x[0]===k)[1];
 log(a,k==='retry'?'ניסיון חיוג ללא מענה':'שיחה עם ירדן · '+a.lastCall,'מועד השיחה '+a.slot+' · הדמיה');
 if(k==='retry'){a.attempts++;if(a.attempts>=policy.max){a.state='limit';a.review=true;log(a,'הועבר למשרד','מוצתה מכסת הניסיונות. נוצרה התראה פנימית.')} }
 else if(k==='promise'){
 let diff=(4-weekday(a.date)+7)%7;a.due=shift(a.date,diff);log(a,'נקבע מעקב אחר הבטחה ליום '+dateLabel(a.due),'בדיקת החשבוניות נקבעה ליום שלאחר המועד.');
 log(a,'וואטסאפ · נמסר בדוגמה','שלום, בהמשך לשיחתנו מצורף קישור אישי לאפשרויות התשלום עבור החשבוניות שסיכמנו עליהן.');
 log(a,'מייל · נשלח בדוגמה','קישור לאפשרויות תשלום נשלח לכתובת שאושרה בשיחה. אין אישור קריאה.');
 }else if(k==='callback'){a.override={date:nextOpen(a.date,1),time:'17:00'};log(a,'אושר מועד לשיחה חוזרת',dateLabel(a.override.date)+' · 17:00')}
 else if(k==='form')log(a,'טופס הרשאה נשלח במייל בדוגמה','הלקוחה ביקשה טופס לחיובים השוטפים. המשרד יבדוק אם ההרשאה נקלטה.');
 else {a.review=k!=='stop';log(a,k==='stop'?'בקשת הפסקה נשמרה':'נפתחה משימה למשרד',k==='claimed'?'נשלח בדוגמה קישור להעלאת אסמכתה. היתרה נשארה פתוחה.':summary(a))}
 notify('הכרטיס והתור עודכנו לפי תשובת הלקוח.');render();
}
$('teamBtn').onclick=()=>{
 const rows=Object.entries(accounts);
 const upcoming=rows.map(([id,a])=>({id,a,sc:schedule(a)})).filter(x=>x.sc).sort((a,b)=>(a.sc.date+a.sc.time).localeCompare(b.sc.date+b.sc.time));
 const past=rows.flatMap(([id,a])=>a.history.filter(e=>e.title.startsWith('שיחה עם')||e.title==='ניסיון חיוג ללא מענה').map(e=>({id,a,e}))).sort((a,b)=>b.e.date.localeCompare(a.e.date));
 const go=(id,which)=>'<button class="linkbtn" data-open="'+id+'" data-view="'+which+'">'+accounts[id].name+'</button>';
 modal('יומן הצוות','<h4>פעולות עתידיות</h4>'+(upcoming.map(x=>'<div class="schedule"><div>'+go(x.id,'next')+'<p>'+esc(summary(x.a))+'</p></div></div>').join('')||'<p>אין פעולות מתוזמנות.</p>')+'<h4>שיחות קודמות</h4>'+(past.map(x=>'<div class="event"><small>'+dateLabel(x.e.date)+'</small><div>'+go(x.id,'journal')+'<p>'+esc(x.e.title)+'</p></div></div>').join('')||'<p>השיחות שתדמו יופיעו כאן.</p>'));
};
$('dialogBody').addEventListener('click',e=>{const el=e.target.closest('[data-open]');if(el){active=el.dataset.open;tab=el.dataset.view;dismiss();render()}});
function modal(title,content){$('dialogBody').innerHTML='<h3 id="dialogTitle">'+title+'</h3>'+content;$('dialog').showModal()}
function dismiss(){$('dialog').close()}
$('closeDialog').onclick=dismiss;
$('dialog').addEventListener('close',()=>{const a=$('dialog').querySelector('audio');if(a)a.pause()});
function act(k){
 const a=cur();if(k.startsWith('answer-'))return answer(k.slice(7));
 if(k==='call'&&canCall(a)){a.choice=true;notify('בחרו את תוצאת השיחה.')}
 if(k==='pause'){a.paused=!a.paused;a.choice=false;log(a,a.paused?'המשרד השהה את החיוג':'המשרד חידש את החיוג');notify('הגדרת התיק עודכנה.')}
 if(k==='reply'){a.formResponse=a.state==='form';a.state='reply';a.review=true;a.date=shift(a.date,1);log(a,a.formResponse?'התקבל מייל עם טופס חתום':'התקבלה אסמכתה בוואטסאפ',a.formResponse?'הטופס הועבר למשרד לאימות הקליטה.':'התשובה שויכה לכרטיס. נדרשת התאמה לחשבוניות.');notify('התקבלה תשובה. החיוג הושהה.');}
 if(k==='record'){modal('פתיחת שיחה בקולה של ירדן','<p>כך ירדן פותחת את שיחת ההדגמה ומוודאת עם מי היא מדברת. השיחה שבחרתם נרשמת כהדמיה ביומן.</p><audio controls src="yarden-excerpt.mp3?v=thursday4"></audio><p>ירדן: ״שלום, מדברת ירדן מצמרת מעליות. אני מדברת עם רונית?״</p>');return}
 if(k==='verify'){
 modal('בדיקת החשבוניות בפריוריטי','<p>בחרו איזו תוצאה מחזיר מקור הנתונים בדוגמה. רק תשובה מלאה על החשבוניות שנבחרו מעדכנת את היתרה.</p><div class="dialogactions">'+button('settled','החשבוניות הוסדרו','primary')+button('part','חצי מהיתרה הוסדר')+button('stale','המקור אינו עדכני')+'</div>');return
 }
 if(['settled','part','stale'].includes(k)){
 if(a.state==='promise')a.date=shift(a.due,1);
 if(k==='stale'){a.state='office';a.review=true;log(a,'הבדיקה לא הושלמה','הנתון הקודם נשמר. התיק ממתין למקור עדכני.')}
 else{const was=bal(a);a.inv.forEach(r=>r.balance=k==='part'?Math.ceil(r.balance/2):0);a.ledger-=was-bal(a);a.state=k==='part'?'partial':'closed';a.review=k==='part';log(a,k==='part'?'יתרה חלקית נותרה פתוחה':'כל החשבוניות שנבדקו הוסדרו','יתרת החשבוניות כעת '+money(bal(a))+'. זיכוי או התאמה יכולים להסביר סגירה.')}
 dismiss();notify('תוצאת הבדיקה עודכנה בכרטיס ובמבט הכללי.')}
 if(k==='reschedule'){
 const sc=schedule(a);modal('שינוי מועד שיחה','<form id="plan"><label>תאריך <input required id="newDate" type="date" min="'+a.date+'" value="'+sc.date+'"></label><label>שעה בישראל <input required id="newTime" type="time" min="16:00" max="17:59" value="'+sc.time+'"></label><p>חלון הדוגמה הוא א׳–ה׳ בין 16:00 ל־18:00.</p><p id="planError" role="status"></p><button class="primary">שמירת מועד</button></form>');$('plan').onsubmit=e=>{e.preventDefault();const d=$('newDate').value,h=$('newTime').value;if(weekday(d)>4||d<a.date||(d===a.date&&h<a.slot)){ $('planError').textContent='בחרו יום עבודה ומועד שאינו קודם לשעה שכבר תועדה בתיק.';return}a.override={date:d,time:h};if(a.state==='ready')a.state='callback';log(a,'המשרד שינה את מועד השיחה',dateLabel(d)+' · '+h);dismiss();notify('המועד עודכן.');render()};return}
 if(k==='manual'){
 modal('פנייה ידנית ותיעוד','<p>בחרו ערוץ וערכו את הטיוטה. אפשר לשמור תיעוד בכרטיס ההדגמה.</p><label>ערוץ <select id="channel"><option>וואטסאפ</option><option>מייל</option><option>טלפון</option><option>הערה פנימית</option></select></label><textarea id="draft" aria-label="נוסח לפנייה או הערה"></textarea><div class="dialogactions">'+button('note','שמירת תיעוד בכרטיס','primary')+'</div>');
 function setDraft(){const ch=$('channel').value;$('draft').value=ch==='הערה פנימית'?'נדרש בירור בתיק '+a.name+'.':ch==='טלפון'?'תיעוד שיחה ידנית עם '+a.name+': ':a.state==='stop'?'בקשת הפסקת הפניות תועדה.':'שלום, כאן צוות הגבייה. בהמשך לבירור לגבי '+a.name+', נשמח לוודא מה כבר הועבר ומה עוד דרוש לטיפול.'}
 $('channel').onchange=setDraft;setDraft();return}
 if(k==='note'){const v=$('draft').value.trim();if(!v){$('draft').focus();return}log(a,'תיעוד ידני · '+$('channel').value,v);dismiss();tab='journal';notify('התיעוד נשמר בכרטיס בדפדפן.')}
 render();
}
$('accounts').onclick=e=>{const el=e.target.closest('[data-id]');if(el){active=el.dataset.id;tab='flow';notify('');render()}};
document.addEventListener('click',e=>{const btn=e.target.closest('[data-act],[data-tab]');if(!btn)return;if(btn.dataset.tab){tab=btn.dataset.tab;render()}else act(btn.dataset.act)});
$('kpis').onclick=e=>{
 const b=e.target.closest('[data-kpi]');if(!b)return;
 const i=+b.dataset.kpi, info=[['יתרה פתוחה בחשבוניות','כל יתרות החשבוניות הפתוחות בשלושת תיקי הדוגמה. נתון לפני בירורים.'],['הוסדר בחשבוניות','השינוי שאומת ביתרות החשבוניות מאז פתיחת הדמו. אימות תקבול בבנק נעשה בנפרד.'],['מתוך הפתוח, בבירור','החלק מהיתרה הפתוחה בתיקים שמחכים לבירור של המשרד.']][i];
 const rows=Object.entries(accounts).map(([id,a])=>({id,a,n:[bal(a),a.inv.reduce((n,r)=>n+r.total-r.balance,0),a.review?bal(a):0][i]})).filter(x=>x.n>0);
 modal(info[0],'<p>'+info[1]+'</p>'+(rows.map(x=>'<div class="schedule"><button class="linkbtn" data-open="'+x.id+'" data-view="invoices">'+x.a.name+'</button>'+amount(x.n)+'</div>').join('')||'<p>אין עדיין יתרות להצגה בקבוצה זו.</p>'));
};
$('globalBtn').onclick=()=>{policy.paused=!policy.paused;Object.values(accounts).forEach(a=>a.choice=false);notify(policy.paused?'כל החיוגים מושהים. בדיקות יתרה ממשיכות.':'החיוג חודש לתיקים שעומדים בתנאים.');render()};
$('policyBtn').onclick=()=>{modal('מדיניות החיוג בדוגמה','<p>התור משתמש בשעון ישראל, בימים א׳–ה׳ ובחלון 16:00–18:00. אפשר לשנות את הרווח בין ניסיונות ואת המכסה.</p><form id="settings"><label>מכסת ניסיונות ללא מענה <input type="number" id="max" min="1" max="20" required value="'+policy.max+'"></label><label>ימים בין ניסיונות <input type="number" id="gap" min="1" max="14" required value="'+policy.gap+'"></label><button class="primary">שמירת מדיניות</button></form>');$('settings').onsubmit=e=>{e.preventDefault();policy.max=+$('max').value;policy.gap=+$('gap').value;for(const a of Object.values(accounts)){if(a.state==='retry'&&a.attempts>=policy.max){a.state='limit';a.review=true;a.choice=false;log(a,'מכסת הניסיונות מוצתה לפי המדיניות החדשה')}}dismiss();notify('המדיניות עודכנה בתור הדוגמה.');render()}};
$('reset').onclick=()=>{accounts=fresh();active='garden';policy={max:6,gap:3,paused:false};tab='flow';notify('שלושת תיקי הדוגמה אופסו.');render()};
// Open on the Monday afternoon shown in the film. Use the same transitions as an interactive call.
function showMonday(){
 accounts=fresh();policy={max:6,gap:3,paused:false};
 for(const [id,outcome] of [['garden','promise'],['cedar','retry']]){
  active=id;cur().choice=true;answer(outcome);
 }
 active='garden';tab='flow';notify('מוצג מצב התיקים לאחר השיחות ביום שני.');render();
}
$('snapshot').onclick=showMonday;showMonday();

function seekFromLink(){
 const query=new URLSearchParams(location.search),raw=query.get('t');if(raw!==null||query.get('film')==='full')selectFilm(query.get('film')==='short'?'short':'long');if(raw===null)return;
 const sec=Number(raw);if(!Number.isFinite(sec)||sec<0)return;
 const seek=()=>{showVideo();movie.currentTime=Math.min(sec,Math.max(0,movie.duration-.25))};
 if(movie.readyState>=1)seek();else movie.addEventListener('loadedmetadata',seek,{once:true});
}
seekFromLink();
