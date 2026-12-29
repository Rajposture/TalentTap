import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR;

test.describe('TalentTap end-to-end recruiter & candidate portal flows', () => {
  test('landing page, public applicant submission, admin login, core dashboard flows, extras, sign out, 404, and all viewports', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    let allowExpected401 = false;

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        if (allowExpected401 && msg.text().includes('401 (Unauthorized)')) {
          return;
        }
        consoleErrors.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    const notifications = page.getByRole('region', { name: /Notifications/i });

    // Ensure clean seeded state when running against live backend API
    try {
      const loginRes = await page.request.post('http://127.0.0.1:4000/api/auth/login', {
        data: {
          email: process.env.ADMIN_EMAIL || 'admin@talenttap.in',
          password: process.env.ADMIN_PASSWORD || 'TalentTap@2026',
        },
      });
      if (loginRes.ok()) {
        const { token } = (await loginRes.json()) as { token: string };
        await page.request.post('http://127.0.0.1:4000/api/reset', {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // Running in localStorage sample-data mode
    }

    // 1. Desktop 1440px — Landing Page with two clear portal options
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('a[href="/login"]').first()).toBeVisible();
    await expect(page.locator('a[href="/apply"]').first()).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/portal-landing-1440.png` });
    }

    // 2. Public Candidate Application Portal -> Submit live entry into MongoDB / store
    await page.locator('a[href="/apply"]').first().click();
    await expect(page).toHaveURL(/\/apply/);
    await expect(page.getByRole('heading', { name: 'Apply for an opening' })).toBeVisible();

    await page.getByLabel('Full name *').fill('Ananya Kulkarni');
    await page.getByLabel('Email *').fill('ananya.kulkarni@example.in');
    await page.getByLabel('Phone *').fill('+91 98201 44556');
    await page.getByLabel('City / Location *').fill('Bengaluru');
    await page.getByLabel('Current company / college *').fill('Razorpay');
    await page.getByLabel('Current designation *').fill('Senior UI Engineer');
    await page.getByLabel('Experience (yrs) *').fill('4.2');
    await page.getByLabel('Notice (days) *').fill('30');
    await page.getByLabel('Current CTC (LPA)').fill('24');
    await page.getByLabel('Expected CTC (LPA)').fill('31');
    await page
      .getByLabel('Key skills (comma-separated) *')
      .fill('React, TypeScript, Design Systems');
    await page
      .getByLabel('Reason for exploring this role *')
      .fill('Excited to build calm, high-precision product experiences at TimeTappers.');
    await page.getByLabel(/TimeTappers referrer/i).fill('Kavya Iyer');

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/portal-apply-1440.png`, fullPage: true });
    }

    await page.getByRole('button', { name: /Submit application/i }).click();
    await expect(page.getByRole('heading', { name: 'Application received' })).toBeVisible();
    await expect(page.getByText('Ananya Kulkarni')).toBeVisible();

    // 3. Unauthenticated access to /applicants redirects to /login
    await page.goto('/applicants');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Admin sign in' })).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/portal-login-1440.png` });
    }

    // Wrong password shows clear error
    allowExpected401 = true;
    await page.getByLabel('Admin email').fill('admin@talenttap.in');
    await page.getByLabel('Password', { exact: true }).fill('wrong-password');
    await page.getByRole('button', { name: /Sign in to dashboard/i }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    allowExpected401 = false;

    // Fill demo credentials & sign in -> lands on /applicants with live submitted candidate!
    await page.getByRole('button', { name: 'Fill credentials' }).click();
    await page.getByRole('button', { name: /Sign in to dashboard/i }).click();
    await expect(page).toHaveURL(/\/applicants/);
    await expect(page.getByRole('heading', { name: 'Senior Frontend Engineer' })).toBeVisible();
    await expect(page.getByText('Ananya Kulkarni')).toBeVisible();
    await expect(page.getByText('Meenakshi Sundaram')).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/final-table-1440.png` });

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
    }

    // 4. Search & removable chip
    const searchInput = page.getByLabel('Search candidates');
    await searchInput.fill('Venkataramana');
    await expect(page.getByText('Venkataramana Subramaniyam Krishnan')).toBeVisible();
    await expect(page.getByText('Showing 1 of 25 applicants')).toBeVisible();
    await page.getByLabel(/Remove Search/).click();
    await expect(page.getByText('Showing 25 of 25 applicants')).toBeVisible();

    // 5. Privacy toggle hides CTC & contact
    await page.getByRole('button', { name: /Privacy/i }).click();
    await expect(page.getByText('Hidden').first()).toBeVisible();
    await page.getByRole('button', { name: /Details hidden/i }).click();

    // 6. Open Candidate Drawer without losing table context
    await page.getByText('Rishabh Tandon').click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Career timeline')).toBeVisible();
    await expect(page).toHaveURL(/candidate=app-cand-02/);

    // 7. Autosave notes
    const notesBox = drawer.getByRole('textbox', { name: 'Recruiter notes' });
    await notesBox.fill('Strong React architecture across consulting stints.');
    await expect(drawer.getByText('Saved')).toBeVisible({ timeout: 5000 });

    // 8. Schedule Interview dialog — clash warning, IST default, no-invite notice, save
    await drawer.getByRole('button', { name: 'Schedule', exact: true }).click();
    const scheduleModal = page.getByRole('dialog', { name: 'Schedule interview' });
    await expect(scheduleModal).toBeVisible();
    await expect(scheduleModal.getByText('No invite is sent.')).toBeVisible();
    await expect(scheduleModal.getByText('Schedule clash detected')).toBeVisible();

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

    // 9. Shortlist + Undo toast inside open drawer
    await reloadedDrawer.getByRole('button', { name: 'Shortlist', exact: true }).click();
    await expect(notifications.getByText('Rishabh Tandon moved to Shortlisted.')).toBeVisible();
    await notifications.getByRole('button', { name: 'Undo' }).click();
    await expect(reloadedDrawer.getByText('Scheduled').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(reloadedDrawer).not.toBeVisible();

    // 10. Bulk selection -> Compare 2 candidates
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

    // 11. Pipeline Board + keyboard Move-to-Rejected opens Reject dialog
    await page.getByRole('button', { name: 'Board', exact: true }).click();
    await expect(page.getByText(/Drag a candidate card/)).toBeVisible();
    await page.getByLabel('Move Aarav Menon to another stage').click();
    await page.getByRole('menuitem', { name: 'Rejected' }).click();
    const rejectModal = page.getByRole('dialog', { name: 'Reject candidate' });
    await rejectModal.getByRole('button', { name: 'Confirm reject' }).click();
    await expect(rejectModal.getByText(/Select a reason/)).toBeVisible();
    await rejectModal.getByText('Experience level mismatch').click();
    await rejectModal.getByRole('button', { name: 'Confirm reject' }).click();
    await expect(rejectModal).not.toBeVisible();

    // 12. Insights
    await page.getByRole('button', { name: 'Insights', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Pipeline insights' })).toBeVisible();
    await expect(page.getByText('Pipeline velocity')).toBeVisible();
    await expect(page.getByText('Pipeline funnel')).toBeVisible();

    // 13. Command Palette -> CSV Import wizard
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

    await page.getByRole('button', { name: 'Applicants', exact: true }).click();
    await expect(page.getByText('Nisha Verma')).toBeVisible();

    // 14. Keyboard shortcuts reference (?)
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
    await page.keyboard.press('Escape');

    // 15. Responsive viewports: 1024px, 768px, 390px
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.getByRole('table')).toBeVisible();

    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByRole('table')).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText(/swipe right to Shortlist/i)).toBeVisible();

    // 16. Sign out returns cleanly to Landing Page and protects /applicants
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: /Sign out/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // 17. 404 route handling
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
