"""Browser runner regression: mobile label bounds and real pointer hit targets."""


async def run_checks(page):
    try:
        await page.set_viewport_size({'width': 390, 'height': 844})
        await page.wait_for_selector('[data-testid="button-state-scholarships-1"]')
        await page.wait_for_timeout(2000)
        label = page.get_by_test_id('button-state-scholarships-1')
        rect = await label.bounding_box()
        await page.mouse.click(rect['x'] + rect['width'] / 2, rect['y'] + rect['height'] / 2)
        await page.wait_for_selector('.card h2')
        heading = await page.locator('.card h2').inner_text()
        print('Actual center-click panel:', heading)
        assert heading == 'State Scholarships', f'State Scholarships center opens {heading}'
        print('PASS: mobile State Scholarships real center click')
    except Exception as exc:
        print('FAIL: mobile label pointer regression:', repr(exc))
        raise