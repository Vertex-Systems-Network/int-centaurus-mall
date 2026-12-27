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
click('Add product')
for label,v in zip(['Category','Brand','Collections','Tags'],['Fashion','Fleur','Summer','Silk']):
 btn('Search or add · '+label)
 f=p.locator('.choicesICM input');f.fill(v);f.press('Enter');p.keyboard.press('Escape')
p.locator('.listing input').fill('Test preview')
assert 'Test preview' in p.locator('.snippet').inner_text()
p.get_by_label('Title',exact=True).fill('Scarf')
p.get_by_label('SKU',exact=True).fill('ABC')
p.locator('input:invalid').first.fill('23')
p.get_by_label('URL handle').fill('silk-scarf')
btn('+ Custom field');p.get_by_label('Field',exact=True).fill('Material');p.get_by_label('Value',exact=True).fill('Silk')
p.locator('input[type=number][value="0"]').last.fill('10');btn('Save product');p.wait_for_timeout(500)
def data():return p.evaluate("async()=>await (await fetch('/api/catalog')).json()")
d=data()
if not d['rows']:raise AssertionError('No rows') # print(p.locator(':invalid').evaluate_all('xs=>xs.map(x=>x.outerHTML.slice(0,100))'));print(p.locator('main').inner_text()[:140].replace(chr(10),' '));quit()
assert d['rows'][0]['tags']==['Silk']
assert d['rows'][0]['attributes'][0]['value']=='Silk'
print('catalog OK')
p.on('dialog',lambda d:d.accept())
p.locator('table input[type=checkbox]').first.check()
p.locator('summary').filter(has_text='Bulk pricing').click()
p.get_by_label('Price adjustment').fill('30');btn('Apply prices');p.wait_for_timeout(550)
assert data()['rows'][0]['prices']['AE']['price']==30
print('bulk prices OK')
click('Collections');p.locator('summary').filter(has_text='Automatic collections').click()
p.get_by_label('Collection name').fill('New');p.get_by_label('Rule value').fill('Fashion');btn('+ Condition');p.get_by_label('Rule value').last.fill('Fleur');btn('Save rule · 1 SKUs')
p.wait_for_timeout(450);d=data();assert d['config']['rules'][0]['name']=='New'
print('rules OK')
click('Inventory');p.locator('summary').filter(has_text='Locations').click();click('Select SKU');click('ABC · Scarf');btn('+ Location')
p.get_by_label('Location',exact=True).fill('Dubai');p.get_by_label('Units',exact=True).first.fill('5');btn('+ Location');p.get_by_label('Location',exact=True).last.fill('Shop');btn('Save allocation');p.wait_for_timeout(450);d=data();assert d['rows'][0]['prices']['AE']['locations'][0]['name']=='Dubai'
click('Transfer between locations');click('Source');click('Dubai');click('Destination');click('Shop');btn('Transfer now');p.wait_for_timeout(600);d=data()
assert d['rows'][0]['prices']['AE']['locations'][1]['qty']==1
p.get_by_label('Transfer tracking reference').fill('Ref1');btn('Dispatch transfer');p.wait_for_timeout(500)
assert data()['rows'][0]['prices']['AE']['stock']==9
btn('Receive transfer');p.wait_for_timeout(500);d=data();assert d['rows'][0]['prices']['AE']['stock']==10
print('locations OK')
d['rows'][0]['status']='Active'
u,v=['https://example.org/'+x for x in ['a','b']]
d['config']['media']=[u,v];d['rows'][0]['image']=u
print(p.evaluate("async d=>(await fetch('/api/catalog',{method:'PUT',body:JSON.stringify(d),headers:{'Content-Type':'application/json'}})).status",d))
assert 'silk-scarf' in p.request.get('http://127.0.0.1:7123/sitemap.xml').text()
res=p.request.get('http://127.0.0.1:7123/products/ABC?market=AE')
assert res.status==200 and 'silk-scarf' in res.url and 'canonical' in res.text()
p.goto(res.url);p.wait_for_timeout(250);assert 'Scarf' in p.locator('body').inner_text()
print('SEO OK')
p.goto('http://127.0.0.1:7123/admin');click('Media');p.locator('.assets button').first.click()
click('Crop & rotate')
p.locator('details input[type=file]').last.set_input_files(dict(name='test.png',mimeType='image/png',buffer=p.screenshot()))
btn('Rotate 90°');assert p.locator('canvas').last.is_visible()
btn('Select all results');p.get_by_placeholder('Folder name').fill('Shoes');btn('Move to folder · 2');p.wait_for_timeout(500)
assert data()['config']['mediaMeta'][u]['folder']=='Shoes'
print('studio OK')
p.get_by_label('Library name').fill('Silk photo')
p.get_by_label('Alt text',exact=False).first.fill('Silk scarf')
btn('Save details');p.wait_for_timeout(450)
print(data()['config']['mediaMeta'])
btn('Replace everywhere');p.locator('.assets button').nth(1).click();btn('Apply replacement');p.wait_for_timeout(450)
assert data()['rows'][0]['image']==v
p.locator('.assets button').first.click()
btn('Delete from library');p.wait_for_timeout(450)
assert data()['config']['media']==[v]
print('media OK')
d=data();d['config'].update(dict(shipping={'AE':0},email='qa@example.org',privacy=u,returns=u,shippingPolicy=u))
d['rows'][0]['prices']['AE']['stock']=10
assert p.evaluate("async d=>(await fetch('/api/catalog',{method:'PUT',body:JSON.stringify(d),headers:{'Content-Type':'application/json'}})).status",d)==200
print(p.evaluate("""async()=>{let r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lines:[['ABC',1]],id:crypto.randomUUID(),market:'AE',total:30,buyer:{name:'Test Person',phone:'123456789',address:'Test address',city:'Test',email:'qa@example.org'}})});return r.status}"""))
p.reload();p.locator('nav button').filter(has_text='Orders').first.click();p.locator('button.line').filter(has_text='Test Person').first.click()
click('Edit order items');p.get_by_label('Units ABC').fill('2');btn('Preview revised total');btn('Confirm changes & update stock')
p.wait_for_timeout(700);assert data()['rows'][0]['prices']['AE']['stock']==8
print('edit order OK')
click('Customers');p.locator('button.line').filter(has_text='Test Person').first.click()
p.locator('summary').filter(has_text='Customer profile').click();p.get_by_label('Private notes').fill('Testing')
btn('Save profile');p.wait_for_timeout(550);assert data()['config']['profiles'][0]['note']=='Testing'
print('profile OK')
click('Business')
click('Purchasing')
p.get_by_label('Supplier',exact=True).fill('QA supplier')
btn('Add supplier');p.wait_for_timeout(550)
click('Choose supplier');p.get_by_role('option',name='QA supplier').click()
click('Choose SKU');p.get_by_role('option',name='ABC · Scarf').click()
p.get_by_label('cost',exact=True).fill('12')
p.get_by_role('button',name='Create purchase order').click()
btn('Mark in transit');btn('Receive stock');p.wait_for_timeout(550)
assert data()['rows'][0]['prices']['AE']['stock']==9
print('purchasing OK')
click('Tax & invoices')
p.get_by_label('VAT %').fill('5');btn('Save business settings');p.wait_for_timeout(500)
assert data()['config']['business']['tax']['AE']['rate']==5
click('Manual orders')
for k,v in dict(name='Fake Customer',phone='123456789',address='Test address',city='Dubai',email='test@example.org').items():p.get_by_label(k,exact=True).fill(v)
click('Add product');p.get_by_role('option',name='Scarf · ABC').click()
btn('Save draft');p.wait_for_timeout(550)
btn('Load');btn('Calculate total');btn('Place COD order');p.wait_for_timeout(700)
assert data()['rows'][0]['prices']['AE']['stock']==8
assert not data()['config']['business']['drafts']
print('manual OK')
click('Reports');p.wait_for_timeout(600);assert 'Earned points' in p.locator('body').inner_text()
print('reports OK')
click('Rewards')
p.get_by_label('Google Analytics measurement ID').fill('G-TEST123')
p.get_by_label('Meta Pixel ID').fill('123456789')
p.get_by_label('TikTok Pixel ID').fill('TEST1234')
btn('Save tracking IDs');p.wait_for_timeout(500)
assert data()['config']['business']['pixels']['google']=='G-TEST123'
p.route('https://**/*',lambda route:route.abort())
p.evaluate("""()=>{localStorage.setItem('icm-store-2-AE',JSON.stringify({wish:[],cart:[['ABC',1]]}));localStorage.setItem('icm-store-2-AE-started',Date.now()-150000)}""")
p.goto('http://127.0.0.1:7123/products/silk-scarf?market=AE')
assert not p.evaluate("()=>!!window.fbq")
btn('Allow');assert p.evaluate("()=>!!window.fbq&&!!window.ttq&&window.dataLayer.length>2")
p.get_by_role('button',name='Resume checkout').click()
assert p.evaluate("()=>window.dataLayer.some(x=>x[1]==='begin_checkout')")
p.wait_for_timeout(500);assert 'VAT' in p.locator('body').inner_text()
print('consent, recovery and tax OK')
p.goto('http://127.0.0.1:7123/admin');click('Team')
p.wait_for_timeout(550)
assert 'Create staff key' in p.locator('body').inner_text()
print('team OK')
p.get_by_placeholder('Staff name').fill('Local tester');btn('Create staff key')
click('Customize permissions');p.get_by_label('Edit delivery address').check();btn('Save permissions');p.wait_for_timeout(550)
assert data()['config']['business']['permissions'][0]['actions']==['address']
print('permissions OK')
click('Business');click('Backups');p.locator('main input[type=checkbox]').last.check()
p.reload();click('Backups');p.wait_for_timeout(550)
assert 'Export #' in p.locator('main').inner_text()
print('backups OK')
click('Integrations')
p.get_by_text('Connected services',exact=False).first.wait_for()
assert 'STRIPE_SECRET_KEY' in p.locator('main').inner_text()
assert 'SHIPPO_TOKEN' in p.locator('main').inner_text()
print('connection checks OK')

assert not errors, errors
b.close()
pw.stop()
