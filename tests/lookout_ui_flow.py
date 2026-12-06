"""Lookout public-browser regression; executed by browser_automation with its page fixture."""
async def run_checks(page):
    import json
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    await page.set_viewport_size({'width': 1920, 'height': 800})
    await page.get_by_test_id('building-townhall-button').wait_for(timeout=30000)
    ids = ['townhall', 'nsp', 'state', 'watch', 'private', 'library', 'opportunities', 'cafeteria']
    try:
        for theme in ['night', 'dusk', 'day']:
            await page.get_by_test_id(f'theme-{theme}-button').click(force=True)
            assert f'theme-{theme}' in await page.get_by_test_id('lookout-app').get_attribute('class')
        await page.get_by_test_id('theme-cycle-button').click(force=True)
        before = await page.get_by_test_id('lookout-app').get_attribute('class')
        await page.wait_for_timeout(5200)
        assert before != await page.get_by_test_id('lookout-app').get_attribute('class')
        await page.get_by_test_id('theme-day-button').click(force=True)
        print('PASS theme controls and timed cycle')
    except Exception as e:
        print('FAIL themes', str(e))
    try:
        await page.get_by_test_id('restart-run-button').click(force=True)
        await page.get_by_test_id('pause-run-button').click(force=True)
        before = await page.get_by_test_id('event-log-count').inner_text()
        await page.wait_for_timeout(1600)
        assert before == await page.get_by_test_id('event-log-count').inner_text()
        assert 'Resume' in await page.get_by_test_id('pause-run-button').inner_text()
        await page.get_by_test_id('pause-run-button').click(force=True)
        for speed in [2, 4, 1]:
            await page.get_by_test_id(f'speed-{speed}x-button').click(force=True)
            assert 'is-active' in await page.get_by_test_id(f'speed-{speed}x-button').get_attribute('class')
        await page.wait_for_timeout(1600)
        assert int(await page.get_by_test_id('event-log-count').inner_text()) > int(before)
        print('PASS restart, pause/resume event progression and speed controls')
    except Exception as e:
        print('FAIL run controls', str(e))
    try:
        await page.get_by_test_id('event-log-toggle-button').click(force=True)
        assert await page.get_by_test_id('event-log-stream').count() == 0
        await page.get_by_test_id('history-button').click(force=True)
        assert await page.get_by_test_id('event-log-stream').is_visible()
        await page.get_by_test_id('system-view-button').click(force=True)
        assert await page.get_by_test_id('system-panel').is_visible()
        await page.get_by_test_id('system-panel-close-button').click(force=True)
        assert await page.get_by_test_id('safety-notice').is_visible()
        print('PASS event collapse, history, system and safety notice')
    except Exception as e:
        print('FAIL HUD panels', str(e))
    try:
        await page.get_by_test_id('view-plan-button').click(force=True)
        await page.get_by_test_id('plan-drawer').wait_for()
        scores_before = {}
        for item in ['nsp-central', 'mahadbt', 'aicte', 'vidyasaarathi']:
            assert await page.get_by_test_id(f'opportunity-{item}-deadline').inner_text() == 'No deadline listed'
            assert await page.get_by_test_id(f'opportunity-{item}-verified').inner_text()
            link = await page.get_by_test_id(f'opportunity-{item}-source-link').get_attribute('href')
            assert link == await page.get_by_test_id(f'opportunity-{item}-source-url').inner_text()
            scores_before[item] = await page.get_by_test_id(f'opportunity-{item}-score').inner_text()
        await page.get_by_test_id('application-kit-tab').click(force=True)
        for item in ['nsp-central', 'mahadbt', 'aicte', 'vidyasaarathi']:
            await page.get_by_test_id(f'application-kit-{item}-button').click(force=True)
            for section in ['documents', 'criteria', 'steps']:
                assert await page.get_by_test_id(f'application-kit-{item}-{section}').inner_text()
        assert await page.get_by_test_id('application-kit-panel').locator('input, select, textarea, form').count() == 0
        await page.keyboard.press('Escape')
        await page.get_by_test_id('plan-drawer').wait_for(state='hidden')
        print('PASS all four source cards and read-only Application Kits')
    except Exception as e:
        print('FAIL plan/kits', str(e))
    try:
        await page.get_by_test_id('profile-button').click(force=True)
        for field, value in {'course':'B.Sc', 'year':'3rd Year', 'state':'Delhi', 'category':'EWS', 'income':'Below ₹1L'}.items():
            await page.get_by_test_id(f'profile-{field}-select').select_option(label=value)
        await page.get_by_test_id('profile-interest-engineering-button').click(force=True)
        await page.get_by_test_id('profile-interest-internships-button').click(force=True)
        await page.get_by_test_id('profile-done-button').click(force=True)
        stored = await page.evaluate("JSON.parse(localStorage.getItem('lookout.student-profile'))")
        assert stored['course'] == 'B.Sc' and stored['state'] == 'Delhi'
        await page.get_by_test_id('view-plan-button').click(force=True)
        assert scores_before['nsp-central'] != await page.get_by_test_id('opportunity-nsp-central-score').inner_text()
        await page.keyboard.press('Escape')
        await page.get_by_test_id('plan-drawer').wait_for(state='hidden')
        await page.reload()
        await page.get_by_test_id('profile-button').wait_for()
        assert 'B.Sc, 3rd Year · Delhi' == await page.get_by_test_id('active-profile-summary').inner_text()
        print('PASS all profile fields, browser persistence and changed local ranking')
    except Exception as e:
        print('FAIL profile', str(e))
    try:
        for _ in range(3):
            await page.get_by_test_id('lite-view-toggle-button').click(force=True)
            assert await page.get_by_test_id('lite-two-dimensional-city-view').is_visible()
            await page.get_by_test_id('lite-view-toggle-button').click(force=True)
            assert await page.get_by_test_id('three-dimensional-city-view').is_visible()
        for building in ids:
            await page.get_by_test_id(f'building-{building}-button').click(force=True)
            assert await page.get_by_test_id('plan-drawer').is_visible()
            await page.keyboard.press('Escape')
            await page.get_by_test_id('plan-drawer').wait_for(state='hidden')
        await page.get_by_test_id('lite-view-toggle-button').click(force=True)
        for building in ids:
            await page.get_by_test_id(f'lite-building-{building}-button').click(force=True)
            assert await page.get_by_test_id('plan-drawer').is_visible()
            await page.keyboard.press('Escape')
            await page.get_by_test_id('plan-drawer').wait_for(state='hidden')
        print('PASS repeated Lite toggle and all 16 building plan links')
    except Exception as e:
        print('FAIL buildings/Lite', str(e))
    try:
        calls = []
        page.on('request', lambda request: calls.append(request.url) if '/api/' in request.url else None)
        await page.get_by_test_id('mode-mock-button').click(force=True)
        await page.wait_for_timeout(300)
        assert 'Mock mode' in await page.get_by_test_id('run-status-text').inner_text()
        await page.get_by_test_id('mode-replay-button').click(force=True)
        await page.wait_for_timeout(300)
        assert len(calls) == 0
        async with page.expect_response('**/api/test-tinyfish', timeout=25000) as info:
            await page.get_by_test_id('mode-live-button').click(force=True)
        response = await info.value
        data = await response.json()
        await page.wait_for_timeout(300)
        assert data['ok'] is True
        assert 'Live NSP connected' in await page.get_by_test_id('run-status-text').inner_text()
        print('PASS real Live connector', json.dumps(data), 'Replay/Mock no API requests')
        await page.get_by_test_id('mode-mock-button').click(force=True)
        await page.route('**/api/test-tinyfish', lambda route: route.fulfill(status=200, json={'ok':False,'status':429,'sampleTitle':'TinyFish rate limit exceeded'}))
        await page.get_by_test_id('mode-live-button').click(force=True)
        await page.wait_for_timeout(400)
        assert 'Live check unavailable · replay plan active' in await page.get_by_test_id('run-status-text').inner_text()
        await page.unroute('**/api/test-tinyfish')
        await page.get_by_test_id('mode-replay-button').click(force=True)
        print('PASS MOCKED upstream-failure browser fallback')
    except Exception as e:
        print('FAIL data modes', str(e))
    print('APPLICATION_ERRORS', json.dumps(errors))
    print('DUPLICATE_TEST_IDS', await page.evaluate("() => {const ids=[...document.querySelectorAll('[data-testid]')].map(e=>e.dataset.testid);return ids.filter((x,i)=>ids.indexOf(x)!==i)}"))
    error_text = await page.evaluate("""() => {
        const errorElements = Array.from(document.querySelectorAll('.error, [class*="error"], [id*="error"]'));
        return errorElements.map(el => el.textContent).join(", ");
    }""")
    print(f'Found error message: {error_text}' if error_text else 'No error messages found on the page')

# Browser runner entry point: await run_checks(page).