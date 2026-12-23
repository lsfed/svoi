const week = 7 * 86400000
const topics = ['Первое знакомство','Опыт ведущих','Расписание и стоимость','Конфиденциальность','Собеседование с родителями','Свой вопрос']
export async function relay(update, env, db, send, now = Date.now()) {
  const m = update.message
  if (!m?.chat || !m.from || m.from.is_bot || m.sender_chat || !Number.isSafeInteger(update.update_id)) return
  const chat = m.chat.id
  const text = m.text?.trim() || ''
  const key = 'u'+update.update_id
  if (await db.get(key)) return
  const save = (k,value) => db.put(k,{value,expires:now+week})
  const read = async k => {
    const row = await db.get(k)
    return row?.expires > now ? row.value : undefined
  }
  async function deliver(){
    if (m.chat.type === 'private' && chat===m.from.id) {
      if (/^\/start(?: |$)/.test(text)) {
        const match = text.match(/^\/start (teen|parent)_([0-5])$/)
        const label = match ? (match[1]==='parent'?'Родитель':'Подросток')+' · '+topics[+match[2]] : 'Вопрос о группе'
        await save('c'+chat,label)
        return send(chat,'☁️ Свои · '+label+'\n\nЗдесь можно задать вопрос или договориться о знакомстве. Сообщение получат Ольга и Алексей. Ответ придёт сюда.\n\nОтправьте вопрос текстом. Не указывайте фамилии, диагнозы или чужие личные данные. Чтобы прекратить связь, отправьте /stop.')
      }
      if(text==='/stop'){
        await db.delete('c'+chat)
        await save('stop'+chat,now)
        return send(chat,'Диалог завершён. Чтобы начать заново, нажмите /start.')
      }
      const label = await read('c'+chat)
      if(!label) return send(chat,'Для начала нажмите /start.')
      if(!text || text.length>3000 || text.startsWith('/')) return send(chat,'Отправьте текст от 1 до 3000 символов.')
      const id = await send(env.TEAM_CHAT,'☁️ '+label+' · №'+update.update_id+'\n\n'+text+'\n\nДля ответа выберите «Ответить» на этом сообщении и начните с /reply ')
      await save('r'+id,{chat,at:now})
      await save(key,true)
      return send(chat,'Сообщение доставлено ведущим. Ответ появится в этом чате.')
    }
    if (!['group','supergroup'].includes(m.chat.type) || String(chat)!==env.TEAM_CHAT) return
    const author = String(m.from.id)===env.ALEXEY_ID?'Алексей':String(m.from.id)===env.OLGA_ID?'Ольга':null
    if(!author || !/^\/reply(?:@\w+)?(?:\s|$)/.test(text)) return
    const reply = text.replace(/^\/reply(?:@\w+)?\s*/,'')
    const target = await read('r'+m.reply_to_message?.message_id)
    if(!target || (await read('stop'+target.chat))>=target.at || !reply || reply.length>3000)
      return send(chat,'Не отправлено. Ответьте на активную карточку за последние 7 дней командой /reply и текстом до 3000 символов.')
    await send(target.chat,author+' · Свои\n\n'+reply)
    await save(key,true)
    return send(chat,'Ответ отправлен · '+author)
  }
  await deliver()
  await save(key,true)
}
