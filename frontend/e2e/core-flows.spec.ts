import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR;

test.describe('TalentTap end-to-end recruiter flows', () => {
  test('core flows, extras (bulk, board, compare, insights, CSV import, command palette, shortcuts), 404, and all viewports', async ({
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

    const notifications = page.getByRole('region', { name: /Notifications/i });

    // Ensure clean seeded state when running against live backend API
    try {
      await page.request.post('http://127.0.0.1:4000/api/reset');
    } catch {
      // Running in localStorage sample-data mode
    }

    // 1. Desktop 1440px — opens directly on Applicants
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/applicants');
    await expect(page.getByRole('heading', { name: 'Senior Frontend Engineer' })).toBeVisible();
    await expect(page.getByText('Meenakshi Sundaram')).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-table-1440.png` });

      // Verify horizontal scroll + hovered quick actions have zero overlap with Status or Experience
      const scroller = page.locator('table').locator('..');
      await scroller.evaluate((el) => {
        el.scrollLeft = el.scrollWidth;
      });
      await page.locator('tbody tr[data-application-id]').first().hover();
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-table-hover-1440.png` });
      await scroller.evaluate((el) => {
        el.scrollLeft = 0;
      });

      // Also verify collapsed sidebar has zero logo overlap
      await page.getByLabel('Collapse sidebar').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-collapsed-1440.png` });
      await page.getByLabel('Expand sidebar').click();
      await page.waitForTimeout(250);
    }

    // 2. Search & removable chip
    const searchInput = page.getByLabel('Search candidates');
    await searchInput.fill('Venkataramana');
    await expect(page.getByText('Venkataramana Subramaniyam Krishnan')).toBeVisible();
    await expect(page.getByText('Showing 1 of 24 applicants')).toBeVisible();
    await page.getByLabel(/Remove Search/).click();
    await expect(page.getByText('Showing 24 of 24 applicants')).toBeVisible();

    // 3. Privacy toggle hides CTC & contact
    await page.getByRole('button', { name: /Privacy/i }).click();
    await expect(page.getByText('Hidden').first()).toBeVisible();
    await page.getByRole('button', { name: /Details hidden/i }).click();

    // 4. Open Candidate Drawer without losing table context
    await page.getByText('Rishabh Tandon').click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Career timeline')).toBeVisible();
    await expect(page).toHaveURL(/candidate=app-cand-02/);

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-drawer-1440.png` });
    }

    // 5. Autosave notes
    const notesBox = drawer.getByRole('textbox', { name: 'Recruiter notes' });
    await notesBox.fill('Strong React architecture across consulting stints.');
    await expect(drawer.getByText('Saved')).toBeVisible({ timeout: 5000 });

    // 6. Schedule Interview dialog — clash warning, IST default, no-invite notice, save
    await drawer.getByRole('button', { name: 'Schedule', exact: true }).click();
    const scheduleModal = page.getByRole('dialog', { name: 'Schedule interview' });
    await expect(scheduleModal).toBeVisible();
    await expect(scheduleModal.getByText('No invite is sent.')).toBeVisible();
    await expect(scheduleModal.getByText('Schedule clash detected')).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-schedule-1440.png` });
    }

    await scheduleModal.getByLabel('Start time').fill('16:30');
    await expect(scheduleModal.getByText('Schedule clash detected')).not.toBeVisible();
    await scheduleModal.getByRole('button', { name: /Save interview/ }).click();
    await expect(scheduleModal).not.toBeVisible();
    await expect(drawer.getByText('Scheduled').first()).toBeVisible();

    // Close drawer via Escape & verify persistence after reload
    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();

    await page.reload();
    await page.getByText('Rishabh Tandon').click();
    const reloadedDrawer = page.getByRole('dialog');
    await expect(reloadedDrawer.getByText('Scheduled').first()).toBeVisible();
    await expect(reloadedDrawer.getByRole('textbox', { name: 'Recruiter notes' })).toHaveValue(
      'Strong React architecture across consulting stints.'
    );

    // 7. Shortlist + Undo toast inside open drawer
    await reloadedDrawer.getByRole('button', { name: 'Shortlist', exact: true }).click();
    await expect(notifications.getByText('Rishabh Tandon moved to Shortlisted.')).toBeVisible();
    await notifications.getByRole('button', { name: 'Undo' }).click();
    await expect(reloadedDrawer.getByText('Scheduled').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(reloadedDrawer).not.toBeVisible();

    // 8. Bulk selection -> Compare 2 candidates
    await page.getByLabel('Select Rishabh Tandon').click();
    await expect(page.getByLabel('Select Rishabh Tandon')).toBeChecked();
    await page.getByLabel('Select Devansh Joshi').click();
    await expect(page.getByLabel('Select Devansh Joshi')).toBeChecked();
    const bulkBar = page.getByRole('region', { name: 'Bulk candidate actions' });
    await expect(bulkBar).toBeVisible();
    await expect(bulkBar.getByText('2 selected')).toBeVisible();
    await bulkBar.getByRole('button', { name: 'Compare (2)' }).click();

    await expect(page.getByRole('heading', { name: 'Compare candidates' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Rishabh Tandon' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Devansh Joshi' })).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-compare-1440.png` });
    }

    // 9. Pipeline Board (lazy-loaded) + keyboard Move-to-Rejected opens Reject dialog
    await page.getByRole('button', { name: 'Board', exact: true }).click();
    await expect(page.getByText(/Drag a candidate card/)).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-board-1440.png` });
    }
    await page.getByLabel('Move Aarav Menon to another stage').click();
    await page.getByRole('menuitem', { name: 'Rejected' }).click();
    const rejectModal = page.getByRole('dialog', { name: 'Reject candidate' });
    await rejectModal.getByRole('button', { name: 'Confirm reject' }).click();
    await expect(rejectModal.getByText(/Select a reason/)).toBeVisible();
    await rejectModal.getByText('Experience level mismatch').click();
    await rejectModal.getByRole('button', { name: 'Confirm reject' }).click();
    await expect(rejectModal).not.toBeVisible();

    // 10. Insights (lazy-loaded Recharts)
    await page.getByRole('button', { name: 'Insights', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Pipeline insights' })).toBeVisible();
    await expect(page.getByText('Pipeline velocity')).toBeVisible();
    await expect(page.getByText('Pipeline funnel')).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(1000);
      await page.mouse.move(540, 260);
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-insights-1440.png`, fullPage: true });
    }

    // 11. Command Palette -> CSV Import wizard
    await page.getByRole('button', { name: 'Open command palette' }).click();
    await expect(page.getByPlaceholder(/Jump to candidate/)).toBeVisible();
    await page.getByText('Import candidates from CSV').click();
    const importDialog = page.getByRole('dialog', { name: 'Import candidates from CSV' });
    await expect(importDialog).toBeVisible();
    await importDialog.getByRole('button', { name: 'Load sample CSV' }).click();
    await expect(importDialog.getByText('2 valid ready to import')).toBeVisible();
    await expect(importDialog.getByText('1 skipped due to validation errors')).toBeVisible();
    await importDialog.getByRole('button', { name: /Import 2 valid candidates/ }).click();
    await expect(importDialog).not.toBeVisible();

    // Back to Applicants table to see imported candidate Nisha Verma
    await page.getByRole('button', { name: 'Applicants', exact: true }).click();
    await expect(page.getByText('Nisha Verma')).toBeVisible();

    // 12. Keyboard shortcuts reference (?)
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
    await page.keyboard.press('Escape');

    // 13. Responsive viewports: 1024px, 768px, 390px
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.getByRole('table')).toBeVisible();

    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByRole('table')).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText(/swipe right to Shortlist/i)).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-mobile-390.png` });
    }

    // 14. 404 route handling
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: /Back to Applicants/ }).click();
    await expect(page).toHaveURL(/\/applicants/);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
