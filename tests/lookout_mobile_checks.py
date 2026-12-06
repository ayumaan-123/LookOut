"""Mobile geometry and unsupported-WebGL checks, run with browser_automation page fixture."""
async def run_checks(page):
    import json
    await page.set_viewport_size({'width': 390, 'height': 844})
    try:
        await page.get_by_test_id('view-plan-button').wait_for(timeout=30000)
        await page.get_by_test_id('view-plan-button').click(force=True)
        await page.get_by_test_id('plan-drawer').wait_for()
        await page.wait_for_timeout(500)
        assert await page.get_by_test_id('opportunity-nsp-central-title').is_visible()
        await page.get_by_test_id('application-kit-tab').click(force=True)
        assert await page.get_by_test_id('application-kit-panel').is_visible()
        await page.keyboard.press('Escape')
        await page.get_by_test_id('plan-drawer').wait_for(state='hidden')
        print('PASS mobile drawer and kit after slide animation')
        print('MOBILE_HITS', await page.evaluate("""() => [...document.querySelectorAll('.city-badge')].map(e=>{const r=e.getBoundingClientRect();const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:e.dataset.testid,unblocked:!!h&&(h===e||e.contains(h)),hit:h?.closest('[data-testid]')?.dataset.testid}})"""))
    except Exception as e:
        print('FAIL mobile', str(e))
    try:
        context = await page.context.browser.new_context(viewport={'width': 390, 'height': 844})
        fallback = await context.new_page()
        errors = []
        fallback.on('pageerror', lambda e: errors.append(str(e)))
        await fallback.add_init_script("const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type,...args) { return /webgl/i.test(type) ? null : original.call(this,type,...args); };")
        await fallback.goto(page.url)
        await fallback.wait_for_timeout(3000)
        print('WEBGL_UNAVAILABLE', json.dumps({'errors': errors, 'liteToggleVisible': await fallback.get_by_test_id('lite-view-toggle-button').is_visible(), 'text': await fallback.locator('body').inner_text()}))
        await context.close()
    except Exception as e:
        print('FAIL unsupported-WebGL check', str(e))

# Browser runner entry point: await run_checks(page).