import { test, expect } from '@playwright/test';
import { AAApiClient } from '../api/AAApiClient';

/**
 * UC2 - creates a Form (TextBox, TextArea, Number) and a Process
 * (InitialStep -> FormStep -> exit) referencing it, entirely via the
 * real repository REST API. All endpoints/payloads were captured from
 * live Network tab traffic - see api/AAApiClient.ts and
 * api/payloadBuilders.ts for the exact shapes.
 */
test.describe('UC2 - API Process Creation Flow', () => {
  let client: AAApiClient;
  const folderId = process.env.AA_FOLDER_ID!;
  const folderPath = process.env.AA_FOLDER_PATH!.split('\\').pop()!; // e.g. "AutomationAssignment"

  test.beforeEach(async ({ request }) => {
    client = new AAApiClient(request, process.env.AA_URL!);
    await client.authenticate(process.env.AA_USERNAME!, process.env.AA_PASSWORD!);
  });

  test('should create a Form and a Process linking it, end to end via API', async () => {
    // Unique-ish names so repeated runs don't collide with a prior file of the same name
    const suffix = Date.now();
    const formName = `API_Form_${suffix}`;
    const processName = `API_Process_${suffix}`;

    let formFileId: string;
    let processFileId: string;

    await test.step('Step 2: retrieve the target private workspace folder', async () => {
      const folder = await client.getFolder(folderId);
      expect(folder.id).toBe(folderId);
    });

    await test.step('Step 3: create the Form file (contentType application/vnd.aa.form)', async () => {
      formFileId = await client.createFile(formName, folderId, 'application/vnd.aa.form');
      expect(formFileId).toBeTruthy();
    });

    await test.step('Step 4: save form content - TextBox, TextArea, Number fields', async () => {
      const res = await client.saveFormContent(formFileId);
      expect(res.ok()).toBeTruthy();
    });

    await test.step("Step 5: save the form's file dependencies (empty - standalone form)", async () => {
      const res = await client.saveDependencies(formFileId, []);
      expect(res.ok()).toBeTruthy();
    });

    await test.step('Step 6: create the Process file (contentType application/vnd.aa.workflow)', async () => {
      processFileId = await client.createFile(processName, folderId, 'application/vnd.aa.workflow');
      expect(processFileId).toBeTruthy();
    });

    await test.step('Step 7: save process content - InitialStep -> FormStep -> exit', async () => {
      const res = await client.saveProcessContent(processFileId, processName, folderPath, formName);
      expect(res.ok()).toBeTruthy();
    });

    await test.step("Step 8: save the process's dependencies, linking the form as a child file", async () => {
      const res = await client.saveDependencies(processFileId, [formFileId]);
      expect(res.ok()).toBeTruthy();
    });
  });
});
