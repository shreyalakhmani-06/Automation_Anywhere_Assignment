import { Page, Locator, expect } from '@playwright/test';

/**
 * The LIVE, interactive form task view - this is the page that appears
 * after running the Process, e.g. "1-3 Automation Assignment Test Run".
 * This is NOT the Form Builder canvas - the builder's "Preview" is a
 * static mockup, and standalone forms are not independently runnable in
 * AA CE. This page object targets the real running instance.
 *
 * Element IDs discovered while building the form:
 *   TextBox    -> Element ID "TextBox0", label "TextBox"
 *   Select File -> Element ID "File0",    label "Select a file"
 */
export class FormTaskPage {
  readonly page: Page;
  readonly textBox: Locator;
  readonly browseLink: Locator;
  readonly fileInput: Locator;
  readonly uploadedFileName: Locator;
  readonly submitButton: Locator;
  readonly requestClosedMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    // The input's accessible name is its placeholder "Enter text", not
    // the adjacent "TextBox" label (that text isn't wired via for/id or
    // aria-labelledby, so getByLabel can't reach it) - confirmed via the
    // page's accessibility snapshot.
    this.textBox = page.getByRole('textbox', { name: 'Enter text' });
    this.browseLink = page.getByText('browse');
    // The actual <input type="file"> is hidden behind "browse";
    // Playwright can still target it directly to set files without a real
    // OS file-picker dialog.
    this.fileInput = page.locator('input[type="file"]');
    // Matches whatever filename appears after upload, based on the
    // fixture's extension, rather than a hardcoded filename.
    this.uploadedFileName = page.getByText(/\.(pdf|txt)$/);
    this.submitButton = page.getByRole('button', { name: 'Submit', exact: true });
    this.requestClosedMessage = page.getByText('Request is closed');
  }

  async fillTextBox(value: string) {
    await this.textBox.fill(value);
  }

  async uploadFile(filePath: string) {
    // setInputFiles works even if the <input> is visually hidden behind
    // the "Drop file here or browse" control.
    await this.fileInput.setInputFiles(filePath);
  }

  async submit() {
    await this.submitButton.click();
  }

  async expectRequestClosed() {
    await expect(this.requestClosedMessage).toBeVisible({ timeout: 20_000 });
  }
}
