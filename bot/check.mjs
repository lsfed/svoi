import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {relay} from './relay.mjs'
const js=readFileSync(new URL('../main.js',import.meta.url),'utf8')
const url=runInNewContext(js.slice(js.indexOf('function telegramURL'),js.indexOf('function fill('))+';telegramURL')
assert.equal(url('',true,2),'')
assert.equal(url('abc_bot',false,1),'https://t.me/abc_bot?start=teen_1')
assert.equal(url('abc_bot',true,4),'https://t.me/abc_bot?start=parent_4')
const env={TEAM_CHAT:'-1',ALEXEY_ID:'11',OLGA_ID:'12'}
const db=new Map(),out=[]
db.put=db.set
const send=(to,text)=>out.push([to,text])
let i=0
const msg=(chat,from,text,id,now=100)=>relay({update_id:++i,message:{chat:{id:chat,type:chat<0?'supergroup':'private'},from:{id:from},text,reply_to_message:{message_id:id}}},env,db,send,now)
await msg(5,5,'/start teen_1')
await msg(6,6,'/start parent_4')
await msg(5,5,'вопрос один')
assert.match(out[2][1],/Подросток · Опыт/)
await msg(6,6,'вопрос два')
assert.match(out[4][1],/Родитель · Собеседование/)
i--
await msg(6,6,'вопрос два')
await msg(-1,11,'личная заметка',3)
await msg(-1,44,'/reply нет',3)
await msg(-2,11,'/reply нет',3)
assert.equal(out.length,6)
await msg(-1,12,'/reply да',3)
assert.deepEqual(out[6],[5,'Ольга · Свои\n\nда'])
await msg(-1,11,'/reply привет',5)
assert.equal(out[8][0],6)
await msg(5,5,'/stop')
await msg(-1,11,'/reply после отказа',3)
assert.equal(out.at(-1)[0],-1)
await msg(-1,11,'/reply просрочено',5,700000000)
assert.equal(out.at(-1)[0],-1)
assert.ok(!JSON.stringify([...db]).includes('вопрос один'))
console.log('OK')
