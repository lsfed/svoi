import { DurableObject } from 'cloudflare:workers'
import { relay } from './relay.mjs'

export class Inbox extends DurableObject {
  async accept(update){
    return this.ctx.blockConcurrencyWhile(async()=>{
      const db = this.ctx.storage
      if(!await db.getAlarm()) await db.setAlarm(Date.now()+3600000)
      await relay(update,this.env,db,async(chat_id,text)=>{
        const res = await fetch('https://api.telegram.org/bot'+this.env.BOT_TOKEN+'/sendMessage',{
          method:'POST',headers:{'content-type':'application/json'},
          body:JSON.stringify({chat_id,text,protect_content:true,link_preview_options:{is_disabled:true}}),
          signal:AbortSignal.timeout(7000)
        })
        if(!res.ok) throw new Error('Telegram unavailable')
        const data = await res.json()
        if(!data.ok) throw new Error('Telegram unavailable')
        return data.result.message_id
      })
    })
  }
  async alarm(){
    const db=this.ctx.storage
    const rows=await db.list()
    for(const [key,row] of rows) if(row.expires<=Date.now()) await db.delete(key)
    if(rows.size) await db.setAlarm(Date.now()+3600000)
  }
}
export default {
  async fetch(request,env){
    if(request.method!=='POST'||new URL(request.url).pathname!=='/telegram') return new Response(null,{status:404})
    if(!env.WEBHOOK_SECRET || request.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.WEBHOOK_SECRET)
      return new Response(null,{status:403})
    if(!env.BOT_TOKEN || !/^-\d+$/.test(env.TEAM_CHAT) || !/^\d+$/.test(env.OLGA_ID) || !/^\d+$/.test(env.ALEXEY_ID) || env.OLGA_ID===env.ALEXEY_ID)
      return new Response(null,{status:503})
    try {
      await env.INBOX.getByName('svoi').accept(await request.json())
      return new Response('ok')
    } catch {return new Response(null,{status:503})}
  }
}
