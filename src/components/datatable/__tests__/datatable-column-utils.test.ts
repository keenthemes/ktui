import { describe, it, expect, beforeEach } from 'vitest';
import {
	resolveColumns,
	getLogicalColumnCount,
} from '../datatable-column-utils';

describe('datatable-column-utils', () => {
	let thead: HTMLTableSectionElement;

	beforeEach(() => {
		document.body.innerHTML = '';
		thead = document.createElement('thead');
	});

	describe('resolveColumns', () => {
		it('should resolve columns with data-kt-datatable-column attributes', () => {
			const tr = document.createElement('tr');
			['id', 'name', 'status'].forEach((name) => {
				const th = document.createElement('th');
				th.setAttribute('data-kt-datatable-column', name);
				tr.appendChild(th);
			});
			thead.appendChild(tr);

			const result = resolveColumns(thead);
			expect(result.allThs).toHaveLength(3);
			expect(result.typedThs).toHaveLength(3);
			expect(result.columnsByIndex).toHaveLength(3);
			expect(
				result.columnsByIndex[0]?.getAttribute('data-kt-datatable-column'),
			).toBe('id');
		});

		it('should handle empty thead', () => {
			const result = resolveColumns(thead);
			expect(result.allThs).toHaveLength(0);
			expect(result.typedThs).toHaveLength(0);
			expect(result.columnsByIndex).toHaveLength(0);
		});

		it('should keep every th of a single header row when only some have attributes', () => {
			thead.innerHTML =
				'<tr><th></th><th data-kt-datatable-column="id"></th><th></th></tr>';

			const result = resolveColumns(thead);
			expect(result.typedThs).toHaveLength(1);
			expect(result.columnsByIndex).toEqual(result.allThs);
		});

		it('should keep every th of the only header row that has names', () => {
			thead.innerHTML =
				'<tr><th colspan="3">Title</th></tr>' +
				'<tr><th></th><th data-kt-datatable-column="id"></th><th></th></tr>' +
				'<tr><th></th><th></th><th></th></tr>';

			const result = resolveColumns(thead);
			expect(result.columnsByIndex).toEqual(Array.from(thead.rows[1].cells));
		});

		it('should prefer typedThs when names sit in several rows, where the others are group headers', () => {
			thead.innerHTML =
				'<tr><th rowspan="2" data-kt-datatable-column="id"></th><th colspan="2">Group</th></tr>' +
				'<tr><th data-kt-datatable-column="first"></th><th data-kt-datatable-column="last"></th></tr>';

			const result = resolveColumns(thead);
			expect(result.allThs).toHaveLength(4);
			expect(result.columnsByIndex).toEqual(result.typedThs);
		});

		it('should fall back to allThs when no ths have attributes', () => {
			const tr = document.createElement('tr');
			tr.appendChild(document.createElement('th'));
			tr.appendChild(document.createElement('th'));
			thead.appendChild(tr);

			const result = resolveColumns(thead);
			// When no typed ths exist, fall back to all ths by index
			expect(result.allThs).toHaveLength(2);
			expect(result.typedThs).toHaveLength(0);
			expect(result.columnsByIndex).toHaveLength(2);
		});

		it('should handle null thead', () => {
			const result = resolveColumns(null);
			expect(result.allThs).toHaveLength(0);
			expect(result.typedThs).toHaveLength(0);
			expect(result.columnsByIndex).toHaveLength(0);
		});
	});

	describe('getLogicalColumnCount', () => {
		it('should count columns with data-kt-datatable-column', () => {
			const tr = document.createElement('tr');
			['id', 'name'].forEach((name) => {
				const th = document.createElement('th');
				th.setAttribute('data-kt-datatable-column', name);
				tr.appendChild(th);
			});
			thead.appendChild(tr);

			expect(getLogicalColumnCount(thead, null)).toBe(2);
		});

		it('should return 0 for empty thead', () => {
			expect(getLogicalColumnCount(thead, null)).toBe(0);
		});

		it('should prefer originalData keys when available', () => {
			const originalData = [{ id: '1', name: 'test', status: 'active' }];
			expect(getLogicalColumnCount(thead, null, originalData)).toBe(3);
		});

		it('should fall back to tbody first row td count', () => {
			const tbody = document.createElement('tbody');
			const tr = document.createElement('tr');
			tr.appendChild(document.createElement('td'));
			tr.appendChild(document.createElement('td'));
			tr.appendChild(document.createElement('td'));
			tbody.appendChild(tr);

			expect(getLogicalColumnCount(thead, tbody)).toBe(3);
		});

		it('should fall back to thead columns when no data or tbody', () => {
			const tr = document.createElement('tr');
			['id', 'name', 'status', 'email'].forEach((name) => {
				const th = document.createElement('th');
				th.setAttribute('data-kt-datatable-column', name);
				tr.appendChild(th);
			});
			thead.appendChild(tr);

			expect(getLogicalColumnCount(thead, null)).toBe(4);
		});
	});
});
