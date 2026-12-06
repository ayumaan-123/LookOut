"""UI-only reference replacement smoke checks, invoked by a Playwright runner."""


async def run_checks(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        await page.set_viewport_size({'width': 1920, 'height': 800})
        await page.wait_for_selector('[data-testid="button-system-view-1"]')
        assert await page.locator('.label__pill').count() == 12
        for testid, panel in [
            ('button-system-view-1', '.sys'),
            ('button-profile-sample-student-1', '.pform'),
        ]:
            await page.get_by_test_id(testid).click(force=True, no_wait_after=True)
            await page.wait_for_selector(panel)
            await page.locator(f'{panel} [data-testid^="button-close-"]').click(force=True, no_wait_after=True)
            print(f'PASS: {panel} opens and closes')
        values = {}
        for theme in ['dusk', 'day', 'cycle']:
            await page.get_by_test_id(f'button-{theme}-1').click(force=True, no_wait_after=True)
            await page.wait_for_timeout(3000)
            values[theme] = float(await page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--dusk")'))
        assert values['dusk'] > 0.8 and values['day'] < 0.1
        await page.wait_for_timeout(3500)
        cycle2 = float(await page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--dusk")'))
        assert abs(cycle2 - values['cycle']) > 0.01
        print('PASS: day, dusk and cycle themes')
        await page.get_by_test_id('button-start-run-1').click(force=True, no_wait_after=True)
        await page.wait_for_selector('.runbar__error')
        assert 'HTTP 404' in await page.locator('.runbar__error').inner_text()
        await page.get_by_test_id('button-history-1').click(force=True, no_wait_after=True)
        await page.wait_for_selector('.hist__error')
        print('PASS: deferred APIs show repo-native errors')
        assert not errors, errors
        print('PASS: no application runtime errors')
    except Exception as exc:
        print('FAIL: desktop smoke:', repr(exc))
        raise