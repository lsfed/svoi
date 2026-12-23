"""Run locally after deploying the Worker, with Wrangler installed and signed in."""
import getpass, json, os, re, secrets, subprocess, sys, time, urllib.request
from urllib.error import HTTPError, URLError

def api(method, **params):
    req = urllib.request.Request('https://api.telegram.org/bot'+token+'/'+method,
        data=json.dumps(params).encode(),headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            return json.load(r)['result']
    except (HTTPError,URLError,TimeoutError,KeyError,ValueError):
        sys.exit('Ошибка Telegram при выполнении '+method+'. Проверьте подключение и настройки бота.')

def identify(name, group=False):
    code='/id_'+secrets.token_hex(5)+'@'+bot
    print(name+' — отправьте в '+('закрытую группу ведущих' if group else 'личный чат с ботом')+' команду',code,flush=True)
    end=time.monotonic()+300
    offset=0
    while time.monotonic()<end:
        for u in api('getUpdates',offset=offset,timeout=12,allowed_updates=['message']):
            offset=u['update_id']+1
            m=u.get('message',{})
            if m.get('text')!=code or m.get('sender_chat') or m.get('from',{}).get('is_bot',True):continue
            if group and m['chat']['type'] in ['group','supergroup'] and not m['chat'].get('username') and m['from']['id']==alex:
                return m['chat']['id']
            if not group and m['chat']['type']=='private':return m['from']['id']
    sys.exit('Время ожидания истекло. Запустите настройку снова.')

if __name__=='__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    if not sys.stdin.isatty():sys.exit('Откройте Терминал на своём компьютере.')
    token=getpass.getpass('Токен нового бота (ввод скрыт) — ').strip()
    if not re.fullmatch(r'[0-9]+:[a-zA-Z0-9_-]+',token):sys.exit('Проверьте токен.')
    bot=api('getMe')['username']
    info=api('getWebhookInfo')
    if info['url'] or info['pending_update_count']:
        sys.exit('У бота уже есть подключение или ожидающие сообщения. Для первой настройки используйте нового бота без переписки.')
    domain=input('Вставьте HTTPS-адрес вашего Worker svoi-feedback — ').strip().rstrip('/')
    if not re.fullmatch(r'https://svoi-feedback\.[a-z0-9-]+\.workers\.dev',domain):sys.exit('Проверьте адрес Worker.')
    input('Бот @'+bot+'. Добавьте его в группу только с двумя ведущими. Нажмите Enter.')
    alex=identify('Алексей')
    olga=identify('Ольга')
    if alex==olga:sys.exit('Нужны два разных аккаунта.')
    group_id=identify('Алексей',True)
    if api('getChatMemberCount',chat_id=group_id)!=3:sys.exit('Проверьте состав группы.')
    secret=secrets.token_urlsafe(32)
    values=dict(TEAM_CHAT=str(group_id),ALEXEY_ID=str(alex),OLGA_ID=str(olga),WEBHOOK_SECRET=secret,BOT_TOKEN=token)
    subprocess.run(['wrangler','secret','bulk'],input=json.dumps(values),text=True,check=True)
    api('setWebhook',url=domain+'/telegram',secret_token=secret,allowed_updates=['message'],max_connections=1)
    if api('getWebhookInfo')['url']!=domain+'/telegram':sys.exit('Проверьте регистрацию webhook.')
    print('Проверьте обе ссылки и ответ через /reply')
    for role in ['teen_0','parent_4']:print('https://t.me/'+bot+'?start='+role)
