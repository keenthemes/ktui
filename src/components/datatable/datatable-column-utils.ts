/**
 * KTUI - Free & Open-Source Tailwind UI Components by Keenthemes
 * Copyright 2025 by Keenthemes Inc
 */

/**
 * Shared column resolution utilities for KTDataTable.
 * Eliminates duplicated column discovery logic across local-provider,
 * table-renderer, and the main datatable class.
 */

import { KTDataTableDataInterface } from './types';

export interface ResolvedColumns {
	/** All <th> elements from the thead */
	allThs: HTMLTableCellElement[];
	/** Only <th> elements that have data-kt-datatable-column attribute */
	typedThs: HTMLTableCellElement[];
	/** The column list to use for rendering: one <th> per column */
	columnsByIndex: HTMLTableCellElement[];
}

/**
 * Resolve column headers from a thead element.
 * Returns both the raw th list and the typed (data-kt-datatable-column) subset.
 * In the only header row with names every th is a column, named or not. When names sit
 * in several rows (grouped headers), the ths without one are group headers.
 */
export function resolveColumns(
	theadElement: HTMLTableSectionElement | null,
): ResolvedColumns {
	const allThs: HTMLTableCellElement[] = theadElement
		? Array.from(theadElement.querySelectorAll('th'))
		: [];

	const typedThs = allThs.filter((th) =>
		th.hasAttribute('data-kt-datatable-column'),
	);

	const namedRows = new Set(typedThs.map((th) => th.parentElement));
	let columnsByIndex = allThs;
	if (namedRows.size === 1) {
		columnsByIndex = allThs.filter((th) => namedRows.has(th.parentElement));
	} else if (namedRows.size > 1) {
		columnsByIndex = typedThs;
	}

	return { allThs, typedThs, columnsByIndex };
}

/**
 * Count the cells of rows read from the page. Cells without a column name are stored by
 * index, so the rows show when they have more or fewer cells than the header has ths.
 */
export function getCellCount(
	{ typedThs, columnsByIndex }: ResolvedColumns,
	rows: KTDataTableDataInterface[],
): number {
	const names = typedThs.map((th) =>
		th.getAttribute('data-kt-datatable-column'),
	);
	const isCell = (index: number) =>
		!names.includes(String(index)) && rows.some((row) => index in row);

	let count = names.length > 0 ? columnsByIndex.length : 0;
	while (isCell(count)) {
		count++;
	}
	return count;
}

/**
 * Get the logical column count: number of data columns.
 * Prefers originalData keys, falls back to first tbody row td count,
 * then to resolved columns from thead.
 */
export function getLogicalColumnCount(
	theadElement: HTMLTableSectionElement | null,
	tbodyElement: HTMLTableSectionElement | null,
	originalData?: Array<Record<string, unknown>>,
): number {
	if (originalData && originalData.length > 0) {
		return Object.keys(originalData[0]).length;
	}
	if (tbodyElement) {
		const firstRow = tbodyElement.querySelector<HTMLTableRowElement>('tr');
		if (firstRow) {
			return firstRow.querySelectorAll('td').length;
		}
	}
	const { columnsByIndex } = resolveColumns(theadElement);
	return columnsByIndex.length;
}
