"""Replayable Stage 2 UI review. Desktop GPU stalls require a separate rendering check."""

async def run_checks(page):
    # Browser test harness pauses rendering after initial city render; it does not modify production code.
    await page.set_viewport_size({'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    try:
        await page.wait_for_timeout(8000)
        await page.evaluate('window.requestAnimationFrame=()=>0')
        print('Run:',await page.evaluate('sessionStorage.getItem("lookout.runId")'))
        for i,portal in enumerate(['NSP','MahaDBT','Buddy4Study'],1):
            await page.get_by_test_id(f'button-draft-builder-{i}').click(force=True,no_wait_after=True)
            kit=page.get_by_role('dialog',name=f'Draft-only Application Kit: {portal} Draft Form Packet',exact=True)
            assert await kit.locator('input,select,textarea').count()==0
            link=kit.get_by_role('link',name='Review & Submit Manually on Official Portal',exact=True)
            assert await link.get_attribute('target')=='_blank'
            assert set((await link.get_attribute('rel')).split()) >= {'noopener','noreferrer'}
            button=kit.get_by_role('button',name='Copy draft packet',exact=True)
            await page.get_by_test_id(await button.get_attribute('data-testid')).click(force=True,no_wait_after=True)
            await page.wait_for_timeout(200)
            print('Draft packet:',portal,'Copy result:',await kit.locator('.kit__actions button').inner_text())
            button=kit.get_by_role('button',name='Close kit',exact=True)
            await page.get_by_test_id(await button.get_attribute('data-testid')).click(force=True,no_wait_after=True)
        await page.get_by_test_id('button-delete-this-run-1').click(force=True,no_wait_after=True)
        await page.wait_for_timeout(400)
        print('Delete feedback:',await page.locator('.plan__panel > p.sys__muted').inner_text())
        await page.get_by_test_id('button-back-to-the-city-1').click(force=True,no_wait_after=True)
        await page.get_by_test_id('button-system-view-1').click(force=True,no_wait_after=True)
        print('Roster:',await page.locator('.sys__table').inner_text())
        print('Runtime errors:',errors)
        print('PASS read-only draft and system inspection')
    except Exception as e:
        print('FAIL review UI:',str(e))

async def no_webgl_check(page):
    try:
        await page.add_init_script("""const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return ['webgl','webgl2','experimental-webgl'].includes(type)?null:orig.call(this,type,...args)}""")
        await page.reload(wait_until='domcontentloaded')
        await page.wait_for_timeout(2500)
        print('No WebGL body:',await page.locator('body').inner_text())
        assert await page.get_by_test_id('button-start-run-1').count()>0
        print('PASS no-WebGL preserves usable shell')
    except Exception as e:
        print('FAIL no-WebGL fallback:',str(e))