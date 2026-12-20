import { expect, test, type Page } from '@playwright/test'

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com'
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'AdminPass123'
const RUN = Date.now().toString(36)
// Suffixed per project so the desktop and mobile runs don't collide.
let R = RUN
let EVENT_TITLE = ''
let EVENT_SLUG = ''

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/profile/)
}

async function nav(page: Page, label: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: label }).click()
}

test.describe.serial('organiser + participant journeys', () => {
  test.beforeAll(async ({}, info) => {
    R = `${RUN}${info.project.name[0]}`
    EVENT_TITLE = `E2E Study Jam ${R}`
    EVENT_SLUG = `e2e-study-jam-${R}`
  })

  test('admin creates and publishes an event with a quiz and a challenge', async ({ page }) => {
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto('/admin/events')
    await page.getByRole('button', { name: 'New event' }).click()
    await page.getByLabel('Title').fill(EVENT_TITLE)
    await expect(page.getByLabel('URL slug')).toHaveValue(EVENT_SLUG)
    await page.getByLabel('Short summary').fill('Hands-on with the Gemini API')
    const now = new Date(Date.now() + 5.5 * 3600_000 - 3600_000)
    const later = new Date(Date.now() + 5.5 * 3600_000 + 7 * 86400_000)
    await page.getByLabel('Starts (IST)').fill(now.toISOString().slice(0, 16))
    await page.getByLabel('Ends (IST)').fill(later.toISOString().slice(0, 16))
    await page.getByText('Published', { exact: true }).click()
    await page.getByRole('button', { name: 'Create event' }).click()
    await expect(page.getByRole('heading', { name: `Edit: ${EVENT_TITLE}` })).toBeVisible()

    // Quiz
    await page.goto('/admin/arena')
    await page.getByRole('button', { name: 'New activity' }).click()
    await page.getByLabel('Title').fill(`Quiz ${R}`)
    await page.getByLabel('Event').selectOption({ label: EVENT_TITLE })
    await page.getByLabel('Time limit (minutes)').fill('5')
    await page.getByText('Active (visible and open)').click()
    await page.getByRole('button', { name: 'Create activity' }).click()
    await page.getByRole('button', { name: 'Question', exact: true }).click()
    await page.getByPlaceholder('Question').fill('What does GDG stand for?')
    const opts = ['Google Developer Groups', 'Global Design Guild', 'Great Data Group', 'Git Developer Gang']
    for (let i = 0; i < 4; i++) await page.getByPlaceholder(`Option ${i + 1}`).fill(opts[i]!)
    await page.getByLabel('Option 1 is correct').check()
    await page.getByRole('button', { name: 'Save questions' }).click()
    await expect(page.getByText('Saved.')).toBeVisible()

    // Challenge
    await page.goto('/admin/arena')
    await page.getByRole('button', { name: 'New activity' }).click()
    await page.getByLabel('Title').fill(`Prompt Wars ${R}`)
    await page.getByLabel('Type').selectOption('submission')
    await page.getByLabel('Event').selectOption({ label: EVENT_TITLE })
    await page.getByLabel('Maximum score').fill('20')
    await page.getByText('Active (visible and open)').click()
    await page.getByRole('button', { name: 'Create activity' }).click()
    await expect(page.getByRole('heading', { name: `Edit: Prompt Wars ${R}` })).toBeVisible()
  })

  test('participant registers, takes the quiz, submits a challenge and climbs the leaderboard', async ({ page }) => {
    // Visitor discovers the event
    await page.goto('/')
    await nav(page, 'Events')
    await page.getByRole('tab', { name: 'Ongoing' }).click()
    await page.getByRole('link', { name: EVENT_TITLE }).click()
    await expect(page.getByRole('heading', { level: 1, name: EVENT_TITLE })).toBeVisible()

    // Sign up from the registration box
    await page.getByRole('link', { name: 'Sign in to register' }).click()
    await page.getByRole('tab', { name: 'Create account' }).click()
    await page.getByLabel('Full name').fill('E2E Tester')
    await page.getByLabel('Username').fill(`tester_${R}`)
    await page.getByLabel('Email').fill(`tester_${R}@example.com`)
    await page.getByLabel('Password').fill('secret123!')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page).toHaveURL(new RegExp(`/events/${EVENT_SLUG}`))
    await page.getByRole('button', { name: 'Register Now' }).click()
    await expect(page.getByText('You’re registered')).toBeVisible()

    // Arena → quiz
    await nav(page, 'Arena')
    await page.getByRole('link', { name: new RegExp(`Quiz ${R}`) }).first().click()
    await page.getByRole('button', { name: 'Start quiz' }).click()
    await expect(page.getByRole('timer')).toBeVisible()
    await page.locator('fieldset label', { hasText: 'Google Developer Groups' }).click()
    await page.getByRole('button', { name: 'Submit quiz' }).click()
    await page.getByRole('button', { name: 'Submit', exact: true }).click()
    await expect(page.getByText('Your result')).toBeVisible()
    await expect(page.getByText('+1')).toBeVisible()

    // Challenge submission
    await page.goto(`/arena/prompt-wars-${R}`)
    await page.getByLabel('Your submission').fill('Explain recursion to a 10-year-old using Russian dolls.')
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(page.getByText('waiting for organisers to score it')).toBeVisible()

    // Leaderboard + profile
    await nav(page, 'Leaderboard')
    await expect(page.getByRole('list', { name: 'Rankings' }).getByText('E2E Tester (you)')).toBeVisible()
    await page.goto('/profile')
    await expect(page.getByRole("link", { name: `Quiz ${R}` })).toBeVisible()
    await expect(page.getByText('First Steps', { exact: true }).first()).toBeVisible()
  })

  test('admin scores the challenge and publishes results', async ({ page }) => {
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto('/admin/submissions')
    const item = page.locator('li', { hasText: `tester_${R}` })
    await item.getByLabel('Score').fill('17')
    await item.getByRole('button', { name: 'Save score' }).click()
    // Scored entries leave the "Needs score" list
    await expect(page.locator('li', { hasText: `tester_${R}` })).toHaveCount(0)
    await page.goto('/admin/arena')
    await page.getByRole('button', { name: `Prompt Wars ${R}` }).click()
    await page.getByRole('button', { name: 'Publish results' }).click()
    await expect(page.getByText(/1 awarded/)).toBeVisible()
    await page.goto(`/leaderboard?board=event&event=${EVENT_SLUG}`)
    await expect(page.getByRole('list', { name: 'Rankings' }).getByText('18')).toBeVisible() // 1 quiz + 17 challenge
  })

  test('admin adds a prize to the rewards shop', async ({ page }) => {
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto('/admin/rewards')
    await page.getByRole('tab', { name: 'Prizes' }).click()
    await page.getByRole('button', { name: 'New prize' }).click()
    await page.getByLabel('Prize name').fill(`Sticker ${R}`)
    await page.getByLabel('Cost (points)').fill('10')
    await page.getByLabel('Stock').fill('5')
    await page.getByRole('group', { name: 'Picture' }).getByRole('button', { name: 'sticker' }).click()
    await page.getByText('Show in the shop').click()
    await page.getByRole('button', { name: 'Add prize' }).click()
    await expect(page.locator('li', { hasText: `Sticker ${R}` }).getByText('In shop')).toBeVisible()
  })

  test('participant redeems the prize with leaderboard points', async ({ page }) => {
    await signIn(page, `tester_${R}@example.com`, 'secret123!')
    await nav(page, 'Rewards')
    await expect(page.getByRole('heading', { level: 1, name: /Rewards/ })).toBeVisible()
    const card = page.locator('#loot-shelf li', { hasText: `Sticker ${R}` })
    await card.getByRole('button', { name: 'Grab', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox', { name: 'Note for the team' }).fill('One for my laptop')
    await dialog.getByRole('button', { name: 'Grab it' }).click()
    // The claw animation plays, then the ticket appears
    await expect(page.getByRole('status')).toContainText('Request sent', { timeout: 15_000 })
    await dialog.getByRole('button', { name: 'Nice!' }).click()
    await expect(dialog).toHaveCount(0)
    const loot = page.getByRole('region', { name: 'My loot' })
    await expect(loot.getByText('Checking', { exact: true })).toBeVisible()
    await expect(card.getByRole('button', { name: 'Limit reached' })).toBeDisabled()
    // Spending never lowers the leaderboard score
    await nav(page, 'Leaderboard')
    await expect(page.getByRole('list', { name: 'Rankings' }).getByText('E2E Tester (you)')).toBeVisible()
  })

  test('admin verifies the member, approves and hands the prize over', async ({ page }) => {
    await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto('/admin/rewards')
    const row = page.locator('li', { hasText: `tester_${R}` }).filter({ hasText: `Sticker ${R}` })
    await row.getByRole('button', { name: 'Review' }).click()
    await expect(row.getByText('Where the points came from')).toBeVisible()
    await expect(row.getByText(`Quiz ${R}`)).toBeVisible()
    await row.getByRole('button', { name: 'Approve' }).click()
    await expect(page.locator('li', { hasText: `tester_${R}` }).filter({ hasText: `Sticker ${R}` })).toHaveCount(0)
    await page.getByLabel('Status').selectOption('approved')
    const approved = page.locator('li', { hasText: `tester_${R}` }).filter({ hasText: `Sticker ${R}` })
    await approved.getByRole('button', { name: 'Details' }).click()
    await approved.getByRole('button', { name: 'Mark as handed over' }).click()
    await page.getByLabel('Status').selectOption('fulfilled')
    await expect(page.locator('li', { hasText: `tester_${R}` }).filter({ hasText: `Sticker ${R}` }).getByText('Handed over')).toBeVisible()
  })
})

test('theme: system default, manual override persists, back to system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: /Sign in and settings/ }).click()
  await page.getByRole('radio', { name: 'Light' }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await page.getByRole('button', { name: /Sign in and settings/ }).click()
  await page.getByRole('radio', { name: 'System' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('navigation highlights the active page and nothing overflows', async ({ page }) => {
  await page.goto('/')
  for (const [label, path] of [['Events', '/events'], ['Arena', '/arena'], ['Leaderboard', '/leaderboard'], ['Rewards', '/rewards'], ['About', '/about'], ['Home', '/']] as const) {
    await nav(page, label)
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  }
})
