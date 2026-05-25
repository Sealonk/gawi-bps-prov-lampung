#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INPUT_DIR="${SCRIPT_DIR}/input"
OUTPUT_DIR="${SCRIPT_DIR}/output"

mkdir -p "${OUTPUT_DIR}"

INPUT_FILE="${1:-}"
if [[ -z "${INPUT_FILE}" ]]; then
  mapfile -t JSON_FILES < <(find "${INPUT_DIR}" -maxdepth 1 -type f -name "*.json" 2>/dev/null | sort)
  if [[ "${#JSON_FILES[@]}" -eq 1 ]]; then
    INPUT_FILE="${JSON_FILES[0]}"
  elif [[ "${#JSON_FILES[@]}" -gt 1 ]]; then
    echo "Multiple JSON files found in ${INPUT_DIR}. Please specify one." >&2
    for f in "${JSON_FILES[@]}"; do echo "  - ${f##*/}"; done
    exit 1
  else
    echo "No input provided and no .json file found in ${INPUT_DIR}." >&2
    echo "Usage: docs/extract.sh <path-to-json-file>" >&2
    echo "Or place exactly one .json file inside: ${INPUT_DIR}" >&2
    exit 1
  fi
fi

if [[ ! -f "${INPUT_FILE}" ]]; then
  echo "JSON file not found: ${INPUT_FILE}" >&2
  exit 1
fi

php "${SCRIPT_DIR}/rules/extract_from_json.php" --input "${INPUT_FILE}" --output "${OUTPUT_DIR}"
