from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__("os").environ.get("CHROME"),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 print('launched')
 page=b.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
 errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
 page.route('**/*',lambda route:route.fulfill(path='out/index.html',content_type='text/html') if route.request.url=='https://alpha.endlessfactory.invalid/' else route.abort())
 print('ready')
 page.goto('https://alpha.endlessfactory.invalid/',wait_until='commit')
 page.set_default_timeout(90000)
 f=page.frame_locator('#play')
 f.locator('[data-v="build:sawmill"]').first.wait_for()
 for w,h in [(320,568),(412,915),(360,740)]:
  page.set_viewport_size(dict(width=w,height=h))
  page.wait_for_timeout(450)
  assert f.locator('body').evaluate('el=>el.scrollWidth<=innerWidth')
  page.screenshot(path=f'start{w}.png')
  print(w,'ok')
 for tab in ['build','works','land','trade','home']:
  f.locator('[data-tab='+tab+']').tap()
  page.wait_for_timeout(400)
  print(tab, f.locator('#village').inner_text()[:100])
  assert f.locator('[data-tab='+tab+']').get_attribute('aria-pressed')=='true'
 f.locator('[data-v="build:sawmill"]').first.tap()
 page.wait_for_timeout(1300)
 print('project',f.locator('#village').inner_text()[:230])
 page.screenshot(path='project.png')
 assert f.locator('#village').inner_text().startswith('Baufortschritt')
 page.reload(wait_until='commit')
 f.locator('#village').get_by_text('Baufortschritt',exact=True).wait_for()
 print('reload PASS')
 assert not errors,errors
 b.close()
