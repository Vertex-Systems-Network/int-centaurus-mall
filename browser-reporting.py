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
click('Add-on marketplace')
for title in ['Google Ads spend','TikTok Ads spend','Meta Ads spend']:
 p.get_by_role('heading',name=title,exact=True).first.wait_for()
click('Markets & currencies')
p.get_by_text('Checkout simulator',exact=True).wait_for()
click('Pages')
click('Contact us')
btn('Preview')
for label in ['Mobile','Tablet','Desktop']:
 btn(label)
click('Languages')
click('Admin interface translations')
p.get_by_placeholder('Search English labels').fill('checkout simulator')
p.get_by_role('button',name='Translate all missing labels',exact=False).first.wait_for()
assert not errors,errors
print('Spend cards, checkout simulator, preview sizes and translation search passed')
b.close()
