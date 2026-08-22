import { Page, Locator, expect } from '@playwright/test';

/**
 * The Process Builder screen (opened after clicking a Process in the
 * Automation list). We only need the "Run" action from here - we are
 * not editing the workflow via automation, just triggering an execution
 * so the live Form task renders (see FormTaskPage).
 *
 * NOTE: the page renders two "Run" buttons in the DOM (likely a
 * responsive/collapsed-toolbar duplicate) - `.locator(':visible')`
 * picks only the one actually shown. It's also disabled for a moment
 * while the process finishes loading/validating, so we wait for it to
 * become enabled before clicking rather than clicking immediately.
 */
export class ProcessRunnerPage {
  readonly page: Page;
  readonly runButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.runButton = page.getByRole('button', { name: 'Run', exact: true }).locator(':visible').first();
  }

  /**
   * Clicking Run opens a NEW browser tab (confirmed via screenshot - two
   * tabs visible), not a same-page navigation. We must capture that new
   * tab/page explicitly and interact with IT from here on, not the
   * original Process Builder page.
   */
  async run(): Promise<Page> {
    await expect(this.runButton).toBeEnabled({ timeout: 15_000 });

    const [taskPage] = await Promise.all([
      this.page.context().waitForEvent('page'),
      this.runButton.click(),
    ]);
    await taskPage.waitForLoadState();

    // The new tab shows an intermediate "Set input variable" screen
    // (even when "No input required") - confirm it to proceed.
    const confirmButton = taskPage.getByRole('button', { name: 'Confirm', exact: true });
    await expect(confirmButton).toBeVisible({ timeout: 20_000 });
    await confirmButton.click();

    // Now it shows the live task view - wait for the Submit button.
    await expect(taskPage.getByRole('button', { name: 'Submit', exact: true })).toBeVisible({
      timeout: 30_000,
    });

    return taskPage;
  }
}
