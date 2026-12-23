const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s)
const teen=[['«Я вроде со всеми, но как будто отдельно»','Иногда кажется, что в компании тебя не замечают. Здесь можно спросить, как тебя видят другие, и сравнить это со своими догадками.'],['«Говорю, что всё ок, хотя обидно»','Можно попробовать сказать о том, что задело, прямо во время разговора. Ведущие помогут найти слова.'],['«Боюсь, что меня засмеют»','Сначала можно слушать. Когда кто-то заговорит о знакомом тебе страхе, первым шагом может стать простое «у меня тоже так».']]
const adult=[['После школы всё чаще один','В группе можно узнать, что мешает присоединиться к разговору, и попробовать самому начать общение со сверстниками.'],['Любой вопрос заканчивается ссорой','В разговоре с ровесниками подростку бывает проще заметить, что за злостью стоит обида, и сказать о ней словами.'],['Трудно сказать друзьям «нет»','В группе можно выразить несогласие и увидеть, как другие на него откликаются. Этот опыт может пригодиться и за пределами встреч.']]
const keys=['line','line2','lead','familiar'],initial=keys.map(k=>$('#'+k).textContent)
let parentMode=false
const teenBenefit=$('#benefit').textContent
function render(i){
 $('#benefit').textContent=i?'Подросток слышит, как его слова воспринимают сверстники. Если обычно он молчит, когда с ним не согласны, то на встрече может попробовать отстоять своё мнение и увидеть, как на это откликнутся другие.':teenBenefit
 parentMode=!!i
 $('#invite span').textContent=parentMode?'Предложить подростку':'Показать родителям'
 $('#invite-status').textContent=''
 $('#invite-url').hidden=true
 all("[data-parent-only]").forEach(item=>{item.hidden=!parentMode})
 all("[data-teen-only]").forEach(item=>{item.hidden=parentMode})
 const data=i?['Как помочь','быть','Психодинамическая группа для подростков. В общении со сверстниками подросток может лучше понять свои чувства и попробовать по-новому строить отношения.','Что вы замечаете?']:initial
 keys.forEach((k,j)=>$('#'+k).textContent=data[j])
 all('.switch button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 $('.examples').innerHTML=(i?adult:teen).map(([title,p])=>'<article><h3>'+title+'</h3><p>'+p+'</p></article>').join('')
}
all('.switch button').forEach((b,i)=>b.onclick=()=>render(i))
render(new URLSearchParams(location.search).get('for')==='parent'?1:0)

$('#invite').onclick=async()=>{
 const recipient=parentMode?'teen':'parent'
 const link=new URL(location.href)
 link.search='?for='+recipient
 link.hash=''
 const url=link.href
 const status=$('#invite-status'),field=$('#invite-url')
 field.hidden=true
 status.textContent=''
 if(navigator.share){
  try{
   await navigator.share({title:'Свои — группа для подростков',url})
   return
  }catch(error){if(error.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(url)
  status.textContent=parentMode?'Ссылка для подростка скопирована. Вставьте её в сообщение.':'Ссылка для родителей скопирована. Вставь её в сообщение.'
 }catch{
  status.textContent='Ссылку можно скопировать вручную.'
  field.value=url
  field.hidden=false
  field.focus()
  field.select()
 }
}
const dialog=$('dialog'),topic=$('select'),message=$('textarea'),statusText=$('output')
// Public username only. Enable after a verified round trip with both hosts.
const telegramBot = ''
function telegramURL(name,parent,index){
 if(!/^[a-z][a-z0-9_]{1,28}bot$/i.test(name) || !Number.isInteger(index) || index<0 || index>5) return ''
 return 'https://t.me/'+name+'?start='+(parent?'parent':'teen')+'_'+index
}
function fill(){
 const url=telegramURL(telegramBot,parentMode,topic.selectedIndex)
 if(url){
  $('#telegram').href=url
  $('#telegram-box').hidden=false
  $('dialog > p').textContent='Выберите тему. Можно воспользоваться примером или написать свой вопрос в Telegram.'
  $('#copy').className='plain'
  $('#share').hidden=true
 }
 const questions=[parentMode?'Можно ли познакомиться с ведущими вместе с подростком до принятия решения?':'Можно ли сначала познакомиться с ведущими и потом решить, хочу ли я участвовать?','Кто ведёт группу? Расскажите, пожалуйста, о подготовке ведущих в групповой терапии и опыте работы с подростками.','Для какого возраста группа? Где проходят встречи, сколько они стоят и как оплачиваются пропуски?','Что остаётся между участниками группы, а что и в каких случаях вы рассказываете родителям?','Как проходит предварительное собеседование с родителями и как на него записаться?']
 message.value=questions[topic.selectedIndex]?'Здравствуйте! Меня интересует группа «Свои». '+questions[topic.selectedIndex]:''
 statusText.textContent=''
}
topic.onchange=fill
message.oninput=()=>statusText.textContent=''
all('.ask').forEach(b=>b.onclick=()=>{topic.selectedIndex=Number(b.dataset.topic||0);fill();dialog.showModal()})
$('.close').onclick=()=>dialog.close()
$('#share').hidden=!navigator.share
async function send(share){
 const text=message.value.trim()
 if(!text){statusText.textContent='Сначала напиши вопрос.';message.focus();return}
 try{
 if(share)await navigator.share({text})
 else{await navigator.clipboard.writeText(text);statusText.textContent='Скопировано. Теперь вставь текст в чат с ведущими.'}
 }catch(e){if(e.name!=='AbortError'){message.focus();message.select();statusText.textContent='Скопируй выделенный текст вручную.'}}
}
$('#share').onclick=()=>send(true)
$('#copy').onclick=()=>send(false)
function toggle(){ $('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open')) }
$('#menu').onclick=toggle
$('header').addEventListener('click',e=>{if(!e.target.closest('#menu')&&$('nav').classList.contains('open'))toggle()})

const cloudObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(entry.intersectionRatio < .4) continue
  entry.target.classList.add('arrived')
  cloudObserver.unobserve(entry.target)
 }
},{threshold:.4}) : null
all('img.smile').forEach(image=>{
 const brand=image.closest('.brand')
 const cloud=document.createElement(brand?'span':'button')
 cloud.className='smile'
 cloud.style.setProperty('--size',image.getAttribute('width')+'px')
 if(!brand){
  cloud.type='button'
  cloud.setAttribute('aria-label','Подмигнуть облачком')
 }
 cloud.append($('#cloud-art').content.cloneNode(true))
 image.replaceWith(cloud)
 cloudObserver?.observe(cloud)
 let timer
 ;(brand || cloud).addEventListener('click',()=>{
  clearTimeout(timer)
  cloud.classList.add('wink')
  timer=setTimeout(()=>cloud.classList.remove('wink'),340)
 })
})
// The future booking handler should dispatch only after the server confirms receipt.
dialog.addEventListener('application-confirmed',()=>dialog.classList.add('confirmed'))
dialog.addEventListener('close',()=>dialog.classList.remove('confirmed'))
