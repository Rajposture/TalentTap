import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR;

test.describe('TalentTap core recruiter flows', () => {
  test('table, drawer, decisions, undo, scheduling, notes persistence, and responsive viewports', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleErrors.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    // 1. Desktop 1440px — opens directly on Applicants
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/applicants');
    await expect(page.getByRole('heading', { name: 'Senior Frontend Engineer' })).toBeVisible();
    await expect(page.getByText('Meenakshi Sundaram')).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/review-table-1440.png` });
    }

    // 2. Search & removable chip
    const searchInput = page.getByLabel('Search candidates');
    await searchInput.fill('Venkataramana');
    await expect(page.getByText('Venkataramana Subramaniyam Krishnan')).toBeVisible();
    await expect(page.getByText('Showing 1 of 24 applicants')).toBeVisible();
    await page.getByLabel(/Remove Search/).click();
    await expect(page.getByText('Showing 24 of 24 applicants')).toBeVisible();

    // 3. Open Candidate Drawer without losing table context
    await page.getByText('Rishabh Tandon').click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Career timeline')).toBeVisible();
    await expect(page).toHaveURL(/candidate=app-cand-02/);

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/review-drawer-1440.png` });
    }

    // 4. Autosave notes and verify persistence after reload
    const notesBox = drawer.getByRole('textbox', { name: 'Recruiter notes' });
    await notesBox.fill('Strong React architecture across consulting stints.');
    await expect(drawer.getByText('Saved')).toBeVisible({ timeout: 5000 });

    // 5. Schedule Interview dialog — verify clash warning, IST default, no-invite notice, and save
    await drawer.getByRole('button', { name: 'Schedule', exact: true }).click();
    const scheduleModal = page.getByRole('dialog', { name: 'Schedule interview' });
    await expect(scheduleModal).toBeVisible();
    await expect(scheduleModal.getByText('No invite is sent.')).toBeVisible();
    // Default slot 2026-12-30 11:00 with Rohan Kulkarni intentionally clashes with seeded Nandini Raghavan
    await expect(scheduleModal.getByText('Schedule clash detected')).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/review-schedule-1440.png` });
    }

    // Pick a clash-free time and save
    await scheduleModal.getByLabel('Start time').fill('16:30');
    await expect(scheduleModal.getByText('Schedule clash detected')).not.toBeVisible();
    await scheduleModal.getByRole('button', { name: /Save interview/ }).click();
    await expect(scheduleModal).not.toBeVisible();

    // Status should now be Scheduled inside the drawer
    await expect(drawer.getByText('Scheduled').first()).toBeVisible();

    // Close drawer via Escape
    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();

    // Reload page and confirm persistence (scheduled status + saved note)
    await page.reload();
    await page.getByText('Rishabh Tandon').click();
    const reloadedDrawer = page.getByRole('dialog');
    await expect(reloadedDrawer.getByText('Scheduled').first()).toBeVisible();
    await expect(reloadedDrawer.getByRole('textbox', { name: 'Recruiter notes' })).toHaveValue(
      'Strong React architecture across consulting stints.'
    );

    // 6. Test Shortlist + Undo toast
    const notifications = page.getByRole('region', { name: /Notifications/i });
    await reloadedDrawer.getByRole('button', { name: 'Shortlist', exact: true }).click();
    await expect(notifications.getByText('Rishabh Tandon moved to Shortlisted.')).toBeVisible();
    await notifications.getByRole('button', { name: 'Undo' }).click();
    await expect(reloadedDrawer.getByText('Scheduled').first()).toBeVisible();

    await page.keyboard.press('Escape');

    // 7. Test Reject validation (requires reason)
    await page.getByLabel('Reject Aarav Menon').click();
    const rejectModal = page.getByRole('dialog', { name: 'Reject candidate' });
    await rejectModal.getByRole('button', { name: 'Confirm reject' }).click();
    await expect(rejectModal.getByText(/Select a reason/)).toBeVisible();
    await rejectModal.getByText('Experience level mismatch').click();
    await rejectModal.getByRole('button', { name: 'Confirm reject' }).click();
    await expect(rejectModal).not.toBeVisible();
    await expect(notifications.getByText('Aarav Menon moved to Rejected.')).toBeVisible();

    // 8. Responsive checks at 1024px, 768px, and 390px
    await page.setViewportSize({ width: 1024, height: 768 });
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/review-table-1024.png` });
    }

    await page.setViewportSize({ width: 768, height: 1024 });
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/review-table-768.png` });
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText(/swipe right to Shortlist/i)).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/review-mobile-390.png` });
    }

    // Open mobile bottom sheet drawer
    await page.getByText('Meenakshi Sundaram').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/review-mobile-drawer-390.png` });
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
