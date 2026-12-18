import axios from 'axios';
import { datasetsURL, subjectsURL } from './constants';
import {
  FieldInput,
  FieldInputOption,
  HierarchicalOption,
  PipelineOption,
  Pipelines,
  QueryFormState,
  QueryParams,
  DatasetsResponse,
  DatasetsResult,
  NodeError,
  NodeOption,
  SubjectsRequestBody,
  SubjectsResponse,
  SubjectsQueryParams,
} from './types';

/**
 * Normalizes a FieldInput (null, single option, or array) into an array of options.
 * Accepts an optional generic T to preserve specific option subtypes.
 */
export function normalizeFieldInputOptions<T extends FieldInputOption = FieldInputOption>(
  input: FieldInput
): T[] {
  if (input === null) {
    return [];
  }
  return (Array.isArray(input) ? input : [input]) as T[];
}

export function validateContinuousValue(rawValue: string, parsedValue: number | null): string {
  const trimmed = rawValue.trim();
  if (trimmed === '') {
    return '';
  }
  if (parsedValue === null) {
    return 'Please enter a valid number!';
  }
  if (parsedValue < 0) {
    return 'Please enter a positive number!';
  }
  return '';
}

export function getPipelineLabel(pId: string): string {
  return pId.startsWith('np:') ? pId.slice(3) : pId;
}

export function buildPipelineOptions(pipelines: Pipelines): HierarchicalOption[] {
  return Object.keys(pipelines).flatMap((pId): HierarchicalOption[] => {
    const pLabel = getPipelineLabel(pId);
    const versions = pipelines[pId] ?? [];
    if (versions.length === 0) {
      return [
        {
          id: pId,
          label: `${pLabel} any version`,
          parentId: pId,
          parentLabel: pLabel,
          isTopLevel: true,
        },
      ];
    }
    return versions.map((v) => ({
      id: `${pId}::${v}`,
      label: `${pLabel} ${v}`,
      parentId: pId,
      parentLabel: pLabel,
      isTopLevel: false,
    }));
  });
}

export function pipelineOptionsToHierarchical(selected: PipelineOption[]): HierarchicalOption[] {
  return selected.map((p) => {
    if (p.version) {
      return {
        id: `${p.pipelineId}::${p.version}`,
        label: `${p.pipelineLabel} ${p.version}`,
        parentId: p.pipelineId,
        parentLabel: p.pipelineLabel,
        isTopLevel: false,
      };
    }
    return {
      id: p.pipelineId,
      label: `${p.pipelineLabel} any version`,
      parentId: p.pipelineId,
      parentLabel: p.pipelineLabel,
      isTopLevel: true,
    };
  });
}

export function hierarchicalToPipelineOptions(selected: HierarchicalOption[]): PipelineOption[] {
  return selected.map((opt) => {
    if (opt.isTopLevel) {
      return {
        pipelineId: opt.parentId,
        pipelineLabel: opt.parentLabel,
      };
    }
    const version = opt.id.includes('::') ? opt.id.split('::')[1] : undefined;
    return {
      pipelineId: opt.parentId,
      pipelineLabel: opt.parentLabel,
      ...(version ? { version } : {}),
    };
  });
}

function normalizeFieldInput(input: FieldInput): string {
  if (input === null) {
    return 'null';
  }

  if (Array.isArray(input)) {
    if (input.length === 0) {
      return 'null';
    }
    const ids = input.map((option) => option.id).sort();
    return `multi:${ids.join('|')}`;
  }

  return `single:${input.id}`;
}

function areFieldInputsEqual(a: FieldInput, b: FieldInput): boolean {
  return normalizeFieldInput(a) === normalizeFieldInput(b);
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }

  const sortedA = [...a].sort();
  const sortedB = [...b].sort();

  return sortedA.every((value, index) => value === sortedB[index]);
}

function arePipelineOptionsEqual(a: PipelineOption[], b: PipelineOption[]): boolean {
  if (a.length !== b.length) {
    return false;
  }

  const serialize = (opt: PipelineOption) => `${opt.pipelineId}::${opt.version ?? ''}`;
  const sortedA = [...a].map(serialize).sort();
  const sortedB = [...b].map(serialize).sort();

  return sortedA.every((value, index) => value === sortedB[index]);
}

export function parseNumericValue(value: string): number | null {
  const trimmedValue = value.trim();
  if (trimmedValue === '') {
    return null;
  }

  const parsed = Number(trimmedValue);
  return Number.isNaN(parsed) ? null : parsed;
}

