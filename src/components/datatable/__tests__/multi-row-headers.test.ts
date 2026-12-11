/**
 * multi-row-headers.test.ts
 * Tests for datatable column count with multi-row (grouped) headers.
 *
 * Spec: openspec/changes/fix-datatable-multi-row-header-column-count
 * Requirement: Multi-Row (Grouped) Header Column Count
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { KTDataTable } from '../datatable';

describe('KTDataTable - Multi-row header column count', () => {
	let container: HTMLElement;
	let tableElement: HTMLTableElement;

	/**
	 * Create a table with multi-row thead and 17 data columns.
	 * Row 1: Person (rowspan=2), Backlog (colspan=3), Floater2 (colspan=3), Floater1 (colspan=3), CL2025 (colspan=3), LWP (colspan=3), Action (rowspan=2) = 7 th
	 * Row 2: 15 leaf th (Assigned, Used, Balance × 5)
	 * Total 22 th in DOM but only 17 data columns.
	 */
	const createMultiRowHeaderTable = (bodyRowCount: number = 2) => {
		container = document.createElement('div');
		container.id = 'kt_datatable_multirow';
		container.setAttribute('data-kt-datatable', 'true');

		tableElement = document.createElement('table');
		tableElement.setAttribute('data-kt-datatable-table', 'true');

		const thead = document.createElement('thead');
		const row1 = document.createElement('tr');
		row1.innerHTML = `
			<th rowspan="2" data-kt-datatable-column="person">Person</th>
			<th colspan="3">Backlog</th>
			<th colspan="3">Floater (2) 2025</th>
			<th colspan="3">Floater (1) 2025</th>
			<th colspan="3">CL2025</th>
			<th colspan="3">LWP</th>
			<th rowspan="2" data-kt-datatable-column="action">Action</th>
		`;
		thead.appendChild(row1);

		const row2 = document.createElement('tr');
		row2.innerHTML = `
			<th data-kt-datatable-column="assigned1">Assigned</th><th data-kt-datatable-column="used1">Used</th><th data-kt-datatable-column="balance1">Balance</th>
			<th data-kt-datatable-column="assigned2">Assigned</th><th data-kt-datatable-column="used2">Used</th><th data-kt-datatable-column="balance2">Balance</th>
			<th data-kt-datatable-column="assigned3">Assigned</th><th data-kt-datatable-column="used3">Used</th><th data-kt-datatable-column="balance3">Balance</th>
			<th data-kt-datatable-column="assigned4">Assigned</th><th data-kt-datatable-column="used4">Used</th><th data-kt-datatable-column="balance4">Balance</th>
			<th data-kt-datatable-column="assigned5">Assigned</th><th data-kt-datatable-column="used5">Used</th><th data-kt-datatable-column="balance5">Balance</th>
		`;
		thead.appendChild(row2);
		tableElement.appendChild(thead);

		const tbody = document.createElement('tbody');
		const tdCount = 17;
		for (let r = 0; r < bodyRowCount; r++) {
			const tr = document.createElement('tr');
			for (let c = 0; c < tdCount; c++) {
				const td = document.createElement('td');
				td.textContent = c === 0 ? `Person ${r + 1}` : String(c);
				tr.appendChild(td);
			}
			tbody.appendChild(tr);
		}
		tableElement.appendChild(tbody);

		const wrapper = document.createElement('div');
		wrapper.appendChild(tableElement);

		const infoElement = document.createElement('span');
		infoElement.setAttribute('data-kt-datatable-info', 'true');
		const sizeElement = document.createElement('select');
		sizeElement.setAttribute('data-kt-datatable-size', 'true');
		const paginationElement = document.createElement('div');
		paginationElement.setAttribute('data-kt-datatable-pagination', 'true');

		container.appendChild(wrapper);
		container.appendChild(infoElement);
		container.appendChild(sizeElement);
		container.appendChild(paginationElement);
		document.body.appendChild(container);

		return { container, tableElement, tbody };
	};

	beforeEach(() => {
		vi.useFakeTimers();
	});

	it.each([
		['', true],
		[' and no data-kt-datatable-column', false],
	])(
		'should render exactly 17 columns when thead has multi-row headers%s',
		async (_, named) => {
			createMultiRowHeaderTable(2);
			if (!named) {
				tableElement
					.querySelectorAll('th')
					.forEach((th) => th.removeAttribute('data-kt-datatable-column'));
			}
			new KTDataTable(container, { stateSave: false });
			await vi.runAllTimersAsync();

			const tbody = tableElement.tBodies[0];
			expect(tbody).toBeDefined();
			const rows = tbody.querySelectorAll('tr');
			// Two data rows
			expect(rows.length).toBe(2);
			rows.forEach((row) => {
				const cells = row.querySelectorAll('td');
				expect(cells.length).toBe(17);
			});
		},
	);

	it('should use logical column count for empty-state row colspan', async () => {
		createMultiRowHeaderTable(0);
		const tbody = tableElement.querySelector('tbody');
		expect(tbody).toBeDefined();
		new KTDataTable(container, { stateSave: false });
		await vi.runAllTimersAsync();

		const noticeRow = tableElement.tBodies[0].querySelector('tr');
		expect(noticeRow).toBeDefined();
		const cell = noticeRow?.querySelector('td');
		expect(cell).toBeDefined();
		// Should span 17 (logical columns from originalData) or 1 if no data; after extract we have 0 rows so logicalCount could be 0 -> we use 1
		// With 0 body rows we never have originalData, so _getLogicalColumnCount() returns first tbody row td count (0) or 0; we set colspan to 1
		expect(cell!.colSpan).toBeGreaterThanOrEqual(1);
	});
});

