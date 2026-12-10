const form=document.querySelector('#claim-form');
const panels=[...document.querySelectorAll('.form-step')];
const titles=['Aksaklık türünü seçin','Uçuş bilgileri','Sizi nasıl bulabiliriz?','Belgelerinizi ekleyin','Başvurunuzu gözden geçirin'];
const progress=document.querySelector('#progress-bar');
const count=document.querySelector('#step-count');
const title=document.querySelector('#form-step-title');
const back=document.querySelector('#back-button');
const next=document.querySelector('#next-button');
const submit=document.querySelector('#submit-button');
const error=document.querySelector('#submit-error');
const files=document.querySelector('#documents');
let current=0;
document.querySelector('#year').textContent=new Date().getFullYear();

document.addEventListener('mousedown',event=>{
  if(event.button!==0)return;
  if(event.target.closest('input,textarea,select,button,label,[contenteditable="true"]'))return;
  event.preventDefault();
});

const airportList=document.querySelector('#airports');
for(const [code,name,country] of window.AEROPAX_AIRPORTS||[]){
  const option=document.createElement('option');
  option.value=`${code} — ${name} (${country})`;
  airportList.append(option);
}

function showStep(index){
  current=index;
  panels.forEach((panel,i)=>panel.classList.toggle('active',i===index));
  title.textContent=titles[index];
  count.innerHTML=`0${index+1} <i>/ 05</i>`;
  progress.style.width=`${(index+1)*20}%`;
  back.hidden=index===0;
  next.hidden=index===panels.length-1;
  submit.hidden=index!==panels.length-1;
  error.textContent='';
  if(index===panels.length-1)renderSummary();
}
function clearErrors(){
  document.querySelectorAll('.field-error').forEach(el=>el.textContent='');
  document.querySelectorAll('.invalid').forEach(el=>el.classList.remove('invalid'));
}
function markInvalid(field,message){
  field.classList.add('invalid');
  const errorEl=field.closest('.field')?.querySelector('.field-error');
  if(errorEl)errorEl.textContent=message;
}
function validateStep(index){
  clearErrors();
  if(index===0){
    const issue=form.elements.issue.value;
    if(!issue){document.querySelector('[data-error="issue"]').textContent='Lütfen aksaklık türünü seçin.';return false;}
    if(['Uçuş iptali','Uçuş gecikmesi (3+ saat)'].includes(issue)&&!form.elements.disruptionCause.value){markInvalid(form.elements.disruptionCause,'Lütfen havayolunun bildirdiği nedeni seçin.');return false;}
    if(issue==='Overbooking / uçağa kabul edilmeme'&&!form.elements.deniedReason.value){markInvalid(form.elements.deniedReason,'Lütfen duruma en yakın nedeni seçin.');return false;}
  }
  if(index===1){
    const names=['airline','flightNumber','departureDate','departureAirport','arrivalAirport','scheduledArrival'];
    let ok=true;
    for(const name of names){const field=form.elements[name];if(!field.value.trim()){markInvalid(field,'Bu alanı doldurun.');ok=false;}}
    const from=form.elements.departureAirport,to=form.elements.arrivalAirport;
    if(from.value.trim()&&to.value.trim()&&from.value.trim().toLocaleLowerCase('tr')===to.value.trim().toLocaleLowerCase('tr')){markInvalid(to,'Kalkış ve varış havalimanları farklı olmalı.');ok=false;}
    const flightNumber=form.elements.flightNumber;
    if(flightNumber.value.trim()&&!/^[A-Za-z0-9]{1,3}\s?-?\d{1,4}[A-Za-z]?$/.test(flightNumber.value.trim())){markInvalid(flightNumber,'Sefer numarasını X1234, Y1234 veya TK 1234 biçiminde yazın.');ok=false;}
    for(const name of ['departureDate','scheduledArrival','actualArrival']){
      const field=form.elements[name];
      if(field.value&&!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/.test(field.value)){markInvalid(field,'Yılı 4 haneli olacak şekilde tarihi yeniden girin.');ok=false;}
    }
    const issue=form.elements.issue.value;
    if(issue==='Bağlantılı uçuş kaçırma'&&!form.elements.connectionAirport.value.trim()){markInvalid(form.elements.connectionAirport,'Aktarma havalimanını belirtin.');ok=false;}
    return ok;
  }
  if(index===2){
    const required=['fullName','email','phone','location','passengers'];let ok=true;
    for(const name of required){const field=form.elements[name];if(!field.value.trim()){markInvalid(field,'Bu alanı doldurun.');ok=false;}}
    const email=form.elements.email;
    if(email.value.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)){markInvalid(email,'Geçerli bir e-posta adresi yazın.');ok=false;}
    return ok;
  }
  if(index===3){
    const chosen=[...files.files];
    if(chosen.some(file=>file.size>10*1024*1024)){document.querySelector('[data-error="consent"]').textContent='Her dosya en fazla 10 MB olabilir.';return false;}
    if(chosen.some(file=>!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type))){document.querySelector('[data-error="consent"]').textContent='Lütfen PDF, JPG, PNG veya WEBP dosyası seçin.';return false;}
    if(!form.elements.truthful.checked||!form.elements.privacyConsent.checked){document.querySelector('[data-error="consent"]').textContent='Devam etmek için beyan ve KVKK kutularını işaretleyin.';return false;}
  }
  return true;
}
function renderSummary(){
  const data=new FormData(form);
  const issue=data.get('issue');
  const rows=[['Sorun türü',issue],['Havayolu / sefer',`${data.get('airline')} · ${data.get('flightNumber')}`],['Uçuş rotası',`${data.get('departureAirport')} → ${data.get('arrivalAirport')}`],['Kalkış tarihi',data.get('departureDate')],['Planlanan varış',data.get('scheduledArrival')],['Gerçek varış',data.get('actualArrival')||'Belirtilmedi']];
  if(data.get('incidentSummary')?.trim())rows.push(['Olay özeti',data.get('incidentSummary').trim()]);
  if(['Uçuş iptali','Uçuş gecikmesi (3+ saat)'].includes(issue))rows.push(['Bildirilen aksaklık nedeni',form.elements.disruptionCause.selectedOptions[0]?.textContent||'—']);
  if(issue==='Uçuş iptali'&&form.elements.cancelNotice.value)rows.push(['İptal bildirim zamanı',form.elements.cancelNotice.selectedOptions[0]?.textContent]);
  if(issue==='Overbooking / uçağa kabul edilmeme')rows.push(['Uçağa kabul edilmeme nedeni',form.elements.deniedReason.selectedOptions[0]?.textContent||'—']);
  if(issue==='Bağlantılı uçuş kaçırma')rows.push(['Aktarma havalimanı',data.get('connectionAirport')]);
  rows.push(['Yolcu',data.get('fullName')],['E-posta',data.get('email')],['Telefon',data.get('phone')],['Şehir / ülke',data.get('location')],['Yolcu sayısı',data.get('passengers')],['Ekli dosya',files.files.length?[...files.files].map(f=>f.name).join(', '):'Henüz dosya eklenmedi']);
  document.querySelector('#application-summary').replaceChildren(...rows.map(([label,value])=>{const row=document.createElement('div');row.className='summary-row';const left=document.createElement('span');left.textContent=label;const right=document.createElement('b');right.textContent=value||'—';row.append(left,right);return row;}));
}
next.addEventListener('click',()=>{if(validateStep(current)){showStep(current+1);document.querySelector('.form-shell').scrollIntoView({behavior:'smooth',block:'start'});}});
back.addEventListener('click',()=>showStep(current-1));
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!validateStep(3))return;
  submit.disabled=true;submit.innerHTML='Gönderiliyor…';error.textContent='';
  try{
    const response=await fetch('/api/claims',{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});
    if(!response.ok)throw new Error(response.status===404?'Başvuru servisi henüz bağlanmadı. Site yayına alınmadan önce kayıt ve e-posta servisi yapılandırılmalı.':'Başvurunuz gönderilemedi. Lütfen daha sonra tekrar deneyin.');
    const result=await response.json();
    const confirmation=document.querySelector('#success-state p');
    confirmation.textContent=result.emailSent?'Başvurunuz bize ulaştı. Süreçle ilgili bilgilendirmeyi paylaştığınız e-posta adresi üzerinden ileteceğiz.':'Başvurunuz güvenli biçimde kaydedildi. E-posta bildirimleri şu anda yapılandırılmadığı için AEROPAX ekibinin başvuruları takip etmesi adına sunucu ayarlarının tamamlanması gerekir.';
    form.hidden=true;document.querySelector('.form-footer').hidden=true;document.querySelector('.form-footnote').hidden=true;document.querySelector('.progress-track').hidden=true;document.querySelector('.form-heading').hidden=true;document.querySelector('#success-state').hidden=false;
  }catch(err){error.textContent=err instanceof TypeError?'Bağlantı kurulamadı. Başvuru servisi çevrimdışı görünüyor; lütfen daha sonra tekrar deneyin.':err.message;}
  finally{submit.disabled=false;submit.innerHTML='Başvuruyu gönder <span>→</span>';}
});
files.addEventListener('change',()=>{const list=document.querySelector('#file-list');list.textContent=[...files.files].map(f=>f.name).join(' · ');});
const upload=document.querySelector('.upload-area');
for(const name of ['dragenter','dragover'])upload.addEventListener(name,e=>{e.preventDefault();upload.classList.add('dragover');});
for(const name of ['dragleave','drop'])upload.addEventListener(name,e=>{e.preventDefault();upload.classList.remove('dragover');});
upload.addEventListener('drop',e=>{if(e.dataTransfer.files.length){files.files=e.dataTransfer.files;files.dispatchEvent(new Event('change'));}});
const menu=document.querySelector('.menu-toggle');
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));document.querySelector('.nav-links').classList.toggle('open',!open);});
document.querySelectorAll('.nav-links a').forEach(link=>link.addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');document.querySelector('.nav-links').classList.remove('open');}));
showStep(0);

const issueRadios=[...form.querySelectorAll('input[name="issue"]')];
const issueDetails=document.querySelector('#disruption-details');
const causeField=document.querySelector('#cause-field');
const cancelNoticeField=document.querySelector('#cancel-notice-field');
const deniedReasonField=document.querySelector('#denied-reason-field');
const causeGuidance=document.querySelector('#cause-guidance');
const deniedGuidance=document.querySelector('#denied-guidance');
const connectionField=document.querySelector('#connection-airport-field');
function updateIssueDetails(){
  const issue=form.elements.issue.value;
  const cancellationOrDelay=['Uçuş iptali','Uçuş gecikmesi (3+ saat)'].includes(issue);
  const denied=issue==='Overbooking / uçağa kabul edilmeme';
  const connection=issue==='Bağlantılı uçuş kaçırma';
  issueDetails.hidden=!(cancellationOrDelay||denied);
  causeField.hidden=!cancellationOrDelay;
  cancelNoticeField.hidden=issue!=='Uçuş iptali';
  deniedReasonField.hidden=!denied;
  connectionField.hidden=!connection;
  if(!cancellationOrDelay)form.elements.disruptionCause.value='';
  if(issue!=='Uçuş iptali')form.elements.cancelNotice.value='';
  if(!denied)form.elements.deniedReason.value='';
  if(!connection)form.elements.connectionAirport.value='';
  causeGuidance.hidden=true;
  causeGuidance.textContent='';
  deniedGuidance.hidden=true;
  deniedGuidance.textContent='';
}
issueRadios.forEach(radio=>radio.addEventListener('change',updateIssueDetails));
document.querySelector('#disruption-cause').addEventListener('change',event=>{
  const extraordinary=['weather','air_traffic','external_strike','security','airspace'].includes(event.target.value);
  causeGuidance.hidden=!extraordinary;
  causeGuidance.textContent=extraordinary?'Bu neden mücbir/olağanüstü sebep sayılabilir. Havayolu sebep ile aksaklık arasındaki bağı ve aldığı makul önlemleri kanıtlarsa sabit tazminat hakkı doğmayabilir; kesin karar dosya özelinde verilir.':'';
});
document.querySelector('#cancel-notice-field select').addEventListener('change',event=>{
  if(event.target.value==='over14'){
    causeGuidance.hidden=false;
    causeGuidance.textContent='İptalin ne kadar önce bildirildiği ve sunulan alternatif uçuş, tazminat değerlendirmesini etkileyebilir.';
  }else if(!['weather','air_traffic','external_strike','security','airspace'].includes(form.elements.disruptionCause.value)){
    causeGuidance.hidden=true;
    causeGuidance.textContent='';
  }
});
document.querySelector('#denied-reason').addEventListener('change',event=>{
  const messages={
    overbooking:'Bu seçenek, fazla rezervasyon nedeniyle yolcunun iradesi dışında uçağa alınmaması durumudur.',
    no_show:'Uçağa yetişememe yolcu kaynaklıysa sabit tazminat hakkı genellikle doğmaz.',
    visa:'Vize veya seyahat belgesi eksikliği çoğunlukla yolcu kaynaklı değerlendirilir; sabit tazminat kapsamına girmeyebilir.',
    gate_closed:'Kapı erken kapandıysa check-in ve kapı kapanış saatlerini gösteren belgeler başvurunun incelenmesine yardımcı olur.'
  };
  deniedGuidance.textContent=messages[event.target.value]||'';
  deniedGuidance.hidden=!messages[event.target.value];
});
document.querySelector('#connection-airport-field input').required=false;

const calcRoute=document.querySelector('#calc-route');
const calcIssue=document.querySelector('#calc-issue');
const calcDistance=document.querySelector('#calc-distance');
const calcPassengers=document.querySelector('#calc-passengers');
const calcAmount=document.querySelector('#calc-amount');
const calcCaption=document.querySelector('#calc-caption');
const calcCard=document.querySelector('#calculator-result');
function updateEstimate(){
  const route=calcRoute.value,issue=calcIssue.value,distance=calcDistance.value;
  const passengerCount=Number(calcPassengers.value);
  document.querySelector('.calc-distance').hidden=route!=='international';
  calcCard.classList.toggle('not-fixed',issue==='baggage');
  if(issue==='baggage'){
    calcAmount.textContent='Sabit tutar yok';
    calcAmount.nextElementSibling.hidden=true;
    calcCaption.textContent='Bagaj başvuruları olayın koşullarına göre ayrıca değerlendirilir.';
  }else{
    calcAmount.nextElementSibling.hidden=false;
    const perPassenger=Number(route==='domestic'?'100':({short:'250',medium:'400',long:'600'}[distance]));
    calcAmount.textContent=`${perPassenger*passengerCount}${passengerCount===6?'+':''}`;
    calcCaption.textContent=`Kişi başı ${perPassenger} EUR · ${passengerCount===6?'6+':passengerCount} yolcu`;
  }
}
calcRoute.addEventListener('change',updateEstimate);
calcIssue.addEventListener('change',updateEstimate);
calcDistance.addEventListener('change',updateEstimate);
calcPassengers.addEventListener('change',updateEstimate);
updateEstimate();
document.querySelector('.calculator-cta').addEventListener('click',()=>{
  const issueMap={cancelled:'Uçuş iptali',delay:'Uçuş gecikmesi (3+ saat)',denied:'Overbooking / uçağa kabul edilmeme',connection:'Bağlantılı uçuş kaçırma',baggage:'Bagaj kaybı veya hasarı'};
  const choice=form.querySelector(`input[name="issue"][value="${issueMap[calcIssue.value]}"]`);
  if(choice){choice.checked=true;choice.dispatchEvent(new Event('change',{bubbles:true}));}
  form.elements.passengers.value=calcPassengers.value==='6'?'5+':calcPassengers.value;
});

