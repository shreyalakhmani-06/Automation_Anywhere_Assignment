import { APIRequestContext, expect } from '@playwright/test';
import { buildFormContentPayload, buildProcessContentPayload } from './payloadBuilders';

/**
 * Wraps Automation Anywhere Community Edition's real repository REST API.
 * Every endpoint, field name, and payload shape below was captured directly
 * from the browser's Network tab while manually performing each step in the
 * UI - nothing here is guessed from generic AA documentation.
 *
 * Auth header: AA's public docs describe X-Authorization as the standard
 * header for authenticated calls after /v2/authentication. If any call
 * below returns 401, open DevTools on an authenticated GET (e.g. the
 * folders call) and check its Request Headers to confirm the exact header
 * name/format your tenant expects, then adjust authHeaders() below.
 */
export class AAApiClient {
  private request: APIRequestContext;
  private baseURL: string;
  private token: string | null = null;

  constructor(request: APIRequestContext, baseURL: string) {
    this.request = request;
    this.baseURL = baseURL;
  }

  private authHeaders() {
    if (!this.token) throw new Error('Not authenticated yet - call authenticate() first.');
    return {
      'X-Authorization': this.token,
      'Content-Type': 'application/json',
    };
  }

  /** Step 1: POST /v2/authentication - captured live via Network tab. */
  async authenticate(username: string, password: string): Promise<string> {
    const res = await this.request.post(`${this.baseURL}/v2/authentication`, {
      data: { username, password, captcha: {} },
    });
    expect(res.status(), 'authentication should return 200').toBe(200);
    const body = await res.json();
    expect(body.token, 'response should contain a token').toBeTruthy();
    this.token = body.token;
    return this.token!;
  }

  /**
   * Step 2: GET /v2/repository/folders/{folderId}
   * AA CE didn't expose an obvious "find my private workspace root" search
   * endpoint in what we captured - what IS confirmed is that fetching a
   * known folder by id returns its metadata (name, id, parent). Pass the
   * folder id you want to create files under (e.g. your AutomationAssignment
   * folder's id, taken from its own repository URL /folders/<id>).
   */
  async getFolder(folderId: string): Promise<{ id: string; name: string }> {
    const res = await this.request.get(`${this.baseURL}/v2/repository/folders/${folderId}`, {
      headers: this.authHeaders(),
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    return { id: body.id, name: body.name };
  }

  /** Steps 3 & 6: POST /v2/repository/files - same endpoint for both Form and Process, only contentType differs. */
  async createFile(
    name: string,
    parentFolderId: string,
    contentType: 'application/vnd.aa.form' | 'application/vnd.aa.workflow'
  ): Promise<string> {
    const res = await this.request.post(`${this.baseURL}/v2/repository/files`, {
      headers: this.authHeaders(),
      data: {
        name,
        parentFolderId,
        description: '',
        contentType,
      },
    });
    expect(res.status(), 'file creation should return 201').toBe(201);
    const body = await res.json();
    expect(body.id, 'creation response should contain a valid id').toBeTruthy();
    return body.id;
  }

  /** Step 4: PUT /v2/repository/files/{fileId}/content?hasErrors=false - Form with TextBox, TextArea, Number. */
  async saveFormContent(fileId: string) {
    const res = await this.request.put(
      `${this.baseURL}/v2/repository/files/${fileId}/content?hasErrors=false`,
      {
        headers: this.authHeaders(),
        data: buildFormContentPayload(),
      }
    );
    expect(res.status(), 'form content save should return 200').toBe(200);
    return res;
  }

  /** Steps 5 & 8: PUT /v2/repository/files/{fileId}/dependencies - childFileIds array. */
  async saveDependencies(fileId: string, childFileIds: string[] = []) {
    const res = await this.request.put(`${this.baseURL}/v2/repository/files/${fileId}/dependencies`, {
      headers: this.authHeaders(),
      data: { childFileIds },
    });
    expect(res.status(), 'dependencies save should return 200').toBe(200);
    return res;
  }

  /**
   * Step 7: PUT /v2/repository/files/{processFileId}/content?hasErrors=false
   * 3-node workflow InitialStep -> FormStep -> exit, where FormStep
   * references the form by repository path (NOT by file id).
   */
  async saveProcessContent(
    processFileId: string,
    processDisplayName: string,
    folderPath: string,
    formName: string
  ) {
    const res = await this.request.put(
      `${this.baseURL}/v2/repository/files/${processFileId}/content?hasErrors=false`,
      {
        headers: this.authHeaders(),
        data: buildProcessContentPayload(processDisplayName, folderPath, formName),
      }
    );
    expect(res.status(), 'process content save should return 200').toBe(200);
    return res;
  }
}
