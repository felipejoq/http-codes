import { test, expect } from '@playwright/test';

test('find a code and inspect a real response from the homepage', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('/');
  const input = page.getByRole('searchbox');
  await expect(input).toBeFocused();
  await input.fill('teapot');
  await page.keyboard.press('Enter');
  await expect(page.locator('#endpoint')).toHaveText('/http/418');
  const request = page.waitForResponse(r => r.url().includes('/http/418'));
  await page.getByRole('button', { name: 'Send request' }).click();
  expect((await request).status()).toBe(418);
  await expect(page.locator('#response-body')).toContainText("I'm a Teapot");
  await page.getByRole('button', { name: 'Headers', exact: true }).click();
  await expect(page.locator('#response-body')).toContainText('content-type');
  await page.getByRole('link', { name: 'View details' }).click();
  await expect(page).toHaveURL(/\/codes\/418\/?$/);
});

test('filter by family, handle a miss and return to popular codes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /5xx/ }).click();
  await expect(page.locator('#endpoint')).toHaveText('/http/500');
  await page.getByRole('searchbox').fill('xyz-missing');
  await expect(page.getByText('No codes found')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('button', { name: 'Popular' }).click();
  await expect(page.locator('#endpoint')).toHaveText('/http/200');
});

test('mobile navigation, persistent theme and direct catalog search', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.locator('#theme-toggle').click();
  await page.locator('#mobile-menu-button').click();
  await page.locator('#mobile-menu a[href="/codes"]').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.goto('/codes?q=404');
  await page.locator('.code-item a[href="/codes/404"]').click();
  await expect(page.locator('h1')).toContainText('Not Found');
  for (const path of ['/', '/codes', '/codes/599', '/docs', '/missing']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360);
  }
});

test('empty responses and proxy authentication get actionable previews', async ({ page }) => {
  await page.goto('/codes/204');
  await expect(page.locator('#response-body')).toHaveText('No response body');
  await page.locator('#try-it-btn').click();
  await expect(page.locator('#response-state')).toContainText('204');
  await expect(page.locator('#response-body')).toHaveText('No response body');

  await page.goto('/codes/407');
  await page.locator('#try-it-btn').click();
  await expect(page.locator('#response-body')).toContainText('curl -i');
  await expect(page.locator('#response-body')).toContainText('/http/407');
});
