import { Page, Locator, expect } from '@playwright/test';

/**
 * Handles logging into Automation Anywhere Community Edition.
 *
 * NOTE: AA's login field selectors can vary slightly by tenant/version.
 * The locators below use role/label based queries where possible since
 * they tend to survive minor UI changes better than raw CSS. If your
 * tenant's login form differs, right-click -> Inspect on the username
 * field and adjust the locator in `usernameInput` / `passwordInput` below.
 */
export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.getByLabel(/username|email/i).first();
    this.passwordInput = page.getByLabel(/password/i).first();
    this.loginButton = page.getByRole('button', { name: /log ?in|sign ?in/i });
  }

  async goto() {
    await this.page.goto('/');
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    // Wait for the post-login shell (left nav with "Automation") to confirm success
    // exact: true avoids also matching "Document Automation" in the same nav
    await expect(this.page.getByRole('link', { name: 'Automation', exact: true })).toBeVisible({
      timeout: 20_000,
    });
  }
}
