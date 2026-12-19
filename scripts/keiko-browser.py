from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
import json
from pathlib import Path
groups=json.loads(Path('apps/keiko/playlists.json').read_text(encoding='utf8'))['lists']
pitch=groups['PLLLK4Ko4Bi3IkY4r2LE8Oq_YmSL6Sfaze']['ids']
intro=groups['PLLLK4Ko4Bi3LSrfb-sg84GdrL7oz_JL9M']['ids']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/apps/keiko/'
with sync_playwright() as pw:
 b=pw.chromium.launch()
 for width in (320,390,768):
  p=b.new_page(viewport={'width':width,'height':700},has_touch=True,is_mobile=True)
  p.set_default_timeout(9000)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.fulfill(body='Test tool') if r.request.url.startswith('https://otocho.shigin-portal.com/') else r.abort())
  p.on('pageerror',lambda e:print(e))
  def check():
   p.locator('footer').wait_for()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url
   assert p.evaluate('''()=>{
    const area=document.querySelector('.page-content')
    const menu=document.querySelector('footer').getBoundingClientRect()
    return Math.abs(menu.bottom-innerHeight)<2 && area.getBoundingClientRect().bottom<=menu.top+1 && area.scrollWidth<=area.clientWidth
   }'''),p.url
  def click(s):p.locator(s).first.click();p.wait_for_timeout(80);check()
  p.goto(base);check()
  p.locator('input').focus()
  for height in (400,700):
   p.set_viewport_size({'width':width,'height':height})
   if height==700:p.locator('input').blur()
   p.locator('.shelf.poetry').scroll_into_view_if_needed()
   check()
  click('.size')
  click('.daily a')
  exercise=p.url
  p.goto(base);check()
  assert '続ける' in p.locator('.daily').inner_text()
  click('.daily a')
  assert p.url==exercise
  click('button.green')
  assert p.locator('.mail a').get_attribute('href')=='https://shigin-portal.com/newsletter/register/'
  p.reload();check()
  click('[href="#calendar"]')
  assert p.locator('.stamp').count()==1
  click('.months a')
  click('a[href="#calendar"]')
  assert p.locator('.stamp').count()==1
  click('header a')
  click('[href="#quiz"]')
  click('[href="#quiz/basic"]')
  click('[href="#quiz/basic/first"]')
  click('[href="#quiz/basic/first/30"]')
  click('a[href^="#video/"]')
  video=p.url
  p.goto(base);check()
  click('main a[href^="#video/"]')
  assert p.url==video
  click('header a')
  click('a[href="#worries"]')
  assert p.locator('a[href^="#/worry/"]').count()==10
  click('a[href="#/worry/stage"]')
  assert '声が震え' in p.inner_text('main')
  click('header a')
  click('a[href="#q/"]')
  for mode in ('short','views','new','best'):
   click('a[href^="#results/'+mode+'/"]')
   assert p.locator('main .runtime').count()
  click('header a')
  p.goto(base+'#video/noVideo0000')
  p.wait_for_selector('text=この動画は現在一覧にありません。')
  assert not p.locator('a[href*="watch?v="]').count()
  click('header a')
  click('[href="#/worry/pitch"]')
  assert p.locator('figure a').first.get_attribute('href').endswith('dTf_Hs6cJm0')
  p.locator('.more').click();p.go_back();check()
  assert p.url.endswith('pitch')
  click('a[href^="#playlist/"]')
  assert p.locator('a[href^="#video/"]').count()==len(pitch)
  click('a[href^="#video/"]')
  assert p.url.endswith(pitch[0])
  click('a[href^="#playlist/"]')
  click('a[href="#playlists"]')
  assert p.locator('a[href^="#playlist/"]').count()==len(groups)
  assert not p.locator('main img.thumb').count()
  click('a[href^="#playlist/"]')
  assert p.locator('a[href^="#video/"]').count()==len(intro)
  assert not p.locator('main img.thumb').count()
  click('header a')
  p.fill('input','春望');click('form button');click('.row')
  assert p.url.endswith('VwpVhAEFhNg')
  p.locator('.more').click()
  assert '/apps/kanshi-jiten/' in p.url
  p.go_back();check()
  assert p.url.endswith('VwpVhAEFhNg')
  click('.save');p.reload();check();click('footer a[href="#saved"]');click('.row')
  click('.save');click('footer a[href="#saved"]')
  assert not p.locator('a[href*="VwpVh"]').count()
  click('footer a[href="#course"]');click('figure a');click('button.green')
  p.goto(base);click('main .row')
  assert '第 2 回' in p.inner_text('main')
  click('footer a[href="#poems"]')
  print(width,'OK',p.locator('main .row').count())
  for route in ('../../','../../tools/'):
   p.goto(base+route)
   link=p.locator('a[data-link="tools.keiko"]').first
   assert link.evaluate('a=>a.href')==base
   link.scroll_into_view_if_needed()
   p.wait_for_timeout(750)
   with p.expect_popup() as popup:
    link.click()
   tab=popup.value
   tab.wait_for_url(base)
   tab.locator('footer').wait_for()
   tab.close()
  p.close()
 b.close()
server.shutdown()