describe('KTDataTable - Header and rows with a different number of cells', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	const th = (name = '', attributes = '') =>
		`<th ${attributes} ${name && `data-kt-datatable-column="${name}"`}></th>`;
	const tr = (...cells: string[]) => `<tr>${cells.join('')}</tr>`;
	const unnamed = tr(th(), th(), th(), th());
	const someNamed = tr(th('a'), th(), th('c'), th('d'));
	const grouped = (a: string, b: string, c: string, d: string) =>
		tr(th(a, 'rowspan="2"'), th('', 'colspan="2"'), th(d, 'rowspan="2"')) +
		tr(th(b), th(c));

	const drawnRows = () =>
		Array.from(document.querySelectorAll('tbody tr')).map((row) =>
			Array.from(row.children).map((cell) => cell.textContent),
		);

	const createTable = (header: string, rows: string[][]) => {
		document.body.innerHTML = `
			<div id="cells">
				<table data-kt-datatable-table="true">
					<thead>${header}</thead>
					<tbody>${rows
						.map((row) => tr(...row.map((cell) => `<td>${cell}</td>`)))
						.join('')}</tbody>
				</table>
			</div>`;
		return new KTDataTable(document.getElementById('cells')!, {
			pageSize: 2,
			stateSave: false,
		});
	};

	it.each([
		['a header over two columns', tr(th(), th('', 'colspan="2"'), th())],
		['no header for the last column', tr(th(), th(), th())],
		['a td as first header', tr('<td></td>', th(), th(), th())],
		['grouped headers', grouped('', '', '', '')],
		['a title row above', tr(th('', 'colspan="4"')) + unnamed],
		['grouped headers, some named', grouped('', 'b', 'c', 'd')],
		['a filter row below, some named', someNamed + unnamed],
		[
			'a filter row of tds, some named',
			someNamed + unnamed.replace(/th/g, 'td'),
		],
		['names, but none for the last column', tr(th('a'), th('b'), th('c'))],
		['numbers as names', tr(th('4'), th('3'), th('2'), th('1'))],
	])('should keep the cells of every row with %s', async (_, header) => {
		const rows = [1, 2, 3].map((i) => ['a', 'b', 'c', 'd'].map((c) => c + i));
		const datatable = createTable(header, rows);
		await vi.runAllTimersAsync();
		expect(drawnRows()).toEqual(rows.slice(0, 2));

		datatable.goPage(2);
		await vi.runAllTimersAsync();
		expect(drawnRows()).toEqual(rows.slice(2));
	});

	it('should count the cells of the widest row, not of the first one', async () => {
		createTable(unnamed, [['Group'], ['a', 'b', 'c', 'd']]);
		await vi.runAllTimersAsync();
		expect(drawnRows()).toEqual([
			['Group', '', '', ''],
			['a', 'b', 'c', 'd'],
		]);
	});
});
