import { expect, test } from '@playwright/test';
import { collectErrors, driveFromBriefing, lowGraphics, openJourney } from './helpers';

test('selecting Razorback loads and saves its own quarry camp', async ({ page }) => {
  const errors = collectErrors(page);
  await lowGraphics(page);
  await page.goto('/');
  await openJourney(page);
  await expect(page.getByRole('button', { name: 'Ironbark Creek' })).toBeVisible();
  await page.getByRole('button', { name: 'Razorback Quarry' }).click();
  await expect(page.locator('.welcome-route')).toContainText('six technical lines');
  await page.getByRole('button', { name: 'Load level' }).click();
  await expect(page.locator('.briefing h2')).toHaveText('Razorback Quarry');
  await driveFromBriefing(page);
  expect(await page.evaluate(() => window.__game!.episodeId())).toBe('razorback');
  await expect
    .poll(async () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('4wdsim.save.v2')!).episodes?.razorback?.checkpoint?.camp,
      ),
    )
    .toBe('quarry-base');
  expect(errors).toEqual([]);
});