export default function areFormStatesEqual(a: QueryFormState, b: QueryFormState): boolean {
  return (
    areStringArraysEqual(a.nodes, b.nodes) &&
    a.minAge === b.minAge &&
    a.maxAge === b.maxAge &&
    areFieldInputsEqual(a.sex, b.sex) &&
    areFieldInputsEqual(a.diagnosis, b.diagnosis) &&
    a.minNumImagingSessions === b.minNumImagingSessions &&
    a.minNumPhenotypicSessions === b.minNumPhenotypicSessions &&
    areFieldInputsEqual(a.assessmentTool, b.assessmentTool) &&
    areFieldInputsEqual(a.imagingModality, b.imagingModality) &&
    arePipelineOptionsEqual(a.selectedPipelines, b.selectedPipelines)
  );
}

function buildSubjectsRequestBody(
  queryForm: QueryParams,
  datasetSelection: string[],
  datasetResponses: DatasetsResponse['responses'],
  nodes: NodeOption[]
): SubjectsRequestBody {
  const nodeNameToUrl = new Map(nodes.map((node) => [node.NodeName, node.ApiURL]));
  const nodeDatasets = new Map<string, string[]>();

  datasetResponses
    .filter((res) => datasetSelection.includes(res.dataset_uuid))
    .forEach((res) => {
      const nodeUrl = nodeNameToUrl.get(res.node_name);
      if (!nodeUrl) {
        return;
      }

      const datasets = nodeDatasets.get(nodeUrl) ?? [];
      datasets.push(res.dataset_uuid);
      nodeDatasets.set(nodeUrl, datasets);
    });

  return {
    ...queryForm,
    nodes: Array.from(nodeDatasets.entries()).map(([nodeUrl, datasetUuids]) => ({
      node_url: nodeUrl,
      dataset_uuids: datasetUuids,
    })),
  };
}

async function readDatasetsStream(
  body: ReadableStream<Uint8Array>,
  onProgress: (results: DatasetsResponse) => void
): Promise<DatasetsResponse> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const responses: DatasetsResult[] = [];
  const errors: NodeError[] = [];
  let successfulNodes = 0;
  let pendingLine = '';

  function snapshot(): DatasetsResponse {
    return {
      responses: [...responses],
      errors: [...errors],
      nodes_response_status: errors.length
        ? successfulNodes
          ? 'partial success'
          : 'fail'
        : 'success',
    };
  }

  function readRecord(line: string) {
    const record = JSON.parse(line) as {
      node_name?: unknown;
      responses?: unknown;
      error?: unknown;
    } | null;
    if (typeof record?.node_name !== 'string') {
      throw new Error('Invalid federated dataset response');
    }
    if (typeof record.error === 'string') {
      errors.push({ node_name: record.node_name, error: record.error });
      return;
    }
    if (!Array.isArray(record.responses)) {
      throw new Error('Invalid federated dataset response');
    }
    for (const dataset of record.responses) {
      if (typeof dataset?.dataset_name !== 'string' || typeof dataset.dataset_uuid !== 'string') {
        throw new Error('Invalid dataset in federated response');
      }
      responses.push(dataset);
    }
    successfulNodes += 1;
  }

  try {
    while (true) {
      const { done, value } = await reader.read();
      const lines = (pendingLine + decoder.decode(value, { stream: !done })).split('\n');
      pendingLine = done ? '' : (lines.pop() ?? '');
      for (const line of lines) {
        if (line.trim()) readRecord(line);
      }
      if (done) return snapshot();
      if (lines.length > 0) onProgress(snapshot());
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export async function sendDatasetsQuery(
  datasetsRequestBody: QueryParams,
  options: {
    token?: string;
    signal: AbortSignal;
    onProgress: (results: DatasetsResponse) => void;
  }
): Promise<DatasetsResponse> {
  const { token, signal, onProgress } = options;
  const url = new URL(datasetsURL, window.location.href);
  url.searchParams.set('stream', 'true');
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(datasetsRequestBody),
    signal,
  });
  if (!response.ok) throw new Error(`Dataset query failed with HTTP ${response.status}`);
  const mediaType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (mediaType === 'application/x-ndjson') {
    if (!response.body) throw new Error('Dataset stream has no response body');
    return readDatasetsStream(response.body, onProgress);
  }
  return (await response.json()) as DatasetsResponse;
}

export async function sendSubjectsQuery(
  { queryParams, datasetSelection, datasetResponses, nodes }: SubjectsQueryParams,
  IDToken?: string
): Promise<SubjectsResponse> {
  const subjectsRequestBody = buildSubjectsRequestBody(
    queryParams,
    datasetSelection,
    datasetResponses,
    nodes
  );

  const response = await axios.post<SubjectsResponse>(subjectsURL, subjectsRequestBody, {
    headers: {
      ...(IDToken ? { Authorization: `Bearer ${IDToken}` } : {}),
      'Content-Type': 'application/json',
    },
  });

  return response.data;
}
