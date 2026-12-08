import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { learningItems, tools } from '../../src/content/chapter'

test('main views have no critical or serious accessibility violations', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    for (const route of ['/', '/#/tanulas', '/#/gyakorlas', '/#/ismetles', '/#/vizsga', '/#/haladas']) {
      await page.goto(route)
      await expect(page.getByRole('main')).toBeVisible()
      if (colorScheme === 'light' && route === '/') await page.waitForTimeout(2600)

      const results = await new AxeBuilder({ page }).analyze()
      const significantViolations = results.violations.filter(
        (violation) => violation.impact === 'critical' || violation.impact === 'serious',
      )
      expect(
        significantViolations.flatMap((violation) =>
          violation.nodes.map(
            (node) => `${violation.id}: ${node.target.join(', ')} (${node.failureSummary ?? violation.help})`,
          ),
        ),
        `Accessibility violations on ${route} in ${colorScheme} mode`,
      ).toEqual([])
    }
  }
})

test('practice choices can be changed with the keyboard', async ({ page }) => {
  await page.goto('/#/gyakorlas')
  await page.getByLabel('Feladattípus').selectOption('dress_worker')

  const firstChoice = page.getByRole('checkbox').first()
  await firstChoice.focus()
  await page.keyboard.press('Space')
  await expect(firstChoice).toBeChecked()
})

test('practice offers only the three selected task types', async ({ page }) => {
  await page.goto('/#/gyakorlas')
  const taskTypeSelect = page.getByLabel('Feladattípus')
  await expect(taskTypeSelect.locator('option')).toHaveText([
    'Minden feladattípus',
    'Védőfelszerelés',
    'Hibanyomozás',
    'Eszköztáska',
  ])
})

test('study view shows each tool and filters the catalog by category', async ({ page }) => {
  await page.goto('/#/tanulas')

  await expect(page.getByRole('heading', { name: 'Az eszközök külön-külön' })).toBeVisible()
  await expect(page.locator('.tool-card')).toHaveCount(tools.length)
  for (const tool of tools) {
    await expect(page.getByRole('heading', { name: tool.name, exact: true })).toBeVisible()
  }

  await page.getByRole('button', { name: /Szögmérés/ }).click()
  await expect(page.locator('.tool-card')).toHaveCount(
    tools.filter((tool) => tool.category === 'angle').length,
  )
  await expect(page.getByRole('heading', { name: 'Acél derékszög' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Védősisak' })).toHaveCount(0)
})

test('targeted practice creates an eight-task round', async ({ page }) => {
  await page.goto('/#/gyakorlas?competency=ppe_head')
  await expect(page.getByText('Feladat 1 / 8')).toBeVisible()
  await page.getByRole('button', { name: 'Következő feladat' }).click()
  await expect(page.getByText('Feladat 2 / 8')).toBeVisible()
})

test('a successful practice task consolidates after a delayed variant retest', async ({ page }) => {
  const item = learningItems.find((candidate) => candidate.type === 'dress_worker')
  if (!item || item.type !== 'dress_worker') throw new Error('Missing dress-worker test content.')
  const [practiceVariant, retestVariant] = item.variants
  if (!practiceVariant || !retestVariant) throw new Error('Expected two dress-worker variants.')

  const answerVariant = async (variant: typeof practiceVariant) => {
    for (const requiredId of variant.required) {
      const option = variant.equipment.find((entry) => entry.id === requiredId)
      if (!option) throw new Error(`Missing equipment option: ${requiredId}`)
      await page.getByLabel(option.label).check()
    }
    await page.getByRole('button', { name: 'Válasz ellenőrzése' }).click()
  }

  await page.clock.install({ time: new Date('2026-12-01T12:00:00.000Z') })
  await page.goto(`/#/gyakorlas?item=${item.id}`)
  await answerVariant(practiceVariant)
  await expect(page.getByText('Ideiglenes pont')).toBeVisible()

  await page.clock.fastForward(72 * 60 * 60 * 1000)
  await page.getByRole('link', { name: 'Ismétlés', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Ismétlés indítása' })).toBeVisible()
  await page.getByRole('link', { name: 'Ismétlés indítása' }).click()
  await answerVariant(retestVariant)
  await expect(page.getByText('A tudásmegőrzési ellenőrzés sikerült.')).toBeVisible()

  await page.getByRole('link', { name: 'Haladás', exact: true }).click()
  await expect(page.getByRole('img', { name: /Végleges: 1 feladat/ })).toBeVisible()
})

test('mobile layout fits a 360 pixel viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/#/gyakorlas')
  await expect(page.getByRole('main')).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true)

  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.filter((violation) => violation.impact === 'critical' || violation.impact === 'serious'))
    .toEqual([])
})
