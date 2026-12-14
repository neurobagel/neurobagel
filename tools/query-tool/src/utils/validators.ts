import {
  AttributeOption,
  AttributeResponse,
  BaseAPIResponse,
  ImagingModalityOption,
  NodeError,
  NodeOption,
  RetrievedPipelineVersions,
} from './types';

/*
 * Runtime validators for API responses.
 *
 * axios does not throw on a non-JSON body (e.g. an HTML page served by some other
 * service on the expected port); it silently hands back the raw string. These validators
 * make sure we only let well-formed payloads into app state.
 */

export type ItemValidator<T> = (value: unknown) => value is T;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

/*
 * Nullable fields (e.g. Label) are also accepted when missing: nodes don't always send
 * them, and the app already handles absent values (e.g. by filtering out missing labels
 * with a warning).
 */
function isOptionalString(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || isString(value);
}

function isNodeError(value: unknown): value is NodeError {
  return isRecord(value) && isString(value.node_name) && isString(value.error);
}

function isNodeOption(value: unknown): value is NodeOption {
  return isRecord(value) && isString(value.NodeName) && isString(value.ApiURL);
}

export function isNodeOptionArray(value: unknown): value is NodeOption[] {
  return Array.isArray(value) && value.every(isNodeOption);
}

export function isAttributeOption(value: unknown): value is AttributeOption {
  return isRecord(value) && isString(value.TermURL) && isOptionalString(value.Label);
}

export function isImagingModalityOption(value: unknown): value is ImagingModalityOption {
  return (
    isRecord(value) &&
    isAttributeOption(value) &&
    isOptionalString(value.Abbreviation) &&
    isOptionalString(value.DataType)
  );
}

/**
 * Checks that `value` has the structure shared by all federated responses
 * (`nodes_response_status`, `errors`, `responses`) and that `responses[key]` is either
 * missing (handled by callers as "no options") or an array of items passing `isItem`.
 */
function isFederatedResponse<T>(
  value: unknown,
  key: string,
  isItem: ItemValidator<T>
): value is BaseAPIResponse & { responses: Record<string, T[]> } {
  if (
    !isRecord(value) ||
    !isString(value.nodes_response_status) ||
    !Array.isArray(value.errors) ||
    !value.errors.every(isNodeError) ||
    !isRecord(value.responses)
  ) {
    return false;
  }
  const entry = value.responses[key];
  return entry === undefined || (Array.isArray(entry) && entry.every(isItem));
}

export function isAttributeResponse<T extends AttributeOption>(
  value: unknown,
  dataElementURI: string,
  isItem: ItemValidator<T>
): value is AttributeResponse<T> {
  return isFederatedResponse(value, dataElementURI, isItem);
}

export function isPipelineVersionsResponse(
  value: unknown,
  pipelineURI: string
): value is RetrievedPipelineVersions {
  return isFederatedResponse(value, pipelineURI, isString);
}
