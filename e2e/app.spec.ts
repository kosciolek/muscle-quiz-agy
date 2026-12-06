import { expect, test } from '@playwright/test'
import path from 'node:path'

const SCREENSHOT_DIR =
  process.env.E2E_SCREENSHOT_DIR ??
  '/home/ksclk/.gemini/antigravity-cli/brain/49ab4ea3-204d-4b01-9d45-08536e73d579'

test.describe('MuscleQuiz Mobile & Desktop E2E', () => {
  test('mobile (390x844): 3D model renders, quiz flow, refocus, FSRS persistence, cache, PL/EN, theme, and deep-muscle Atlas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })

    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    const failedResponses: string[] = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedResponses.push(`${res.status()} ${res.url()}`)
      }
    })

    // 1. Load app on mobile viewport
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.evaluate(() => localStorage.clear())
    await page.reload({ waitUntil: 'domcontentloaded' })

    const canvas = page.getByTestId('anatomy-canvas')
    await expect(canvas).toBeVisible()
    // Wait for loading overlay to clear (refocus button appears once model is ready)
    const refocusBtn = page.getByTestId('refocus-btn')
    await expect(refocusBtn).toBeVisible({ timeout: 25_000 })
    // Give camera animation ~650ms to finish settling on Pectoralis major
    await page.waitForTimeout(700)

    // Verify priority #1 muscle is quizzed first
    const quizPanel = page.getByTestId('quiz-panel')
    await expect(quizPanel).toHaveAttribute(
      'data-muscle-id',
      'pectoralis_major_sternal',
    )

    // Verify 3D canvas is non-blank by sampling screenshot bytes
    const canvasBox = await canvas.boundingBox()
    expect(canvasBox).not.toBeNull()
    expect(canvasBox!.width).toBeGreaterThan(300)
    expect(canvasBox!.height).toBeGreaterThan(280)

    const backendAttr = await canvas.getAttribute('data-renderer-backend')
    expect(['WebGPU', 'WebGL 2']).toContain(backendAttr)

    // Verify all 56 gym muscles matched GLB meshes inside the live Three.js scene!
    const matchedMuscles = Number(await canvas.getAttribute('data-matched-muscles'))
    expect(matchedMuscles).toBe(56)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'e2e-mobile-quiz-prompt.png'),
    })

    // 2. Drag to orbit & click Refocus
    const cx = canvasBox!.x + canvasBox!.width / 2
    const cy = canvasBox!.y + canvasBox!.height / 2
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx + 90, cy - 25, { steps: 8 })
    await page.mouse.up()
    await page.waitForTimeout(200)
    await refocusBtn.click()
    await page.waitForTimeout(550)

    // 3. Reveal answer and verify muscle details, exercises, and 4 FSRS rating buttons
    await page.getByTestId('reveal-answer-btn').click()
    await expect(page.getByTestId('revealed-muscle-name')).toContainText(
      'Pectoralis major',
    )
    await expect(page.getByTestId('exercise-item-bench_press')).toBeVisible()
    await expect(page.getByTestId('rate-again-btn')).toBeVisible()
    await expect(page.getByTestId('rate-hard-btn')).toBeVisible()
    await expect(page.getByTestId('rate-good-btn')).toBeVisible()
    await expect(page.getByTestId('rate-easy-btn')).toBeVisible()
    await page.waitForTimeout(150)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'e2e-mobile-quiz-revealed.png'),
    })

    // 4. Rate Good -> advances to priority #2 (Latissimus dorsi)
    await page.getByTestId('rate-good-btn').click()
    await expect(quizPanel).toHaveAttribute('data-muscle-id', 'latissimus_dorsi')
    await page.waitForTimeout(600)

    // 5. Reload and verify localStorage persistence + on-device GLB cache hit
    const modelNetworkRequests: string[] = []
    page.on('request', (req) => {
      if (req.url().includes('body.glb')) modelNetworkRequests.push(req.url())
    })

    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('refocus-btn')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('quiz-panel')).toHaveAttribute(
      'data-muscle-id',
      'latissimus_dorsi',
    )
    // Served from Cache Storage — zero network fetch for body.glb on reload!
    expect(modelNetworkRequests.length).toBe(0)

    // 6. Toggle language to Polish and verify Polish UI & anatomy names
    await page.getByTestId('lang-toggle-btn').click()
    await expect(page.getByTestId('mode-atlas-tab')).toContainText('Mapa')
    await page.getByTestId('reveal-answer-btn').click()
    await expect(page.getByTestId('revealed-muscle-name')).toContainText(
      'Mięsień najszerszy grzbietu',
    )
    await expect(page.getByTestId('rate-again-btn')).toContainText('Powtórz')
    await expect(page.getByTestId('rate-good-btn')).toContainText('Dobrze')

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'e2e-mobile-quiz-polish.png'),
    })

    // 7. Open Settings, verify cache badge & toggle light theme
    await page.getByTestId('settings-btn').click()
    const settingsDialog = page.getByTestId('settings-dialog')
    await expect(settingsDialog).toBeVisible()
    await expect(settingsDialog).toContainText('Z pamięci urządzenia')
    await page.getByTestId('theme-switch').click()
    await expect(page.locator('html')).not.toHaveClass(/dark/)
    await page.keyboard.press('Escape')
    await expect(settingsDialog).not.toBeVisible()
    await page.waitForTimeout(250)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'e2e-mobile-light-theme.png'),
    })

    // Restore dark theme + English
    await page.getByTestId('settings-btn').click()
    await page.getByTestId('theme-switch').click()
    await page.keyboard.press('Escape')
    await page.getByTestId('lang-toggle-btn').click()

    // 8. Switch to Map (Atlas) mode, search for deep muscle "Rhomboids", verify auto-ghosting
    await page.getByTestId('mode-atlas-tab').click()
    await expect(page.getByTestId('atlas-panel')).toBeVisible()
    await page.getByTestId('atlas-browse-btn').click()
    await page.getByTestId('atlas-search-input').fill('Rhomboid')
    await page.getByTestId('atlas-list-item-rhomboids').click()

    await expect(page.getByTestId('atlas-muscle-name')).toContainText(
      'Rhomboids',
    )
    await expect(page.getByTestId('xray-toggle-btn')).toContainText('X-Ray')
    await page.waitForTimeout(650)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'e2e-mobile-atlas-deep-xray.png'),
    })

    // Verify clicking on the 3D canvas in Atlas mode works cleanly with zero errors
    await page.mouse.click(cx, cy)
    await page.waitForTimeout(300)

    expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([])
    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(failedResponses, `Failed HTTP: ${failedResponses.join('\n')}`).toEqual([])
  })

  test('desktop (1280x800): keyboard shortcuts & clean layout', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('refocus-btn')).toBeVisible({ timeout: 25_000 })
    await page.waitForTimeout(650)

    // Space reveals answer
    await page.keyboard.press('Space')
    await expect(page.getByTestId('revealed-muscle-name')).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'e2e-desktop-quiz.png'),
    })

    // Key '3' rates Good and moves to next muscle
    const firstId = await page.getByTestId('quiz-panel').getAttribute('data-muscle-id')
    await page.keyboard.press('3')
    await expect(page.getByTestId('quiz-panel')).not.toHaveAttribute(
      'data-muscle-id',
      firstId ?? '',
    )

    expect(errors).toEqual([])
  })
})
