/**
 * Tests for a second visit: the rows KtUI saved in the browser must not replace
 * the rows of the page.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KTDataTable } from '../datatable';
import { waitFor } from './setup';

const HEAD =
	'<tr><th data-kt-datatable-column="name"></th><th data-kt-datatable-column="role"></th></tr>';

const names = (prefix: string, count: number): string[] =>
	Array.from({ length: count }, (_, index) => `${prefix}${index + 1}`);

const toRows = (rows: string[]): string =>
	rows.map((name) => `<tr><td>${name}</td><td>x</td></tr>`).join('');

/** Opens the page: new elements, but the storage of the last visit. */
const visit = async (bodyRows: string, headRows = HEAD): Promise<void> => {
	document.body.innerHTML = `
		<div id="users" data-kt-datatable="true" data-kt-datatable-page-size="5">
			<table data-kt-datatable-table="true">
				<thead>${headRows}</thead>
				<tbody>${bodyRows}</tbody>
			</table>
			<span data-kt-datatable-info="true"></span>
			<div data-kt-datatable-pagination="true"></div>
		</div>`;
	KTDataTable.init();
	await waitFor(10);
};

const root = (): HTMLElement => document.getElementById('users') as HTMLElement;

const table = () => {
	const instance = KTDataTable.getInstance(root());
	if (!instance) throw new Error('The table was not initialized');
	return instance;
};

const goPage = async (page: number): Promise<void> => {
	table().goPage(page);
	await waitFor(10);
};

const reinit = async (): Promise<void> => {
	KTDataTable.reinit();
	await waitFor(10);
};

const shown = (): string[] =>
	Array.from(
		document.querySelectorAll<HTMLTableRowElement>('tbody tr'),
		(row) => row.cells[0].innerHTML,
	);

describe('KTDataTable saved rows', () => {
	beforeEach(() => {
		// Node has no localStorage without --localstorage-file.
		const store = new Map<string, string>();
		vi.stubGlobal('localStorage', {
			getItem: (key: string) => store.get(key) ?? null,
			setItem: (key: string, value: string) => store.set(key, value),
			removeItem: (key: string) => store.delete(key),
			clear: () => store.clear(),
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('shows the rows of the page when there are fewer than last time', async () => {
		await visit(toRows(names('r', 12)));
		await visit(toRows(['r1', 'r3']));

		expect(shown()).toEqual(['r1', 'r3']);
		expect(table().getState().totalItems).toBe(2);
	});

	it('shows no rows when the page has none any more', async () => {
		await visit(toRows(names('r', 3)));
		await visit('');

		expect(shown()).toEqual(['No records found']);
		expect(table().getState().totalItems).toBe(0);
	});

	it('keeps the sorting and the search of the last visit', async () => {
		await visit(toRows(['a1', 'b1', 'a2', 'a3']));
		table().sort('name', 'desc');
		await waitFor(10);
		table().search('a');
		await waitFor(10);
		await visit(toRows(['a1', 'b1', 'a4']));

		expect(shown()).toEqual(['a4', 'a1']);
	});

	it('shows the last page when the saved page is gone', async () => {
		await visit(toRows(names('r', 12)));
		await goPage(3);
		await visit(toRows(names('r', 8)));

		expect(shown()).toEqual(['r6', 'r7', 'r8']);
		expect(table().getState().page).toBe(2);
	});

	it('ignores rows that 1.2.7 saved with the names on other cells', async () => {
		localStorage.setItem(
			'users',
			JSON.stringify({
				page: 1,
				pageSize: 5,
				originalData: [{ name: 'x', role: 'Ada', 2: 'Admin' }],
				originalDataAttributes: [{}],
			}),
		);
		await visit(
			'<tr><td>x</td><td>Ada</td><td>Admin</td></tr>',
			'<tr><th></th><th data-kt-datatable-column="name"></th><th data-kt-datatable-column="role"></th></tr>',
		);

		expect(table().getState().originalData).toEqual([
			{ 0: 'x', name: 'Ada', role: 'Admin' },
		]);
	});

	it('keeps every row on reinit, when the page only holds the rows it drew', async () => {
		await visit(toRows(names('r', 12)));
		await reinit();
		await goPage(3);

		expect(shown()).toEqual(['r11', 'r12']);
	});

	it('reads the rows that a script put in before reinit', async () => {
		await visit(toRows(names('r', 12)));
		document.querySelector('tbody')!.innerHTML = toRows(['n1', 'n2']);
		await reinit();

		expect(shown()).toEqual(['n1', 'n2']);
	});

	it('keeps every row when options are given again', async () => {
		await visit(toRows(names('r', 12)));
		for (const infoEmpty of ['None', 'Nothing']) {
			new KTDataTable(root(), { infoEmpty });
			await waitFor(10);
		}
		await goPage(3);

		expect(shown()).toEqual(['r11', 'r12']);
	});

	it.each([
		[
			'a name has no cells',
			HEAD.replace('</tr>', '<th data-kt-datatable-column="extra"></th></tr>'),
		],
		['the names are numbers', HEAD.replace('name', '1').replace('role', '2')],
	])('shows page 2 when %s', async (_, headRows) => {
		await visit(toRows(names('r', 12)), headRows);
		await goPage(2);

		expect(table().getState().totalItems).toBe(12);
		expect(shown()).toHaveLength(5);
	});
});
