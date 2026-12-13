import { expect, test } from '@playwright/test'

test('/ loads and credits pronouns.page under the OQL', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const footer = page.getByRole('contentinfo')
    await expect(
        footer.getByRole('link', { name: 'pronouns.page', exact: true }),
    ).toHaveAttribute('href', 'https://en.pronouns.page')
    await expect(
        footer.getByRole('link', { name: /Opinionated Queer License/ }),
    ).toHaveAttribute('href', 'https://en.pronouns.page/license')
})

test('unknown paths get the 404 page', async ({ page }) => {
    const response = await page.goto('/no/such/page')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Page not found',
    )
})

test('/ never mentions the old practice sentences', async ({ page }) => {
    await page.goto('/')
    await expect(
        page.getByText(/fill-in-the-blank|practice sentences/),
    ).toHaveCount(0)
})

test.describe('site header', () => {
    test.use({ viewport: { width: 400, height: 600 } })

    test('sticks, shrinks on scroll down, and the mark goes back to top', async ({
        page,
    }) => {
        await page.goto('/profile/testcard')
        const header = page.locator('[data-site-header]')
        const brand = header.locator('[data-brand]')
        await expect(brand).toHaveAttribute('href', '/')
        await expect(brand).toContainText('transbot.net')
        await expect(header).not.toHaveAttribute('data-condensed')

        await page.mouse.wheel(0, 600)
        await expect(header).toHaveAttribute('data-condensed', '')
        await expect(brand).toHaveAccessibleName('Back to top')
        // Still at the top of the viewport while scrolled.
        expect((await header.boundingBox())?.y).toBe(0)

        await brand.click()
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
        await expect(header).not.toHaveAttribute('data-condensed')
        await expect(page).toHaveURL(/\/profile\/testcard$/)
    })

    test('links to making a new link', async ({ page }) => {
        await page.goto('/profile')
        await expect(
            page
                .getByRole('navigation', { name: 'Main' })
                .getByRole('link', { name: 'Make a link' }),
        ).toHaveAttribute('href', '/')
    })
})
