import { test, expect } from '@playwright/test';
import * as path from 'path';
import { LoginPage } from '../pages/LoginPage';
import { AutomationListPage } from '../pages/AutomationListPage';
import { ProcessRunnerPage } from '../pages/ProcessRunnerPage';
import { FormTaskPage } from '../pages/FormTaskPage';

const FOLDER_NAME = process.env.AA_FOLDER_PATH?.split('\\').pop() ?? 'AutomationAssignment';
const PROCESS_NAME = process.env.AA_PROCESS_NAME ?? 'AutomationTestProcess';
const SAMPLE_FILE = path.join(__dirname, '..', 'fixtures', 'sample-upload.txt');

test.describe('UC1 - UI Form Upload Flow', () => {
  test.beforeEach(async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(process.env.AA_USERNAME!, process.env.AA_PASSWORD!);
  });

  test('should fill the TextBox, upload a file, and submit successfully', async ({ page }) => {
    const list = new AutomationListPage(page);
    await list.goto();

    await test.step('Navigate to the assignment folder and open the process', async () => {
      await list.openFolder(FOLDER_NAME);
      await list.openItem(PROCESS_NAME);
    });

    let taskPage: import('@playwright/test').Page;

    await test.step('Run the process to get a live form task', async () => {
      const runner = new ProcessRunnerPage(page);
      taskPage = await runner.run(); // Run opens a NEW browser tab - use that page from here on
    });

    const form = new FormTaskPage(taskPage!);

    await test.step('Assert UI elements are visible before interacting', async () => {
      await expect(form.textBox).toBeVisible();
      await expect(form.browseLink).toBeVisible();
    });

    await test.step('Enter text and upload a file', async () => {
      await form.fillTextBox('Shreya123');
      await form.uploadFile(SAMPLE_FILE);
      await expect(form.uploadedFileName).toBeVisible();
    });

    await test.step('Submit the form and verify completion', async () => {
      await form.submit();
      await form.expectRequestClosed();
    });
  });
});
