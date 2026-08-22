import { randomUUID } from 'crypto';

/**
 * Builds the exact "form" content payload AA CE expects for
 * PUT /v2/repository/files/{fileId}/content?hasErrors=false
 *
 * Structure confirmed by capturing the real request while manually
 * dragging Textbox, TextArea, and Number onto a form in the builder.
 */
export function buildFormContentPayload() {
  return {
    form: {
      properties: {
        title: 'Form title',
        dimension: { height: 600, width: 600, displayHeight: 600 },
      },
      documentElement: {},
      meta: { version: '2.1' },
      position: {
        isFormPreviewCentered: false,
        startX: 650,
        startY: 10,
        formPlacement: 'TOP_LEFT',
      },
      rows: [
        {
          columns: [
            { type: 'TextBox', fieldType: 'TextBox', id: 'TextBox0', label: 'TextBox', defaultValue: '' },
          ],
        },
        {
          columns: [
            { type: 'TextArea', fieldType: 'TextArea', id: 'TextArea0', label: 'TextArea', defaultValue: '' },
          ],
        },
        {
          columns: [
            {
              type: 'Number',
              fieldType: 'Number',
              id: 'Number0',
              label: 'Number',
              defaultValue: '',
              toolTip: '',
            },
          ],
        },
      ],
      rules: [],
      styles: {},
    },
  };
}

/**
 * Builds the exact "process" content payload AA CE expects for
 * PUT /v2/repository/files/{fileId}/content?hasErrors=false
 *
 * Structure confirmed by capturing the real request while manually
 * building Start -> Form -> exit inside the Process Builder. Note the
 * Form step references the form NOT by file id, but by a repository
 * path string:
 *   "repository:///Automation%20Anywhere/Bots/<folder>/<formName>"
 *
 * @param processDisplayName - shown as the case title on each run
 * @param folderPath         - e.g. "AutomationAssignment" (folder under Bots)
 * @param formName           - e.g. "APITestForm" (must already exist there)
 */
export function buildProcessContentPayload(
  processDisplayName: string,
  folderPath: string,
  formName: string
) {
  const initialStepUid = randomUUID();
  const formStepUid = randomUUID();
  const exitUid = randomUUID();

  const formRepositoryPath = `repository:///Automation%20Anywhere/Bots/${folderPath}/${formName}`;

  return {
    isProcessV2: true,
    orphans: [],
    swimlaneStacking: 'LEFT_TO_RIGHT',
    swimlanes: [],
    variables: [],
    nodes: [
      {
        commandName: 'InitialStep',
        packageName: 'HBCWorkflow',
        uid: initialStepUid,
        attributes: [
          { name: 'caseTitle', value: { type: 'STRING', string: `${processDisplayName} Process` } },
          { name: 'stepTitle', value: { type: 'STRING', string: 'Request Creation' } },
          { name: 'initMethod', value: { string: 'INIT_BY_INPUT' } },
          { name: 'aaFileStorage', value: { type: 'STRING', string: 'aari' } },
          { name: 'piiTag', value: { type: 'STRING', string: '' } },
        ],
        layout: { x: 140, y: 140, outgoingEdgeSelfHandle: 'HANDLEBOTTOM' },
        children: [
          {
            commandName: 'FormStep',
            packageName: 'HBCWorkflow',
            uid: formStepUid,
            attributes: [
              { name: 'stepAlias', value: { type: 'STRING', string: 'Form' } },
              { name: 'stepTitle', value: { type: 'STRING', string: '' } },
              { name: 'hidden', value: { type: 'BOOLEAN', boolean: 'false' } },
              { name: 'readOnly', value: { type: 'BOOLEAN', boolean: 'false' } },
              {
                name: 'formButtons',
                value: { type: 'DICTIONARY', dictionary: [{ key: 'Submit', value: { string: 'primary' } }] },
              },
              { name: 'showInRequested', value: { type: 'BOOLEAN', boolean: false } },
              {
                name: 'stepInput',
                value: {
                  type: 'TASKBOT',
                  taskbotFile: { type: 'FILE', string: formRepositoryPath },
                  taskbotInput: { type: 'DICTIONARY', dictionary: [] },
                },
              },
              { name: 'piiTag', value: { type: 'STRING', string: '' } },
            ],
            layout: { x: 140, y: 340, incomingEdgeSelfHandle: 'HANDLETOP', outgoingEdgeSelfHandle: 'HANDLEBOTTOM' },
            children: [
              {
                commandName: 'exit',
                packageName: 'HBCWorkflow',
                uid: exitUid,
                attributes: [{ name: 'caseExit', value: { string: 'SUCCESS' } }],
                layout: {
                  x: 140,
                  y: 540,
                  incomingEdgeSelfHandle: 'HANDLETOP',
                  incomingEdgeSourceHandle: 'HANDLEBOTTOM',
                },
              },
            ],
          },
        ],
      },
    ],
  };
}
