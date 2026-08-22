import { Page, Locator, expect } from '@playwright/test';

/**
 * The "Automation" page - left folder tree + "Files and folders" table.
 * This is the screen you land on after login, and where you navigate
 * into your AutomationAssignment folder and open the Process from.
 */
export class AutomationListPage {
  readonly page: Page;
  readonly automationNavLink: Locator;
  readonly createButton: Locator;
  readonly folderTree: Locator;

  constructor(page: Page) {
    this.page = page;
    this.automationNavLink = page.getByRole('link', { name: 'Automation', exact: true });
    this.createButton = page.getByRole('button', { name: /create/i });
    this.folderTree = page.locator('text=Folders').locator('..');
  }

  async goto() {
    await this.automationNavLink.click();
    await expect(this.page.getByText('Files and folders')).toBeVisible();
  }

  /** Click a folder by its visible name in the left folder tree (e.g. "AutomationAssignment"). */
  async openFolder(folderName: string) {
    await this.page.getByText(folderName, { exact: false }).first().click();
  }

  /** Click a file/process/form row by its name in the "Files and folders" table. */
  async openItem(itemName: string) {
    await this.page.getByRole('link', { name: itemName, exact: true }).click();
  }
}
