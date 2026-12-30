import os
from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.environ.get('ICM_CHROMIUM'))
errors=[];p=b.new_page();p.set_default_timeout(5000);p.on('pageerror',lambda e:errors.append(str(e)[:170]));p.route('https://**/*',lambda route:route.abort())
p.goto('http://127.0.0.1:7123/admin')
def click(t):p.get_by_text(t,exact=True).first.click()
def show():print(p.locator('body').inner_text()[:450])
def btn(t):p.get_by_role('button',name=t,exact=True).first.click()
p.locator('input[type=password]').first.fill('x'*40)
btn('Unlock workspace')
p.wait_for_timeout(400)
for lang in ['ar','en']:
 p.locator('.langSwitch').click()
 p.wait_for_timeout(250)
 assert p.evaluate('document.documentElement.dir')==('rtl' if lang=='ar' else 'ltr')
 p.keyboard.press('Control+k')
 p.locator('dialog.quickFind').wait_for(timeout=3000)
 p.keyboard.press('Escape')
 for i in range(p.locator('nav.storeMenu button').count()):
  el=p.locator('nav.storeMenu button').nth(i)
  title=el.get_attribute('title')
  el.click();p.wait_for_timeout(160)
  for w in [1280,390]:
   p.set_viewport_size({'width':w,'height':800})
   p.wait_for_timeout(75)
   overflow=p.evaluate('document.documentElement.scrollWidth-innerWidth')
   assert not overflow,(title,w,overflow)
   if lang=='ar' and i in [0,6,13,20] and w==1280:p.screenshot(path='/tmp/ar'+str(i)+'.png')
  p.set_viewport_size({'width':1280,'height':800})
  print(lang,title)
 assert not errors,errors
b.close()
